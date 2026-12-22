import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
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
    rows = (data || []).map((r) => ({
      start_time: r.scheduled_start_time,
      end_time: r.scheduled_end_time,
    }));
  }
  return (rows || []).map((r) => ({
    start: new Date(r.start_time),
    end: new Date(r.end_time),
  }));
}

export default function NewAppointmentScreen() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(INITIAL);
  const [restored, setRestored] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [phoneError, setPhoneError] = useState(null);

  const [counselors, setCounselors] = useState([]);
  const [fetchingCounselors, setFetchingCounselors] = useState(true);
  const [inspectedCounselor, setInspectedCounselor] = useState(null);
  const [pricing, setPricing] = useState(null);
  const [busy, setBusy] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  const dir = useRef(1);
  const update = (patch) => setForm((prev) => ({ ...prev, ...patch }));
  const buzz = (t) => Haptics.notificationAsync(t).catch(() => {});

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase
          .from("profiles")
          .select(
            "id, first_name, surname, email, specializations, about, years_of_experience, avatar_url, absent_days",
          )
          .eq("role", "Counselor")
          .eq("approved", true)
          .eq("suspended", false);
        setCounselors(data || []);
      } catch (err) {
        console.error("Error fetching counselors:", err);
        Alert.alert("Error", "Could not load counselors.");
      } finally {
        setFetchingCounselors(false);
      }
    })();

    supabase
      .from("system_settings")
      .select("value")
      .eq("key", "session_pricing")
      .single()
      .then(({ data }) => data?.value && setPricing(data.value));

    (async () => {
      try {
        const saved = await AsyncStorage.getItem(DRAFT_KEY);
        if (saved) {
          const { step: s, form: f } = JSON.parse(saved);
          if (f) setForm({ ...INITIAL, ...f });
          if (s && s < DONE) setStep(s);
        }
      } catch (err) {
        console.error("Failed to load draft:", err);
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: p } = await supabase
          .from("profiles")
          .select("phone_no")
          .eq("id", user.id)
          .maybeSingle();
        if (p?.phone_no) {
          setForm((prev) =>
            prev.callPhone ? prev : { ...prev, callPhone: p.phone_no },
          );
        }
      }
      setRestored(true);
    })();
  }, []);

  useEffect(() => {
    if (!restored || step === DONE) return;
    AsyncStorage.setItem(DRAFT_KEY, JSON.stringify({ step, form })).catch(
      () => {},
    );
  }, [restored, step, form]);

  useEffect(() => {
    if (!form.counselorId || !form.dateStr) {
      setBusy([]);
      return;
    }
    let alive = true;
    setLoadingSlots(true);
    loadBusy(form.counselorId, form.dateStr)
      .then((rows) => alive && setBusy(rows))
      .catch((e) => console.error("Busy times error:", e))
      .finally(() => alive && setLoadingSlots(false));
    return () => {
      alive = false;
    };
  }, [form.counselorId, form.dateStr]);

  const dates = useMemo(() => upcomingWeekdays(14), []);
  const counselor = counselors.find((c) => c.id === form.counselorId);
  const absentDays = Array.isArray(counselor?.absent_days)
    ? counselor.absent_days
    : [];
  const slots = useMemo(
    () => buildSlots(form.dateStr, form.duration, busy),
    [form.dateStr, form.duration, busy],
  );

  useEffect(() => {
    if (
      form.slot != null &&
      !slots.some((s) => s.start === form.slot && s.available)
    ) {
      if (!loadingSlots) update({ slot: null });
    }
  }, [slots, loadingSlots]);

  const filteredCounselors = useMemo(() => {
    if (!form.reasons?.length) return counselors;

    const scored = counselors.map((c) => {
      if (!Array.isArray(c.specializations) || !c.specializations.length) {
        return { counselor: c, matchCount: 0 };
      }
      let matchCount = 0;
      form.reasons.forEach((reason) => {
        const cleanReason = reason.toLowerCase().trim();
        const hasMatch = c.specializations.some((spec) => {
          const cleanSpec = spec.toLowerCase().trim();
          return (
            cleanSpec === cleanReason ||
            cleanSpec.includes(cleanReason) ||
            cleanReason.includes(cleanSpec)
          );
        });
        if (hasMatch) matchCount++;
      });
      return { counselor: c, matchCount };
    });

    const validMatches = scored.filter((item) => item.matchCount > 0);
    if (!validMatches.length) return counselors;

    validMatches.sort((a, b) => b.matchCount - a.matchCount);
    if (form.reasons.length >= 2) {
      const top = validMatches[0].matchCount;
      const topTier = validMatches.filter((item) => item.matchCount === top);
      if (topTier.length === 1) return [topTier[0].counselor];
    }
    return validMatches.map((item) => item.counselor);
  }, [counselors, form.reasons]);

  const goTo = (n) => {
    dir.current = n >= step ? 1 : -1;
    setStep(n);
  };

  const fail = (title, msg) => {
    buzz(Haptics.NotificationFeedbackType.Warning);
    Alert.alert(title, msg);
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
          setBusy(latest);
          goTo(6);
        },
      });

      if (!result.ok) {
        return fail(result.title, result.message);
      }

      buzz(Haptics.NotificationFeedbackType.Success);
      dir.current = 1;
      setStep(DONE);
    } catch (err) {
      console.error("[Booking Submit Error]:", err);
      buzz(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        "Couldn't complete booking",
        err?.message || "Something went wrong while starting payment.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = async () => {
    if (submitting) return;

    if (step === 1) {
      if (!form.type)
        return fail("Choose a type", "Please select a counseling type.");
      try {
        setSubmitting(true);
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const { data: activeAppts, error } = await supabase
            .from("appointments")
            .select("id, scheduled_end_time, status")
            .eq("client_id", user.id)
            .in("status", ["scheduled", "pending_payment", "rescheduled"])
            .gt("scheduled_end_time", new Date().toISOString());

          if (!error && activeAppts?.length) {
            setSubmitting(false);
            return fail(
              "Active session exists",
              "You already have an active or upcoming session. Please wait until it is completed or its scheduled time passes before booking a new one.",
            );
          }
        }
      } finally {
        setSubmitting(false);
      }
    }

    if (step === 2) {
      if (!form.reasons.length)
        return fail("Choose a reason", "Select at least one reason.");
      if (form.reasons.includes("Other") && !form.otherReason.trim())
        return fail("Tell us more", "Please describe your reason.");
    }
    if (step === 3) {
      if (!form.goals.trim())
        return fail("Add your goals", "Tell us what you hope to achieve.");
      if (form.therapy === null)
        return fail(
          "One more thing",
          "Say whether you've had counseling before.",
        );
    }
    if (step === 4 && form.mode === "phone") {
      const err = validateKenyanPhone(form.callPhone);
      setPhoneError(err);
      if (err) return buzz(Haptics.NotificationFeedbackType.Warning);
    }
    if (step === 5 && !form.counselorId)
      return fail("Choose a counselor", "Please select a counselor.");
    if (step === 6 && (!form.dateStr || form.slot == null))
      return fail("Pick a time", "Choose a day and a start time.");
    if (step === 7) {
      if (!form.agreed)
        return fail(
          "Terms needed",
          "Please agree to the Terms and Conditions.",
        );
      return handleSubmit();
    }
    goTo(step + 1);
  };

  const handleBack = () => {
    if (step > 1 && step < DONE) goTo(step - 1);
    else router.back();
  };

  const resetAll = async () => {
    await AsyncStorage.removeItem(DRAFT_KEY).catch(() => {});
    setForm((prev) => ({ ...INITIAL, callPhone: prev.callPhone }));
    setPhoneError(null);
    dir.current = -1;
    setStep(1);
  };

  const confirmClear = () =>
    Alert.alert("Start over?", "This clears everything you've entered.", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear", style: "destructive", onPress: resetAll },
    ]);

  const progress = useSharedValue(0);
  useEffect(() => {
    progress.set(withTiming(Math.min(step, TOTAL) / TOTAL, { duration: 350 }));
  }, [step, progress]);
  const fill = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));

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
            update={(p) => {
              if (p.callPhone !== undefined) setPhoneError(null);
              update(p);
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
            onInspectCounselor={(c) => setInspectedCounselor(c)}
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
              entering={(dir.current > 0 ? FadeInRight : FadeInLeft).duration(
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
                      ? `Pay ${currency} ${price != null ? Number(price).toLocaleString() : ""} and book`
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
        onSelectAndContinue={(c) => {
          update({ counselorId: c.id, dateStr: "", slot: null });
          setInspectedCounselor(null);
          goTo(6);
        }}
      />
    </SafeAreaView>
  );
}
