import { StyleSheet } from "react-native";
import { PROGRAM_TOKENS as T } from "../programs";

export const timetableStyles = StyleSheet.create({
  container: {
    marginTop: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: T.border,
    backgroundColor: T.bg,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderTopWidth: 1,
    borderTopColor: T.border,
  },
  rowFirst: {
    borderTopWidth: 0,
  },
  rowToday: {
    backgroundColor: T.surface,
  },
  dayBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: T.surfaceAlt,
  },
  dayBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    color: T.inkMuted,
  },
  dayBadgeTextActive: {
    color: "#FFFFFF",
  },
  dateText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: T.ink,
  },
  timeText: {
    fontSize: 12.5,
    color: T.inkMuted,
    flexShrink: 1,
  },
  todayTag: {
    fontSize: 11,
    fontWeight: "800",
  },
});
