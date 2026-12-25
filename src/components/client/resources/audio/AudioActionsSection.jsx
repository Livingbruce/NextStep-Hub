import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";
import {
  AUDIO_PALETTE,
  audioStyles as styles,
} from "../../../../styles/(client)/resources/audio";

export default function AudioActionsSection({
  activeMode,
  onPlayAll,
  onDownloadOffline,
  onSelectMode,
}) {
  return (
    <>
      <TouchableOpacity
        style={styles.primaryCtaBtn}
        activeOpacity={0.88}
        onPress={onPlayAll}
      >
        <Ionicons name="play" size={18} color={AUDIO_PALETTE.white} />
        <Text style={styles.primaryCtaText}>Play All</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.secondaryOutlineBtn}
        activeOpacity={0.85}
        onPress={onDownloadOffline}
      >
        <Ionicons name="download-outline" size={18} color={AUDIO_PALETTE.ink} />
        <Text style={styles.secondaryOutlineText}>Download for Offline</Text>
      </TouchableOpacity>

      <View style={styles.modeBar}>
        <TouchableOpacity
          style={[
            styles.modeTab,
            activeMode === "read" && styles.modeTabActive,
          ]}
          onPress={() => onSelectMode("read")}
          activeOpacity={0.85}
        >
          <Ionicons
            name="book-outline"
            size={17}
            color={
              activeMode === "read" ? AUDIO_PALETTE.white : AUDIO_PALETTE.ink
            }
          />
          <Text
            style={[
              styles.modeTabText,
              activeMode === "read" && styles.modeTabTextActive,
            ]}
          >
            Read
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.modeTab,
            activeMode === "watch" && styles.modeTabActive,
          ]}
          onPress={() => onSelectMode("watch")}
          activeOpacity={0.85}
        >
          <Ionicons
            name="play"
            size={17}
            color={
              activeMode === "watch" ? AUDIO_PALETTE.white : AUDIO_PALETTE.ink
            }
          />
          <Text
            style={[
              styles.modeTabText,
              activeMode === "watch" && styles.modeTabTextActive,
            ]}
          >
            Watch
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.modeTab,
            activeMode === "listen" && styles.modeTabActive,
          ]}
          onPress={() => onSelectMode("listen")}
          activeOpacity={0.85}
        >
          <Ionicons
            name="pulse"
            size={17}
            color={
              activeMode === "listen" ? AUDIO_PALETTE.white : AUDIO_PALETTE.ink
            }
          />
          <Text
            style={[
              styles.modeTabText,
              activeMode === "listen" && styles.modeTabTextActive,
            ]}
          >
            Listen
          </Text>
        </TouchableOpacity>
      </View>
    </>
  );
}
