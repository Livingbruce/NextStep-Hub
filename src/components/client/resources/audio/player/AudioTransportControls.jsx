import { Ionicons } from "@expo/vector-icons";
import { TouchableOpacity, View } from "react-native";
import {
  PLAYER_PALETTE,
  audioPlayerStyles as styles,
} from "../../../../../styles/(client)/resources/audioPlayer";

export default function AudioTransportControls({
  isPlaying,
  shuffle,
  repeat,
  onToggleShuffle,
  onPrev,
  onTogglePlay,
  onNext,
  onToggleRepeat,
}) {
  return (
    <View style={styles.transportRow}>
      <TouchableOpacity
        style={styles.transportSideBtn}
        onPress={onToggleShuffle}
        activeOpacity={0.75}
      >
        <Ionicons
          name="shuffle"
          size={23}
          color={shuffle ? PLAYER_PALETTE.teal : PLAYER_PALETTE.muted}
        />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.transportSideBtn}
        onPress={onPrev}
        activeOpacity={0.75}
      >
        <Ionicons name="play-skip-back" size={26} color={PLAYER_PALETTE.ink} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.playPauseBtn}
        onPress={onTogglePlay}
        activeOpacity={0.88}
      >
        <Ionicons
          name={isPlaying ? "pause" : "play"}
          size={32}
          color={PLAYER_PALETTE.white}
          style={!isPlaying ? { marginLeft: 3 } : undefined}
        />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.transportSideBtn}
        onPress={onNext}
        activeOpacity={0.75}
      >
        <Ionicons
          name="play-skip-forward"
          size={26}
          color={PLAYER_PALETTE.ink}
        />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.transportSideBtn}
        onPress={onToggleRepeat}
        activeOpacity={0.75}
      >
        <Ionicons
          name="repeat"
          size={23}
          color={repeat ? PLAYER_PALETTE.teal : PLAYER_PALETTE.muted}
        />
      </TouchableOpacity>
    </View>
  );
}
