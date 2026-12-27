import { StyleSheet } from "react-native";

export const FORGOT_PALETTE = {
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
  root: { flex: 1, backgroundColor: FORGOT_PALETTE.accent },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  brand: {
    fontSize: 20,
    fontWeight: "900",
    color: FORGOT_PALETTE.iconCircleBg,
    letterSpacing: -0.5,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: FORGOT_PALETTE.iconCircleBg,
    borderWidth: 1,
    borderColor: FORGOT_PALETTE.border,
    alignItems: "center",
    justifyContent: "center",
  },
  sheet: {
    flex: 1,
    backgroundColor: FORGOT_PALETTE.cardBg,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    overflow: "hidden",
    borderTopWidth: 1,
    borderColor: FORGOT_PALETTE.border,
  },
  sheetContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  column: { width: "100%", maxWidth: 460, alignSelf: "center", gap: 16 },
  title: {
    fontSize: 28,
    fontWeight: "900",
    color: FORGOT_PALETTE.support,
    letterSpacing: -0.5,
  },
  subtitle: { fontSize: 14, color: FORGOT_PALETTE.mutedText, lineHeight: 20 },
  fieldError: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: "600",
    color: "#DC2626",
  },
  secondaryLinkBtn: { alignItems: "center", paddingVertical: 6 },
  secondaryLinkText: {
    fontSize: 13,
    fontWeight: "700",
    color: FORGOT_PALETTE.accent,
  },
});
