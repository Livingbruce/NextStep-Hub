import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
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

const SUPPORT_PHONE = "+254700000000";
const SUPPORT_EMAIL = "support@desolnurturersltd.co.ke";

const QUICK_REASONS = [
  "Schedule conflict",
  "Feeling better / resolved",
  "Financial reason",
  "Technical / connection issue",
];

function useKeyboardOffset() {
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";

    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (event) => {
      const height = event?.endCoordinates?.height ?? 0;
      setKeyboardHeight(height > 0 ? height : 0);
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return keyboardHeight;
}

function toLocalDateKey(input) {
  if (!input) {
    return "";
  }

  if (input instanceof Date && !Number.isNaN(input.getTime())) {
    return toDateStr(input);
  }

  const str = String(input).trim();
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(str);

  if (match) {
    return match[1];
  }

  const parsed = new Date(str);

  if (!Number.isNaN(parsed.getTime())) {
    return toDateStr(parsed);
  }

  return "";
}

function isWeekdayKey(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }

  const [year, month, day] = dateStr.split("-").map(Number);
  const weekday = new Date(year, month - 1, day).getDay();

  return weekday !== 0 && weekday !== 6;
}

function normalizeDateOption(date, index) {
  const key = toLocalDateKey(date) || `day-${index}`;
  const [year, month, day] = key.split("-").map(Number);

  const parsed =
    year && month && day
      ? new Date(year, month - 1, day, 12, 0, 0)
      : new Date(NaN);

  const weekday = !Number.isNaN(parsed.getTime())
    ? parsed.toLocaleDateString("en-US", { weekday: "short" })
    : "Day";

  const dayLabel = !Number.isNaN(parsed.getTime())
    ? parsed.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })
    : key;

  return {
    key,
    weekday,
    dayLabel,
  };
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
    const { data, error } = await supabase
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

    if (error) {
      throw error;
    }

    rows = (data || []).map((appointment) => ({
      start_time: appointment.scheduled_start_time,
      end_time: appointment.scheduled_end_time,
    }));
  }

  return (rows || [])
    .filter((row) => row?.start_time && row?.end_time)
    .map((row) => ({
      start: new Date(row.start_time),
      end: new Date(row.end_time),
    }))
    .filter(
      (window) =>
        !Number.isNaN(window.start.getTime()) &&
        !Number.isNaN(window.end.getTime()),
    );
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
    const difference = Math.round(
      (new Date(raw.scheduled_end_time).getTime() -
        new Date(raw.scheduled_start_time).getTime()) /
        60000,
    );

    if (difference > 0) {
      return difference;
    }
  }

  return 60;
}

export default function CancelSessionModal(props) {
  const { visible = false, session = null } = props;

  if (!visible || !session) {
    return null;
  }

  const sessionKey = String(
    session.id ||
      session.raw?.id ||
      session.raw?.scheduled_start_time ||
      "session",
  );

  return <CancelSessionModalContent key={sessionKey} {...props} />;
}

function CancelSessionModalContent({
  session,
  onClose = () => {},
  onCompleted = async () => {},
}) {
  const [step, setStep] = useState(1);

  const counselorId =
    session?.raw?.counselor_id || session?.counselorId || null;

  const duration = useMemo(() => getDurationMinutes(session), [session]);

  const keyboardOffset = useKeyboardOffset();

  const dates = useMemo(() => {
    const todayKey = toDateStr(new Date());
    const rawList = upcomingWeekdays(14);
    const seen = new Set();
    const output = [];

    for (
      let index = 0;
      index < (Array.isArray(rawList) ? rawList.length : 0);
      index++
    ) {
      const option = normalizeDateOption(rawList[index], index);

      if (!isWeekdayKey(option.key)) {
        continue;
      }

      if (option.key < todayKey) {
        continue;
      }

      if (seen.has(option.key)) {
        continue;
      }

      seen.add(option.key);
      output.push(option);
    }

    return output;
  }, []);

  const [metadata, setMetadata] = useState({
    counselorId: null,
    absentDays: [],
    selectedDate: "",
  });

  const [availability, setAvailability] = useState({
    key: null,
    rows: [],
  });

  const [selectedSlotData, setSelectedSlotData] = useState({
    key: null,
    slot: null,
  });

  const [selectedQuickReason, setSelectedQuickReason] = useState("");
  const [reasonText, setReasonText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const metadataReady = metadata.counselorId === counselorId;

  const absentDays = metadataReady ? metadata.absentDays : [];

  const selectedDate = metadataReady ? metadata.selectedDate : "";

  const availabilityKey =
    counselorId && selectedDate ? `${counselorId}:${selectedDate}` : null;

  const availabilityReady =
    Boolean(availabilityKey) && availability.key === availabilityKey;

  const loadingMeta = !metadataReady;

  const loadingSlots = Boolean(selectedDate) && !availabilityReady;

  const selectedSlot =
    selectedSlotData.key === availabilityKey ? selectedSlotData.slot : null;

  useEffect(() => {
    if (!counselorId || dates.length === 0) {
      return undefined;
    }

    let alive = true;

    const loadMetadata = async () => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("absent_days")
          .eq("id", counselorId)
          .maybeSingle();

        if (error) {
          throw error;
        }

        if (!alive) {
          return;
        }

        const normalizedAbsent = Array.isArray(data?.absent_days)
          ? data.absent_days.map(toLocalDateKey).filter(Boolean)
          : [];

        const candidates = dates.filter(
          (date) => !normalizedAbsent.includes(date.key),
        );

        const now = new Date();
        const todayKey = toDateStr(now);

        let chosenDate = candidates[0]?.key || dates[0]?.key || "";
        let chosenBusy = null;

        const todayCandidate = candidates.find((date) => date.key === todayKey);

        if (todayCandidate) {
          const todayBusy = await loadBusyWindows(counselorId, todayKey);

          if (!alive) {
            return;
          }

          const todaySlots = buildSlots(todayKey, duration, todayBusy, now);

          if (todaySlots.some((slot) => slot.available)) {
            chosenDate = todayKey;
            chosenBusy = todayBusy;
          } else {
            const nextDay = candidates.find((date) => date.key > todayKey);

            if (nextDay) {
              chosenDate = nextDay.key;

              chosenBusy = await loadBusyWindows(counselorId, nextDay.key);

              if (!alive) {
                return;
              }
            }
          }
        } else if (chosenDate) {
          chosenBusy = await loadBusyWindows(counselorId, chosenDate);

          if (!alive) {
            return;
          }
        }

        if (!alive) {
          return;
        }

        if (chosenBusy && chosenDate) {
          setAvailability({
            key: `${counselorId}:${chosenDate}`,
            rows: chosenBusy,
          });
        }

        setMetadata({
          counselorId,
          absentDays: normalizedAbsent,
          selectedDate: chosenDate,
        });
      } catch (error) {
        console.error("Failed to load counselor availability:", error);

        if (alive) {
          setMetadata({
            counselorId,
            absentDays: [],
            selectedDate: dates[0]?.key || "",
          });
        }
      }
    };

    loadMetadata();

    return () => {
      alive = false;
    };
  }, [counselorId, dates, duration]);

  useEffect(() => {
    if (!availabilityKey || loadingMeta) {
      return undefined;
    }

    if (availability.key === availabilityKey) {
      return undefined;
    }

    let alive = true;

    const fetchAvailability = async () => {
      try {
        const rows = await loadBusyWindows(counselorId, selectedDate);

        if (alive) {
          setAvailability({
            key: availabilityKey,
            rows,
          });
        }
      } catch (error) {
        console.error("Failed to load selected date availability:", error);

        if (alive) {
          setAvailability({
            key: availabilityKey,
            rows: [],
          });
        }
      }
    };

    fetchAvailability();

    return () => {
      alive = false;
    };
  }, [
    availabilityKey,
    availability.key,
    counselorId,
    selectedDate,
    loadingMeta,
  ]);

  const isAbsentDay = Boolean(
    selectedDate && absentDays.includes(selectedDate),
  );

  const slots = useMemo(() => {
    if (!selectedDate || isAbsentDay || !availabilityReady) {
      return [];
    }

    const busy = availability.key === availabilityKey ? availability.rows : [];

    return buildSlots(selectedDate, duration, busy, new Date());
  }, [
    selectedDate,
    isAbsentDay,
    availabilityReady,
    availability.key,
    availabilityKey,
    availability.rows,
    duration,
  ]);

  const selectedSlotIsAvailable = slots.some(
    (slot) => slot.start === selectedSlot && slot.available,
  );

  const finalReason =
    reasonText.trim() || selectedQuickReason || "Cancelled by client";

  const handleSelectDate = (dateKey) => {
    if (submitting || absentDays.includes(dateKey)) {
      return;
    }

    setMetadata((previous) => ({
      ...previous,
      selectedDate: dateKey,
    }));
  };

  const handleSelectSlot = (slotStart) => {
    if (!availabilityKey || submitting) {
      return;
    }

    setSelectedSlotData({
      key: availabilityKey,
      slot: slotStart,
    });
  };

  const handleConfirmReschedule = async () => {
    if (
      submitting ||
      !counselorId ||
      !selectedDate ||
      selectedSlot == null ||
      !selectedSlotIsAvailable ||
      loadingSlots
    ) {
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

      const latestBusy = await loadBusyWindows(counselorId, selectedDate);

      if (
        latestBusy.some((window) => start < window.end && end > window.start)
      ) {
        setAvailability({
          key: availabilityKey,
          rows: latestBusy,
        });

        setSelectedSlotData({
          key: availabilityKey,
          slot: null,
        });

        Alert.alert(
          "Time just taken",
          "That slot was just booked. Please choose another slot.",
        );

        return;
      }

      const { error } = await supabase
        .from("appointments")
        .update({
          scheduled_start_time: start.toISOString(),
          scheduled_end_time: end.toISOString(),
          status: "rescheduled",
          action_reason: "Rescheduled instead of cancelling",
          action_by_role: "client",
          action_at: new Date().toISOString(),
        })
        .eq("id", session.id)
        .eq("client_id", user.id);

      if (error) {
        Alert.alert("Reschedule failed", error.message);
        return;
      }

      await onCompleted({
        action: "rescheduled",
      });

      onClose();
    } catch (error) {
      console.error("Reschedule error:", error);

      Alert.alert(
        "Reschedule failed",
        error?.message || "Could not reschedule this session.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleProceedToConfirm = () => {
    if (!reasonText.trim() && !selectedQuickReason) {
      Alert.alert(
        "Reason required",
        "Please select or enter a reason for cancelling.",
      );

      return;
    }

    setStep(3);
  };

  const handleFinalCancel = async () => {
    if (submitting) {
      return;
    }

    setSubmitting(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        Alert.alert("Sign in required", "Please sign in to cancel.");
        return;
      }

      const { error } = await supabase
        .from("appointments")
        .update({
          status: "cancelled_by_client",
          action_reason: finalReason,
          action_by_role: "client",
          action_at: new Date().toISOString(),
        })
        .eq("id", session.id)
        .eq("client_id", user.id);

      if (error) {
        Alert.alert("Cancellation failed", error.message);
        return;
      }

      await onCompleted({
        action: "cancelled",
        reason: finalReason,
      });

      setStep(4);
    } catch (error) {
      console.error("Cancellation error:", error);

      Alert.alert(
        "Cancellation failed",
        error?.message || "Could not cancel this session.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const titleByStep = {
    1: "Reschedule Instead?",
    2: "Reason for Cancellation",
    3: "Are You Sure?",
    4: "Session Cancelled",
  };

  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={() => !submitting && onClose()}
    >
      <KeyboardAvoidingView
        style={[
          baseModalStyles.modalRoot,
          keyboardOffset > 0 && {
            paddingBottom: keyboardOffset,
          },
        ]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable
          style={baseModalStyles.backdrop}
          onPress={() => !submitting && onClose()}
          accessibilityLabel="Close cancel session backdrop"
        />

        <View style={baseModalStyles.sheetCard}>
          <View style={baseModalStyles.handle} />

          <View style={baseModalStyles.sheetHeader}>
            <Text style={baseModalStyles.sheetTitle}>{titleByStep[step]}</Text>

            <TouchableOpacity
              style={baseModalStyles.closeBtn}
              onPress={onClose}
              disabled={submitting}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Close modal"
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
            <Text style={styles.stepIndicator}>Step {step} of 4</Text>

            {step === 1 && (
              <>
                <Text style={styles.caption}>
                  Before cancelling your session with{" "}
                  <Text style={styles.bold}>
                    {session.counselorName || "your counselor"}
                  </Text>
                  , would you like to pick a new time instead?
                </Text>

                {loadingMeta ? (
                  <ActivityIndicator
                    color={PALETTE.accent}
                    style={styles.loader}
                  />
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
                            onPress={() => handleSelectDate(date.key)}
                            style={[
                              styles.dateChip,
                              active && styles.dateChipActive,
                              absent && styles.chipDisabled,
                            ]}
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
                              style={[
                                styles.dateDay,
                                active && styles.textActive,
                              ]}
                            >
                              {date.dayLabel}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>

                    <Text style={styles.sectionLabel}>
                      Available Time Slots
                    </Text>

                    {loadingSlots ? (
                      <ActivityIndicator
                        color={PALETTE.accent}
                        style={styles.loader}
                      />
                    ) : isAbsentDay || slots.length === 0 ? (
                      <Text style={styles.muted}>
                        No open slots on this date. Try another weekday or
                        continue to cancel.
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
                              onPress={() => handleSelectSlot(slot.start)}
                              style={[
                                styles.slotChip,
                                isSelected && styles.slotChipActive,
                                !slot.available && styles.chipDisabled,
                              ]}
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
                  </>
                )}
              </>
            )}

            {step === 2 && (
              <>
                <Text style={styles.caption}>
                  Tell us why you need to cancel this session:
                </Text>

                <View style={styles.chipsWrap}>
                  {QUICK_REASONS.map((reason) => {
                    const active = selectedQuickReason === reason;

                    return (
                      <TouchableOpacity
                        key={reason}
                        style={[
                          styles.reasonChip,
                          active && styles.reasonChipActive,
                        ]}
                        onPress={() => setSelectedQuickReason(reason)}
                      >
                        <Text
                          style={[
                            styles.reasonChipText,
                            active && styles.textActive,
                          ]}
                        >
                          {reason}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TextInput
                  style={styles.input}
                  value={reasonText}
                  onChangeText={setReasonText}
                  placeholder="Add additional details (optional if chip selected)..."
                  placeholderTextColor={PALETTE.mutedText}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  maxLength={500}
                />
              </>
            )}

            {step === 3 && (
              <View style={styles.warningBox}>
                <Ionicons
                  name="warning-outline"
                  size={24}
                  color={PALETTE.dotAlert || "#DC2626"}
                />

                <Text style={styles.warningTitle}>
                  This action is irreversible
                </Text>

                <Text style={styles.warningText}>
                  Once cancelled, this appointment cannot be restored. Your
                  recorded reason: “{finalReason}”.
                </Text>
              </View>
            )}

            {step === 4 && (
              <View style={styles.doneBox}>
                <Ionicons
                  name="checkmark-circle"
                  size={28}
                  color={PALETTE.accent || "#2E7D6B"}
                />

                <Text style={styles.doneTitle}>
                  Your session has been cancelled
                </Text>

                <Text style={styles.muted}>
                  For follow-up queries, refund support, or assistance, reach
                  out to our team:
                </Text>

                <TouchableOpacity
                  style={styles.contactRow}
                  onPress={() => Linking.openURL(`tel:${SUPPORT_PHONE}`)}
                >
                  <Ionicons
                    name="call-outline"
                    size={18}
                    color={PALETTE.accent}
                  />

                  <Text style={styles.contactText}>{SUPPORT_PHONE}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.contactRow}
                  onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}
                >
                  <Ionicons
                    name="mail-outline"
                    size={18}
                    color={PALETTE.accent}
                  />

                  <Text style={styles.contactText}>{SUPPORT_EMAIL}</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>

          <View style={baseModalStyles.footerBtns}>
            {step === 1 && (
              <>
                <TouchableOpacity
                  style={[
                    baseModalStyles.primaryBtn,
                    (!selectedSlotIsAvailable ||
                      loadingSlots ||
                      submitting) && { opacity: 0.6 },
                  ]}
                  disabled={
                    submitting || loadingSlots || !selectedSlotIsAvailable
                  }
                  onPress={handleConfirmReschedule}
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
                  onPress={() => setStep(2)}
                >
                  <Text style={baseModalStyles.secondaryBtnText}>
                    Continue to Cancel
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {step === 2 && (
              <>
                <TouchableOpacity
                  style={baseModalStyles.primaryBtn}
                  disabled={submitting}
                  onPress={handleProceedToConfirm}
                >
                  <Text style={baseModalStyles.primaryBtnText}>
                    Submit Reason
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={baseModalStyles.secondaryBtn}
                  disabled={submitting}
                  onPress={() => setStep(1)}
                >
                  <Text style={baseModalStyles.secondaryBtnText}>
                    Back to Reschedule
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {step === 3 && (
              <>
                <TouchableOpacity
                  style={[
                    baseModalStyles.primaryBtn,
                    { backgroundColor: "#DC2626" },
                    submitting && { opacity: 0.7 },
                  ]}
                  disabled={submitting}
                  onPress={handleFinalCancel}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={baseModalStyles.primaryBtnText}>
                      Yes, Cancel Session
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={baseModalStyles.secondaryBtn}
                  disabled={submitting}
                  onPress={() => setStep(2)}
                >
                  <Text style={baseModalStyles.secondaryBtnText}>Go Back</Text>
                </TouchableOpacity>
              </>
            )}

            {step === 4 && (
              <TouchableOpacity
                style={baseModalStyles.primaryBtn}
                onPress={onClose}
              >
                <Text style={baseModalStyles.primaryBtnText}>Done</Text>
              </TouchableOpacity>
            )}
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

  stepIndicator: {
    fontSize: 12,
    fontWeight: "700",
    color: PALETTE.accent,
  },

  caption: {
    fontSize: 13,
    color: PALETTE.mutedText,
    lineHeight: 19,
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

  muted: {
    fontSize: 13,
    color: PALETTE.mutedText,
    lineHeight: 19,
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

  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },

  reasonChip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8E4DC",
  },

  reasonChipActive: {
    backgroundColor: PALETTE.accent || "#2E7D6B",
    borderColor: PALETTE.accent || "#2E7D6B",
  },

  reasonChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: PALETTE.support,
  },

  input: {
    minHeight: 88,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8E4DC",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: PALETTE.support,
  },

  warningBox: {
    padding: 16,
    borderRadius: 14,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    gap: 8,
  },

  warningTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#991B1B",
  },

  warningText: {
    fontSize: 13,
    color: "#7F1D1D",
    lineHeight: 19,
  },

  doneBox: {
    padding: 16,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8E4DC",
    gap: 10,
  },

  doneTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: PALETTE.support,
  },

  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: "#F8FAFC",
  },

  contactText: {
    fontSize: 14,
    fontWeight: "700",
    color: PALETTE.support,
  },

  loader: {
    paddingVertical: 16,
  },
});
