import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  manipulateThumbnail,
  pickThumbnailFromFiles,
  pickThumbnailFromGallery,
  THUMBNAIL_ASPECT_PRESETS,
} from "./mediaPickers";

const PALETTE = {
  cream: "#F6F1E4",
  surface: "#FBF9F6",
  border: "#E3DDD0",
  ink: "#1E2B28",
  muted: "#5B6B66",
  teal: "#2E7D6B",
  tealSoft: "#E5F2EE",
};

export default function ThumbnailManagerModal({
  visible = false,
  currentThumbnail = null,
  title = "Update Thumbnail",
  onClose = () => {},
  onSaved = () => {},
}) {
  const modalKey = [
    visible ? "open" : "closed",
    currentThumbnail?.uri || "none",
  ].join("-");

  return (
    <ThumbnailManagerContent
      key={modalKey}
      visible={visible}
      currentThumbnail={currentThumbnail}
      title={title}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function ThumbnailManagerContent({
  visible,
  currentThumbnail,
  title,
  onClose,
  onSaved,
}) {
  const [mode, setMode] = useState("picker");
  const [draftAsset, setDraftAsset] = useState(null);
  const [aspectKey, setAspectKey] = useState("16:9");
  const [rotation, setRotation] = useState(0);
  const [flipHorizontal, setFlipHorizontal] = useState(false);
  const [busy, setBusy] = useState(false);

  const stageAsset = (asset) => {
    setDraftAsset(asset);
    setAspectKey("16:9");
    setRotation(0);
    setFlipHorizontal(false);
    setMode("editor");
  };

  const handleSaveEdited = async () => {
    if (!draftAsset?.uri) return;
    try {
      setBusy(true);
      const result = await manipulateThumbnail(draftAsset, {
        aspectKey,
        rotation,
        flipHorizontal,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
      onSaved(result);
      onClose();
    } catch (err) {
      Alert.alert("Edit failed", err?.message || "Could not save thumbnail.");
    } finally {
      setBusy(false);
    }
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="slide"
      onRequestClose={() => !busy && onClose()}
    >
      <View style={styles.sheetRoot}>
        <Pressable style={styles.backdrop} onPress={() => !busy && onClose()} />

        <View style={styles.sheetCard}>
          <View style={styles.handle} />

          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>
              {mode === "editor" ? "Crop & Edit Thumbnail" : title}
            </Text>
            <TouchableOpacity onPress={onClose} disabled={busy}>
              <Ionicons name="close" size={22} color={PALETTE.ink} />
            </TouchableOpacity>
          </View>

          {mode === "editor" && draftAsset ? (
            <ScrollView contentContainerStyle={styles.editorBody}>
              <View style={styles.previewBox}>
                <Image
                  source={{ uri: draftAsset.uri }}
                  style={[
                    styles.previewImage,
                    {
                      transform: [
                        { rotate: `${rotation}deg` },
                        { scaleX: flipHorizontal ? -1 : 1 },
                      ],
                    },
                  ]}
                  resizeMode="contain"
                />
              </View>

              <Text style={styles.subLabel}>Aspect Ratio</Text>
              <View style={styles.presetRow}>
                {THUMBNAIL_ASPECT_PRESETS.map((p) => {
                  const active = aspectKey === p.key;
                  return (
                    <TouchableOpacity
                      key={p.key}
                      style={[
                        styles.presetChip,
                        active && styles.presetChipActive,
                      ]}
                      onPress={() => setAspectKey(p.key)}
                    >
                      <Text
                        style={[
                          styles.presetText,
                          active && styles.presetTextActive,
                        ]}
                      >
                        {p.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.toolsRow}>
                <TouchableOpacity
                  style={styles.toolBtn}
                  onPress={() => setRotation((r) => (r + 90) % 360)}
                >
                  <Ionicons
                    name="refresh-outline"
                    size={18}
                    color={PALETTE.ink}
                  />
                  <Text style={styles.toolText}>Rotate 90°</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.toolBtn,
                    flipHorizontal && styles.toolBtnActive,
                  ]}
                  onPress={() => setFlipHorizontal((f) => !f)}
                >
                  <Ionicons
                    name="swap-horizontal-outline"
                    size={18}
                    color={flipHorizontal ? PALETTE.surface : PALETTE.ink}
                  />
                  <Text
                    style={[
                      styles.toolText,
                      flipHorizontal && { color: PALETTE.surface },
                    ]}
                  >
                    Flip
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.editorFooter}>
                <TouchableOpacity
                  style={styles.backBtn}
                  disabled={busy}
                  onPress={() => setMode("picker")}
                >
                  <Text style={styles.backText}>Choose Another</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.saveBtn, busy && { opacity: 0.65 }]}
                  disabled={busy}
                  onPress={handleSaveEdited}
                >
                  {busy ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.saveText}>Save Thumbnail</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          ) : (
            <View style={styles.pickerBody}>
              <TouchableOpacity
                style={styles.optionRow}
                onPress={() => pickThumbnailFromGallery(stageAsset)}
              >
                <View style={styles.optionIcon}>
                  <Ionicons
                    name="images-outline"
                    size={20}
                    color={PALETTE.teal}
                  />
                </View>
                <View style={styles.optionTextCol}>
                  <Text style={styles.optionTitle}>Gallery</Text>
                  <Text style={styles.optionSub}>
                    Pick from photos & crop to 16:9
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={PALETTE.muted}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.optionRow}
                onPress={() => pickThumbnailFromFiles(stageAsset)}
              >
                <View style={styles.optionIcon}>
                  <Ionicons
                    name="folder-open-outline"
                    size={20}
                    color={PALETTE.teal}
                  />
                </View>
                <View style={styles.optionTextCol}>
                  <Text style={styles.optionTitle}>From Files</Text>
                  <Text style={styles.optionSub}>
                    Upload an image file from storage
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={PALETTE.muted}
                />
              </TouchableOpacity>

              {currentThumbnail?.uri ? (
                <TouchableOpacity
                  style={styles.removeRow}
                  disabled={busy}
                  onPress={() => {
                    onSaved(null);
                    onClose();
                  }}
                >
                  <Ionicons name="trash-outline" size={18} color="#DC2626" />
                  <Text style={styles.removeText}>
                    Remove current thumbnail
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheetRoot: { flex: 1, justifyContent: "flex-end" },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15,23,42,0.48)",
  },
  sheetCard: {
    maxHeight: "88%",
    backgroundColor: PALETTE.cream,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingBottom: 26,
  },
  handle: {
    width: 42,
    height: 5,
    borderRadius: 999,
    backgroundColor: "#DDD6CC",
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 8,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.border,
  },
  sheetTitle: { fontSize: 17, fontWeight: "800", color: PALETTE.ink },
  pickerBody: { padding: 16, gap: 10 },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: PALETTE.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 14,
    gap: 12,
  },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: PALETTE.tealSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  optionTextCol: { flex: 1 },
  optionTitle: { fontSize: 15, fontWeight: "700", color: PALETTE.ink },
  optionSub: { fontSize: 12.5, color: PALETTE.muted },
  removeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    marginTop: 4,
  },
  removeText: { color: "#DC2626", fontWeight: "700", fontSize: 14.5 },
  editorBody: { padding: 16, gap: 14 },
  previewBox: {
    height: 210,
    borderRadius: 18,
    backgroundColor: "#0F172A",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  previewImage: { width: "100%", height: "100%" },
  subLabel: {
    fontSize: 12.5,
    fontWeight: "700",
    color: PALETTE.muted,
    textTransform: "uppercase",
  },
  presetRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: PALETTE.border,
    backgroundColor: PALETTE.surface,
  },
  presetChipActive: {
    backgroundColor: PALETTE.teal,
    borderColor: PALETTE.teal,
  },
  presetText: { fontSize: 12.5, fontWeight: "600", color: PALETTE.ink },
  presetTextActive: { color: "#FFFFFF" },
  toolsRow: { flexDirection: "row", gap: 10 },
  toolBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE.border,
    backgroundColor: PALETTE.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  toolBtnActive: { backgroundColor: PALETTE.teal, borderColor: PALETTE.teal },
  toolText: { fontSize: 13.5, fontWeight: "700", color: PALETTE.ink },
  editorFooter: { flexDirection: "row", gap: 10, marginTop: 4 },
  backBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE.border,
    backgroundColor: PALETTE.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  backText: { fontWeight: "700", color: PALETTE.ink },
  saveBtn: {
    flex: 1.4,
    height: 46,
    borderRadius: 12,
    backgroundColor: PALETTE.teal,
    alignItems: "center",
    justifyContent: "center",
  },
  saveText: { color: "#FFFFFF", fontWeight: "700", fontSize: 15 },
});
