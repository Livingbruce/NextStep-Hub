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

const MENU_WIDTH = 196;

const formatRelativeDate = (dateValue) => {
  if (!dateValue) return "";
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return "";
  const diffMs = Date.now() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "1 day ago";
  if (diffDays < 14) return `${diffDays} days ago`;
  const weeks = Math.floor(diffDays / 7);
  if (weeks < 8) return `${weeks} ${weeks === 1 ? "week" : "weeks"} ago`;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

const getStatusMeta = (status) => {
  const normalized = String(status || "published").toLowerCase();
  if (normalized === "draft") {
    return {
      label: "Draft",
      bg: "#FEF3C7",
      fg: "#B45309",
      icon: "create-outline",
    };
  }
  if (normalized === "uploading") {
    return {
      label: "Uploading",
      bg: "#EDE9FE",
      fg: "#5B21B6",
      icon: "cloud-upload-outline",
    };
  }
  return {
    label: "Published",
    bg: "#E3EFEA",
    fg: "#215D4F",
    icon: "checkmark-circle",
  };
};

export default function CounselorVideoCard({
  video,
  index = 0,
  onPlay,
  onEdit,
  onDelete,
  onToggleStatus,
  style,
}) {
  const { width: winW, height: winH } = useWindowDimensions();
  const dotsRef = useRef(null);

  const [thumbOpen, setThumbOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 120, left: 120 });

  const thumbnailUri =
    video?.thumbnail_url || video?.thumbnailUrl || video?.posterUrl || null;
  const isSeries = video?.format === "series";
  const episodeCount =
    video?.episodes_count ??
    video?.episodeCount ??
    video?.episodes?.length ??
    0;
  const viewsCount = Number(video?.views_count ?? video?.views ?? 0);
  const sizeMb =
    video?.video_size_mb != null
      ? `${Number(video.video_size_mb).toFixed(1)} MB`
      : "";
  const when = formatRelativeDate(video?.published_at || video?.created_at);
  const statusMeta = getStatusMeta(video?.status);

  const priceLabel = video?.is_paid
    ? `KES ${Number(video?.price_kes || 0).toLocaleString()}`
    : "Free";

  const formatLabel = isSeries
    ? `Video series${episodeCount ? ` · ${episodeCount} lessons` : ""}`
    : `Single video${sizeMb ? ` · ${sizeMb}` : ""}`;

  const openMenuAtDots = () => {
    const estimatedHeight = onToggleStatus ? 176 : 132;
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
        onPress={() => {
          if (onPlay) {
            onPlay(video);
          } else if (thumbnailUri) {
            setThumbOpen(true);
          }
        }}
        style={s.thumbWrap}
      >
        {thumbnailUri ? (
          <Image
            source={{ uri: thumbnailUri }}
            style={s.thumb}
            resizeMode="cover"
          />
        ) : (
          <View style={s.thumbFallback}>
            <Ionicons name="videocam" size={22} color={T.accentDeep} />
          </View>
        )}
        <View style={s.playBadge}>
          <Ionicons name="play" size={11} color="#FFFFFF" />
        </View>
      </PressableScale>

      {/* Main Content */}
      <View style={s.infoCol}>
        <View style={s.titleRow}>
          <Text style={s.title} numberOfLines={1}>
            {video?.title || "Untitled Video"}
          </Text>

          <View style={[s.statusPill, { backgroundColor: statusMeta.bg }]}>
            <Ionicons name={statusMeta.icon} size={12} color={statusMeta.fg} />
            <Text style={[s.statusText, { color: statusMeta.fg }]}>
              {statusMeta.label}
            </Text>
          </View>
        </View>

        <Text style={s.subLine} numberOfLines={1}>
          {formatLabel} · {priceLabel}
        </Text>

        <View style={s.metaRow}>
          <Ionicons name="eye-outline" size={13} color={T.inkMuted} />
          <Text style={s.metaText}>
            {viewsCount.toLocaleString()} {viewsCount === 1 ? "view" : "views"}
            {when ? ` · ${when}` : ""}
          </Text>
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

      {/* Anchored Dropdown Menu */}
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
            {onPlay && (
              <Pressable
                style={s.menuItem}
                onPress={() => runMenuAction(() => onPlay(video))}
              >
                <Ionicons name="play-outline" size={16} color={T.ink} />
                <Text style={s.menuText}>Preview / Watch</Text>
              </Pressable>
            )}

            {onEdit && (
              <Pressable
                style={s.menuItem}
                onPress={() => runMenuAction(() => onEdit(video))}
              >
                <Ionicons name="pencil-outline" size={16} color={T.ink} />
                <Text style={s.menuText}>Edit</Text>
              </Pressable>
            )}

            {onToggleStatus && (
              <Pressable
                style={s.menuItem}
                onPress={() => runMenuAction(() => onToggleStatus(video))}
              >
                <Ionicons
                  name={
                    video?.status === "published"
                      ? "eye-off-outline"
                      : "checkmark-circle-outline"
                  }
                  size={16}
                  color={T.ink}
                />
                <Text style={s.menuText}>
                  {video?.status === "published" ? "Move to Draft" : "Publish"}
                </Text>
              </Pressable>
            )}

            {onDelete && (
              <>
                <View style={s.menuDivider} />
                <Pressable
                  style={s.menuItem}
                  onPress={() => runMenuAction(() => onDelete(video))}
                >
                  <Ionicons name="trash-outline" size={16} color={T.danger} />
                  <Text style={[s.menuText, { color: T.danger }]}>Delete</Text>
                </Pressable>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Full-Screen Thumbnail Preview Modal */}
      <Modal
        visible={thumbOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setThumbOpen(false)}
      >
        <View style={s.posterBackdrop}>
          <PressableScale
            onPress={() => setThumbOpen(false)}
            style={s.posterClose}
          >
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </PressableScale>
          {thumbnailUri && (
            <Image
              source={{ uri: thumbnailUri }}
              style={s.posterImg}
              resizeMode="contain"
            />
          )}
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
    position: "relative",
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
  playBadge: {
    position: "absolute",
    right: 5,
    bottom: 5,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "rgba(22, 36, 32, 0.78)",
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
