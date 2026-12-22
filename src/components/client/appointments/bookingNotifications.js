import {
  createNotification,
  NOTIFICATION_TYPES,
  notifyAdmins,
} from "../../../../libs/notifications";

export async function sendBookingNotifications({
  counselorId,
  duration,
  type,
  mode,
}) {
  const how = mode === "phone" ? "phone" : "online";

  await createNotification({
    recipientId: counselorId,
    type: NOTIFICATION_TYPES.NEW_APPOINTMENT,
    title: "New Appointment Booked",
    body: `A new ${duration}-minute ${type} ${how} session has been booked with you.`,
  });

  await notifyAdmins({
    type: NOTIFICATION_TYPES.NEW_APPOINTMENT_ADMIN,
    title: "New Appointment Created",
    body: `A new ${type} session was booked.`,
  });
}
