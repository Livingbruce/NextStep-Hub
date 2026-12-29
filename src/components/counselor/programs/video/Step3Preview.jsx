import { Text, View } from "react-native";
import { videoUploadStyles as s } from "../../../../styles/(counselor)/video/videoUpload";

export default function Step3Preview({
  format,
  title,
  isPaid,
  price,
  episodes,
}) {
  return (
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
  );
}
