import { Ionicons } from "@expo/vector-icons";
import { Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { ASSETS } from "../../../data/client/resources/resources";
import {
  RESOURCES_PALETTE,
  resourcesStyles as styles,
} from "../../../styles/(client)/programs";
import {
  SectionErrorBoundary,
  SectionErrorCard,
  SkeletonBlock,
} from "./SectionGuard";
import SectionHeader from "./SectionHeader";

const MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function formatEventDate(iso) {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) {
    return { month: "DEC", day: "27", weekday: "Sat" };
  }
  return {
    month: MONTHS[d.getMonth()],
    day: String(d.getDate()).padStart(2, "0"),
    weekday: WEEKDAYS[d.getDay()],
  };
}

function formatTimeRange(startsAt, endsAt) {
  if (!startsAt) return "TBA";
  const s = new Date(startsAt);
  if (Number.isNaN(s.getTime())) return "TBA";
  const opts = { hour: "numeric", minute: "2-digit" };
  const startStr = s.toLocaleTimeString([], opts);
  if (!endsAt) return startStr;
  const e = new Date(endsAt);
  if (Number.isNaN(e.getTime())) return startStr;
  return `${startStr} - ${e.toLocaleTimeString([], opts)}`;
}

function EventsSkeleton() {
  return (
    <View style={[styles.eventCard, { gap: 12 }]}>
      <SkeletonBlock style={{ width: 58, height: 74, borderRadius: 12 }} />
      <View style={{ flex: 1, gap: 7 }}>
        <SkeletonBlock style={{ width: 68, height: 18, borderRadius: 8 }} />
        <SkeletonBlock style={{ width: "92%", height: 16 }} />
        <SkeletonBlock style={{ width: "70%", height: 12 }} />
      </View>
      <View style={{ alignItems: "flex-end", gap: 8 }}>
        <SkeletonBlock style={{ width: 64, height: 24, borderRadius: 12 }} />
        <SkeletonBlock style={{ width: 82, height: 32, borderRadius: 10 }} />
      </View>
    </View>
  );
}

export default function UpcomingEventsSection({
  events = [],
  registeredProgramIds = [],
  registeringId = null,
  loading = true,
  error = null,
  emptyMessage = "There are no available upcoming events, check again later.",
  onRetry,
  onSelectEvent,
  onRegister,
  onAddToCalendar,
  onViewAll,
}) {
  const registeredSet = new Set(registeredProgramIds);

  const renderContent = () => {
    if (loading) {
      return (
        <View style={{ gap: 10 }}>
          <EventsSkeleton />
          <EventsSkeleton />
        </View>
      );
    }

    if (error) {
      return (
        <SectionErrorCard
          title="Couldn't load upcoming events"
          message={error}
          onRetry={onRetry}
        />
      );
    }

    if (!events.length) {
      return (
        <View style={[styles.eventCard, { width: "100%" }]}>
          <Text style={styles.eventMetaText}>{emptyMessage}</Text>
        </View>
      );
    }

    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 12, paddingRight: 4 }}
      >
        {events.map((ev) => {
          const dt = formatEventDate(ev.starts_at);
          const isRegistered = registeredSet.has(ev.id);
          const isBusy = registeringId === ev.id;
          const timeText = formatTimeRange(ev.starts_at, ev.ends_at);
          const locText = ev.location_details || ev.location_type || "Online";

          return (
            <TouchableOpacity
              key={ev.id}
              activeOpacity={0.92}
              onPress={() => onSelectEvent?.(ev)}
              style={[styles.eventCard, { width: 336 }]}
            >
              <View style={styles.dateBox}>
                <Text style={styles.dateMonth}>{dt.month}</Text>
                <Text style={styles.dateDay}>{dt.day}</Text>
                <Text style={styles.dateWeekday}>{dt.weekday}</Text>
              </View>

              <View style={styles.eventMiddle}>
                <View style={styles.eventTypeBadge}>
                  <Text style={styles.eventTypeText}>
                    {ev.category || "Event"}
                  </Text>
                </View>
                <Text style={styles.eventTitle} numberOfLines={2}>
                  {ev.title}
                </Text>
                <View style={styles.eventMetaRow}>
                  <Ionicons
                    name="time-outline"
                    size={12}
                    color={RESOURCES_PALETTE.muted}
                  />
                  <Text style={styles.eventMetaText} numberOfLines={1}>
                    {timeText} • {locText}
                  </Text>
                </View>
              </View>

              <View style={styles.eventRight}>
                <View style={styles.avatarStack}>
                  <Image
                    source={ASSETS.attendeeOne}
                    style={styles.stackAvatar}
                  />
                  <Image
                    source={ASSETS.attendeeTwo}
                    style={[styles.stackAvatar, styles.stackAvatarOverlap]}
                  />
                  <View style={styles.stackMorePill}>
                    <Text style={styles.stackMoreText}>+1</Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={[
                    styles.registerBtn,
                    isRegistered && {
                      backgroundColor: RESOURCES_PALETTE.green,
                    },
                  ]}
                  activeOpacity={0.85}
                  disabled={isRegistered || isBusy}
                  onPress={() => onRegister?.(ev)}
                >
                  <Text style={styles.registerBtnText} numberOfLines={1}>
                    {isBusy
                      ? "Saving..."
                      : isRegistered
                        ? "Registered"
                        : "Register"}
                  </Text>
                  {!isRegistered && !isBusy ? (
                    <Ionicons name="arrow-forward" size={12} color="#FFFFFF" />
                  ) : null}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.calendarBtn}
                  activeOpacity={0.85}
                  onPress={() => onAddToCalendar?.(ev)}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={12}
                    color={RESOURCES_PALETTE.ink}
                  />
                  <Text style={styles.calendarBtnText} numberOfLines={1}>
                    Google Cal
                  </Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    );
  };

  return (
    <SectionErrorBoundary
      name="UpcomingEventsSection"
      title="Upcoming Events unavailable"
      onRetry={onRetry}
    >
      <View style={styles.section}>
        <SectionHeader
          icon="calendar-outline"
          title="Upcoming Events"
          subtitle="Join workshops, webinars and live sessions"
          onViewAll={onViewAll}
        />
        {renderContent()}
      </View>
    </SectionErrorBoundary>
  );
}
