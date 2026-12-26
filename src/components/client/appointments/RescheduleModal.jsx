import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { supabase } from "../../../../libs/supabase";
import {
  PALETTE,
  modalStyles as baseModalStyles,
} from "../../../styles/(client)/appointments/Appointments";
import {
  addMinutes,
  atMinutes,
  buildSlots,
  toDateStr,
  upcomingWeekdays,
} from "../booking/slots";

function useKeyboardOffset(active = true) {
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!active) return undefined;

    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";

    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) => {
      const height = e?.endCoordinates?.height ?? 0;
      setKeyboardHeight(height > 0 ? height : 0);
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [active]);

  return active ? keyboardHeight : 0;
}

function toLocalDateKey(input) {
  if (!input) return "";

  if (input instanceof Date && !Number.isNaN(input.getTime())) {
    return toDateStr(input);
  }

  const str = String(input).trim();
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(str);

  if (match) return match[1];

  const parsed = new Date(str);

  if (!Number.isNaN(parsed.getTime())) {
    return toDateStr(parsed);
  }

  return "";
}

function isWeekdayKey(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;

  const [y, m, d] = dateStr.split("-").map(Number);
  const weekday = new Date(y, m - 1, d).getDay();

  return weekday !== 0 && weekday !== 6;
}

function normalizeDateOption(date, index) {
  const key = toLocalDateKey(date) || `day-${index}`;
  const [y, m, day] = key.split("-").map(Number);

  const parsed =
    y && m && day ? new Date(y, m - 1, day, 12, 0, 0) : new Date(NaN);

  const weekday = !Number.isNaN(parsed.getTime())
    ? parsed.toLocaleDateString("en-US", { weekday: "short" })
    : "Day";

  const dayLabel = !Number.isNaN(parsed.getTime())
    ? parsed.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })
    : key;

  return { key, weekday, dayLabel };
}

async function loadBusyWindows(counselorId, dateStr) {
  const from = atMinutes(dateStr, 0);
  const to = new Date(from.getTime() + 24 * 3600000);

  const rpc = await supabase.rpc("get_counselor_busy_times", {
    p_counselor_id: counselorId,
    p_from: from.toISOString(),
    p_to: to.toISOString(),
  });

  let rows = rpc.data;

  if (rpc.error) {
    const { data } = await supabase
      .from("appointments")
      .select("scheduled_start_time, scheduled_end_time")
      .eq("counselor_id", counselorId)
      .not(
        "status",
        "in",
        '("cancelled_by_client","cancelled_by_counselor","no_show")',
      )
      .lt("scheduled_start_time", to.toISOString())
      .gt("scheduled_end_time", from.toISOString());

    rows = (data || []).map((row) => ({
      start_time: row.scheduled_start_time,
      end_time: row.scheduled_end_time,
    }));
  }

  return (rows || []).map((row) => ({
    start: new Date(row.start_time),
    end: new Date(row.end_time),
  }));
}

function getDurationMinutes(session) {
  const raw = session?.raw || session || {};

  if (
    Number.isFinite(Number(raw.duration_minutes)) &&
    Number(raw.duration_minutes) > 0
  ) {
    return Number(raw.duration_minutes);
  }

  if (raw.scheduled_start_time && raw.scheduled_end_time) {
    const diffMin = Math.round(
      (new Date(raw.scheduled_end_time).getTime() -
        new Date(raw.scheduled_start_time).getTime()) /
        60000,
    );

    if (diffMin > 0) return diffMin;
  }

  return 60;
}

export default function RescheduleModal({
  visible = false,
  session = null,
  onClose = () => {},
  onRescheduled = async () => {},
}) {
  const counselorId =
    session?.raw?.counselor_id || session?.counselorId || null;

  if (!session) return null;

  const modalKey = [
    session.id,
    counselorId || "no-counselor",
    visible ? "open" : "closed",
  ].join(":");

  return (
    <RescheduleModalContent
      key={modalKey}
      visible={visible}
      session={session}
      counselorId={counselorId}
      onClose={onClose}
      onRescheduled={onRescheduled}
    />
  );
}

function RescheduleModalContent({
  visible,
  session,
  counselorId,
  onClose,
  onRescheduled,
}) {
  const duration = useMemo(() => getDurationMinutes(session), [session]);

  const keyboardOffset = useKeyboardOffset(visible);

  const dates = useMemo(() => {
    const todayKey = toDateStr(new Date());
    const rawList = upcomingWeekdays(14);
    const seen = new Set();
    const result = [];

    for (let i = 0; i < (Array.isArray(rawList) ? rawList.length : 0); i++) {
      const option = normalizeDateOption(rawList[i], i);

      if (!isWeekdayKey(option.key)) continue;
      if (option.key < todayKey) continue;
      if (seen.has(option.key)) continue;

      seen.add(option.key);
      result.push(option);
    }

    return result;
  }, []);

  const [absentDays, setAbsentDays] = useState([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [busy, setBusy] = useState([]);
  const [reason, setReason] = useState("");
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Initialize the counselor's available dates and first bookable date.
  useEffect(() => {
    if (!visible || !counselorId || dates.length === 0) return undefined;

    let alive = true;

    (async () => {
      try {
        const { data } = await supabase
          .from("profiles")
          .select("absent_days")
          .eq("id", counselorId)
          .maybeSingle();

        if (!alive) return;

        const normalizedAbsent = Array.isArray(data?.absent_days)
          ? data.absent_days.map(toLocalDateKey).filter(Boolean)
          : [];

        setAbsentDays(normalizedAbsent);

        const now = new Date();
        const todayKey = toDateStr(now);

        const candidates = dates.filter(
          (date) => !normalizedAbsent.includes(date.key),
        );

        let chosenDate = candidates[0]?.key || dates[0]?.key || "";
        let chosenBusy = [];

        const todayCandidate = candidates.find((date) => date.key === todayKey);

        if (todayCandidate) {
          const todayBusy = await loadBusyWindows(counselorId, todayKey);

          if (!alive) return;

          const todaySlots = buildSlots(todayKey, duration, todayBusy, now);

          const hasFreeToday = todaySlots.some((slot) => slot.available);

          if (hasFreeToday) {
            chosenDate = todayKey;
            chosenBusy = todayBusy;
          } else {
            const nextDay = candidates.find((date) => date.key > todayKey);

            if (nextDay) {
              chosenDate = nextDay.key;

              chosenBusy = await loadBusyWindows(counselorId, nextDay.key);

              if (!alive) return;
            }
          }
        } else if (chosenDate) {
          chosenBusy = await loadBusyWindows(counselorId, chosenDate);

          if (!alive) return;
        }

        if (!alive) return;

        // These updates happen after asynchronous work, not directly
        // inside the effect body.
        setBusy(chosenBusy);
        setLoadingSlots(true);
        setSelectedDate(chosenDate);
      } catch (error) {
        console.error("Failed to initialize reschedule dates:", error);

        if (alive) {
          setAbsentDays([]);
          setBusy([]);
          setLoadingSlots(true);
          setSelectedDate(dates[0]?.key || "");
        }
      } finally {
        if (alive) {
          setLoadingMeta(false);
        }
      }
    })();

    return () => {
      alive = false;
    };
  }, [visible, counselorId, duration, dates]);

  // Reload busy windows whenever the selected date changes.
  useEffect(() => {
    if (!visible || !counselorId || !selectedDate || loadingMeta) {
      return undefined;
    }

    let alive = true;

    loadBusyWindows(counselorId, selectedDate)
      .then((rows) => {
        if (alive) {
          setBusy(rows);
        }
      })
      .catch((error) => {
        console.error("Failed to load counselor availability:", error);

        if (alive) {
          setBusy([]);
        }
      })
      .finally(() => {
        if (alive) {
          setLoadingSlots(false);
        }
      });

    return () => {
      alive = false;
    };
  }, [visible, counselorId, selectedDate, loadingMeta]);

  const isAbsentDay = Boolean(
    selectedDate && absentDays.includes(selectedDate),
  );

  const slots = useMemo(() => {
    if (!selectedDate || isAbsentDay) return [];

    return buildSlots(selectedDate, duration, busy, new Date());
  }, [selectedDate, isAbsentDay, duration, busy]);

  const handleDateSelect = (dateKey) => {
    if (dateKey === selectedDate || submitting) return;

    // Reset selection and loading state in the user event handler.
    setSelectedSlot(null);
    setLoadingSlots(true);
    setSelectedDate(dateKey);
  };

  const handleConfirm = async () => {
    if (submitting) return;

    if (!counselorId) {
      Alert.alert(
        "Unavailable",
        "No counselor is assigned to this appointment.",
      );
      return;
    }

    if (!selectedDate || selectedSlot == null) {
      Alert.alert("Pick a slot", "Please select a date and time slot.");
      return;
    }

    setSubmitting(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        Alert.alert("Sign in required", "Please sign in to reschedule.");
        return;
      }

      const start = atMinutes(selectedDate, selectedSlot);
      const end = addMinutes(start, duration);

      // Recheck availability immediately before updating the appointment.
      const latestBusy = await loadBusyWindows(counselorId, selectedDate);

      const conflict = latestBusy.some(
        (window) => start < window.end && end > window.start,
      );

      if (conflict) {
        setBusy(latestBusy);
        setSelectedSlot(null);

        Alert.alert(
          "Time just taken",
          "That slot was just booked. Please pick another time.",
        );

        return;
      }

      const { error } = await supabase
        .from("appointments")
        .update({
          scheduled_start_time: start.toISOString(),
          scheduled_end_time: end.toISOString(),
          status: "rescheduled",
          action_reason: reason.trim() || "Rescheduled by client",
          action_by_role: "client",
          action_at: new Date().toISOString(),
        })
        .eq("id", session.id)
        .eq("client_id", user.id);

      if (error) {
        Alert.alert(
          "Reschedule failed",
          error.message || "Could not update appointment.",
        );

        return;
      }

      await onRescheduled({
        appointmentId: session.id,
        scheduled_start_time: start.toISOString(),
        scheduled_end_time: end.toISOString(),
      });

      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={[
          baseModalStyles.modalRoot,
          keyboardOffset > 0 && { paddingBottom: keyboardOffset },
        ]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable
          style={baseModalStyles.backdrop}
          onPress={() => !submitting && onClose()}
          accessibilityLabel="Close reschedule modal backdrop"
        />

        <View style={baseModalStyles.sheetCard}>
          <View style={baseModalStyles.handle} />

          <View style={baseModalStyles.sheetHeader}>
            <Text style={baseModalStyles.sheetTitle}>Reschedule Session</Text>

            <TouchableOpacity
              style={baseModalStyles.closeBtn}
              onPress={onClose}
              disabled={submitting}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Close reschedule modal"
            >
              <Ionicons name="close" size={18} color={PALETTE.support} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.bodyScroll}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            <Text style={styles.caption}>
              Counselor:{" "}
              <Text style={styles.bold}>
                {session.counselorName || "Assigned Counselor"}
              </Text>{" "}
              • {duration} min (Mon–Fri, 8 AM–5 PM, lunch 1–2 PM)
            </Text>

            {loadingMeta ? (
              <ActivityIndicator color={PALETTE.accent} style={styles.loader} />
            ) : (
              <>
                <Text style={styles.sectionLabel}>Available Dates</Text>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.datesRow}
                >
                  {dates.map((date) => {
                    const active = selectedDate === date.key;
                    const absent = absentDays.includes(date.key);

                    return (
                      <TouchableOpacity
                        key={date.key}
                        disabled={absent || submitting}
                        onPress={() => handleDateSelect(date.key)}
                        style={[
                          styles.dateChip,
                          active && styles.dateChipActive,
                          absent && styles.chipDisabled,
                        ]}
                        activeOpacity={0.8}
                      >
                        <Text
                          style={[
                            styles.dateWeekday,
                            active && styles.textActive,
                          ]}
                        >
                          {date.weekday}
                        </Text>

                        <Text
                          style={[styles.dateDay, active && styles.textActive]}
                        >
                          {date.dayLabel}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <Text style={styles.sectionLabel}>Available Time Slots</Text>

                {loadingSlots ? (
                  <ActivityIndicator
                    color={PALETTE.accent}
                    style={styles.loader}
                  />
                ) : isAbsentDay ? (
                  <Text style={styles.emptySlotsText}>
                    Counselor is unavailable on this date.
                  </Text>
                ) : slots.length === 0 ? (
                  <Text style={styles.emptySlotsText}>
                    No open slots for this date.
                  </Text>
                ) : (
                  <View style={styles.slotsGrid}>
                    {slots.map((slot) => {
                      const isSelected = selectedSlot === slot.start;
                      const isDisabled = !slot.available || submitting;

                      return (
                        <TouchableOpacity
                          key={slot.start}
                          disabled={isDisabled}
                          onPress={() => setSelectedSlot(slot.start)}
                          style={[
                            styles.slotChip,
                            isSelected && styles.slotChipActive,
                            !slot.available && styles.chipDisabled,
                          ]}
                          activeOpacity={0.8}
                        >
                          <Text
                            style={[
                              styles.slotText,
                              isSelected && styles.textActive,
                              !slot.available && styles.slotTextDisabled,
                            ]}
                          >
                            {slot.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                <View style={styles.fieldGroup}>
                  <Text style={styles.sectionLabel}>Reason (optional)</Text>

                  <TextInput
                    style={styles.reasonInput}
                    value={reason}
                    onChangeText={setReason}
                    placeholder="Why are you rescheduling?"
                    placeholderTextColor={PALETTE.mutedText}
                    editable={!submitting}
                    maxLength={300}
                  />
                </View>
              </>
            )}
          </ScrollView>

          <View style={baseModalStyles.footerBtns}>
            <TouchableOpacity
              style={[
                baseModalStyles.primaryBtn,
                (submitting || selectedSlot == null) && {
                  opacity: 0.65,
                },
              ]}
              disabled={submitting || selectedSlot == null}
              onPress={handleConfirm}
              activeOpacity={0.85}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={baseModalStyles.primaryBtnText}>
                  Confirm Reschedule
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={baseModalStyles.secondaryBtn}
              disabled={submitting}
              onPress={onClose}
              activeOpacity={0.85}
            >
              <Text style={baseModalStyles.secondaryBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bodyScroll: {
    maxHeight: 420,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 14,
    gap: 12,
  },
  caption: {
    fontSize: 13,
    color: PALETTE.mutedText,
  },
  bold: {
    color: PALETTE.support,
    fontWeight: "700",
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: PALETTE.support,
  },
  datesRow: {
    gap: 8,
    paddingVertical: 2,
  },
  dateChip: {
    minWidth: 72,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8E4DC",
    alignItems: "center",
    gap: 2,
  },
  dateChipActive: {
    backgroundColor: PALETTE.accent || "#2E7D6B",
    borderColor: PALETTE.accent || "#2E7D6B",
  },
  dateWeekday: {
    fontSize: 11,
    fontWeight: "600",
    color: PALETTE.mutedText,
  },
  dateDay: {
    fontSize: 13,
    fontWeight: "700",
    color: PALETTE.support,
  },
  slotsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  slotChip: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8E4DC",
  },
  slotChipActive: {
    backgroundColor: PALETTE.accent || "#2E7D6B",
    borderColor: PALETTE.accent || "#2E7D6B",
  },
  slotText: {
    fontSize: 12,
    fontWeight: "700",
    color: PALETTE.support,
  },
  slotTextDisabled: {
    color: "#94A3B8",
    textDecorationLine: "line-through",
  },
  textActive: {
    color: "#FFFFFF",
  },
  chipDisabled: {
    opacity: 0.45,
  },
  emptySlotsText: {
    fontSize: 13,
    color: PALETTE.mutedText,
    paddingVertical: 8,
  },
  fieldGroup: {
    gap: 6,
    marginTop: 4,
  },
  reasonInput: {
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8E4DC",
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: PALETTE.support,
  },
  loader: {
    paddingVertical: 16,
  },
});
