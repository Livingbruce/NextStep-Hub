import { Ionicons } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import {
  Image,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getNavClearance } from "../../../../../components/client/FloatingNav";
import { useGlobalAudioPlayer } from "../../../../../context/resources/AudioPlayerContext";
import { ASSETS } from "../../../../../data/client/resources/resources";
import { PLAYER_PALETTE } from "../../../../../styles/(client)/resources/audioPlayer";

export default function MiniAudioBar({ hasFloatingNav = true }) {
  const router = useRouter();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { track, isPlaying, positionSec, durationSec, togglePlay, dismiss } =
    useGlobalAudioPlayer();

  if (!track?.audioUrl) return null;
  if (pathname?.endsWith("/resources/audio/player")) return null;

  const bottomOffset = hasFloatingNav
    ? getNavClearance(width, insets.bottom, true) + 8
    : Math.max(insets.bottom, 12) + 8;

  const progress =
    durationSec > 0 ? Math.max(0, Math.min(1, positionSec / durationSec)) : 0;

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: 12,
        right: 12,
        bottom: bottomOffset,
        zIndex: 50,
      }}
    >
      <TouchableOpacity
        activeOpacity={0.92}
        onPress={() =>
          router.push({
            pathname: "/(client)/resources/audio/player",
            params: {
              id: track.id,
              title: track.title,
              subtitle: track.subtitle,
              audioUrl: track.audioUrl,
              durationLabel: track.durationLabel,
              durationSec: String(Math.round(durationSec)),
            },
          })
        }
        style={{
          backgroundColor: PLAYER_PALETTE.surface,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: PLAYER_PALETTE.border,
          overflow: "hidden",
          shadowColor: "#10221D",
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.16,
          shadowRadius: 12,
          elevation: 8,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingHorizontal: 10,
            paddingVertical: 8,
            gap: 10,
          }}
        >
          <Image
            source={track.artwork || ASSETS.growth}
            style={{
              width: 42,
              height: 42,
              borderRadius: 10,
              backgroundColor: PLAYER_PALETTE.tealSoft,
            }}
            resizeMode="cover"
          />

          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              numberOfLines={1}
              style={{
                fontSize: 13.5,
                fontWeight: "700",
                color: PLAYER_PALETTE.ink,
              }}
            >
              {track.title}
            </Text>
            <Text
              numberOfLines={1}
              style={{
                fontSize: 11.5,
                color: PLAYER_PALETTE.muted,
              }}
            >
              {track.subtitle || "Audio Guide"}
            </Text>
          </View>

          <TouchableOpacity
            onPress={togglePlay}
            hitSlop={8}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: PLAYER_PALETTE.teal,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons
              name={isPlaying ? "pause" : "play"}
              size={18}
              color={PLAYER_PALETTE.white}
              style={!isPlaying ? { marginLeft: 2 } : undefined}
            />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={dismiss}
            hitSlop={8}
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="close" size={20} color={PLAYER_PALETTE.muted} />
          </TouchableOpacity>
        </View>

        <View
          style={{
            height: 2.5,
            backgroundColor: PLAYER_PALETTE.waveIdle,
            width: "100%",
          }}
        >
          <View
            style={{
              height: "100%",
              width: `${progress * 100}%`,
              backgroundColor: PLAYER_PALETTE.teal,
            }}
          />
        </View>
      </TouchableOpacity>
    </View>
  );
}
