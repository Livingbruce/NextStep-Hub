import { StyleSheet } from "react-native";

export const VIDEO_PLAYER_PALETTE = {
  bg: "#F8F8F6",
  surface: "#FFFFFF",
  stageBg: "#3C3B35",
  stageBarBg: "#2E2D28",
  green: "#1E7462",
  greenSoft: "#E4EFEA",
  ink: "#17211E",
  muted: "#65716D",
  border: "#E2E4DF",
  gold: "#EAB308",
  accentOrange: "#E96A1E",
  white: "#FFFFFF",
};

export const videoPlayerStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: VIDEO_PLAYER_PALETTE.bg,
  },

  // Pinned top header + video stage (does not scroll)
  pinnedStageWrap: {
    backgroundColor: VIDEO_PLAYER_PALETTE.stageBg,
    zIndex: 10,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 10,
  },
  headerBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 16,
    fontWeight: "600",
    color: VIDEO_PLAYER_PALETTE.white,
    marginHorizontal: 8,
  },

  videoBox: {
    width: "100%",
    height: 204,
    position: "relative",
    backgroundColor: "#262520",
    overflow: "hidden",
  },
  videoPoster: {
    width: "100%",
    height: "100%",
  },
  centerPlayOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.14)",
  },
  centerPlayIconWrap: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
  },

  // Transport + scrub bar pinned at bottom of stage
  controlsOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(26, 25, 22, 0.82)",
  },
  scrubTrackWrap: {
    height: 14,
    justifyContent: "center",
  },
  scrubRail: {
    height: 3,
    backgroundColor: "rgba(255, 255, 255, 0.35)",
    position: "relative",
  },
  scrubFill: {
    height: "100%",
    backgroundColor: VIDEO_PLAYER_PALETTE.accentOrange,
  },
  scrubThumb: {
    position: "absolute",
    top: -4.5,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: VIDEO_PLAYER_PALETTE.accentOrange,
    marginLeft: -6,
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  controlsLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  controlsRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  timeLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: VIDEO_PLAYER_PALETTE.white,
    fontVariant: ["tabular-nums"],
  },
  hdBadge: {
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.75)",
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  hdText: {
    fontSize: 10,
    fontWeight: "700",
    color: VIDEO_PLAYER_PALETTE.white,
  },

  // Scrollable body below the pinned video
  scrollBody: {
    flex: 1,
    backgroundColor: VIDEO_PLAYER_PALETTE.bg,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 32,
    gap: 13,
  },

  title: {
    fontSize: 21,
    fontWeight: "800",
    color: VIDEO_PLAYER_PALETTE.ink,
    lineHeight: 27,
    letterSpacing: -0.3,
  },
  metaChipsRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  chipPill: {
    backgroundColor: "#ECECE7",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  chipPillText: {
    fontSize: 12,
    fontWeight: "600",
    color: VIDEO_PLAYER_PALETTE.ink,
  },
  metaDotText: {
    fontSize: 12,
    color: VIDEO_PLAYER_PALETTE.muted,
    fontWeight: "500",
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flexWrap: "wrap",
  },
  ratingBold: {
    fontSize: 12.5,
    fontWeight: "700",
    color: VIDEO_PLAYER_PALETTE.ink,
  },
  ratingMuted: {
    fontSize: 12.5,
    color: VIDEO_PLAYER_PALETTE.muted,
  },

  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: VIDEO_PLAYER_PALETTE.border,
  },

  hostRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  hostAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: VIDEO_PLAYER_PALETTE.greenSoft,
  },
  hostMeta: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  hostName: {
    fontSize: 14.5,
    fontWeight: "700",
    color: VIDEO_PLAYER_PALETTE.ink,
  },
  hostRole: {
    fontSize: 12.5,
    color: VIDEO_PLAYER_PALETTE.muted,
  },

  // Action strip: Play Now + Like + Download Offline (all guaranteed to fit)
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  playNowBtn: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: VIDEO_PLAYER_PALETTE.green,
  },
  playNowText: {
    fontSize: 14,
    fontWeight: "700",
    color: VIDEO_PLAYER_PALETTE.white,
    flexShrink: 1,
  },
  likeBtn: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 22,
    backgroundColor: VIDEO_PLAYER_PALETTE.surface,
    borderWidth: 1,
    borderColor: VIDEO_PLAYER_PALETTE.border,
  },
  likeBtnActive: {
    backgroundColor: VIDEO_PLAYER_PALETTE.greenSoft,
    borderColor: VIDEO_PLAYER_PALETTE.green,
  },
  likeCountText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: VIDEO_PLAYER_PALETTE.ink,
  },
  downloadBtn: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 22,
    backgroundColor: VIDEO_PLAYER_PALETTE.surface,
    borderWidth: 1,
    borderColor: VIDEO_PLAYER_PALETTE.border,
  },
  downloadText: {
    fontSize: 12,
    fontWeight: "700",
    color: VIDEO_PLAYER_PALETTE.accentOrange,
  },

  // Related / Upcoming Videos
  relatedSection: {
    gap: 10,
    paddingTop: 2,
  },
  relatedHeading: {
    fontSize: 16,
    fontWeight: "800",
    color: VIDEO_PLAYER_PALETTE.ink,
  },
  relatedList: {
    gap: 10,
    paddingRight: 4,
  },
  relatedCard: {
    width: 136,
    flexShrink: 0,
    gap: 6,
  },
  relatedThumbWrap: {
    width: 136,
    height: 82,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#E2E6E4",
    position: "relative",
  },
  relatedThumb: {
    width: "100%",
    height: "100%",
  },
  durationPill: {
    position: "absolute",
    right: 6,
    bottom: 6,
    backgroundColor: "rgba(18, 22, 20, 0.78)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  durationPillText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: VIDEO_PLAYER_PALETTE.white,
  },
  relatedTitle: {
    fontSize: 12.5,
    fontWeight: "700",
    color: VIDEO_PLAYER_PALETTE.ink,
    lineHeight: 16.5,
  },
});
