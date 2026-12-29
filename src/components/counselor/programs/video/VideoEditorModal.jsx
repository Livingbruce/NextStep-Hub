import { Ionicons } from "@expo/vector-icons";
import { useVideoPlayer, VideoView } from "expo-video";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const FILTERS = [
  {
    key: "none",
    label: "Original",
    tint: "transparent",
  },
  {
    key: "warm",
    label: "Warm",
    tint: "rgba(245, 158, 11, 0.16)",
  },
  {
    key: "vivid",
    label: "Vivid",
    tint: "rgba(46, 125, 107, 0.2)",
  },
  {
    key: "noir",
    label: "Noir",
    tint: "rgba(15, 23, 42, 0.45)",
  },
];

const DEFAULT_EDITS = {
  trimStartSec: 0,
  trimEndSec: 120,
  muted: false,
  filter: "none",
  caption: "",
};

function VideoEditorContent({ videoFile, onClose, onApply }) {
  const existing = videoFile?.edits || {};

  const [trimStartSec, setTrimStartSec] = useState(
    existing.trimStartSec ?? DEFAULT_EDITS.trimStartSec,
  );

  const [trimEndSec, setTrimEndSec] = useState(
    existing.trimEndSec ?? DEFAULT_EDITS.trimEndSec,
  );

  const [muted, setMuted] = useState(Boolean(existing.muted));

  const [filterKey, setFilterKey] = useState(
    existing.filter || DEFAULT_EDITS.filter,
  );

  const [caption, setCaption] = useState(
    existing.caption || DEFAULT_EDITS.caption,
  );

  const hasUri = Boolean(videoFile?.uri);

  // Expo Video manages the player's native lifecycle.
  const player = useVideoPlayer(hasUri ? videoFile.uri : null, (instance) => {
    instance.loop = false;
    instance.muted = Boolean(existing.muted);
  });

  // Keep a reference for event handlers and effects.
  const playerRef = useRef(player);
  useEffect(() => {
    playerRef.current = player;
  }, [player]);

  // Synchronize mute state with the native player.
  useEffect(() => {
    if (!hasUri) {
      return;
    }
    playerRef.current.muted = muted;
  }, [hasUri, muted]);

  // Stop playback when the selected trim end is reached.
  useEffect(() => {
    if (!hasUri) {
      return undefined;
    }

    const interval = setInterval(() => {
      const activePlayer = playerRef.current;

      if (activePlayer.playing && activePlayer.currentTime >= trimEndSec) {
        activePlayer.pause();
        activePlayer.currentTime = trimStartSec;
      }
    }, 250);

    return () => {
      clearInterval(interval);
    };
  }, [hasUri, trimStartSec, trimEndSec]);

  // Close the editor and stop playback before unmounting.
  const handleClose = useCallback(() => {
    if (hasUri) {
      playerRef.current.pause();
    }

    onClose();
  }, [hasUri, onClose]);

  // Save the edited video metadata.
  const handleDone = useCallback(() => {
    if (hasUri) {
      playerRef.current.pause();
    }

    onApply({
      ...videoFile,
      edits: {
        trimStartSec,
        trimEndSec,
        muted,
        filter: filterKey,
        caption: caption.trim(),
      },
    });

    onClose();
  }, [
    hasUri,
    videoFile,
    trimStartSec,
    trimEndSec,
    muted,
    filterKey,
    caption,
    onApply,
    onClose,
  ]);

  // Change the starting point of the video.
  const seekToTrimStart = useCallback(
    (nextStart) => {
      const safeStart = Math.max(0, Math.min(nextStart, trimEndSec - 5));

      setTrimStartSec(safeStart);

      if (hasUri) {
        playerRef.current.currentTime = safeStart;
      }
    },
    [hasUri, trimEndSec],
  );

  // Decrease the ending point without allowing an invalid range.
  const decreaseTrimEnd = useCallback(() => {
    setTrimEndSec((currentEnd) => Math.max(trimStartSec + 5, currentEnd - 5));
  }, [trimStartSec]);

  return (
    <View style={s.root}>
      {/* Header */}
      <View style={s.topBar}>
        <TouchableOpacity
          style={s.iconBtn}
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel="Close video editor"
        >
          <Ionicons name="close" size={22} color="#FFFFFF" />
        </TouchableOpacity>

        <Text style={s.topTitle} numberOfLines={1}>
          {videoFile.name || "Edit Video"}
        </Text>

        <TouchableOpacity
          style={s.doneBtn}
          onPress={handleDone}
          accessibilityRole="button"
        >
          <Text style={s.doneText}>Done</Text>
        </TouchableOpacity>
      </View>

      {/* Video preview */}
      <View style={s.stage}>
        {hasUri ? (
          <VideoView
            player={player}
            style={s.video}
            contentFit="contain"
            nativeControls
            surfaceType="surfaceView"
            allowsFullscreen
            allowsPictureInPicture={false}
          />
        ) : (
          <View style={s.fallbackBox}>
            <Ionicons
              name="film-outline"
              size={54}
              color="rgba(255,255,255,0.65)"
            />

            <Text style={s.stageMeta}>No local video URI available.</Text>
          </View>
        )}
      </View>

      {/* Editing controls */}
      <View style={s.controls}>
        <TextInput
          style={s.captionInput}
          placeholder="Add caption overlay (WhatsApp style)..."
          placeholderTextColor="#94A3B8"
          value={caption}
          onChangeText={setCaption}
          maxLength={200}
        />

        {/* Trimming */}
        <View style={s.trimRow}>
          <TouchableOpacity
            style={s.trimBtn}
            onPress={() => seekToTrimStart(trimStartSec + 5)}
          >
            <Text style={s.trimText}>Start +5s</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={s.trimBtn}
            onPress={() => seekToTrimStart(0)}
          >
            <Text style={s.trimText}>Reset Start</Text>
          </TouchableOpacity>

          <TouchableOpacity style={s.trimBtn} onPress={decreaseTrimEnd}>
            <Text style={s.trimText}>End -5s</Text>
          </TouchableOpacity>
        </View>

        {/* Filters and audio */}
        <View style={s.filterRow}>
          {FILTERS.map((filter) => {
            const active = filterKey === filter.key;

            return (
              <TouchableOpacity
                key={filter.key}
                style={[s.chip, active && s.chipActive]}
                onPress={() => setFilterKey(filter.key)}
              >
                <Text style={[s.chipText, active && s.chipTextActive]}>
                  {filter.label}
                </Text>
              </TouchableOpacity>
            );
          })}

          <TouchableOpacity
            style={[s.chip, muted && s.chipActive]}
            onPress={() => setMuted((current) => !current)}
          >
            <Ionicons
              name={muted ? "volume-mute" : "volume-high"}
              size={15}
              color={muted ? "#0B0F14" : "#FFFFFF"}
            />

            <Text style={[s.chipText, muted && s.chipTextActive]}>
              {muted ? "Muted" : "Audio"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

export default function VideoEditorModal({
  visible = false,
  videoFile,
  onClose = () => {},
  onApply = () => {},
}) {
  // A different key creates a fresh editing session for another video.
  const editorKey = videoFile?.id
    ? String(videoFile.id)
    : videoFile?.uri || videoFile?.name || "new-video";

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      {visible && videoFile ? (
        <VideoEditorContent
          key={editorKey}
          videoFile={videoFile}
          onClose={onClose}
          onApply={onApply}
        />
      ) : null}
    </Modal>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#0B0F14",
    justifyContent: "space-between",
    paddingTop: 48,
    paddingBottom: 28,
  },

  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    gap: 12,
  },

  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },

  topTitle: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
  },

  doneBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: "#2E7D6B",
  },

  doneText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },

  stage: {
    flex: 1,
    margin: 16,
    borderRadius: 20,
    backgroundColor: "#141C24",
    overflow: "hidden",
  },

  video: {
    width: "100%",
    height: "100%",
  },

  fallbackBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingHorizontal: 20,
  },

  stageMeta: {
    color: "#E2E8F0",
    fontSize: 12.5,
    fontWeight: "600",
  },

  controls: {
    paddingHorizontal: 16,
    gap: 12,
  },

  captionInput: {
    backgroundColor: "#1E293B",
    color: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },

  trimRow: {
    flexDirection: "row",
    gap: 8,
  },

  trimBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: "#1E293B",
    alignItems: "center",
  },

  trimText: {
    color: "#E2E8F0",
    fontSize: 12.5,
    fontWeight: "600",
  },

  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#1E293B",
  },

  chipActive: {
    backgroundColor: "#FFFFFF",
  },

  chipText: {
    color: "#E2E8F0",
    fontSize: 12.5,
    fontWeight: "600",
  },

  chipTextActive: {
    color: "#0B0F14",
  },
});
