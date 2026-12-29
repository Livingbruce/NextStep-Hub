import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { PROGRAM_TOKENS as T } from "../../../styles/(counselor)/programs";
import PressableScale from "../../client/appointments/PressableScale";

const OPTIONS = [
  {
    key: "events",
    title: "Event / Program",
    subtitle: "Create a workshop or mentorship session",
    icon: "calendar-outline",
    enabled: true,
  },
  {
    key: "video",
    title: "Video",
    subtitle: "Upload a single video or multi-episode series",
    icon: "videocam-outline",
    enabled: true,
  },
  {
    key: "audio",
    title: "Audio",
    subtitle: "Coming soon",
    icon: "headset-outline",
    enabled: false,
  },
  {
    key: "books",
    title: "Books",
    subtitle: "Coming soon",
    icon: "book-outline",
    enabled: false,
  },
];

export default function CreateResourcePromptModal({
  visible,
  onClose,
  onSelectEvent,
  onSelectVideo,
  onSelectAudio,
  onSelectBooks,
}) {
  const handlePick = (key) => {
    onClose?.();
    if (key === "events") onSelectEvent?.();
    else if (key === "video") onSelectVideo?.();
    else if (key === "audio") onSelectAudio?.();
    else if (key === "books") onSelectBooks?.();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={s.backdrop} onPress={onClose}>
        <Pressable style={s.sheet} onPress={(e) => e.stopPropagation()}>
          <View style={s.header}>
            <Text style={s.title}>Create a resource</Text>
            <PressableScale onPress={onClose} style={s.closeBtn}>
              <Ionicons name="close" size={20} color={T.ink} />
            </PressableScale>
          </View>
          <Text style={s.subtitle}>
            Choose what you want to add for your clients.
          </Text>

          <View style={s.list}>
            {OPTIONS.map((opt) => (
              <PressableScale
                key={opt.key}
                haptic={opt.enabled}
                style={[s.row, !opt.enabled && s.rowDisabled]}
                onPress={() => handlePick(opt.key)}
              >
                <View style={s.iconWrap}>
                  <Ionicons
                    name={opt.icon}
                    size={20}
                    color={opt.enabled ? T.accentDeep : T.inkSubtle}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[s.rowTitle, !opt.enabled && s.rowTitleDisabled]}
                  >
                    {opt.title}
                  </Text>
                  <Text style={s.rowSub}>{opt.subtitle}</Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={opt.enabled ? T.inkMuted : T.inkSubtle}
                />
              </PressableScale>
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: T.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    paddingBottom: 28,
    gap: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: T.ink,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: T.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  subtitle: {
    fontSize: 13,
    color: T.inkMuted,
    marginBottom: 4,
  },
  list: {
    gap: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: T.border,
    backgroundColor: T.bg,
  },
  rowDisabled: {
    opacity: 0.6,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: T.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: T.ink,
  },
  rowTitleDisabled: {
    color: T.inkMuted,
  },
  rowSub: {
    fontSize: 12,
    color: T.inkMuted,
    marginTop: 1,
  },
});
