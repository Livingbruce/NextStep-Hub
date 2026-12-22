import AsyncStorage from "@react-native-async-storage/async-storage";
import * as WebBrowser from "expo-web-browser";
import { supabase } from "../../../../libs/supabase";
import { addMinutes, atMinutes } from "../booking/slots";
import { sendBookingEmails } from "./bookingEmails";
import { sendBookingNotifications } from "./bookingNotifications";

export async function submitAppointmentBooking({
  form,
  counselor,
  pricing,
  draftKey,
  loadBusy,
  onSlotTaken,
}) {
  let {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    const refreshed = await supabase.auth.refreshSession();
    user = refreshed.data?.user ?? null;
    userError = refreshed.error ?? null;
  }

  if (userError || !user) {
    return {
      ok: false,
      title: "Sign in required",
      message:
        userError?.message || "Your session expired. Please sign in again.",
    };
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.access_token) {
    return {
      ok: false,
      title: "Session missing",
      message:
        "Could not verify your login token. Please sign out and sign in again.",
    };
  }

  const start = atMinutes(form.dateStr, form.slot);
  const end = addMinutes(start, form.duration);

  const latest = await loadBusy(form.counselorId, form.dateStr);
  if (latest.some((x) => start < x.end && end > x.start)) {
    onSlotTaken?.(latest);
    return {
      ok: false,
      title: "Time just taken",
      message: "Someone booked that time. Please pick another.",
    };
  }

  const amountToCharge = pricing?.amount ? Number(pricing.amount) : 2000;
  const currencyCode = pricing?.currency || "KES";

  if (!Number.isFinite(amountToCharge) || amountToCharge <= 0) {
    return {
      ok: false,
      title: "Pricing unavailable",
      message: "Session fee is not configured properly right now.",
    };
  }

  const bookingPayload = {
    counselor_id: form.counselorId,
    counseling_type: form.type,
    reasons: form.reasons,
    other_reason: form.reasons.includes("Other")
      ? form.otherReason.trim()
      : null,
    session_goals: form.goals.trim(),
    had_therapy_before: form.therapy,
    agreed_terms: form.agreed,
    payment_amount: amountToCharge,
    currency: currencyCode,
    scheduled_start_time: start.toISOString(),
    scheduled_end_time: end.toISOString(),
    duration_minutes: form.duration,
    session_mode: form.mode,
    client_call_phone: form.mode === "phone" ? form.callPhone.trim() : null,
  };

  const { data: checkout, error: checkoutError } =
    await supabase.functions.invoke("smooth-service", {
      headers: { Authorization: `Bearer ${session.access_token}` },
      body: { kind: "appointment", booking: bookingPayload },
    });

  if (checkoutError || !checkout?.authorization_url) {
    let readableError =
      checkout?.error ||
      checkoutError?.message ||
      "Could not initialize Paystack payment.";

    if (checkoutError?.context) {
      try {
        const rawText = await checkoutError.context.text();
        if (rawText) {
          try {
            const parsed = JSON.parse(rawText);
            readableError = parsed?.error || parsed?.message || rawText;
          } catch {
            readableError = rawText;
          }
        }
      } catch {
        // ignore secondary parse errors
      }
    }

    throw new Error(readableError);
  }

  await WebBrowser.openAuthSessionAsync(
    checkout.authorization_url,
    "nextstephub://payment-return",
  );

  let confirmedAppt = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    const { data: row } = await supabase
      .from("appointments")
      .select("id, status, payment_status, mpesa_transaction_reference")
      .eq("client_id", user.id)
      .eq("scheduled_start_time", start.toISOString())
      .maybeSingle();

    if (
      row &&
      (row.payment_status === "completed" || row.payment_status === "paid")
    ) {
      confirmedAppt = row;
      break;
    }

    if (attempt < 19) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }

  if (!confirmedAppt) {
    return {
      ok: false,
      title: "Payment not completed",
      message:
        "No appointment was booked because payment was not completed or confirmed.",
    };
  }

  await sendBookingNotifications({
    counselorId: form.counselorId,
    duration: form.duration,
    type: form.type,
    mode: form.mode,
  });

  await sendBookingEmails({
    supabase,
    user,
    counselor,
    counselingType: form.type,
    startIso: start.toISOString(),
  });

  await AsyncStorage.removeItem(draftKey).catch(() => {});
  return { ok: true, appointment: confirmedAppt };
}
