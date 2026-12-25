import { StyleSheet } from "react-native";

export const PLAYER_PALETTE = {
  bg: "#F4F3EE",
  surface: "#FFFFFF",
  teal: "#1E6B5C",
  tealSoft: "#DCECE7",
  ink: "#16201D",
  muted: "#65716D",
  border: "#DDDCD5",
  waveActive: "#4B8E82",
  waveIdle: "#D6D7D2",
  white: "#FFFFFF",
};

export const audioPlayerStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: PLAYER_PALETTE.bg,
  },
  container: {
    flex: 1,
    paddingHorizontal: 22,
    justifyContent: "space-between",
    paddingBottom: 28,
  },

  // Top bar
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 15.5,
    fontWeight: "600",
    color: PLAYER_PALETTE.ink,
    marginHorizontal: 8,
  },
  headerRightGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },

  // Artwork
  artworkWrap: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 8,
  },
  artworkCard: {
    width: 286,
    height: 286,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: PLAYER_PALETTE.tealSoft,
    shadowColor: "#10221D",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
    elevation: 8,
  },
  artworkImage: {
    width: "100%",
    height: "100%",
  },

  // Track metadata & quick actions
  metaBlock: {
    alignItems: "center",
    gap: 6,
  },
  trackTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: PLAYER_PALETTE.ink,
    textAlign: "center",
    letterSpacing: -0.3,
  },
  trackSubtitle: {
    fontSize: 13.5,
    color: PLAYER_PALETTE.muted,
    textAlign: "center",
  },
  quickActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 28,
    marginTop: 12,
  },
  quickActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  quickActionLabel: {
    fontSize: 13.5,
    fontWeight: "600",
    color: PLAYER_PALETTE.muted,
  },

  // Waveform & scrubber
  waveformBlock: {
    gap: 6,
  },
  waveformTrack: {
    height: 76,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    position: "relative",
    paddingHorizontal: 2,
  },
  waveBar: {
    width: 3,
    borderRadius: 2,
  },
  playheadLine: {
    position: "absolute",
    top: 4,
    bottom: 4,
    width: 2,
    backgroundColor: PLAYER_PALETTE.teal,
    borderRadius: 1,
    marginLeft: -1,
  },
  scrubberRow: {
    position: "relative",
    height: 22,
    justifyContent: "center",
  },
  scrubberRail: {
    height: 3,
    borderRadius: 2,
    backgroundColor: PLAYER_PALETTE.waveIdle,
    overflow: "hidden",
  },
  scrubberFill: {
    height: "100%",
    backgroundColor: PLAYER_PALETTE.teal,
  },
  scrubberThumb: {
    position: "absolute",
    width: 13,
    height: 13,
    borderRadius: 6.5,
    backgroundColor: PLAYER_PALETTE.teal,
    marginLeft: -6.5,
    borderWidth: 2,
    borderColor: PLAYER_PALETTE.bg,
  },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  timeText: {
    fontSize: 12,
    fontWeight: "600",
    color: PLAYER_PALETTE.muted,
    fontVariant: ["tabular-nums"],
  },

  // Transport controls
  transportRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 6,
    marginTop: 4,
  },
  transportSideBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  playPauseBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: PLAYER_PALETTE.teal,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#14493E",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 6,
  },
});
