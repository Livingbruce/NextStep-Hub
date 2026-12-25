import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import {
  AUDIO_PALETTE,
  audioStyles as styles,
} from "../../../../styles/(client)/resources/audio";

export default function AudioAboutCard({ title, body }) {
  return (
    <View style={styles.aboutCard}>
      <View style={styles.aboutHeader}>
        <Ionicons
          name="information-circle"
          size={19}
          color={AUDIO_PALETTE.ink}
        />
        <Text style={styles.aboutTitle}>{title || "About This Audio"}</Text>
      </View>
      <Text style={styles.aboutBody}>{body}</Text>
    </View>
  );
}
