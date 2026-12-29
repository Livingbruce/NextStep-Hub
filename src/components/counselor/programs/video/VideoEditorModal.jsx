import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const FILTERS = [
  { key: "none", label: "Original", tint: "transparent" },
  { key: "warm", label: "Warm", tint: "rgba(245, 158, 11, 0.16)" },
  { key: "vivid", label: "Vivid", tint: "rgba(46, 125, 107, 0.2)" },
  { key: "noir", label: "Noir", tint: "rgba(15, 23, 42, 0.45)" },
];

export default function VideoEditorModal({
  visible = false,
  videoFile,
  onClose = () => {},
  onApply = () => {},
}) {
  const existing = videoFile?.edits || {};
  const [trimStartSec, setTrimStartSec] = useState(existing.trimStartSec ?? 0);
  const [trimEndSec, setTrimEndSec] = useState(existing.trimEndSec ?? 120);
  const [muted, setMuted] = useState(Boolean(existing.muted));
  const [filterKey, setFilterKey] = useState(existing.filter || "none");
  const [caption, setCaption] = useState(existing.caption || "");

  if (!visible || !videoFile) return null;

  const activeFilter = FILTERS.find((f) => f.key === filterKey) || FILTERS[0];
  const duration = Math.max(5, trimEndSec - trimStartSec);

  const handleDone = () => {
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
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={s.root}>
        <View style={s.topBar}>
          <TouchableOpacity style={s.iconBtn} onPress={onClose}>
            <Ionicons name="close" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={s.topTitle} numberOfLines={1}>
            {videoFile.name || "Edit Video"}
          </Text>
          <TouchableOpacity style={s.doneBtn} onPress={handleDone}>
            <Text style={s.doneText}>Done</Text>
          </TouchableOpacity>
        </View>

        <View style={s.stage}>
          <View
            style={[s.filterLayer, { backgroundColor: activeFilter.tint }]}
          />
          <Ionicons
            name="film-outline"
            size={54}
            color="rgba(255,255,255,0.65)"
          />
          <Text style={s.stageMeta}>
            Trim: {trimStartSec}s – {trimEndSec}s ({duration}s)
          </Text>
          {caption.trim() ? (
            <View style={s.captionPill}>
              <Text style={s.captionText}>{caption.trim()}</Text>
            </View>
          ) : null}
        </View>

        <View style={s.controls}>
          <TextInput
            style={s.captionInput}
            placeholder="Add caption overlay (WhatsApp style)..."
            placeholderTextColor="#94A3B8"
            value={caption}
            onChangeText={setCaption}
          />

          <View style={s.trimRow}>
            <TouchableOpacity
              style={s.trimBtn}
              onPress={() =>
                setTrimStartSec((v) =>
                  Math.max(0, Math.min(v + 5, trimEndSec - 5)),
                )
              }
            >
              <Text style={s.trimText}>Start +5s</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={s.trimBtn}
              onPress={() => setTrimStartSec(0)}
            >
              <Text style={s.trimText}>Reset Start</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={s.trimBtn}
              onPress={() =>
                setTrimEndSec((v) => Math.max(trimStartSec + 5, v - 5))
              }
            >
              <Text style={s.trimText}>End -5s</Text>
            </TouchableOpacity>
          </View>

          <View style={s.filterRow}>
            {FILTERS.map((f) => {
              const active = filterKey === f.key;
              return (
                <TouchableOpacity
                  key={f.key}
                  style={[s.chip, active && s.chipActive]}
                  onPress={() => setFilterKey(f.key)}
                >
                  <Text style={[s.chipText, active && s.chipTextActive]}>
                    {f.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity
              style={[s.chip, muted && s.chipActive]}
              onPress={() => setMuted((m) => !m)}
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
  doneText: { color: "#FFFFFF", fontWeight: "700", fontSize: 14 },
  stage: {
    flex: 1,
    margin: 16,
    borderRadius: 20,
    backgroundColor: "#141C24",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    gap: 10,
  },
  filterLayer: { ...StyleSheet.absoluteFillObject },
  stageMeta: { color: "#CBD5E1", fontSize: 13.5, fontWeight: "600" },
  captionPill: {
    backgroundColor: "rgba(0,0,0,0.65)",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  captionText: { color: "#FFFFFF", fontSize: 14, fontWeight: "600" },
  controls: { paddingHorizontal: 16, gap: 12 },
  captionInput: {
    backgroundColor: "#1E293B",
    color: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  trimRow: { flexDirection: "row", gap: 8 },
  trimBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: "#1E293B",
    alignItems: "center",
  },
  trimText: { color: "#E2E8F0", fontSize: 12.5, fontWeight: "600" },
  filterRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#1E293B",
  },
  chipActive: { backgroundColor: "#FFFFFF" },
  chipText: { color: "#E2E8F0", fontSize: 12.5, fontWeight: "600" },
  chipTextActive: { color: "#0B0F14" },
});
