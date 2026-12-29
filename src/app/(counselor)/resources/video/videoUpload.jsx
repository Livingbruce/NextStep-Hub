import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { videoUploadStyles as s } from "../../../../styles/(counselor)/video/videoUpload";

const makeEpisode = (index) => ({
  id: `ep-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
  title: "",
  description: "",
  thumbnail: null, // { uri, name }
  videoFile: null, // { uri, name, size }
  expanded: index === 0,
});

export default function CounselorVideoUploadScreen() {
  const router = useRouter();

  // Step 1: single | series
  const [step, setStep] = useState(1);
  const [format, setFormat] = useState("single");

  // Shared / Single details
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPaid, setIsPaid] = useState(false);
  const [price, setPrice] = useState("");
  const [thumbnail, setThumbnail] = useState(null);

  // Step 2A: Single video upload state
  const [videoFile, setVideoFile] = useState({
    name: "healing_burnout_masterclass.mp4",
    sizeMb: 290.4,
    uri: null,
  });
  const [progress, setProgress] = useState(74);
  const [uploading, setUploading] = useState(true);
  const [audience, setAudience] = useState("public"); // public | clients

  // Step 2B: Series episodes (each has title, description, optional thumbnail, video)
  const [episodes, setEpisodes] = useState([
    makeEpisode(0),
    makeEpisode(1),
    makeEpisode(2),
    makeEpisode(3),
  ]);

  useEffect(() => {
    if (step !== 2 || format !== "single" || !uploading) return;
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          setUploading(false);
          clearInterval(timer);
          return 100;
        }
        return Math.min(100, prev + 2);
      });
    }, 350);
    return () => clearInterval(timer);
  }, [step, format, uploading]);

  const pickImage = async (onPicked) => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        "Permission required",
        "Allow photo access to pick a thumbnail.",
      );
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });
    if (!res.canceled && res.assets?.[0]) {
      const asset = res.assets[0];
      onPicked({
        uri: asset.uri,
        name: asset.fileName || `thumbnail_${Date.now()}.jpg`,
      });
    }
  };

  const pickVideoFile = async (onPicked) => {
    const res = await DocumentPicker.getDocumentAsync({
      type: "video/*",
      copyToCacheDirectory: true,
    });
    if (!res.canceled && res.assets?.[0]) {
      const asset = res.assets[0];
      onPicked({
        uri: asset.uri,
        name: asset.name,
        sizeMb: asset.size
          ? Number((asset.size / (1024 * 1024)).toFixed(1))
          : 0,
      });
    }
  };

  const setEpisodeCount = (nextCount) => {
    const clamped = Math.max(1, Math.min(50, nextCount));
    setEpisodes((prev) => {
      if (clamped === prev.length) return prev;
      if (clamped < prev.length) return prev.slice(0, clamped);
      const extra = Array.from({ length: clamped - prev.length }, (_, i) =>
        makeEpisode(prev.length + i),
      );
      return [...prev, ...extra];
    });
  };

  const updateEpisode = (id, patch) => {
    setEpisodes((prev) =>
      prev.map((ep) => (ep.id === id ? { ...ep, ...patch } : ep)),
    );
  };

  const removeEpisode = (id) => {
    setEpisodes((prev) =>
      prev.length <= 1 ? prev : prev.filter((ep) => ep.id !== id),
    );
  };

  const handleStep1Next = () => {
    if (!title.trim()) {
      Alert.alert(
        "Missing title",
        format === "series"
          ? "Please enter a series title."
          : "Please enter a video title.",
      );
      return;
    }
    if (isPaid && !(Number(price) > 0)) {
      Alert.alert(
        "Missing price",
        "Enter a valid price in KES for a paid resource.",
      );
      return;
    }
    if (format === "single") {
      setUploading(true);
      setProgress((p) => (p >= 100 ? 74 : p));
    }
    setStep(2);
  };

  const handleSaveSeries = () => {
    const missingTitle = episodes.some((ep) => !ep.title.trim());
    if (missingTitle) {
      Alert.alert("Episode title required", "Every episode needs a title.");
      return;
    }
    setStep(3);
  };

  const handlePublish = () => {
    Alert.alert(
      "Ready to publish",
      format === "series"
        ? `Series "${title.trim()}" (${episodes.length} episodes) queued.`
        : `Video "${title.trim()}" queued for ${audience === "public" ? "all clients" : "registered clients"}.`,
      [{ text: "OK", onPress: () => router.back() }],
    );
  };

  const uploadedMb = ((videoFile.sizeMb || 0) * progress) / 100;
  const remainingSec = Math.max(0, Math.round(((100 - progress) / 100) * 60));

  const stepLabel =
    step === 1
      ? "Step 1 of 3"
      : step === 2
        ? format === "series"
          ? "Step 2 of 3 (Series)"
          : "Step 2 of 3"
        : "Step 3 of 3 · Preview";

  const progressWidth = step === 1 ? "34%" : step === 2 ? "68%" : "100%";

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      {/* Top Bar */}
      <View style={s.header}>
        <Pressable
          style={s.backBtn}
          onPress={() => (step > 1 ? setStep(step - 1) : router.back())}
        >
          <Ionicons name="arrow-back" size={22} color="#162420" />
        </Pressable>
        <View style={s.headerCenter}>
          <Text style={s.headerTitle}>
            {format === "series" && step >= 2
              ? "Upload Series"
              : "Upload Video"}
          </Text>
          <Text style={s.headerStep}>{stepLabel}</Text>
        </View>
        <View style={s.headerSpacer} />
      </View>

      {/* Progress Line */}
      <View style={s.progressTrack}>
        <View style={[s.progressFill, { width: progressWidth }]} />
      </View>

      <ScrollView
        contentContainerStyle={s.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={s.container}>
          {/* ==================== STEP 1 ==================== */}
          {step === 1 && (
            <>
              <Text style={s.sectionLabel}>Video Format</Text>
              <View style={s.formatRow}>
                {[
                  {
                    key: "single",
                    title: "Single Video",
                    sub: "Single standalone video clip",
                    icon: "play-circle-outline",
                  },
                  {
                    key: "series",
                    title: "Video Series",
                    sub: "Multi-episode series or playlist",
                    icon: "albums-outline",
                  },
                ].map((opt) => {
                  const active = format === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      style={[s.formatCard, active && s.formatCardActive]}
                      onPress={() => setFormat(opt.key)}
                    >
                      <View
                        style={[s.formatRadio, active && s.formatRadioActive]}
                      >
                        {active && (
                          <Ionicons name="checkmark" size={12} color="#FFF" />
                        )}
                      </View>
                      <Ionicons
                        name={opt.icon}
                        size={24}
                        color={active ? "#246B5A" : "#5B6A65"}
                      />
                      <Text style={s.formatTitle}>{opt.title}</Text>
                      <Text style={s.formatSub}>{opt.sub}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={s.sectionLabel}>
                {format === "series" ? "Series Details" : "Video Details"}
              </Text>

              <View>
                <Text style={s.fieldLabel}>
                  {format === "series" ? "Series Title" : "Video Title"}
                </Text>
                <TextInput
                  style={s.input}
                  placeholder={
                    format === "series"
                      ? "e.g. Resilience & Boundary Mastery"
                      : "e.g. Understanding & Healing Burnout"
                  }
                  placeholderTextColor="#94A3B8"
                  value={title}
                  onChangeText={setTitle}
                />
              </View>

              <View>
                <Text style={s.fieldLabel}>Description</Text>
                <TextInput
                  style={[s.input, s.textArea]}
                  multiline
                  placeholder="Describe what clients will learn..."
                  placeholderTextColor="#94A3B8"
                  value={description}
                  onChangeText={setDescription}
                />
              </View>

              <Text style={s.sectionLabel}>Pricing</Text>
              <View style={s.segmentRow}>
                <Pressable
                  style={[s.segmentBtn, !isPaid && s.segmentBtnActive]}
                  onPress={() => {
                    setIsPaid(false);
                    setPrice("");
                  }}
                >
                  <Ionicons
                    name={!isPaid ? "radio-button-on" : "radio-button-off"}
                    size={16}
                    color={!isPaid ? "#FFF" : "#5B6A65"}
                  />
                  <Text style={[s.segmentText, !isPaid && s.segmentTextActive]}>
                    Free Resource
                  </Text>
                </Pressable>

                <Pressable
                  style={[s.segmentBtn, isPaid && s.segmentBtnActive]}
                  onPress={() => setIsPaid(true)}
                >
                  <Ionicons
                    name={isPaid ? "checkmark-circle" : "ellipse-outline"}
                    size={16}
                    color={isPaid ? "#FFF" : "#5B6A65"}
                  />
                  <Text style={[s.segmentText, isPaid && s.segmentTextActive]}>
                    Paid Video
                  </Text>
                </Pressable>
              </View>

              {isPaid && (
                <View>
                  <Text style={s.fieldLabel}>Price (KES)</Text>
                  <View style={s.priceBox}>
                    <Text style={s.currencyTag}>KES</Text>
                    <TextInput
                      style={s.priceInput}
                      keyboardType="numeric"
                      placeholder="1,500"
                      placeholderTextColor="#94A3B8"
                      value={price}
                      onChangeText={(t) => setPrice(t.replace(/[^0-9]/g, ""))}
                    />
                  </View>
                  <Text style={s.helperText}>Earn 85% of each sale</Text>
                </View>
              )}

              <View>
                <Text style={s.sectionLabel}>Thumbnail (Optional)</Text>
                <Pressable
                  style={s.thumbDropBtn}
                  onPress={() => pickImage(setThumbnail)}
                >
                  <Ionicons name="image-outline" size={18} color="#246B5A" />
                  <Text style={s.thumbDropText}>
                    Upload Custom Thumbnail (Optional)
                  </Text>
                </Pressable>
                <Text style={s.helperText}>
                  Recommended size 16:9 · PNG or JPG. Tap to select image.
                </Text>

                {thumbnail?.uri && (
                  <View style={s.thumbPreviewRow}>
                    <Image
                      source={{ uri: thumbnail.uri }}
                      style={s.thumbPreviewImg}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={s.fieldLabel} numberOfLines={1}>
                        {thumbnail.name}
                      </Text>
                      <Pressable
                        style={s.changeImgBtn}
                        onPress={() => pickImage(setThumbnail)}
                      >
                        <Text style={s.changeImgText}>Change image</Text>
                      </Pressable>
                    </View>
                  </View>
                )}
              </View>
            </>
          )}

          {/* ==================== STEP 2A: SINGLE VIDEO ==================== */}
          {step === 2 && format === "single" && (
            <>
              <Text style={s.sectionLabel}>Upload Video File</Text>

              <View style={s.uploadCard}>
                <View style={s.ringOuter}>
                  <Text style={s.ringPercent}>{progress}%</Text>
                </View>
                <Text style={s.uploadTitle}>
                  {uploading ? "Uploading" : "Upload complete"}
                </Text>
                <Text style={s.uploadFile}>&apos;{videoFile.name}&apos;</Text>
                <Text style={s.uploadMeta}>
                  {uploadedMb.toFixed(1)} MB of {videoFile.sizeMb} MB · ~
                  {remainingSec}s remaining
                </Text>
                <Pressable
                  onPress={() => {
                    setUploading(false);
                    pickVideoFile((asset) => {
                      setVideoFile(asset);
                      setProgress(0);
                      setUploading(true);
                    });
                  }}
                >
                  <Text style={s.cancelLink}>
                    {uploading ? "Cancel / Replace file" : "Replace video file"}
                  </Text>
                </Pressable>
              </View>

              <View style={s.thumbPreviewRow}>
                {thumbnail?.uri ? (
                  <Image
                    source={{ uri: thumbnail.uri }}
                    style={s.thumbPreviewImg}
                  />
                ) : (
                  <View
                    style={[
                      s.thumbPreviewImg,
                      { alignItems: "center", justifyContent: "center" },
                    ]}
                  >
                    <Ionicons name="image-outline" size={20} color="#5B6A65" />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={s.summaryLine} numberOfLines={1}>
                    <Text style={s.summaryBold}>Selected Thumbnail: </Text>
                    {thumbnail?.name || "Optional (none selected)"}
                  </Text>
                </View>
                <Pressable onPress={() => pickImage(setThumbnail)}>
                  <Ionicons name="pencil" size={18} color="#246B5A" />
                </Pressable>
              </View>

              <View style={s.summaryCard}>
                <Text style={s.summaryLine}>
                  <Text style={s.summaryBold}>Title: </Text>
                  {title || "Untitled Video"}
                </Text>
                <Text style={s.summaryLine}>
                  <Text style={s.summaryBold}>Format: </Text>Single Video
                </Text>
                <Text style={s.summaryLine}>
                  <Text style={s.summaryBold}>Price: </Text>
                  {isPaid
                    ? `KES ${Number(price || 0).toLocaleString()}`
                    : "Free"}
                </Text>
              </View>

              <View>
                <Text style={s.fieldLabel}>Who can watch this?</Text>
                <View style={s.audienceRow}>
                  {[
                    { key: "public", label: "Public (All Clients)" },
                    { key: "clients", label: "Registered Clients" },
                  ].map((item) => {
                    const active = audience === item.key;
                    return (
                      <Pressable
                        key={item.key}
                        style={[s.audienceChip, active && s.audienceChipActive]}
                        onPress={() => setAudience(item.key)}
                      >
                        <Text
                          style={[
                            s.audienceText,
                            active && s.audienceTextActive,
                          ]}
                        >
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </>
          )}

          {/* ==================== STEP 2B: SERIES SETUP ==================== */}
          {step === 2 && format === "series" && (
            <>
              <View style={s.formatBanner}>
                <Text style={s.formatBannerText}>
                  Format: Video Series · Multi-Episode Playlist
                </Text>
              </View>

              <Text style={s.sectionLabel}>Series Information</Text>
              <View>
                <Text style={s.fieldLabel}>Series Title</Text>
                <TextInput
                  style={s.input}
                  value={title}
                  onChangeText={setTitle}
                  placeholder="Series Title"
                />
              </View>

              <View>
                <Text style={s.fieldLabel}>Number of Episodes</Text>
                <View style={s.counterRow}>
                  <Pressable
                    style={s.counterBtn}
                    onPress={() => setEpisodeCount(episodes.length - 1)}
                  >
                    <Ionicons name="remove" size={18} color="#162420" />
                  </Pressable>
                  <View style={s.counterValueBox}>
                    <Text style={s.counterValue}>{episodes.length}</Text>
                  </View>
                  <Pressable
                    style={s.counterBtn}
                    onPress={() => setEpisodeCount(episodes.length + 1)}
                  >
                    <Ionicons name="add" size={18} color="#162420" />
                  </Pressable>
                </View>
              </View>

              <Text style={s.sectionLabel}>Episodes Setup</Text>

              {episodes.map((ep, idx) => (
                <View key={ep.id} style={s.episodeCard}>
                  <Pressable
                    style={s.episodeHeader}
                    onPress={() =>
                      updateEpisode(ep.id, { expanded: !ep.expanded })
                    }
                  >
                    <Text style={s.episodeTitleText} numberOfLines={1}>
                      Episode {idx + 1}
                      {ep.title ? ` · ${ep.title}` : " · Title & Description"}
                    </Text>
                    <View style={s.episodeActions}>
                      {episodes.length > 1 && (
                        <Pressable onPress={() => removeEpisode(ep.id)}>
                          <Ionicons
                            name="trash-outline"
                            size={17}
                            color="#B91C1C"
                          />
                        </Pressable>
                      )}
                      <Ionicons
                        name={ep.expanded ? "chevron-up" : "chevron-down"}
                        size={18}
                        color="#5B6A65"
                      />
                    </View>
                  </Pressable>

                  {ep.expanded && (
                    <>
                      <View>
                        <Text style={s.fieldLabel}>Episode Title</Text>
                        <TextInput
                          style={s.input}
                          placeholder={`Episode ${idx + 1} title`}
                          placeholderTextColor="#94A3B8"
                          value={ep.title}
                          onChangeText={(t) =>
                            updateEpisode(ep.id, { title: t })
                          }
                        />
                      </View>

                      <View>
                        <Text style={s.fieldLabel}>Episode Description</Text>
                        <TextInput
                          style={[s.input, s.textArea]}
                          multiline
                          placeholder="What this episode covers..."
                          placeholderTextColor="#94A3B8"
                          value={ep.description}
                          onChangeText={(t) =>
                            updateEpisode(ep.id, { description: t })
                          }
                        />
                      </View>

                      <Pressable
                        style={s.thumbDropBtn}
                        onPress={() =>
                          pickImage((img) =>
                            updateEpisode(ep.id, { thumbnail: img }),
                          )
                        }
                      >
                        <Ionicons
                          name="image-outline"
                          size={17}
                          color="#246B5A"
                        />
                        <Text style={s.thumbDropText} numberOfLines={1}>
                          {ep.thumbnail?.name
                            ? `Thumbnail: ${ep.thumbnail.name}`
                            : "Episode Thumbnail (Optional)"}
                        </Text>
                      </Pressable>

                      <Pressable
                        style={s.filePickBtn}
                        onPress={() =>
                          pickVideoFile((file) =>
                            updateEpisode(ep.id, { videoFile: file }),
                          )
                        }
                      >
                        <Ionicons
                          name="videocam-outline"
                          size={17}
                          color="#162420"
                        />
                        <Text style={s.filePickText} numberOfLines={1}>
                          {ep.videoFile?.name
                            ? `Video: ${ep.videoFile.name}`
                            : "Upload Video File (.mp4)"}
                        </Text>
                      </Pressable>
                    </>
                  )}
                </View>
              ))}

              <Pressable
                style={s.addEpisodeBtn}
                onPress={() => setEpisodeCount(episodes.length + 1)}
              >
                <Text style={s.addEpisodeText}>+ Add Another Episode</Text>
              </Pressable>
            </>
          )}

          {/* ==================== STEP 3: PREVIEW ==================== */}
          {step === 3 && (
            <View style={s.summaryCard}>
              <Text style={s.sectionLabel}>Review & Publish</Text>
              <Text style={s.summaryLine}>
                <Text style={s.summaryBold}>Format: </Text>
                {format === "series"
                  ? `Video Series (${episodes.length} episodes)`
                  : "Single Video"}
              </Text>
              <Text style={s.summaryLine}>
                <Text style={s.summaryBold}>Title: </Text>
                {title}
              </Text>
              <Text style={s.summaryLine}>
                <Text style={s.summaryBold}>Pricing: </Text>
                {isPaid
                  ? `Paid · KES ${Number(price || 0).toLocaleString()}`
                  : "Free Resource"}
              </Text>
              {format === "series" &&
                episodes.map((ep, i) => (
                  <Text key={ep.id} style={s.summaryLine}>
                    • Ep {i + 1}: {ep.title || "Untitled"} —{" "}
                    {ep.videoFile?.name || "No video selected"}
                    {ep.thumbnail?.name ? ` (${ep.thumbnail.name})` : ""}
                  </Text>
                ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Bottom Sticky Actions */}
      <View style={s.footer}>
        {step === 1 && (
          <Pressable style={s.primaryBtn} onPress={handleStep1Next}>
            <Text style={s.primaryBtnText}>
              {format === "series"
                ? "Save Series & Setup Episodes →"
                : "Upload Video File →"}
            </Text>
          </Pressable>
        )}

        {step === 2 && format === "single" && (
          <>
            <Pressable
              style={[s.primaryBtn, uploading && s.primaryBtnDisabled]}
              disabled={uploading}
              onPress={handlePublish}
            >
              <Text style={s.primaryBtnText}>Publish Video</Text>
            </Pressable>
            <Pressable onPress={() => setStep(3)}>
              <Text style={s.secondaryLink}>Continue to Preview →</Text>
            </Pressable>
          </>
        )}

        {step === 2 && format === "series" && (
          <Pressable style={s.primaryBtn} onPress={handleSaveSeries}>
            <Text style={s.primaryBtnText}>Save Series & Continue →</Text>
          </Pressable>
        )}

        {step === 3 && (
          <Pressable style={s.primaryBtn} onPress={handlePublish}>
            <Text style={s.primaryBtnText}>Publish Now</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}
