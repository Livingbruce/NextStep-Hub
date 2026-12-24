import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";
import {
  RESOURCES_PALETTE,
  resourcesStyles as styles,
} from "../../../styles/(client)/programs";

export default function SectionHeader({ icon, title, subtitle, onViewAll }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionHeaderLeft}>
        <View style={styles.sectionBadgeIcon}>
          <Ionicons name={icon} size={18} color={RESOURCES_PALETTE.green} />
        </View>
        <View>
          <Text style={styles.sectionTitle}>{title}</Text>
          <Text style={styles.sectionSubtitle}>{subtitle}</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.viewAllBtn} onPress={onViewAll}>
        <Text style={styles.viewAllText}>View All</Text>
        <Ionicons
          name="arrow-forward"
          size={14}
          color={RESOURCES_PALETTE.green}
        />
      </TouchableOpacity>
    </View>
  );
}
