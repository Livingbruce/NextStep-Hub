import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import {
  VIDEO_PALETTE,
  videoStyles as styles,
} from "../../../../styles/(client)/resources/video";

export default function VideoPerksCard() {
  return (
    <View style={styles.perksCard}>
      <View style={styles.perksHeader}>
        <Ionicons name="star" size={16} color={VIDEO_PALETTE.gold} />
        <Text style={styles.perksTitle}>What You&apos;ll Get</Text>
      </View>

      <View style={styles.perksGrid}>
        <View style={styles.perkItem}>
          <Ionicons name="play" size={17} color={VIDEO_PALETTE.green} />
          <Text style={styles.perkLabel}>5 High-Quality{"\n"}Videos</Text>
        </View>
        <View style={styles.perkDivider} />
        <View style={styles.perkItem}>
          <Ionicons
            name="infinite-outline"
            size={18}
            color={VIDEO_PALETTE.green}
          />
          <Text style={styles.perkLabel}>Lifetime{"\n"}Access</Text>
        </View>
        <View style={styles.perkDivider} />
        <View style={styles.perkItem}>
          <Ionicons
            name="phone-portrait-outline"
            size={18}
            color={VIDEO_PALETTE.green}
          />
          <Text style={styles.perkLabel}>Watch on Any{"\n"}Device</Text>
        </View>
        <View style={styles.perkDivider} />
        <View style={styles.perkItem}>
          <Ionicons
            name="shield-checkmark"
            size={17}
            color={VIDEO_PALETTE.green}
          />
          <Text style={styles.perkLabel}>Secure &amp;{"\n"}Trusted</Text>
        </View>
      </View>
    </View>
  );
}
