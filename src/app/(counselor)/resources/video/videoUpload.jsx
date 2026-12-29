import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Step1GlobalInfo from "../../../../components/counselor/programs/video/Step1GlobalInfo";
import Step2SeriesEpisodes from "../../../../components/counselor/programs/video/Step2SeriesEpisodes";
import Step2SingleUpload from "../../../../components/counselor/programs/video/Step2SingleUpload";
import Step3Preview from "../../../../components/counselor/programs/video/Step3Preview";
import { publishVideoToSupabase } from "../../../../services/videoUploadService";
import { videoUploadStyles as s } from "../../../../styles/(counselor)/video/videoUpload";

const makeEpisode = (index) => ({
  id: `ep-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
  title: "",
  description: "",
  thumbnail: null,
  videoFile: null,
  expanded: index === 0,
});

export default function CounselorVideoUploadScreen() {
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [format, setFormat] = useState("single");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPaid, setIsPaid] = useState(false);
  const [price, setPrice] = useState("");
  const [thumbnail, setThumbnail] = useState(null);

  const [videoFile, setVideoFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [audience, setAudience] = useState("public");

  const [episodes, setEpisodes] = useState([
    makeEpisode(0),
    makeEpisode(1),
    makeEpisode(2),
    makeEpisode(3),
  ]);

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
      if (!videoFile) {
        setUploading(false);
        setProgress(0);
      } else {
        setUploading(progress < 100);
      }
    }
    setStep(2);
  };

  const handleSaveSeries = () => {
    if (episodes.some((ep) => !ep.title.trim())) {
      Alert.alert("Episode title required", "Every episode needs a title.");
      return;
    }
    setStep(3);
  };

  const handlePublish = async () => {
    if (publishing) return;

    if (format === "single" && !videoFile?.uri) {
      Alert.alert(
        "No video selected",
        "Please upload a video file from your device first.",
      );
      return;
    }

    if (format === "series") {
      Alert.alert(
        "Series upload next",
        "Series publishing to video_episodes can be wired next; single-video upload is active.",
      );
      return;
    }

    try {
      setPublishing(true);
      setUploading(true);
      setProgress(0);

      const saved = await publishVideoToSupabase({
        format,
        title,
        description,
        isPaid,
        price,
        audience,
        thumbnail,
        videoFile,
        onProgress: (pct) => setProgress(pct),
      });

      setUploading(false);
      Alert.alert(
        "Published",
        `"${saved.title}" uploaded and saved to Supabase.`,
        [{ text: "OK", onPress: () => router.back() }],
      );
    } catch (err) {
      setUploading(false);
      Alert.alert("Upload failed", err?.message || "Could not upload video.");
    } finally {
      setPublishing(false);
    }
  };

  const stepLabel =
    step === 1
      ? "Step 1 of 3"
      : step === 2
        ? format === "series"
          ? "Step 2 of 3 (Series)"
          : "Step 2 of 3"
        : "Step 3 of 3 · Preview";

  const progressWidth = step === 1 ? "34%" : step === 2 ? "68%" : "100%";
  const isPublishDisabled =
    publishing || (format === "single" && !videoFile?.uri);

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      <View style={s.header}>
        <Pressable
          style={s.backBtn}
          disabled={publishing}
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

      <View style={s.progressTrack}>
        <View style={[s.progressFill, { width: progressWidth }]} />
      </View>

      <ScrollView
        contentContainerStyle={s.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={s.container}>
          {step === 1 && (
            <Step1GlobalInfo
              format={format}
              setFormat={setFormat}
              title={title}
              setTitle={setTitle}
              description={description}
              setDescription={setDescription}
              isPaid={isPaid}
              setIsPaid={setIsPaid}
              price={price}
              setPrice={setPrice}
              thumbnail={thumbnail}
              setThumbnail={setThumbnail}
            />
          )}

          {step === 2 && format === "single" && (
            <Step2SingleUpload
              title={title}
              isPaid={isPaid}
              price={price}
              thumbnail={thumbnail}
              setThumbnail={setThumbnail}
              videoFile={videoFile}
              setVideoFile={setVideoFile}
              progress={progress}
              setProgress={setProgress}
              uploading={uploading}
              setUploading={setUploading}
              audience={audience}
              setAudience={setAudience}
            />
          )}

          {step === 2 && format === "series" && (
            <Step2SeriesEpisodes
              title={title}
              setTitle={setTitle}
              episodes={episodes}
              setEpisodeCount={setEpisodeCount}
              updateEpisode={updateEpisode}
              removeEpisode={removeEpisode}
            />
          )}

          {step === 3 && (
            <Step3Preview
              format={format}
              title={title}
              isPaid={isPaid}
              price={price}
              episodes={episodes}
              videoFile={videoFile}
            />
          )}
        </View>
      </ScrollView>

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
              style={[s.primaryBtn, isPublishDisabled && s.primaryBtnDisabled]}
              disabled={isPublishDisabled}
              onPress={handlePublish}
            >
              <Text style={s.primaryBtnText}>
                {publishing ? `Uploading (${progress}%)...` : "Publish Video"}
              </Text>
            </Pressable>
            <Pressable disabled={publishing} onPress={() => setStep(3)}>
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
          <Pressable
            style={[s.primaryBtn, isPublishDisabled && s.primaryBtnDisabled]}
            disabled={isPublishDisabled}
            onPress={handlePublish}
          >
            <Text style={s.primaryBtnText}>
              {publishing ? `Uploading (${progress}%)...` : "Publish Now"}
            </Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}
