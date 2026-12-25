import { StyleSheet } from "react-native";

export const VIDEO_PALETTE = {
  bg: "#F6FAF8",
  surface: "#FFFFFF",
  green: "#2E7D6B",
  greenDark: "#215E50",
  greenSoft: "#E4EFEA",
  greenTint: "#D8E8E2",
  ink: "#16231F",
  muted: "#5D6F69",
  border: "#DCE6E2",
  gold: "#EAB308",
  white: "#FFFFFF",
};

const FADE_ALPHAS = [0.03, 0.08, 0.15, 0.24, 0.35, 0.48, 0.62, 0.76, 0.9, 1.0];

export const videoStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: VIDEO_PALETTE.bg,
  },

  // Sticky top action row (back, bookmark, share)
  stickyTopBarWrap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  heroTopBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  heroActionsRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  iconLayer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },

  // Pinned hero banner behind overlapping scroll content
  stickyHeroWrap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 232,
    zIndex: 0,
  },
  heroBanner: {
    flex: 1,
    position: "relative",
    overflow: "hidden",
    backgroundColor: "#2C5951",
  },
  heroBannerImage: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.44,
  },
  heroBannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(31, 79, 71, 0.48)",
  },
  heroBottomFade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 116,
    flexDirection: "column",
  },
  fadeSlice: {
    flex: 1,
    width: "100%",
  },
  bannerCenterPlayWrap: {
    position: "absolute",
    top: 74,
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  bannerPlayCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "rgba(255, 255, 255, 0.62)",
    alignItems: "center",
    justifyContent: "center",
  },

  scrollOverlay: {
    zIndex: 1,
  },
  heroSpacer: {
    height: 178,
  },
  bodySheet: {
    backgroundColor: VIDEO_PALETTE.bg,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 10,
  },

  // Overlapping poster + compressed title metadata
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginTop: -46,
  },
  posterCard: {
    width: 132,
    height: 188,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#1E3A35",
    borderWidth: 2.5,
    borderColor: VIDEO_PALETTE.white,
    shadowColor: "#0E211C",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
    elevation: 6,
    flexShrink: 0,
  },
  posterImage: {
    width: "100%",
    height: "100%",
  },
  posterOverlayBadge: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(15, 27, 24, 0.22)",
  },
  posterPlayCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(20, 31, 28, 0.65)",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.85)",
    alignItems: "center",
    justifyContent: "center",
  },
  posterFooterText: {
    position: "absolute",
    left: 6,
    right: 6,
    bottom: 8,
    fontSize: 8.5,
    fontWeight: "700",
    letterSpacing: 1.0,
    color: "rgba(255,255,255,0.94)",
    textAlign: "center",
  },

  metaCol: {
    flex: 1,
    minWidth: 0,
    paddingTop: 6,
    gap: 4,
  },
  typePill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: VIDEO_PALETTE.greenSoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  typePillText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: VIDEO_PALETTE.green,
  },
  seriesTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: VIDEO_PALETTE.ink,
    lineHeight: 23,
    letterSpacing: -0.3,
    marginTop: 10,
  },
  seriesSubtitle: {
    fontSize: 12,
    color: VIDEO_PALETTE.muted,
    lineHeight: 15,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 1,
  },
  authorName: {
    fontSize: 12,
    fontWeight: "700",
    color: VIDEO_PALETTE.ink,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 1,
    flexWrap: "nowrap",
  },
  ratingText: {
    fontSize: 11,
    fontWeight: "700",
    color: VIDEO_PALETTE.ink,
    flexShrink: 0,
  },
  pipeDivider: {
    color: VIDEO_PALETTE.border,
    fontSize: 11,
  },
  viewsText: {
    fontSize: 11,
    fontWeight: "600",
    color: VIDEO_PALETTE.muted,
    flexShrink: 0,
  },
  countPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: VIDEO_PALETTE.greenSoft,
    borderRadius: 11,
    paddingVertical: 5,
    paddingHorizontal: 7,
    marginTop: 2,
  },
  countHalf: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    minWidth: 0,
  },
  countDivider: {
    width: 1,
    height: 14,
    backgroundColor: "#C3D8D0",
  },
  countText: {
    fontSize: 11,
    fontWeight: "700",
    color: VIDEO_PALETTE.ink,
  },

  // Action buttons
  primaryCtaBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: VIDEO_PALETTE.green,
    height: 46,
    borderRadius: 15,
    marginTop: 2,
  },
  primaryCtaText: {
    fontSize: 15.5,
    fontWeight: "800",
    color: VIDEO_PALETTE.white,
  },
  secondaryOutlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: VIDEO_PALETTE.surface,
    height: 44,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: VIDEO_PALETTE.border,
  },
  secondaryOutlineText: {
    fontSize: 14.5,
    fontWeight: "700",
    color: VIDEO_PALETTE.ink,
  },

  // Read / Watch / Listen segmented bar
  modeBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: VIDEO_PALETTE.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: VIDEO_PALETTE.border,
    padding: 4,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 12,
  },
  modeTabActive: {
    backgroundColor: VIDEO_PALETTE.green,
  },
  modeTabText: {
    fontSize: 13,
    fontWeight: "700",
    color: VIDEO_PALETTE.ink,
  },
  modeTabTextActive: {
    color: VIDEO_PALETTE.white,
  },

  // Series list
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  sectionHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16.5,
    fontWeight: "800",
    color: VIDEO_PALETTE.ink,
  },
  seeAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: "700",
    color: VIDEO_PALETTE.green,
  },

  episodeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: VIDEO_PALETTE.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: VIDEO_PALETTE.border,
    padding: 9,
  },
  episodeThumbWrap: {
    width: 106,
    height: 70,
    borderRadius: 11,
    overflow: "hidden",
    position: "relative",
    backgroundColor: VIDEO_PALETTE.greenSoft,
    flexShrink: 0,
  },
  episodeThumb: {
    width: "100%",
    height: "100%",
  },
  durationBadge: {
    position: "absolute",
    right: 6,
    bottom: 6,
    backgroundColor: "rgba(18, 28, 25, 0.82)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  durationText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: VIDEO_PALETTE.white,
  },
  episodeBody: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  episodeTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: VIDEO_PALETTE.ink,
    lineHeight: 18,
  },
  episodeDesc: {
    fontSize: 12,
    color: VIDEO_PALETTE.muted,
    lineHeight: 16,
  },
  episodePlayBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: VIDEO_PALETTE.greenSoft,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },

  // What You'll Get strip
  perksCard: {
    backgroundColor: VIDEO_PALETTE.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: VIDEO_PALETTE.border,
    padding: 14,
    gap: 12,
  },
  perksHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  perksTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: VIDEO_PALETTE.ink,
  },
  perksGrid: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  perkItem: {
    flex: 1,
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 2,
  },
  perkDivider: {
    width: 1,
    height: 44,
    backgroundColor: VIDEO_PALETTE.border,
  },
  perkLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: VIDEO_PALETTE.muted,
    textAlign: "center",
    lineHeight: 14,
  },

  // About This Resource
  aboutCard: {
    backgroundColor: VIDEO_PALETTE.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: VIDEO_PALETTE.border,
    padding: 16,
    gap: 8,
  },
  aboutHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  aboutTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: VIDEO_PALETTE.ink,
  },
  aboutBody: {
    fontSize: 13.5,
    lineHeight: 20,
    color: "#33443E",
  },
});

export const HERO_FADE_SLICES = FADE_ALPHAS.map((alpha) => ({
  backgroundColor: `rgba(246, 250, 248, ${alpha})`,
}));
