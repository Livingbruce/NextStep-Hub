import { StyleSheet } from "react-native";

export const SIGNUP_PALETTE = {
  mainBg: "#F7F8FA",
  cardBg: "#FBF9F6",
  support: "#2D264B",
  mutedText: "#5A5475",
  accent: "#2E7D6B",
  accentSoft: "#E5F2EE",
  avatarTint: "#E5F2EE",
  iconCircleBg: "#FFFFFF",
  border: "#E6E2DA",
  dotAlert: "#D97706",
  gradient: ["#3D9A84", "#2E7D6B", "#1F5C4E"],
};

export const ACCENT = SIGNUP_PALETTE.accent;
export const INK = SIGNUP_PALETTE.support;

export const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: ACCENT },

  /* ---------- Header ---------- */
  header: { overflow: "hidden" },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: SIGNUP_PALETTE.iconCircleBg,
    borderWidth: 1,
    borderColor: SIGNUP_PALETTE.border,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: INK,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  backSpacer: { width: 40, height: 40 },
  headerTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: SIGNUP_PALETTE.iconCircleBg,
    letterSpacing: -0.4,
  },
  stepPill: {
    minWidth: 40,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  stepPillText: {
    fontSize: 12,
    fontWeight: "800",
    color: SIGNUP_PALETTE.iconCircleBg,
  },

  /* ---------- Step indicator ---------- */
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 30,
    marginTop: 16,
  },
  stepNodeWrap: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNode: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNodeText: { fontSize: 13, fontWeight: "900" },
  stepLabel: {
    position: "absolute",
    top: 36,
    left: -30,
    width: 90,
    textAlign: "center",
    fontSize: 11,
    fontWeight: "700",
    color: "rgba(255,255,255,0.75)",
  },
  stepLabelActive: { color: SIGNUP_PALETTE.iconCircleBg, fontWeight: "900" },
  stepLine: {
    flex: 1,
    height: 3,
    marginHorizontal: 8,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.3)",
    overflow: "hidden",
  },
  stepLineFill: {
    height: "100%",
    backgroundColor: SIGNUP_PALETTE.iconCircleBg,
  },

  /* ---------- Sheet ---------- */
  sheet: {
    flex: 1,
    backgroundColor: SIGNUP_PALETTE.cardBg,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    overflow: "hidden",
    borderTopWidth: 1,
    borderColor: SIGNUP_PALETTE.border,
  },
  sheetContent: { flexGrow: 1, alignItems: "center", paddingTop: 26 },
  column: { width: "100%", maxWidth: 480 },

  stepTitle: {
    fontSize: 26,
    fontWeight: "900",
    color: INK,
    letterSpacing: -0.5,
  },
  stepSubtitle: {
    marginTop: 4,
    fontSize: 14,
    color: SIGNUP_PALETTE.mutedText,
    lineHeight: 20,
  },

  rolePill: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: SIGNUP_PALETTE.accentSoft,
    borderWidth: 1,
    borderColor: SIGNUP_PALETTE.border,
  },
  rolePillText: { fontSize: 12, fontWeight: "800", color: INK },

  form: { gap: 16, marginTop: 20 },

  /* ---------- Fields ---------- */
  fieldError: {
    marginTop: 6,
    marginLeft: 4,
    fontSize: 12,
    fontWeight: "600",
    color: "#DC2626",
  },
  eye: { padding: 4 },
  matchIcon: { marginRight: 6 },

  groupLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  groupLabel: { fontSize: 14, fontWeight: "800", color: INK },
  requiredStar: { color: "#DC2626", fontWeight: "800" },

  /* ---------- Chips ---------- */
  chipsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
    color: SIGNUP_PALETTE.mutedText,
  },
  chipTextSelected: { color: ACCENT, fontWeight: "800" },

  /* ---------- Password strength ---------- */
  strengthWrap: { marginTop: 10, marginHorizontal: 2 },
  strengthRow: { flexDirection: "row", gap: 6 },
  strengthSegment: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    backgroundColor: SIGNUP_PALETTE.border,
    overflow: "hidden",
  },
  strengthFill: { flex: 1, borderRadius: 3 },
  strengthLabel: { marginTop: 6, fontSize: 12, fontWeight: "700" },

  /* ---------- Specializations ---------- */
  specRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  specRemove: {
    width: 44,
    height: 60,
    borderRadius: 16,
    backgroundColor: "#FEF2F2",
    alignItems: "center",
    justifyContent: "center",
  },
  addSpecButton: { flexDirection: "row", alignItems: "center", gap: 4 },
  addSpecText: { fontSize: 13, fontWeight: "800", color: ACCENT },

  /* ---------- Messages ---------- */
  errorBanner: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
    marginTop: 16,
    borderRadius: 14,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
  },
  errorText: {
    fontSize: 13,
    lineHeight: 19,
    color: "#991B1B",
    fontWeight: "500",
  },
  errorAction: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: "800",
    color: "#DC2626",
  },

  noteRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  noteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: SIGNUP_PALETTE.mutedText,
  },

  linkRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
    paddingTop: 4,
  },
  linkText: { fontSize: 14, color: SIGNUP_PALETTE.mutedText },
  linkAccent: { fontSize: 14, fontWeight: "800", color: ACCENT },

  /* ---------- Sticky footer ---------- */
  footer: {
    alignItems: "center",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: SIGNUP_PALETTE.border,
    backgroundColor: SIGNUP_PALETTE.cardBg,
  },
  footerInner: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
    maxWidth: 480,
  },
  footerBack: { flex: 0.8 },
  footerNext: { flex: 1.4 },

  /* ---------- Success ---------- */
  successWrap: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 24,
    gap: 14,
  },
  successBadgeBox: {
    width: 110,
    height: 110,
    alignItems: "center",
    justifyContent: "center",
  },
  successBadge: {
    width: 92,
    height: 92,
    borderRadius: 46,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  successTitle: {
    fontSize: 26,
    fontWeight: "900",
    color: INK,
    textAlign: "center",
    letterSpacing: -0.5,
  },
  successBody: {
    fontSize: 14,
    lineHeight: 21,
    color: SIGNUP_PALETTE.mutedText,
    textAlign: "center",
    paddingHorizontal: 8,
  },
  successNotice: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
    borderRadius: 14,
    backgroundColor: "#FEF3C7",
    borderWidth: 1,
    borderColor: "#F59E0B",
  },
  successNoticeText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: SIGNUP_PALETTE.dotAlert,
  },
  confettiPiece: { position: "absolute" },
});
