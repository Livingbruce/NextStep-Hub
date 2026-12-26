import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import Animated, {
  FadeInLeft,
  FadeInRight,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { supabase } from "../../../../libs/supabase";

import CounselorProfileModal from "../../../components/client/appointments/CounselorProfileModal";
import PressableScale from "../../../components/client/appointments/PressableScale";

import {
  CounselorStep,
  DoneStep,
  GoalsStep,
  ReasonsStep,
  ReviewStep,
  SessionStep,
  TimeStep,
  TypeStep,
} from "../../../components/client/appointments/steps";

import { submitAppointmentBooking } from "../../../components/client/appointments/submitBookings";
import TermsModal from "../../../components/client/appointments/TermsModal";

import {
  atMinutes,
  buildSlots,
  upcomingWeekdays,
  validateKenyanPhone,
} from "../../../components/client/booking/slots";

import { b } from "../../../styles/(client)/appointments/booking";

const DRAFT_KEY = "@booking_draft_v2";
const TOTAL = 7;
const DONE = 8;

const META = {
  1: ["What kind of session?", "Choose the format that fits you."],
  2: ["What brings you here?", "Pick everything you'd like to talk about."],
  3: ["Your goals", "This helps your counselor prepare."],
  4: [
    "Session length and format",
    "Decide how long and how you'd like to connect.",
  ],
  5: ["Choose your counselor", "Pick someone who fits what you need."],
  6: [
    "Pick a date and time",
    "Mon to Fri, 8:00 AM to 5:00 PM. Lunch is 1:00 to 2:00 PM.",
  ],
  7: ["Review and pay", "Check the details, then confirm your booking."],
};

const INITIAL = {
  type: "",
  reasons: [],
  otherReason: "",
  goals: "",
  therapy: null,
  duration: 50,
  mode: "online",
  callPhone: "",
  counselorId: "",
  dateStr: "",
  slot: null,
  agreed: false,
};

async function loadBusy(counselorId, dateStr) {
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

  return (rows || []).map((row) => ({
    start: new Date(row.start_time),
    end: new Date(row.end_time),
  }));
}

export default function NewAppointmentScreen() {
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [formState, setForm] = useState(INITIAL);
  const [restored, setRestored] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [phoneError, setPhoneError] = useState(null);

  const [counselors, setCounselors] = useState([]);
  const [fetchingCounselors, setFetchingCounselors] = useState(true);
  const [inspectedCounselor, setInspectedCounselor] = useState(null);
  const [pricing, setPricing] = useState(null);

  // Availability is stored together with the counselor/date it belongs to.
  const [busyData, setBusyData] = useState({
    key: null,
    rows: [],
  });

  const [showTerms, setShowTerms] = useState(false);

  // Animation direction is React state, not a ref accessed during render.
  const [direction, setDirection] = useState(1);

  const update = (patch) => {
    setForm((previous) => ({
      ...previous,
      ...patch,
    }));
  };

  const buzz = (type) => {
    Haptics.notificationAsync(type).catch(() => {});
  };

  // Load counselors, pricing and the saved booking draft.
  useEffect(() => {
    let alive = true;

    const fetchCounselors = async () => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select(
            "id, first_name, surname, email, specializations, about, years_of_experience, avatar_url, absent_days",
          )
          .eq("role", "Counselor")
          .eq("approved", true)
          .eq("suspended", false);

        if (error) {
          throw error;
        }

        if (alive) {
          setCounselors(data || []);
        }
      } catch (error) {
        console.error("Error fetching counselors:", error);

        if (alive) {
          Alert.alert("Error", "Could not load counselors.");
        }
      } finally {
        if (alive) {
          setFetchingCounselors(false);
        }
      }
    };

    const fetchPricing = async () => {
      try {
        const { data, error } = await supabase
          .from("system_settings")
          .select("value")
          .eq("key", "session_pricing")
          .single();

        if (error) {
          throw error;
        }

        if (alive && data?.value) {
          setPricing(data.value);
        }
      } catch (error) {
        console.error("Error fetching session pricing:", error);
      }
    };

    const restoreDraft = async () => {
      try {
        const saved = await AsyncStorage.getItem(DRAFT_KEY);

        if (saved) {
          const parsed = JSON.parse(saved);
          const savedStep = parsed?.step;
          const savedForm = parsed?.form;

          if (alive && savedForm && typeof savedForm === "object") {
            setForm({
              ...INITIAL,
              ...savedForm,
            });
          }

          if (
            alive &&
            Number.isInteger(savedStep) &&
            savedStep >= 1 &&
            savedStep < DONE
          ) {
            setStep(savedStep);
          }
        }
      } catch (error) {
        console.error("Failed to load draft:", error);
      }

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError) {
          throw authError;
        }

        if (user) {
          const { data, error } = await supabase
            .from("profiles")
            .select("phone_no")
            .eq("id", user.id)
            .maybeSingle();

          if (error) {
            throw error;
          }

          if (alive && data?.phone_no) {
            setForm((previous) =>
              previous.callPhone
                ? previous
                : {
                    ...previous,
                    callPhone: data.phone_no,
                  },
            );
          }
        }
      } catch (error) {
        console.error("Error restoring client phone number:", error);
      }

      if (alive) {
        setRestored(true);
      }
    };

    fetchCounselors();
    fetchPricing();
    restoreDraft();

    return () => {
      alive = false;
    };
  }, []);

  // Save the current booking draft.
  useEffect(() => {
    if (!restored || step === DONE) {
      return;
    }

    AsyncStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        step,
        form: formState,
      }),
    ).catch((error) => {
      console.error("Failed to save booking draft:", error);
    });
  }, [restored, step, formState]);

  // Identify the exact counselor/date combination being requested.
  const availabilityKey =
    formState.counselorId && formState.dateStr
      ? `${formState.counselorId}:${formState.dateStr}`
      : null;

  // Fetch availability whenever the counselor or date changes.
  // Loading is derived from the request key, so no synchronous loading
  // state update is required inside this effect.
  useEffect(() => {
    if (!availabilityKey) {
      return undefined;
    }

    let alive = true;

    const fetchAvailability = async () => {
      try {
        const rows = await loadBusy(formState.counselorId, formState.dateStr);

        if (alive) {
          setBusyData({
            key: availabilityKey,
            rows,
          });
        }
      } catch (error) {
        console.error("Busy times error:", error);

        if (alive) {
          // An error must not leave the availability screen loading forever.
          setBusyData({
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
  }, [availabilityKey, formState.counselorId, formState.dateStr]);

  const busy = useMemo(() => {
    if (!availabilityKey || busyData.key !== availabilityKey) {
      return [];
    }

    return busyData.rows;
  }, [availabilityKey, busyData.key, busyData.rows]);

  const loadingSlots =
    Boolean(availabilityKey) && busyData.key !== availabilityKey;

  const dates = useMemo(() => upcomingWeekdays(14), []);

  const counselor = counselors.find(
    (item) => item.id === formState.counselorId,
  );

  const absentDays = Array.isArray(counselor?.absent_days)
    ? counselor.absent_days
    : [];

  const slots = useMemo(
    () => buildSlots(formState.dateStr, formState.duration, busy),
    [formState.dateStr, formState.duration, busy],
  );

  // Derive the valid form instead of clearing an invalid slot in an effect.
  // While availability is loading, preserve the previously selected slot.
  const form = useMemo(() => {
    if (formState.slot == null) {
      return formState;
    }

    if (!availabilityKey || loadingSlots) {
      return formState;
    }

    const selectedSlotIsAvailable = slots.some(
      (slot) => slot.start === formState.slot && slot.available,
    );

    if (selectedSlotIsAvailable) {
      return formState;
    }

    return {
      ...formState,
      slot: null,
    };
  }, [formState, availabilityKey, loadingSlots, slots]);

  // Keep the form state synchronized with the currently valid selection
  // for submission and draft persistence through the derived form above.
  const filteredCounselors = useMemo(() => {
    if (!form.reasons?.length) {
      return counselors;
    }

    const scored = counselors.map((item) => {
      if (
        !Array.isArray(item.specializations) ||
        !item.specializations.length
      ) {
        return {
          counselor: item,
          matchCount: 0,
        };
      }

      let matchCount = 0;

      form.reasons.forEach((reason) => {
        const cleanReason = reason.toLowerCase().trim();

        const hasMatch = item.specializations.some((specialization) => {
          const cleanSpecialization = specialization.toLowerCase().trim();

          return (
            cleanSpecialization === cleanReason ||
            cleanSpecialization.includes(cleanReason) ||
            cleanReason.includes(cleanSpecialization)
          );
        });

        if (hasMatch) {
          matchCount++;
        }
      });

      return {
        counselor: item,
        matchCount,
      };
    });

    const validMatches = scored.filter((item) => item.matchCount > 0);

    if (!validMatches.length) {
      return counselors;
    }

    validMatches.sort((a, b) => b.matchCount - a.matchCount);

    if (form.reasons.length >= 2) {
      const top = validMatches[0].matchCount;

      const topTier = validMatches.filter((item) => item.matchCount === top);

      if (topTier.length === 1) {
        return [topTier[0].counselor];
      }
    }

    return validMatches.map((item) => item.counselor);
  }, [counselors, form.reasons]);

  const goTo = (nextStep) => {
    setDirection(nextStep >= step ? 1 : -1);
    setStep(nextStep);
  };

  const fail = (title, message) => {
    buzz(Haptics.NotificationFeedbackType.Warning);
    Alert.alert(title, message);
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);

      const result = await submitAppointmentBooking({
        form,
        counselor,
        pricing,
        draftKey: DRAFT_KEY,
        loadBusy,
        onSlotTaken: (latest) => {
          if (availabilityKey) {
            setBusyData({
              key: availabilityKey,
              rows: latest,
            });
          }

          goTo(6);
        },
      });

      if (!result.ok) {
        return fail(result.title, result.message);
      }

      buzz(Haptics.NotificationFeedbackType.Success);

      setDirection(1);
      setStep(DONE);
    } catch (error) {
      console.error("[Booking Submit Error]:", error);

      buzz(Haptics.NotificationFeedbackType.Error);

      Alert.alert(
        "Couldn't complete booking",
        error?.message || "Something went wrong while starting payment.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = async () => {
    if (submitting) {
      return;
    }

    if (step === 1) {
      if (!form.type) {
        return fail("Choose a type", "Please select a counseling type.");
      }

      try {
        setSubmitting(true);

        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          const { data: activeAppointments, error } = await supabase
            .from("appointments")
            .select("id, scheduled_end_time, status")
            .eq("client_id", user.id)
            .in("status", ["scheduled", "pending_payment", "rescheduled"])
            .gt("scheduled_end_time", new Date().toISOString());

          if (error) {
            throw error;
          }

          if (activeAppointments?.length) {
            return fail(
              "Active session exists",
              "You already have an active or upcoming session. Please wait until it is completed or its scheduled time passes before booking a new one.",
            );
          }
        }
      } catch (error) {
        console.error("Error checking active appointments:", error);

        return fail(
          "Unable to continue",
          "We couldn't verify your existing appointments. Please try again.",
        );
      } finally {
        setSubmitting(false);
      }
    }

    if (step === 2) {
      if (!form.reasons.length) {
        return fail("Choose a reason", "Select at least one reason.");
      }

      if (form.reasons.includes("Other") && !form.otherReason.trim()) {
        return fail("Tell us more", "Please describe your reason.");
      }
    }

    if (step === 3) {
      if (!form.goals.trim()) {
        return fail("Add your goals", "Tell us what you hope to achieve.");
      }

      if (form.therapy === null) {
        return fail(
          "One more thing",
          "Say whether you've had counseling before.",
        );
      }
    }

    if (step === 4 && form.mode === "phone") {
      const error = validateKenyanPhone(form.callPhone);

      setPhoneError(error);

      if (error) {
        return buzz(Haptics.NotificationFeedbackType.Warning);
      }
    }

    if (step === 5 && !form.counselorId) {
      return fail("Choose a counselor", "Please select a counselor.");
    }

    if (step === 6) {
      if (!form.dateStr || form.slot == null) {
        return fail("Pick a time", "Choose a day and a start time.");
      }

      if (loadingSlots) {
        return fail(
          "Checking availability",
          "Please wait while we check the counselor's available times.",
        );
      }

      const slotIsAvailable = slots.some(
        (slot) => slot.start === form.slot && slot.available,
      );

      if (!slotIsAvailable) {
        return fail(
          "Time unavailable",
          "This time is no longer available. Please select another time.",
        );
      }
    }

    if (step === 7) {
      if (!form.agreed) {
        return fail(
          "Terms needed",
          "Please agree to the Terms and Conditions.",
        );
      }

      return handleSubmit();
    }

    goTo(step + 1);
  };

  const handleBack = () => {
    if (step > 1 && step < DONE) {
      goTo(step - 1);
    } else {
      router.back();
    }
  };

  const resetAll = async () => {
    await AsyncStorage.removeItem(DRAFT_KEY).catch(() => {});

    setForm((previous) => ({
      ...INITIAL,
      callPhone: previous.callPhone,
    }));

    setPhoneError(null);
    setDirection(-1);
    setStep(1);
  };

  const confirmClear = () => {
    Alert.alert("Start over?", "This clears everything you've entered.", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Clear",
        style: "destructive",
        onPress: resetAll,
      },
    ]);
  };

  const progress = useSharedValue(0);

  useEffect(() => {
    progress.set(
      withTiming(Math.min(step, TOTAL) / TOTAL, {
        duration: 350,
      }),
    );
  }, [step, progress]);

  const fill = useAnimatedStyle(() => ({
    width: `${progress.get() * 100}%`,
  }));

  const price = pricing?.amount ?? null;
  const currency = pricing?.currency || "KES";

  const [title, subtitle] = META[step] || [];

  const renderStep = () => {
    switch (step) {
      case 1:
        return <TypeStep form={form} update={update} />;

      case 2:
        return <ReasonsStep form={form} update={update} />;

      case 3:
        return <GoalsStep form={form} update={update} />;

      case 4:
        return (
          <SessionStep
            form={form}
            update={(patch) => {
              if (patch.callPhone !== undefined) {
                setPhoneError(null);
              }

              update(patch);
            }}
            phoneError={phoneError}
          />
        );

      case 5:
        return (
          <CounselorStep
            counselors={filteredCounselors}
            fetching={fetchingCounselors}
            form={form}
            update={update}
            onInspectCounselor={setInspectedCounselor}
          />
        );

      case 6:
        return (
          <TimeStep
            form={form}
            update={update}
            dates={dates}
            absentDays={absentDays}
            slots={slots}
            loadingSlots={loadingSlots}
          />
        );

      case 7:
        return (
          <ReviewStep
            form={form}
            update={update}
            counselor={counselor}
            price={price}
            currency={currency}
            onOpenTerms={() => setShowTerms(true)}
          />
        );

      default:
        return (
          <DoneStep
            form={form}
            onFinish={() => router.replace("/appointment")}
          />
        );
    }
  };

  return (
    <SafeAreaView style={b.root} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <View style={b.max}>
          <View style={b.header}>
            <PressableScale
              haptic
              style={b.roundBtn}
              onPress={handleBack}
              accessibilityLabel={
                step > 1 && step < DONE ? "Previous step" : "Close"
              }
            >
              <Ionicons
                name={step > 1 && step < DONE ? "arrow-back" : "close"}
                size={20}
                color="#0F172A"
              />
            </PressableScale>

            <View style={b.headerMid}>
              <Text style={b.headerTitle}>Book a session</Text>

              {step < DONE && (
                <Text style={b.headerSub}>
                  Step {step} of {TOTAL}
                </Text>
              )}
            </View>

            {step < DONE && (
              <PressableScale
                style={b.roundBtn}
                onPress={confirmClear}
                accessibilityLabel="Clear draft"
              >
                <Ionicons name="refresh" size={18} color="#DC2626" />
              </PressableScale>
            )}
          </View>

          {step < DONE && (
            <View style={b.track}>
              <Animated.View style={[b.fill, fill]} />
            </View>
          )}

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={b.body}
          >
            <Animated.View
              key={step}
              layout={LinearTransition.springify().damping(18)}
              entering={(direction > 0 ? FadeInRight : FadeInLeft).duration(
                260,
              )}
            >
              {step < DONE && (
                <>
                  <Text style={b.title}>{title}</Text>
                  <Text style={b.subtitle}>{subtitle}</Text>
                </>
              )}

              {renderStep()}
            </Animated.View>
          </ScrollView>

          {step < DONE && (
            <View style={b.footer}>
              {step > 1 && (
                <PressableScale
                  containerStyle={{ flex: 0.7 }}
                  style={[b.btn, b.btnGhost, { flex: 0 }]}
                  onPress={handleBack}
                  disabled={submitting}
                >
                  <Text style={b.btnGhostText}>Back</Text>
                </PressableScale>
              )}

              <PressableScale
                containerStyle={{ flex: 1.4 }}
                haptic
                style={[
                  b.btn,
                  b.btnMain,
                  { flex: 0 },
                  submitting && { opacity: 0.8 },
                ]}
                onPress={handleNext}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={b.btnMainText}>
                    {step === TOTAL
                      ? `Pay ${currency} ${
                          price != null ? Number(price).toLocaleString() : ""
                        } and book`
                      : "Continue"}
                  </Text>
                )}
              </PressableScale>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>

      <TermsModal visible={showTerms} onClose={() => setShowTerms(false)} />

      <CounselorProfileModal
        counselor={inspectedCounselor}
        price={price}
        currency={currency}
        onClose={() => setInspectedCounselor(null)}
        onSelectAndContinue={(selectedCounselor) => {
          update({
            counselorId: selectedCounselor.id,
            dateStr: "",
            slot: null,
          });

          setInspectedCounselor(null);
          goTo(6);
        }}
      />
    </SafeAreaView>
  );
}
