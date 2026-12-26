import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { ASSETS } from "../../data/client/resources/resources";

const AudioPlayerContext = createContext(null);

// Expo Audio exposes loop as a mutable player property.
// Keep this external API synchronization outside the component.
function syncPlayerLoop(player, repeat) {
  player.loop = Boolean(repeat);
}

export function AudioPlayerProvider({ children }) {
  const [track, setTrack] = useState(null);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [seekPreviewSec, setSeekPreviewSec] = useState(null);

  const player = useAudioPlayer(
    track?.audioUrl ? { uri: track.audioUrl } : null,
    {
      updateInterval: 250,
    },
  );

  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    syncPlayerLoop(player, repeat);
  }, [player, repeat]);

  const playTrack = useCallback(
    (nextTrack, { autoPlay = true } = {}) => {
      if (!nextTrack?.audioUrl) return;

      setSeekPreviewSec(null);

      setTrack((prev) => {
        const isSameUrl = prev?.audioUrl === nextTrack.audioUrl;

        if (!isSameUrl) {
          player.replace({ uri: nextTrack.audioUrl });
        }

        return {
          artwork: ASSETS.growth,
          durationSec: 434,
          ...nextTrack,
        };
      });

      if (autoPlay) {
        player.play();
      }
    },
    [player],
  );

  const togglePlay = useCallback(() => {
    if (!track?.audioUrl) return;

    if (status.playing) {
      player.pause();
    } else {
      if (status.didJustFinish) {
        player.seekTo(0);
      }

      player.play();
    }
  }, [track?.audioUrl, status.playing, status.didJustFinish, player]);

  const durationSec = useMemo(() => {
    if (typeof status.duration === "number" && status.duration > 0) {
      return status.duration;
    }

    return track?.durationSec || 434;
  }, [status.duration, track?.durationSec]);

  const positionSec =
    seekPreviewSec !== null
      ? seekPreviewSec
      : typeof status.currentTime === "number"
        ? status.currentTime
        : 0;

  const seekTo = useCallback(
    (sec) => {
      const clamped = Math.max(0, Math.min(durationSec, sec));

      setSeekPreviewSec(clamped);
      player.seekTo(clamped);

      setTimeout(() => setSeekPreviewSec(null), 150);
    },
    [durationSec, player],
  );

  const skipBy = useCallback(
    (deltaSec) => {
      seekTo(positionSec + deltaSec);
    },
    [positionSec, seekTo],
  );

  const dismiss = useCallback(() => {
    try {
      player.pause();
    } catch {}

    setTrack(null);
    setSeekPreviewSec(null);
  }, [player]);

  const value = useMemo(
    () => ({
      track,
      isPlaying: Boolean(status.playing),
      isBuffering: Boolean(status.isBuffering),
      positionSec,
      durationSec,
      shuffle,
      repeat,
      setShuffle,
      setRepeat,
      playTrack,
      togglePlay,
      seekTo,
      skipBy,
      dismiss,
    }),
    [
      track,
      status.playing,
      status.isBuffering,
      positionSec,
      durationSec,
      shuffle,
      repeat,
      playTrack,
      togglePlay,
      seekTo,
      skipBy,
      dismiss,
    ],
  );

  return (
    <AudioPlayerContext.Provider value={value}>
      {children}
    </AudioPlayerContext.Provider>
  );
}

export function useGlobalAudioPlayer() {
  const ctx = useContext(AudioPlayerContext);

  if (!ctx) {
    throw new Error(
      "useGlobalAudioPlayer must be used inside AudioPlayerProvider",
    );
  }

  return ctx;
}
