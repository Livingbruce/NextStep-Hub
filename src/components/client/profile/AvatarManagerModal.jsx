import { Ionicons } from "@expo/vector-icons";
import { decode } from "base64-arraybuffer";
import * as DocumentPicker from "expo-document-picker";
import * as Haptics from "expo-haptics";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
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
import { supabase } from "../../../../libs/supabase";
import { PROFILE_PALETTE } from "../../../styles/(client)/Profile";

const ASPECT_PRESETS = [
  { key: "free", label: "Original", ratio: null },
  { key: "1:1", label: "1:1 Square", ratio: 1 },
  { key: "4:5", label: "4:5 Portrait", ratio: 4 / 5 },
  { key: "16:9", label: "16:9 Wide", ratio: 16 / 9 },
];

function computeCropRect(width, height, ratio) {
  if (!ratio || !width || !height) return null;

  const currentRatio = width / height;

  if (Math.abs(currentRatio - ratio) < 0.01) return null;

  if (currentRatio > ratio) {
    const cropWidth = Math.round(height * ratio);

    return {
      originX: Math.round((width - cropWidth) / 2),
      originY: 0,
      width: cropWidth,
      height,
    };
  }

  const cropHeight = Math.round(width / ratio);

  return {
    originX: 0,
    originY: Math.round((height - cropHeight) / 2),
    width,
    height: cropHeight,
  };
}

export default function AvatarManagerModal({
  visible = false,
  currentAvatarUrl = null,
  initialMode = "picker",
  onClose = () => {},
  onAvatarUpdated = () => {},
}) {
  const modalKey = [
    visible ? "open" : "closed",
    initialMode,
    currentAvatarUrl || "no-avatar",
  ].join("-");

  return (
    <AvatarManagerModalContent
      key={modalKey}
      visible={visible}
      currentAvatarUrl={currentAvatarUrl}
      initialMode={initialMode}
      onClose={onClose}
      onAvatarUpdated={onAvatarUpdated}
    />
  );
}

function AvatarManagerModalContent({
  visible,
  currentAvatarUrl,
  initialMode,
  onClose,
  onAvatarUpdated,
}) {
  const [mode, setMode] = useState(
    initialMode === "viewer" && currentAvatarUrl ? "viewer" : "picker",
  );
  const [draftAsset, setDraftAsset] = useState(null);
  const [aspectKey, setAspectKey] = useState("free");
  const [rotation, setRotation] = useState(0);
  const [flipHorizontal, setFlipHorizontal] = useState(false);
  const [busy, setBusy] = useState(false);

  const buzz = (type) => Haptics.notificationAsync(type).catch(() => {});

  const stageImage = (uri, width = 1000, height = 1000) => {
    setDraftAsset({ uri, width, height });
    setAspectKey("free");
    setRotation(0);
    setFlipHorizontal(false);
    setMode("editor");
  };

  const handleCamera = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();

      if (!perm.granted) {
        Alert.alert(
          "Permission needed",
          "Allow camera access to take a photo.",
        );
        return;
      }

      const res = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.9,
      });

      if (res.canceled || !res.assets?.length) return;

      const asset = res.assets[0];
      stageImage(asset.uri, asset.width, asset.height);
    } catch (err) {
      Alert.alert("Camera error", err?.message || "Could not open camera.");
    }
  };

  const handleGallery = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!perm.granted) {
        Alert.alert(
          "Permission needed",
          "Allow gallery access to pick a photo.",
        );
        return;
      }

      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.9,
      });

      if (res.canceled || !res.assets?.length) return;

      const asset = res.assets[0];
      stageImage(asset.uri, asset.width, asset.height);
    } catch (err) {
      Alert.alert("Gallery error", err?.message || "Could not open gallery.");
    }
  };

  const handleFiles = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ["image/*"],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (res.canceled || !res.assets?.length) return;

      const asset = res.assets[0];

      Image.getSize(
        asset.uri,
        (width, height) => stageImage(asset.uri, width, height),
        () => stageImage(asset.uri, 1000, 1000),
      );
    } catch (err) {
      Alert.alert(
        "File picker error",
        err?.message || "Could not select file.",
      );
    }
  };

  const handleRemovePhoto = () => {
    Alert.alert(
      "Remove profile picture",
      "Are you sure you want to remove your current profile photo?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              setBusy(true);

              const {
                data: { user },
                error: authErr,
              } = await supabase.auth.getUser();

              if (authErr || !user) throw new Error("Session expired.");

              const { error } = await supabase
                .from("profiles")
                .update({
                  avatar_url: null,
                  updated_at: new Date().toISOString(),
                })
                .eq("id", user.id);

              if (error) throw error;

              buzz(Haptics.NotificationFeedbackType.Success);
              onAvatarUpdated(null);
              onClose();
            } catch (err) {
              buzz(Haptics.NotificationFeedbackType.Error);
              Alert.alert("Couldn't remove", err?.message || "Try again.");
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  };

  const handleSaveEditedAvatar = async () => {
    if (!draftAsset?.uri) return;

    try {
      setBusy(true);

      const actions = [];

      if (rotation !== 0) {
        actions.push({ rotate: rotation });
      }

      if (flipHorizontal) {
        actions.push({ flip: ImageManipulator.FlipType.Horizontal });
      }

      const preset = ASPECT_PRESETS.find((p) => p.key === aspectKey);

      const cropRect = computeCropRect(
        draftAsset.width,
        draftAsset.height,
        preset?.ratio,
      );

      if (cropRect) {
        actions.push({ crop: cropRect });
      }

      const manipulated = await ImageManipulator.manipulateAsync(
        draftAsset.uri,
        actions,
        {
          compress: 0.8,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        },
      );

      if (!manipulated.base64) {
        throw new Error("Could not encode edited image.");
      }

      const {
        data: { user },
        error: authErr,
      } = await supabase.auth.getUser();

      if (authErr || !user) throw new Error("Session expired.");

      const fileName = `${user.id}/${Date.now()}.jpeg`;

      const { error: uploadErr } = await supabase.storage
        .from("avatars")
        .upload(fileName, decode(manipulated.base64), {
          contentType: "image/jpeg",
          upsert: false,
        });

      if (uploadErr) throw uploadErr;

      const {
        data: { publicUrl },
      } = supabase.storage.from("avatars").getPublicUrl(fileName);

      if (!publicUrl) throw new Error("Could not resolve public URL.");

      const { error: updateErr } = await supabase
        .from("profiles")
        .update({
          avatar_url: publicUrl,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (updateErr) throw updateErr;

      buzz(Haptics.NotificationFeedbackType.Success);
      onAvatarUpdated(publicUrl);
      onClose();
    } catch (err) {
      buzz(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Upload failed", err?.message || "Could not save photo.");
    } finally {
      setBusy(false);
    }
  };

  if (!visible) return null;

  if (mode === "viewer") {
    return (
      <Modal
        visible={visible}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={onClose}
      >
        <View style={styles.viewerRoot}>
          <View style={styles.viewerTopBar}>
            <TouchableOpacity style={styles.viewerIconBtn} onPress={onClose}>
              <Ionicons name="close" size={22} color="#FFFFFF" />
            </TouchableOpacity>

            <Text style={styles.viewerTitle}>Profile Photo</Text>

            <View style={{ width: 40 }} />
          </View>

          <View style={styles.viewerStage}>
            {currentAvatarUrl ? (
              <Image
                source={{ uri: currentAvatarUrl }}
                style={styles.viewerImage}
                resizeMode="contain"
              />
            ) : (
              <Text style={styles.viewerEmpty}>No profile photo set</Text>
            )}
          </View>

          <View style={styles.viewerActions}>
            <TouchableOpacity
              style={styles.viewerChangeBtn}
              disabled={busy}
              onPress={() => setMode("picker")}
            >
              <Ionicons name="camera-outline" size={18} color="#FFFFFF" />
              <Text style={styles.viewerChangeText}>Change</Text>
            </TouchableOpacity>

            {currentAvatarUrl ? (
              <TouchableOpacity
                style={styles.viewerRemoveBtn}
                disabled={busy}
                onPress={handleRemovePhoto}
              >
                {busy ? (
                  <ActivityIndicator color="#FCA5A5" />
                ) : (
                  <>
                    <Ionicons name="trash-outline" size={18} color="#FCA5A5" />
                    <Text style={styles.viewerRemoveText}>Remove</Text>
                  </>
                )}
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.sheetRoot}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View style={styles.sheetCard}>
          <View style={styles.handle} />

          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>
              {mode === "editor" ? "Crop & Edit Photo" : "Update Profile Photo"}
            </Text>

            <TouchableOpacity onPress={onClose} disabled={busy}>
              <Ionicons name="close" size={22} color={PROFILE_PALETTE.ink} />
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
                {ASPECT_PRESETS.map((p) => {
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
                    color={PROFILE_PALETTE.ink}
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
                    color={
                      flipHorizontal
                        ? PROFILE_PALETTE.surface
                        : PROFILE_PALETTE.ink
                    }
                  />

                  <Text
                    style={[
                      styles.toolText,
                      flipHorizontal && { color: PROFILE_PALETTE.surface },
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
                  onPress={handleSaveEditedAvatar}
                >
                  {busy ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.saveText}>Save Photo</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          ) : (
            <View style={styles.pickerBody}>
              <TouchableOpacity style={styles.optionRow} onPress={handleCamera}>
                <View style={styles.optionIcon}>
                  <Ionicons
                    name="camera-outline"
                    size={20}
                    color={PROFILE_PALETTE.teal}
                  />
                </View>

                <View style={styles.optionTextCol}>
                  <Text style={styles.optionTitle}>Camera</Text>
                  <Text style={styles.optionSub}>Take a new photo</Text>
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={PROFILE_PALETTE.muted}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.optionRow}
                onPress={handleGallery}
              >
                <View style={styles.optionIcon}>
                  <Ionicons
                    name="images-outline"
                    size={20}
                    color={PROFILE_PALETTE.teal}
                  />
                </View>

                <View style={styles.optionTextCol}>
                  <Text style={styles.optionTitle}>Gallery</Text>
                  <Text style={styles.optionSub}>
                    Pick from photos & crop freely
                  </Text>
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={PROFILE_PALETTE.muted}
                />
              </TouchableOpacity>

              <TouchableOpacity style={styles.optionRow} onPress={handleFiles}>
                <View style={styles.optionIcon}>
                  <Ionicons
                    name="folder-open-outline"
                    size={20}
                    color={PROFILE_PALETTE.teal}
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
                  color={PROFILE_PALETTE.muted}
                />
              </TouchableOpacity>

              {currentAvatarUrl ? (
                <TouchableOpacity
                  style={styles.removeRow}
                  disabled={busy}
                  onPress={handleRemovePhoto}
                >
                  <Ionicons name="trash-outline" size={18} color="#DC2626" />
                  <Text style={styles.removeText}>Remove current photo</Text>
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
  viewerRoot: {
    flex: 1,
    backgroundColor: "#0B0F14",
    justifyContent: "space-between",
    paddingVertical: 44,
    paddingHorizontal: 18,
  },
  viewerTopBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  viewerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  viewerTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  viewerStage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  viewerImage: {
    width: "100%",
    height: "75%",
  },
  viewerEmpty: {
    color: "#94A3B8",
    fontSize: 15,
  },
  viewerActions: {
    flexDirection: "row",
    gap: 12,
  },
  viewerChangeBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: PROFILE_PALETTE.teal,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  viewerChangeText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 15,
  },
  viewerRemoveBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    backgroundColor: "rgba(220,38,38,0.18)",
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.45)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  viewerRemoveText: {
    color: "#FCA5A5",
    fontWeight: "700",
    fontSize: 15,
  },
  sheetRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15,23,42,0.48)",
  },
  sheetCard: {
    maxHeight: "88%",
    backgroundColor: PROFILE_PALETTE.cream,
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
    borderBottomColor: PROFILE_PALETTE.border,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: PROFILE_PALETTE.ink,
  },
  pickerBody: {
    padding: 16,
    gap: 10,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: PROFILE_PALETTE.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PROFILE_PALETTE.border,
    padding: 14,
    gap: 12,
  },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#E5F2EE",
    alignItems: "center",
    justifyContent: "center",
  },
  optionTextCol: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: PROFILE_PALETTE.ink,
  },
  optionSub: {
    fontSize: 12.5,
    color: PROFILE_PALETTE.muted,
  },
  removeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    marginTop: 4,
  },
  removeText: {
    color: "#DC2626",
    fontWeight: "700",
    fontSize: 14.5,
  },
  editorBody: {
    padding: 16,
    gap: 14,
  },
  previewBox: {
    height: 240,
    borderRadius: 18,
    backgroundColor: "#0F172A",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  previewImage: {
    width: "100%",
    height: "100%",
  },
  subLabel: {
    fontSize: 12.5,
    fontWeight: "700",
    color: PROFILE_PALETTE.muted,
    textTransform: "uppercase",
  },
  presetRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: PROFILE_PALETTE.border,
    backgroundColor: PROFILE_PALETTE.surface,
  },
  presetChipActive: {
    backgroundColor: PROFILE_PALETTE.teal,
    borderColor: PROFILE_PALETTE.teal,
  },
  presetText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: PROFILE_PALETTE.ink,
  },
  presetTextActive: {
    color: "#FFFFFF",
  },
  toolsRow: {
    flexDirection: "row",
    gap: 10,
  },
  toolBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PROFILE_PALETTE.border,
    backgroundColor: PROFILE_PALETTE.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  toolBtnActive: {
    backgroundColor: PROFILE_PALETTE.teal,
    borderColor: PROFILE_PALETTE.teal,
  },
  toolText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: PROFILE_PALETTE.ink,
  },
  editorFooter: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  backBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PROFILE_PALETTE.border,
    backgroundColor: PROFILE_PALETTE.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  backText: {
    fontWeight: "700",
    color: PROFILE_PALETTE.ink,
  },
  saveBtn: {
    flex: 1.4,
    height: 46,
    borderRadius: 12,
    backgroundColor: PROFILE_PALETTE.teal,
    alignItems: "center",
    justifyContent: "center",
  },
  saveText: {
    fontWeight: "700",
    color: "#FFFFFF",
    fontSize: 15,
  },
});
