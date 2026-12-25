import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import {
  VIDEO_PALETTE,
  videoStyles as styles,
} from "../../../../styles/(client)/resources/video";

export default function VideoAboutCard({ title, paragraph1, paragraph2 }) {
  return (
    <View style={styles.aboutCard}>
      <View style={styles.aboutHeader}>
        <Ionicons name="layers" size={18} color={VIDEO_PALETTE.green} />
        <Text style={styles.aboutTitle}>{title || "About This Resource"}</Text>
      </View>
      <Text style={styles.aboutBody}>{paragraph1}</Text>
      <Text style={styles.aboutBody}>{paragraph2}</Text>
    </View>
  );
}
