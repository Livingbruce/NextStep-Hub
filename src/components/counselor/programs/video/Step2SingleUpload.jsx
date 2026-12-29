import { Ionicons } from "@expo/vector-icons";
import { Image, Pressable, Text, View } from "react-native";
import { videoUploadStyles as s } from "../../../../styles/(counselor)/video/videoUpload";
import { pickThumbnailImage, pickVideoDocument } from "./mediaPickers";

export default function Step2SingleUpload({
  title,
  isPaid,
  price,
  thumbnail,
  setThumbnail,
  videoFile,
  setVideoFile,
  progress,
  setProgress,
  uploading,
  setUploading,
  audience,
  setAudience,
}) {
  const uploadedMb = ((videoFile.sizeMb || 0) * progress) / 100;
  const remainingSec = Math.max(0, Math.round(((100 - progress) / 100) * 60));

  return (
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
          {uploadedMb.toFixed(1)} MB of {videoFile.sizeMb} MB · ~{remainingSec}s
          remaining
        </Text>
        <Pressable
          onPress={() => {
            setUploading(false);
            pickVideoDocument((asset) => {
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
          <Image source={{ uri: thumbnail.uri }} style={s.thumbPreviewImg} />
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
        <Pressable onPress={() => pickThumbnailImage(setThumbnail)}>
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
          {isPaid ? `KES ${Number(price || 0).toLocaleString()}` : "Free"}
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
                <Text style={[s.audienceText, active && s.audienceTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </>
  );
}
