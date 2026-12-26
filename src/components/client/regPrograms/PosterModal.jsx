import { Ionicons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system/legacy";
import * as MediaLibrary from "expo-media-library";
import * as Sharing from "expo-sharing";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import useRegProgramSlice from "../../../hooks/useRegProgramSlice";
import { PALETTE, styles } from "../../../styles/(client)/programs/regPrograms";

export default function PosterModal({ visible, onClose, programId, userId }) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(null);

  const { data: program, error: programError } = useRegProgramSlice(
    programId,
    userId,
    "program",
  );

  const posterUrl = program?.poster_url || null;
  const title = program?.title || "";

  const handleDownloadPoster = async () => {
    if (downloading || !posterUrl) return;

    setDownloading(true);
    setDownloadError(null);

    try {
      const cacheDirectory = FileSystem.cacheDirectory;

      if (!cacheDirectory) {
        throw new Error("Device cache directory is unavailable.");
      }

      const ext =
        posterUrl.includes(".jpg") || posterUrl.includes(".jpeg")
          ? "jpg"
          : "png";

      const target = `${cacheDirectory}${programId}-poster.${ext}`;

      const result = await FileSystem.downloadAsync(posterUrl, target);

      if (!result.uri || result.status < 200 || result.status >= 300) {
        throw new Error("Could not download the poster file.");
      }

      const localUri = result.uri;

      if (Platform.OS === "android" || Platform.OS === "ios") {
        const permission = await MediaLibrary.requestPermissionsAsync();

        if (permission.granted) {
          await MediaLibrary.saveToLibraryAsync(localUri);

          Alert.alert("Downloaded", "Poster saved to your gallery.");
          return;
        }
      }

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(localUri);
      } else {
        Alert.alert("Saved", `Poster ready at: ${localUri}`);
      }
    } catch (err) {
      setDownloadError(
        err?.message || "Unable to download the poster right now.",
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.fullscreenBackdrop}>
        <View
          style={[
            styles.fullscreenTopBar,
            { paddingTop: Math.max(insets.top, 14) + 6 },
          ]}
        >
          <TouchableOpacity
            style={styles.fullscreenCloseBtn}
            onPress={onClose}
            activeOpacity={0.8}
            accessibilityLabel="Close fullscreen poster"
          >
            <Ionicons name="close" size={22} color={PALETTE.white} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.fullscreenDownloadBtn}
            onPress={handleDownloadPoster}
            disabled={downloading || !posterUrl}
            activeOpacity={0.85}
            accessibilityLabel="Download poster"
          >
            {downloading ? (
              <ActivityIndicator size="small" color={PALETTE.white} />
            ) : (
              <Ionicons
                name="download-outline"
                size={18}
                color={PALETTE.white}
              />
            )}

            <Text style={styles.fullscreenDownloadText}>
              {downloading ? "Saving..." : "Download"}
            </Text>
          </TouchableOpacity>
        </View>

        {(downloadError || (programError && !posterUrl)) && (
          <View style={{ paddingHorizontal: 16 }}>
            <View style={styles.sliceErrorBox}>
              <View style={styles.sliceErrorLeft}>
                <Ionicons
                  name="warning-outline"
                  size={18}
                  color={PALETTE.danger}
                />

                <Text style={styles.sliceErrorText}>
                  {downloadError || programError}
                </Text>
              </View>
            </View>
          </View>
        )}

        <ScrollView
          contentContainerStyle={[
            styles.fullscreenImageWrap,
            { minHeight: height * 0.72 },
          ]}
          maximumZoomScale={3}
          minimumZoomScale={1}
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
        >
          {posterUrl ? (
            <Image
              source={{ uri: posterUrl }}
              style={{ width, height: height * 0.72 }}
              resizeMode="contain"
            />
          ) : (
            <Text style={styles.fullscreenTitle}>No poster available</Text>
          )}
        </ScrollView>

        <View
          style={[
            styles.fullscreenCaptionBar,
            { paddingBottom: Math.max(insets.bottom, 16) },
          ]}
        >
          <Text style={styles.fullscreenTitle}>{title}</Text>
        </View>
      </View>
    </Modal>
  );
}
