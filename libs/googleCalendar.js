import { Alert, Linking } from "react-native";

function toGoogleCalendarUtc(dateInput) {
  const d = dateInput ? new Date(dateInput) : new Date();
  const safe = Number.isNaN(d.getTime()) ? new Date() : d;
  return safe
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

export function buildGoogleCalendarUrl(item) {
  const start = item?.starts_at ? new Date(item.starts_at) : new Date();
  const safeStart = Number.isNaN(start.getTime()) ? new Date() : start;

  const end = item?.ends_at
    ? new Date(item.ends_at)
    : new Date(safeStart.getTime() + 2 * 60 * 60 * 1000);
  const safeEnd = Number.isNaN(end.getTime())
    ? new Date(safeStart.getTime() + 2 * 60 * 60 * 1000)
    : end;

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: item?.title || "NextStep Hub Session",
    dates: `${toGoogleCalendarUtc(safeStart)}/${toGoogleCalendarUtc(safeEnd)}`,
    details:
      item?.description ||
      "Registered via NextStep Hub. Open Google Calendar reminders if you want an extra alert.",
    location: item?.location_details || item?.location_type || "Online",
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export async function openInGoogleCalendar(item) {
  const url = buildGoogleCalendarUrl(item);
  try {
    const supported = await Linking.canOpenURL(url);
    if (!supported) {
      Alert.alert(
        "Calendar unavailable",
        "Could not open Google Calendar on this device.",
      );
      return false;
    }
    await Linking.openURL(url);
    return true;
  } catch (err) {
    console.error("Failed to open Google Calendar:", err);
    Alert.alert(
      "Calendar error",
      "Unable to launch Google Calendar right now.",
    );
    return false;
  }
}
