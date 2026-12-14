import { Platform, StyleSheet } from "react-native";

export const PALETTE = {
  background: "#FBF9F6",
  surface: "#FFFFFF",
  surfaceAlt: "#F4F1EA",
  border: "#E6E2DA",
  accent: "#2E7D6B",
  accentSoft: "#E5F2EE",
  support: "#2D264B",
  textPrimary: "#1E1B2E",
  textSecondary: "#4A465C",
  mutedText: "#6E6A7C",
  danger: "#D94F4F",
  white: "#FFFFFF",
};

export const HERO_HEIGHT = 290;

export const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: PALETTE.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: PALETTE.background,
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: PALETTE.mutedText,
  },
  errorText: {
    fontSize: 15,
    color: PALETTE.danger,
    textAlign: "center",
    marginVertical: 12,
  },
  backButton: {
    backgroundColor: PALETTE.accent,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 999,
  },
  backButtonText: {
    color: PALETTE.white,
    fontWeight: "700",
  },

  // Fixed poster background layer - full poster, no cropping
  fixedHeroLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: HERO_HEIGHT,
    backgroundColor: "#0E100F",
    overflow: "hidden",
    zIndex: 5,
  },
  fixedHeroTouchable: {
    flex: 1,
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  fixedHeroImage: {
    width: "100%",
    height: "100%",
    alignSelf: "center",
    resizeMode: "contain",
  },
  fixedHeroPlaceholder: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: PALETTE.accentSoft,
  },
  placeholderCategory: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: "600",
    color: PALETTE.accent,
  },
  fixedHeroDim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(24, 28, 26, 0.18)",
  },

  // Top navigation bar
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    zIndex: 20,
  },
  topLeftGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  topActionsRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  circleIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: PALETTE.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: PALETTE.border,
    ...Platform.select({
      ios: {
        shadowColor: "#1E1B2E",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  stickyMiniPosterWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: PALETTE.border,
    backgroundColor: PALETTE.surface,
    ...Platform.select({
      ios: {
        shadowColor: "#1E1B2E",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 5,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  stickyMiniPosterImage: {
    width: "100%",
    height: "100%",
  },

  // Scrollable content sheet
  scrollView: {
    flex: 1,
    backgroundColor: "transparent",
    zIndex: 10,
  },
  heroSpacer: {
    height: HERO_HEIGHT - 22,
  },
  sheetContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: PALETTE.background,
    paddingHorizontal: 18,
    paddingTop: 22,
    borderTopWidth: 1,
    borderColor: PALETTE.border,
  },
  categoryPill: {
    alignSelf: "flex-start",
    backgroundColor: PALETTE.accent,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 10,
  },
  categoryPillText: {
    fontSize: 12,
    fontWeight: "700",
    color: PALETTE.white,
    letterSpacing: 0.2,
  },
  programTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: PALETTE.textPrimary,
    lineHeight: 28,
    marginBottom: 12,
  },

  // Schedule, Mode & Location/Link with opaque masks
  metaList: {
    gap: 10,
    marginBottom: 16,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 24,
  },
  metaText: {
    flex: 1,
    fontSize: 13.5,
    color: PALETTE.textSecondary,
    lineHeight: 19,
  },
  metaLinkText: {
    color: PALETTE.accent,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  metaValueWrap: {
    flex: 1,
    minHeight: 24,
    position: "relative",
    justifyContent: "center",
  },
  opaqueMaskCover: {
    ...StyleSheet.absoluteFillObject,
    opacity: 1,
    backgroundColor: PALETTE.surfaceAlt,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingHorizontal: 8,
    justifyContent: "center",
  },
  opaqueMaskLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: PALETTE.mutedText,
  },

  // Enrollment & spots count
  enrollmentRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  enrollmentSummary: {
    fontSize: 13,
    fontWeight: "600",
    color: PALETTE.textSecondary,
  },
  enrollmentHighlight: {
    color: PALETTE.accent,
    fontWeight: "700",
  },

  // Per-widget error banner
  sliceErrorBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    backgroundColor: PALETTE.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE.danger,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  sliceErrorLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  sliceErrorText: {
    flex: 1,
    fontSize: 12.5,
    color: PALETTE.danger,
    fontWeight: "500",
  },

  // Sections (About, Facilitator, Invigilators, Timetable)
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: "700",
    color: PALETTE.textPrimary,
    marginBottom: 8,
  },
  aboutBody: {
    fontSize: 14,
    color: PALETTE.textSecondary,
    lineHeight: 21,
  },
  readMoreLink: {
    fontSize: 14,
    fontWeight: "700",
    color: PALETTE.accent,
  },
  facilitatorCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: PALETTE.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 12,
  },
  facilitatorLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 12,
  },
  facilitatorAvatarWrap: {
    position: "relative",
    width: 46,
    height: 46,
  },
  facilitatorAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: PALETTE.accentSoft,
  },
  facilitatorAvatarFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  verifiedBadge: {
    position: "absolute",
    bottom: -1,
    right: -1,
    width: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: PALETTE.accent,
    borderWidth: 1.5,
    borderColor: PALETTE.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  facilitatorInfo: {
    flex: 1,
    gap: 2,
  },
  facilitatorName: {
    fontSize: 14.5,
    fontWeight: "700",
    color: PALETTE.textPrimary,
  },
  facilitatorRole: {
    fontSize: 12.5,
    color: PALETTE.mutedText,
  },
  facilitatorActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  contactActionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: PALETTE.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  timetableCard: {
    backgroundColor: PALETTE.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PALETTE.border,
    overflow: "hidden",
  },
  timetableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  timetableRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.border,
  },
  sessionBadge: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: PALETTE.accentSoft,
    minWidth: 74,
    alignItems: "center",
  },
  sessionBadgeText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: PALETTE.accent,
  },
  timetableContent: {
    flex: 1,
    gap: 2,
  },
  timetableTopic: {
    fontSize: 13.5,
    fontWeight: "700",
    color: PALETTE.textPrimary,
  },
  timetableSlot: {
    fontSize: 12,
    color: PALETTE.mutedText,
  },

  // Bottom bar (pinned to bottom of screen since tabBar is hidden on this route)
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: PALETTE.surface,
    borderTopWidth: 1,
    borderTopColor: PALETTE.border,
    paddingHorizontal: 18,
    paddingTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
    zIndex: 15,
    ...Platform.select({
      ios: {
        shadowColor: "#1E1B2E",
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  priceCol: {
    flex: 1,
  },
  priceCaption: {
    fontSize: 12,
    color: PALETTE.mutedText,
    marginBottom: 2,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  priceValue: {
    fontSize: 19,
    fontWeight: "800",
    color: PALETTE.textPrimary,
  },
  priceUnit: {
    fontSize: 12.5,
    color: PALETTE.mutedText,
  },
  ctaButton: {
    backgroundColor: PALETTE.accent,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 156,
  },
  ctaButtonRegistered: {
    backgroundColor: PALETTE.accentSoft,
    borderWidth: 1,
    borderColor: PALETTE.accent,
  },
  ctaButtonText: {
    fontSize: 14.5,
    fontWeight: "700",
    color: PALETTE.white,
  },
  ctaButtonTextRegistered: {
    color: PALETTE.accent,
  },

  // Fullscreen poster modal
  fullscreenBackdrop: {
    flex: 1,
    width: "100%",
    height: "100%",
    backgroundColor: "#0E100F",
    justifyContent: "space-between",
  },
  fullscreenTopBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    zIndex: 10,
  },
  fullscreenCloseBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  fullscreenDownloadBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: PALETTE.accent,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  fullscreenDownloadText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: PALETTE.white,
  },
  fullscreenImageWrap: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  fullscreenCaptionBar: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  fullscreenTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: PALETTE.white,
    textAlign: "center",
  },
});
