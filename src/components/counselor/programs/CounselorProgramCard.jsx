import { Ionicons } from "@expo/vector-icons";
import { useRef, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  FadeInDown,
  FadeOut,
  LinearTransition,
} from "react-native-reanimated";
import { PROGRAM_TOKENS as T } from "../../../styles/(counselor)/programs";
import PressableScale from "../../client/appointments/PressableScale";
import { isProgramOver } from "./schedule";

const MENU_WIDTH = 196;

export const LOCATION_TYPES = [
  {
    value: "physical",
    label: "Physical",
    icon: "location-outline",
    placeholder: "Venue / address",
  },
  {
    value: "virtual",
    label: "Online meeting",
    icon: "link-outline",
    placeholder: "Meeting link (Zoom, Google Meet, etc.)",
  },
  {
    value: "in_app_video",
    label: "In-app video",
    icon: "videocam-outline",
    placeholder: "",
  },
  {
    value: "in_app_audio",
    label: "In-app audio",
    icon: "call-outline",
    placeholder: "",
  },
];

const formatEventDateTime = (startsAt) => {
  const d = new Date(startsAt);
  if (Number.isNaN(d.getTime())) return "";
  const datePart = d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
  const timePart = d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${datePart}, ${timePart}`;
};

export default function CounselorProgramCard({
  program,
  index = 0,
  past = false,
  invigilating = false,
  onEdit,
  onDelete,
  onViewParticipants,
  onGoLive,
  onJoin,
  style,
}) {
  const { width: winW, height: winH } = useWindowDimensions();
  const dotsRef = useRef(null);

  const [posterOpen, setPosterOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 120, left: 120 });

  const count = program.participants?.length || 0;
  const isOver = past || isProgramOver(program);
  const inApp = ["in_app_video", "in_app_audio"].includes(program.locationType);
  const when = formatEventDateTime(program.startsAt);

  const statusMeta = isOver
    ? {
        label: "Published",
        bg: "#E3EFEA",
        fg: "#215D4F",
        icon: "checkmark-circle",
      }
    : program.callStatus === "live"
      ? {
          label: "Live",
          bg: "#FEE2E2",
          fg: "#B91C1C",
          icon: "radio",
        }
      : {
          label: "Upcoming",
          bg: "#EDE9FE",
          fg: "#5B21B6",
          icon: "time",
        };

  const openMenuAtDots = () => {
    const estimatedHeight = invigilating ? 54 : 152;
    dotsRef.current?.measureInWindow((x, y, width, height) => {
      const left = Math.max(
        12,
        Math.min(x + width - MENU_WIDTH, winW - MENU_WIDTH - 12),
      );
      const belowTop = y + height + 4;
      const top =
        belowTop + estimatedHeight > winH - 16
          ? Math.max(12, y - estimatedHeight - 4)
          : belowTop;
      setMenuPos({ top, left });
      setMenuOpen(true);
    });
  };

  const runMenuAction = (action) => {
    setMenuOpen(false);
    action?.();
  };

  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 6) * 60)
        .duration(360)
        .springify()
        .damping(18)}
      exiting={FadeOut.duration(140)}
      layout={LinearTransition.duration(240)}
      style={[s.rowCard, style]}
    >
      {/* Thumbnail */}
      <PressableScale
        onPress={() => program.posterUrl && setPosterOpen(true)}
        style={s.thumbWrap}
      >
        {program.posterUrl ? (
          <Image
            source={{ uri: program.posterUrl }}
            style={s.thumb}
            resizeMode="cover"
          />
        ) : (
          <View style={s.thumbFallback}>
            <Ionicons name="calendar" size={22} color={T.accentDeep} />
          </View>
        )}
      </PressableScale>

      {/* Main Content */}
      <View style={s.infoCol}>
        {/* Title row + Status pill on the same baseline */}
        <View style={s.titleRow}>
          <Text style={s.title} numberOfLines={1}>
            {program.title}
          </Text>

          <View style={[s.statusPill, { backgroundColor: statusMeta.bg }]}>
            <Ionicons name={statusMeta.icon} size={12} color={statusMeta.fg} />
            <Text style={[s.statusText, { color: statusMeta.fg }]}>
              {statusMeta.label}
            </Text>
          </View>
        </View>

        <Text style={s.subLine} numberOfLines={1}>
          Event{when ? ` · ${when}` : ""}
          {(program.totalDays || 1) > 1 ? ` · ${program.totalDays}d` : ""}
        </Text>

        <View style={s.metaRow}>
          <Ionicons name="people-outline" size={13} color={T.inkMuted} />
          <Text style={s.metaText}>{count} registered</Text>

          {!isOver && inApp && (
            <PressableScale
              haptic
              disabled={invigilating && program.callStatus !== "live"}
              onPress={() =>
                invigilating ? onJoin?.(program) : onGoLive?.(program)
              }
              style={[
                s.liveChip,
                invigilating &&
                  program.callStatus !== "live" &&
                  s.liveChipDisabled,
              ]}
            >
              <Ionicons name="videocam" size={11} color="#FFFFFF" />
              <Text style={s.liveChipText}>
                {invigilating
                  ? program.callStatus === "live"
                    ? "Join"
                    : "Waiting"
                  : "Go live"}
              </Text>
            </PressableScale>
          )}
        </View>
      </View>

      {/* Three-Dots Trigger */}
      <View ref={dotsRef} collapsable={false}>
        <PressableScale
          haptic
          onPress={openMenuAtDots}
          style={s.dotsBtn}
          hitSlop={8}
        >
          <Ionicons name="ellipsis-vertical" size={18} color={T.inkMuted} />
        </PressableScale>
      </View>

      {/* Dropdown Anchored Directly Under the Card's 3 Dots */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable style={s.backdrop} onPress={() => setMenuOpen(false)}>
          <Pressable
            style={[s.menuCard, { top: menuPos.top, left: menuPos.left }]}
            onPress={(e) => e.stopPropagation()}
          >
            {!invigilating ? (
              <>
                <Pressable
                  style={s.menuItem}
                  onPress={() => runMenuAction(() => onEdit?.(program))}
                >
                  <Ionicons name="pencil-outline" size={16} color={T.ink} />
                  <Text style={s.menuText}>Edit</Text>
                </Pressable>

                <Pressable
                  style={s.menuItem}
                  onPress={() =>
                    runMenuAction(() => onViewParticipants?.(program.id))
                  }
                >
                  <Ionicons name="people-outline" size={16} color={T.ink} />
                  <Text style={s.menuText}>Participants ({count})</Text>
                </Pressable>

                <View style={s.menuDivider} />

                <Pressable
                  style={s.menuItem}
                  onPress={() => runMenuAction(() => onDelete?.(program))}
                >
                  <Ionicons name="trash-outline" size={16} color={T.danger} />
                  <Text style={[s.menuText, { color: T.danger }]}>Delete</Text>
                </Pressable>
              </>
            ) : (
              <Pressable
                style={s.menuItem}
                onPress={() =>
                  runMenuAction(() => onViewParticipants?.(program.id))
                }
              >
                <Ionicons name="people-outline" size={16} color={T.ink} />
                <Text style={s.menuText}>Participants ({count})</Text>
              </Pressable>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Full-Screen Poster Modal */}
      <Modal
        visible={posterOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPosterOpen(false)}
      >
        <View style={s.posterBackdrop}>
          <PressableScale
            onPress={() => setPosterOpen(false)}
            style={s.posterClose}
          >
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </PressableScale>
          <Image
            source={{ uri: program.posterUrl }}
            style={s.posterImg}
            resizeMode="contain"
          />
        </View>
      </Modal>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  rowCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: T.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: T.border,
    padding: 10,
  },
  thumbWrap: {
    width: 64,
    height: 64,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: T.surfaceAlt,
  },
  thumb: {
    width: "100%",
    height: "100%",
  },
  thumbFallback: {
    width: "100%",
    height: "100%",
    backgroundColor: T.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  infoCol: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  title: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: T.ink,
  },
  subLine: {
    fontSize: 12.5,
    color: T.inkMuted,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 1,
  },
  metaText: {
    fontSize: 12,
    color: T.inkMuted,
    fontWeight: "500",
  },
  liveChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: T.accentDeep,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    marginLeft: 6,
  },
  liveChipDisabled: {
    backgroundColor: "#94A3B8",
  },
  liveChipText: {
    color: "#FFFFFF",
    fontSize: 10.5,
    fontWeight: "700",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    flexShrink: 0,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  dotsBtn: {
    width: 24,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  backdrop: {
    flex: 1,
    backgroundColor: "transparent",
  },
  menuCard: {
    position: "absolute",
    width: MENU_WIDTH,
    backgroundColor: T.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: T.border,
    paddingVertical: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 8,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  menuText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: T.ink,
  },
  menuDivider: {
    height: 1,
    backgroundColor: T.border,
    marginVertical: 2,
  },
  posterBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.92)",
    justifyContent: "center",
    alignItems: "center",
  },
  posterClose: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  posterImg: {
    width: "100%",
    height: "85%",
  },
});
