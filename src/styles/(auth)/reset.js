import { StyleSheet } from "react-native";

export const RESET_PALETTE = {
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
  root: { flex: 1, backgroundColor: RESET_PALETTE.accent },
  header: { alignItems: "center", paddingBottom: 20 },
  brand: {
    fontSize: 20,
    fontWeight: "900",
    color: RESET_PALETTE.iconCircleBg,
    letterSpacing: -0.5,
  },
  sheet: {
    flex: 1,
    backgroundColor: RESET_PALETTE.cardBg,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    overflow: "hidden",
    borderTopWidth: 1,
    borderColor: RESET_PALETTE.border,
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
    color: RESET_PALETTE.support,
    letterSpacing: -0.5,
  },
  subtitle: { fontSize: 14, color: RESET_PALETTE.mutedText, lineHeight: 20 },
  fieldError: { fontSize: 12, fontWeight: "600", color: "#DC2626" },
  secondaryLinkBtn: { alignItems: "center", paddingVertical: 6 },
  secondaryLinkText: {
    fontSize: 13,
    fontWeight: "700",
    color: RESET_PALETTE.accent,
  },
});
