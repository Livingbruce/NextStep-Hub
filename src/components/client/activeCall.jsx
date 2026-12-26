import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import {
  DASHBOARD_SCOPES,
  getCachedSliceSync,
  readCachedSliceAsync,
  subscribeDashboardScope,
  syncActiveCallsSlice,
} from "../../../libs/dashboardSync";
import useJoinSession from "../call/useJoinSession";
import Skeleton from "./home/Skeleton";

const PALETTE = {
  cardBg: "#FBF9F6",
  surfaceTint: "#F7F8FA",
  support: "#2D264B",
  mutedText: "#5A5475",
  accent: "#2E7D6B",
  accentSoft: "#E5F2EE",
  border: "#E6E2DA",
  white: "#FFFFFF",
};

function ActiveCallSkeleton() {
  return (
    <View style={styles.listContent}>
      <View style={styles.callItemCard}>
        <View style={styles.callItemTop}>
          <Skeleton width={76} height={20} radius={999} />
          <Skeleton width={64} height={14} radius={6} />
        </View>

        <Skeleton width="84%" height={16} radius={6} />
        <Skeleton width="52%" height={13} radius={6} />
        <Skeleton width="100%" height={36} radius={11} />
      </View>
    </View>
  );
}

export default function ActiveCall({
  visible = false,
  userId = null,
  onClose = () => {},
  onJoinCall = null,
}) {
  const { height } = useWindowDimensions();
  const maxCardHeight = Math.round(height * 0.76);
  const joinInApp = useJoinSession();

  const initialSlice = getCachedSliceSync(
    DASHBOARD_SCOPES.ACTIVE_CALL,
    userId,
    [],
  );

  const [calls, setCalls] = useState(
    Array.isArray(initialSlice.data) ? initialSlice.data : [],
  );

  const [loading, setLoading] = useState(
    Boolean(userId && !Array.isArray(initialSlice.data)),
  );

  const loadOngoingCalls = useCallback(async () => {
    try {
      if (!userId) {
        setCalls([]);
        setLoading(false);
        return;
      }

      const cached = await readCachedSliceAsync(
        DASHBOARD_SCOPES.ACTIVE_CALL,
        userId,
        [],
      );

      if (Array.isArray(cached.data)) {
        setCalls(cached.data);
        setLoading(false);
      } else {
        setLoading(true);
      }

      const result = await syncActiveCallsSlice(userId);

      if (Array.isArray(result?.data)) {
        setCalls(result.data);
      }
    } catch (err) {
      console.error("ActiveCall load error:", err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // Load calls when the modal becomes visible.
  // Deferring execution prevents synchronous state updates inside the effect.
  useEffect(() => {
    if (!visible) return undefined;

    const timer = setTimeout(() => {
      loadOngoingCalls();
    }, 0);

    return () => {
      clearTimeout(timer);
    };
  }, [visible, loadOngoingCalls]);

  // Subscribe to updates from the dashboard synchronization layer.
  useEffect(() => {
    if (!userId) return undefined;

    return subscribeDashboardScope(DASHBOARD_SCOPES.ACTIVE_CALL, (payload) => {
      if (payload.userId && payload.userId !== userId) return;

      if (Array.isArray(payload.data)) {
        setCalls(payload.data);
      }

      setLoading(false);
    });
  }, [userId]);

  const handleJoinPress = (item) => {
    onClose();

    if (typeof onJoinCall === "function") {
      onJoinCall(item);
      return;
    }

    if (item.kind === "event") {
      if (
        item.locationType === "in_app_video" ||
        item.locationType === "in_app_audio"
      ) {
        joinInApp({
          kind: "program",
          roomId: item.rawId,
          role: "client",
          peerName: item.title,
          subtitle: "Live program",
          video: item.locationType === "in_app_video",
        });
        return;
      }

      if (item.locationType === "phone" || item.locationType === "audio") {
        if (!item.locationDetails) {
          Alert.alert("Notice", "The call number is not yet available.");
          return;
        }

        const cleanPhone = item.locationDetails.replace(/[^0-9+]/g, "");

        Linking.openURL(`tel:${cleanPhone}`).catch(() =>
          Alert.alert("Error", "Could not initiate the call."),
        );

        return;
      }

      if (!item.locationDetails) {
        Alert.alert("Notice", "The meeting link is not yet available.");
        return;
      }

      const url = item.locationDetails.startsWith("http")
        ? item.locationDetails
        : `https://${item.locationDetails}`;

      Linking.openURL(url).catch(() =>
        Alert.alert("Error", "Could not open the meeting link."),
      );

      return;
    }

    if (item.sessionMode === "phone") {
      if (!item.sessionLink) {
        joinInApp({
          appointmentId: item.rawId,
          role: "client",
          peerName: item.hostName ? `Counselor ${item.hostName}` : "Counselor",
          subtitle: `${item.counselingType} session`,
          video: false,
        });

        return;
      }

      const cleanPhone = String(item.sessionLink).replace(/[^0-9+]/g, "");

      Linking.openURL(`tel:${cleanPhone}`).catch(() =>
        Alert.alert("Error", "Could not initiate the phone call."),
      );

      return;
    }

    if (
      item.sessionLink &&
      /^https?:\/\//i.test(String(item.sessionLink).trim())
    ) {
      Linking.openURL(String(item.sessionLink).trim()).catch(() =>
        Alert.alert("Error", "Could not open the meeting link."),
      );

      return;
    }

    joinInApp({
      appointmentId: item.rawId,
      role: "client",
      peerName: item.hostName ? `Counselor ${item.hostName}` : "Counselor",
      subtitle: `${item.counselingType} session`,
      video: item.isVideo !== false,
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Dismiss active calls prompt"
        />

        <View
          style={[styles.modalCard, { maxHeight: maxCardHeight }]}
          pointerEvents="box-none"
        >
          <View style={styles.headerRow}>
            <View style={styles.headerTitleGroup}>
              <View style={styles.liveDotBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveBadgeText}>ACTIVE CALLS</Text>
              </View>

              <Text style={styles.modalTitle}>Choose a Call to Join</Text>

              <Text style={styles.modalSubtitle}>
                Select the ongoing session or live event you want to enter right
                now.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onClose}
              activeOpacity={0.75}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Close active calls prompt"
            >
              <Ionicons name="close" size={18} color={PALETTE.support} />
            </TouchableOpacity>
          </View>

          {loading && calls.length === 0 ? (
            <ActiveCallSkeleton />
          ) : calls.length > 0 ? (
            <ScrollView
              style={styles.listScroll}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator
              bounces={false}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
            >
              {calls.map((item) => {
                const isEvent = item.kind === "event";

                return (
                  <View key={item.id} style={styles.callItemCard}>
                    <View style={styles.callItemTop}>
                      <View
                        style={[
                          styles.typePill,
                          isEvent ? styles.eventPill : styles.sessionPill,
                        ]}
                      >
                        <Ionicons
                          name={
                            isEvent
                              ? "sparkles-outline"
                              : "person-circle-outline"
                          }
                          size={13}
                          color={isEvent ? PALETTE.support : PALETTE.accent}
                        />

                        <Text
                          style={[
                            styles.typePillText,
                            isEvent
                              ? styles.eventPillText
                              : styles.sessionPillText,
                          ]}
                        >
                          {isEvent ? "EVENT" : "SESSION"}
                        </Text>
                      </View>

                      <Text style={styles.modeText} numberOfLines={1}>
                        {item.modeLabel || "Video Call"}
                      </Text>
                    </View>

                    <Text style={styles.callTitle} numberOfLines={2}>
                      {item.title}
                    </Text>

                    {item.hostName ? (
                      <Text style={styles.hostText} numberOfLines={1}>
                        {item.hostName}
                      </Text>
                    ) : null}

                    {item.scheduleLabel ? (
                      <View style={styles.metaRow}>
                        <Ionicons
                          name="time-outline"
                          size={13}
                          color={PALETTE.mutedText}
                        />

                        <Text style={styles.metaText} numberOfLines={1}>
                          {item.scheduleLabel}
                        </Text>
                      </View>
                    ) : null}

                    <TouchableOpacity
                      style={styles.joinBtn}
                      onPress={() => handleJoinPress(item)}
                      activeOpacity={0.85}
                    >
                      <Ionicons
                        name={item.isVideo === false ? "call" : "videocam"}
                        size={15}
                        color={PALETTE.white}
                      />

                      <Text style={styles.joinBtnText}>
                        {isEvent ? "Join Event" : "Join Session"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </ScrollView>
          ) : (
            <View style={styles.emptyBox}>
              <Ionicons
                name="videocam-off-outline"
                size={24}
                color={PALETTE.mutedText}
              />

              <Text style={styles.emptyTitle}>No Active Calls Right Now</Text>

              <Text style={styles.emptyText}>
                Your live counselor sessions and registered virtual events will
                appear here when ready.
              </Text>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 21, 34, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 18,
  },
  modalCard: {
    width: "100%",
    maxWidth: 440,
    backgroundColor: PALETTE.cardBg,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 16,
    shadowColor: PALETTE.support,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 8,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 12,
  },
  headerTitleGroup: {
    flex: 1,
    gap: 4,
  },
  liveDotBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: PALETTE.accentSoft,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: PALETTE.accent,
  },
  liveBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: PALETTE.accent,
    letterSpacing: 0.4,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: PALETTE.support,
    letterSpacing: -0.2,
  },
  modalSubtitle: {
    fontSize: 12.5,
    color: PALETTE.mutedText,
    lineHeight: 17.5,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: PALETTE.surfaceTint,
    borderWidth: 1,
    borderColor: PALETTE.border,
    alignItems: "center",
    justifyContent: "center",
  },
  listScroll: {
    flexShrink: 1,
  },
  listContent: {
    gap: 10,
    paddingBottom: 4,
  },
  callItemCard: {
    backgroundColor: PALETTE.surfaceTint,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 12,
    gap: 6,
  },
  callItemTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  typePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  sessionPill: {
    backgroundColor: PALETTE.accentSoft,
  },
  eventPill: {
    backgroundColor: "rgba(45, 38, 75, 0.08)",
  },
  typePillText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  sessionPillText: {
    color: PALETTE.accent,
  },
  eventPillText: {
    color: PALETTE.support,
  },
  modeText: {
    fontSize: 11,
    fontWeight: "600",
    color: PALETTE.mutedText,
  },
  callTitle: {
    fontSize: 14.5,
    fontWeight: "700",
    color: PALETTE.support,
    lineHeight: 19,
  },
  hostText: {
    fontSize: 12,
    fontWeight: "600",
    color: PALETTE.mutedText,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  metaText: {
    flex: 1,
    fontSize: 11.5,
    color: PALETTE.mutedText,
  },
  joinBtn: {
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: PALETTE.accent,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 11,
  },
  joinBtnText: {
    color: PALETTE.white,
    fontSize: 12.5,
    fontWeight: "700",
  },
  emptyBox: {
    alignItems: "center",
    paddingVertical: 20,
    paddingHorizontal: 10,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 14.5,
    fontWeight: "700",
    color: PALETTE.support,
  },
  emptyText: {
    fontSize: 12,
    color: PALETTE.mutedText,
    textAlign: "center",
    lineHeight: 17,
  },
});
