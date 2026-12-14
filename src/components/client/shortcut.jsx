import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";

const PALETTE = {
  cardBg: "#FBFAF8",
  support: "#202A40",
  accent: "#2E806D",
  accentSoft: "#E5F2EE",
  border: "#E6E2DA",
};

const DEFAULT_SHORTCUTS = [
  {
    id: "book-session",
    label: "Book\nSession",
    icon: "calendar",
    actionKey: "book_session",
    route: "/(client)/appointment",
  },
  {
    id: "join-call",
    label: "Join\nCall",
    icon: "videocam",
    actionKey: "join_call",
  },
  {
    id: "browse-programs",
    label: "Browse\nPrograms",
    icon: "play-circle",
    actionKey: "browse_programs",
    route: "/(client)/programs",
  },
  {
    id: "get-help",
    label: "Get\nHelp",
    icon: "headset",
    actionKey: "get_help",
    route: "/(client)/home/help",
  },
];

export default function Shortcut({
  items = DEFAULT_SHORTCUTS,
  onSelect = null,
  onOpenJoinCall = null,
}) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isCompact = width < 375;

  const handlePress = (item) => {
    if (typeof onSelect === "function") {
      onSelect(item);
      return;
    }

    if (item.actionKey === "join_call") {
      if (typeof onOpenJoinCall === "function") {
        onOpenJoinCall(item);
      }
      return;
    }

    if (item.route) {
      router.push(item.route);
    }
  };

  return (
    <View style={[styles.row, isCompact && styles.rowCompact]}>
      {items.map((item) => (
        <TouchableOpacity
          key={item.id}
          style={[styles.tile, isCompact && styles.tileCompact]}
          onPress={() => handlePress(item)}
          activeOpacity={0.82}
          accessibilityRole="button"
          accessibilityLabel={item.label.replace("\n", " ")}
        >
          <View style={styles.iconCircle}>
            <Ionicons name={item.icon} size={20} color={PALETTE.accent} />
          </View>

          <Text
            style={[styles.label, isCompact && styles.labelCompact]}
            numberOfLines={2}
          >
            {item.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    width: "100%",
    gap: 10,
  },
  rowCompact: {
    gap: 7,
  },
  tile: {
    flex: 1,
    minWidth: 0,
    backgroundColor: PALETTE.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: PALETTE.support,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  tileCompact: {
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 14,
    gap: 6,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: PALETTE.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 12,
    lineHeight: 15.5,
    fontWeight: "700",
    color: PALETTE.support,
    textAlign: "center",
  },
  labelCompact: {
    fontSize: 11,
    lineHeight: 14,
  },
});
