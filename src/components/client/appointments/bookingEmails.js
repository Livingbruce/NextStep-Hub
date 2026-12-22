import { sendEmail } from "../../../services/emailServer";
import {
  clientBookingEmail,
  counselorBookingEmail,
} from "../../../services/emailTemplates";

export async function sendBookingEmails({
  supabase,
  user,
  counselor,
  counselingType,
  startIso,
}) {
  const { data: me } = await supabase
    .from("profiles")
    .select("first_name, surname")
    .eq("id", user.id)
    .maybeSingle();

  const clientName =
    [me?.first_name, me?.surname].filter(Boolean).join(" ") || "Client";
  const counselorName = counselor
    ? [counselor.first_name, counselor.surname].filter(Boolean).join(" ")
    : "your counselor";

  const tasks = [];

  if (user.email) {
    tasks.push(
      sendEmail({
        to: user.email,
        ...clientBookingEmail({
          clientName: me?.first_name || "there",
          counselorName,
          counselingType,
          startTime: startIso,
          paid: true,
        }),
      }),
    );
  }

  if (counselor?.email) {
    tasks.push(
      sendEmail({
        to: counselor.email,
        ...counselorBookingEmail({
          counselorName: counselor.first_name || "there",
          clientName,
          counselingType,
          startTime: startIso,
        }),
      }),
    );
  }

  await Promise.allSettled(tasks);
}
