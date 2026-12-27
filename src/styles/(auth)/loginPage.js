import { StyleSheet } from "react-native";

export const LOGIN_PALETTE = {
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

export const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: LOGIN_PALETTE.accent },

  header: { alignItems: "center", overflow: "hidden" },
  brand: {
    fontSize: 22,
    fontWeight: "900",
    color: LOGIN_PALETTE.iconCircleBg,
    letterSpacing: -0.5,
  },
  heroWrap: { marginTop: 8, alignItems: "center" },
  backButton: {
    position: "absolute",
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: LOGIN_PALETTE.iconCircleBg,
    borderWidth: 1,
    borderColor: LOGIN_PALETTE.border,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: LOGIN_PALETTE.support,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },

  sheet: {
    flex: 1,
    backgroundColor: LOGIN_PALETTE.cardBg,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    overflow: "hidden",
    borderTopWidth: 1,
    borderColor: LOGIN_PALETTE.border,
  },
  sheetContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 28,
  },
  column: { width: "100%", maxWidth: 460, gap: 18 },

  title: {
    fontSize: 28,
    fontWeight: "900",
    color: LOGIN_PALETTE.support,
    letterSpacing: -0.5,
  },
  subtitle: { marginTop: 4, fontSize: 14, color: LOGIN_PALETTE.mutedText },

  form: { gap: 14 },
  fieldError: {
    marginTop: 6,
    marginLeft: 4,
    fontSize: 12,
    fontWeight: "600",
    color: "#DC2626",
  },
  eye: { padding: 4 },

  errorBanner: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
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

  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  footerText: { fontSize: 14, color: LOGIN_PALETTE.mutedText },
  footerLink: { fontSize: 14, fontWeight: "800", color: LOGIN_PALETTE.accent },
  forgotRow: { alignItems: "center", marginTop: -6 },
  forgotLink: {
    fontSize: 13,
    fontWeight: "700",
    color: LOGIN_PALETTE.mutedText,
  },
});
