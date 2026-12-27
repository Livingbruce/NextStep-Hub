import { StyleSheet } from "react-native";

export const PALETTE = {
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
  container: { flex: 1, backgroundColor: PALETTE.accent },

  topSection: {
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 0,
  },
  brand: {
    fontSize: 22,
    fontWeight: "900",
    color: PALETTE.iconCircleBg,
    letterSpacing: -0.5,
  },

  bottomSheet: {
    flex: 1,
    backgroundColor: PALETTE.cardBg,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    overflow: "hidden",
    borderTopWidth: 1,
    borderColor: PALETTE.border,
  },
  sheetContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingTop: 28,
  },
  column: {
    width: "100%",
    gap: 20,
    alignItems: "center",
  },

  headlineBlock: { alignItems: "center", gap: 12 },
  titleLine: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    columnGap: 7,
  },
  title: {
    fontWeight: "900",
    color: PALETTE.support,
    textAlign: "center",
  },

  rotatingBlock: { alignItems: "center", alignSelf: "stretch", gap: 2 },
  subtitle: { fontSize: 14, color: PALETTE.mutedText, fontWeight: "500" },
  rotating: { fontSize: 18, fontWeight: "800", color: PALETTE.accent },
  subtitleSmall: {
    marginTop: 8,
    fontSize: 13,
    color: PALETTE.mutedText,
    textAlign: "center",
    lineHeight: 19,
    paddingHorizontal: 8,
  },

  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: PALETTE.accentSoft,
    borderWidth: 1,
    borderColor: PALETTE.border,
  },
  chipText: { fontSize: 12, fontWeight: "600", color: PALETTE.support },

  buttonWrapper: { width: "100%", gap: 12 },

  legalText: {
    fontSize: 11,
    color: PALETTE.mutedText,
    textAlign: "center",
    lineHeight: 16,
  },
  legalLink: { fontWeight: "700", color: PALETTE.support },
});
