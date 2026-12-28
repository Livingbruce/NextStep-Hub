import { StyleSheet } from "react-native";
import { PROGRAM_TOKENS as T } from "../programs";

export const participantsModalStyles = StyleSheet.create({
  summary: {
    flexDirection: "row",
    gap: 10,
  },
  summaryBox: {
    flex: 1,
    backgroundColor: T.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: T.border,
    padding: 12,
  },
  summaryNum: {
    fontSize: 21,
    fontWeight: "800",
    color: T.ink,
  },
  summaryNumOk: {
    color: T.accentDeep,
  },
  summaryLabel: {
    fontSize: 12,
    color: T.inkMuted,
    fontWeight: "600",
  },
  person: {
    backgroundColor: T.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: T.border,
    padding: 14,
  },
  personTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: T.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 13,
    fontWeight: "800",
    color: T.accentDeep,
  },
  personName: {
    fontSize: 15,
    fontWeight: "700",
    color: T.ink,
  },
  status: {
    alignSelf: "flex-start",
    fontSize: 11,
    fontWeight: "700",
    color: T.amber,
    backgroundColor: T.amberSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 3,
    overflow: "hidden",
  },
  statusOk: {
    color: T.accentDeep,
    backgroundColor: T.accentSoft,
  },
  details: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: T.border,
    gap: 6,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  detailText: {
    fontSize: 13,
    color: T.inkMuted,
    flex: 1,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 9,
    borderRadius: 10,
  },
  markBtn: {
    backgroundColor: T.accentSoft,
  },
  markBtnDisabled: {
    backgroundColor: T.surfaceAlt,
  },
  markBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: T.accentDeep,
  },
  markBtnTextDisabled: {
    color: T.inkSubtle,
  },
  removeBtn: {
    backgroundColor: T.dangerSoft,
  },
  removeBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: T.danger,
  },
});
