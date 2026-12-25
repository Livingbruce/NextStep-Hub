import { StyleSheet } from "react-native";

export const AUDIO_PALETTE = {
  bg: "#F4F8F6",
  surface: "#FFFFFF",
  green: "#2E7D6B",
  greenDark: "#215E50",
  greenSoft: "#E2EFEA",
  greenTint: "#D4E7E0",
  ink: "#16231F",
  muted: "#5D6F69",
  border: "#DCE6E2",
  gold: "#EAB308",
  amberSoft: "#FDF3DC",
  amberText: "#9A6700",
  white: "#FFFFFF",
};

const FADE_ALPHAS = [0.03, 0.08, 0.15, 0.24, 0.35, 0.48, 0.62, 0.76, 0.9, 1.0];

export const audioStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: AUDIO_PALETTE.bg,
  },

  // Sticky top bar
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

  // Pinned hero banner
  stickyHeroWrap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 228,
    zIndex: 0,
  },
  heroBanner: {
    flex: 1,
    position: "relative",
    overflow: "hidden",
    backgroundColor: "#2E7D6B",
  },
  heroBannerImage: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.45,
  },
  heroBannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(36, 102, 87, 0.55)",
  },
  heroBottomFade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 112,
    flexDirection: "column",
  },
  fadeSlice: {
    flex: 1,
    width: "100%",
  },

  scrollOverlay: {
    zIndex: 1,
  },
  heroSpacer: {
    height: 168,
  },
  bodySheet: {
    backgroundColor: AUDIO_PALETTE.bg,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 12,
  },

  // Poster + Series Metadata
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 13,
    marginTop: -46,
  },
  posterCard: {
    width: 136,
    height: 196,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#1D3C36",
    borderWidth: 2,
    borderColor: AUDIO_PALETTE.white,
    shadowColor: "#0E211C",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 5,
    flexShrink: 0,
  },
  posterImage: {
    width: "100%",
    height: "100%",
  },
  posterScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(18, 39, 35, 0.36)",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  posterHeaderText: {
    fontSize: 12,
    fontWeight: "800",
    color: AUDIO_PALETTE.white,
    textAlign: "center",
    lineHeight: 15,
    letterSpacing: 0.4,
  },
  posterSubText: {
    fontSize: 10.5,
    fontWeight: "600",
    color: "rgba(255,255,255,0.92)",
    marginTop: 2,
  },
  posterPlayCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "rgba(24, 34, 31, 0.58)",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.85)",
    alignItems: "center",
    justifyContent: "center",
  },
  posterFooterText: {
    fontSize: 8.5,
    fontWeight: "700",
    letterSpacing: 0.9,
    color: AUDIO_PALETTE.white,
    textAlign: "center",
  },

  metaCol: {
    flex: 1,
    minWidth: 0,
    paddingTop: 4,
    gap: 4,
  },
  typePill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: AUDIO_PALETTE.green,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
  },
  typePillText: {
    fontSize: 12,
    fontWeight: "700",
    color: AUDIO_PALETTE.white,
  },
  seriesTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: AUDIO_PALETTE.ink,
    lineHeight: 24,
    letterSpacing: -0.3,
    marginTop: 2,
  },
  seriesSubtitle: {
    fontSize: 13,
    color: AUDIO_PALETTE.muted,
    lineHeight: 17,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 1,
  },
  authorName: {
    fontSize: 12.5,
    fontWeight: "700",
    color: AUDIO_PALETTE.ink,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 1,
    flexWrap: "nowrap",
  },
  ratingText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: AUDIO_PALETTE.ink,
    flexShrink: 0,
  },
  pipeDivider: {
    color: AUDIO_PALETTE.border,
    fontSize: 12,
  },
  listensText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: AUDIO_PALETTE.muted,
    flexShrink: 0,
  },
  countPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AUDIO_PALETTE.greenSoft,
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 8,
    marginTop: 3,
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
    height: 15,
    backgroundColor: "#C3D8D0",
  },
  countText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: AUDIO_PALETTE.ink,
  },

  // Action buttons & segmented mode bar
  primaryCtaBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: AUDIO_PALETTE.green,
    height: 48,
    borderRadius: 15,
  },
  primaryCtaText: {
    fontSize: 16,
    fontWeight: "800",
    color: AUDIO_PALETTE.white,
  },
  secondaryOutlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: AUDIO_PALETTE.surface,
    height: 46,
    borderRadius: 15,
    borderWidth: 1.2,
    borderColor: AUDIO_PALETTE.green,
  },
  secondaryOutlineText: {
    fontSize: 14.5,
    fontWeight: "700",
    color: AUDIO_PALETTE.ink,
  },
  modeBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: AUDIO_PALETTE.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: AUDIO_PALETTE.border,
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
    backgroundColor: AUDIO_PALETTE.green,
  },
  modeTabText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: AUDIO_PALETTE.ink,
  },
  modeTabTextActive: {
    color: AUDIO_PALETTE.white,
  },

  // Free & Premium Audio cards
  sectionCard: {
    backgroundColor: AUDIO_PALETTE.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: AUDIO_PALETTE.border,
    padding: 14,
    gap: 10,
  },
  sectionTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: AUDIO_PALETTE.ink,
  },
  sectionSubtitle: {
    fontSize: 12.5,
    color: AUDIO_PALETTE.muted,
    lineHeight: 17,
  },
  freeBadge: {
    backgroundColor: AUDIO_PALETTE.greenSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  freeBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: AUDIO_PALETTE.green,
  },
  priceBadge: {
    backgroundColor: AUDIO_PALETTE.amberSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  priceBadgeText: {
    fontSize: 12,
    fontWeight: "800",
    color: AUDIO_PALETTE.amberText,
  },

  trackRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: AUDIO_PALETTE.border,
  },
  trackRowFirst: {
    borderTopWidth: 0,
    paddingTop: 2,
  },
  trackThumbWrap: {
    width: 96,
    height: 54,
    borderRadius: 10,
    overflow: "hidden",
    position: "relative",
    backgroundColor: AUDIO_PALETTE.greenSoft,
    flexShrink: 0,
  },
  trackThumb: {
    width: "100%",
    height: "100%",
  },
  trackPlayOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(18, 28, 25, 0.28)",
    alignItems: "center",
    justifyContent: "center",
  },
  trackPlayCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.22)",
    borderWidth: 1.5,
    borderColor: AUDIO_PALETTE.white,
    alignItems: "center",
    justifyContent: "center",
  },
  trackMeta: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  trackTitle: {
    fontSize: 13.5,
    fontWeight: "800",
    color: AUDIO_PALETTE.ink,
  },
  trackSub: {
    fontSize: 12,
    color: AUDIO_PALETTE.muted,
    fontWeight: "500",
  },
  trackDownloadBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  unlockBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: AUDIO_PALETTE.greenSoft,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 13,
    marginTop: 2,
  },
  unlockBannerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  unlockBannerText: {
    fontSize: 13,
    fontWeight: "700",
    color: AUDIO_PALETTE.ink,
  },

  // About This Audio
  aboutCard: {
    backgroundColor: AUDIO_PALETTE.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: AUDIO_PALETTE.border,
    padding: 15,
    gap: 7,
  },
  aboutHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  aboutTitle: {
    fontSize: 15.5,
    fontWeight: "800",
    color: AUDIO_PALETTE.ink,
  },
  aboutBody: {
    fontSize: 13,
    lineHeight: 19,
    color: "#33443E",
  },
});

export const AUDIO_FADE_SLICES = FADE_ALPHAS.map((alpha) => ({
  backgroundColor: `rgba(244, 248, 246, ${alpha})`,
}));
