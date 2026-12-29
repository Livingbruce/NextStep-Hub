import { Ionicons } from "@expo/vector-icons";
import { Text, useWindowDimensions, View } from "react-native";
import {
  programsStyles as cp,
  PROGRAM_TOKENS as T,
} from "../../../styles/(counselor)/programs";
import PressableScale from "../../client/appointments/PressableScale";

const QUICK_TILES = [
  { key: "video", label: "Video", icon: "videocam" },
  { key: "audio", label: "Audio", icon: "headset" },
  { key: "books", label: "Books", icon: "book" },
  { key: "events", label: "Events", icon: "calendar" },
];

export default function QuickTilesRow({
  activeKey,
  onSelect,
  onOpenEvents,
  onOpenVideo,
  onOpenAudio,
  onOpenBooks,
}) {
  const { width } = useWindowDimensions();
  const isLarge = width >= 900;

  const handlePress = (key) => {
    if (key === "events") {
      onOpenEvents?.();
      return;
    }
    if (key === "video") {
      onOpenVideo?.();
      return;
    }
    if (key === "audio") {
      onOpenAudio?.();
      return;
    }
    if (key === "books") {
      onOpenBooks?.();
      return;
    }
    onSelect?.(activeKey === key ? null : key);
  };

  return (
    <View style={[cp.quickRow, isLarge && { maxWidth: 880 }]}>
      {QUICK_TILES.map((item) => {
        const active =
          !["events", "video"].includes(item.key) && activeKey === item.key;
        return (
          <PressableScale
            key={item.key}
            haptic
            containerStyle={{ flex: 1, minWidth: 0 }}
            style={[cp.quickTile, active && cp.quickTileActive]}
            onPress={() => handlePress(item.key)}
          >
            <Ionicons
              name={item.icon}
              size={20}
              color={active ? T.accentDeep : T.accent}
            />
            <Text
              style={[cp.quickTileText, active && cp.quickTileTextActive]}
              numberOfLines={1}
            >
              {item.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}
