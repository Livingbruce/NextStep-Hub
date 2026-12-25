import { useMemo, useState } from "react";
import { Text, TouchableWithoutFeedback, View } from "react-native";
import {
  PLAYER_PALETTE,
  audioPlayerStyles as styles,
} from "../../../../../styles/(client)/resources/audioPlayer";

const BAR_COUNT = 54;

function formatTime(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export default function AudioWaveformScrubber({
  positionSec = 134,
  durationSec = 434,
  onSeek,
}) {
  const [trackWidth, setTrackWidth] = useState(1);

  const bars = useMemo(
    () =>
      Array.from({ length: BAR_COUNT }, (_, i) => {
        const envelope = Math.sin((i / (BAR_COUNT - 1)) * Math.PI);
        const wave =
          0.45 + 0.35 * Math.sin(i * 0.72) + 0.2 * Math.cos(i * 1.45);
        return Math.max(0.18, Math.min(1, envelope * wave + 0.14));
      }),
    [],
  );

  const progress =
    durationSec > 0 ? Math.max(0, Math.min(1, positionSec / durationSec)) : 0;
  const activeBarCutoff = Math.floor(progress * BAR_COUNT);
  const remainingSec = Math.max(0, durationSec - positionSec);

  const handlePress = (e) => {
    if (!onSeek || trackWidth <= 0) return;
    const ratio = Math.max(
      0,
      Math.min(1, e.nativeEvent.locationX / trackWidth),
    );
    onSeek(Math.round(ratio * durationSec));
  };

  return (
    <View style={styles.waveformBlock}>
      <TouchableWithoutFeedback onPress={handlePress}>
        <View
          style={styles.waveformTrack}
          onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width || 1)}
        >
          {bars.map((heightRatio, index) => (
            <View
              key={index}
              style={[
                styles.waveBar,
                {
                  height: Math.round(heightRatio * 62) + 8,
                  backgroundColor:
                    index <= activeBarCutoff
                      ? PLAYER_PALETTE.waveActive
                      : PLAYER_PALETTE.waveIdle,
                },
              ]}
            />
          ))}
          <View
            style={[styles.playheadLine, { left: progress * trackWidth }]}
          />
        </View>
      </TouchableWithoutFeedback>

      <TouchableWithoutFeedback onPress={handlePress}>
        <View style={styles.scrubberRow}>
          <View style={styles.scrubberRail}>
            <View
              style={[styles.scrubberFill, { width: `${progress * 100}%` }]}
            />
          </View>
          <View
            style={[styles.scrubberThumb, { left: progress * trackWidth }]}
          />
        </View>
      </TouchableWithoutFeedback>

      <View style={styles.timeRow}>
        <Text style={styles.timeText}>{formatTime(positionSec)}</Text>
        <Text style={styles.timeText}>-{formatTime(remainingSec)}</Text>
      </View>
    </View>
  );
}
