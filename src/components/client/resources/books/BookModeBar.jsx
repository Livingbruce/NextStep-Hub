import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";
import {
  BOOK_PALETTE,
  bookStyles as styles,
} from "../../../../styles/(client)/resources/books";

const MODES = [
  { key: "read", label: "Read", icon: "book", size: 17 },
  { key: "watch", label: "Watch", icon: "play-outline", size: 18 },
  { key: "listen", label: "Listen", icon: "musical-notes-outline", size: 17 },
];

export default function BookModeBar({ activeMode, onSelectMode }) {
  return (
    <View style={styles.modeBar}>
      {MODES.map((mode) => {
        const active = activeMode === mode.key;
        return (
          <TouchableOpacity
            key={mode.key}
            style={[styles.modeTab, active && styles.modeTabActive]}
            onPress={() => onSelectMode(mode.key)}
            activeOpacity={0.85}
          >
            <Ionicons
              name={mode.icon}
              size={mode.size}
              color={active ? BOOK_PALETTE.white : BOOK_PALETTE.ink}
            />
            <Text
              style={[styles.modeTabText, active && styles.modeTabTextActive]}
            >
              {mode.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
