import { Ionicons } from "@expo/vector-icons";
import { Image, Text, TouchableOpacity, View } from "react-native";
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

function RegistrationsSkeleton() {
  return (
    <View style={[styles.registrationCard, { gap: 10 }]}>
      <SkeletonBlock style={{ width: 64, height: 64, borderRadius: 12 }} />
      <View style={{ flex: 1, gap: 6 }}>
        <SkeletonBlock style={{ width: 86, height: 16, borderRadius: 8 }} />
        <SkeletonBlock style={{ width: "85%", height: 15 }} />
        <SkeletonBlock style={{ width: "60%", height: 12 }} />
      </View>
      <View style={{ gap: 6 }}>
        <SkeletonBlock style={{ width: 88, height: 30, borderRadius: 8 }} />
        <SkeletonBlock style={{ width: 88, height: 28, borderRadius: 8 }} />
      </View>
    </View>
  );
}

export default function MyRegistrationsSection({
  items = [],
  loading = true,
  error = null,
  onRetry,
  onSelectRegistration,
  onJoinSession,
  onAddToCalendar,
  onViewAll,
}) {
  const renderContent = () => {
    if (loading) {
      return (
        <View style={{ gap: 10 }}>
          <RegistrationsSkeleton />
        </View>
      );
    }

    if (error) {
      return (
        <SectionErrorCard
          title="Couldn't load your registrations"
          message={error}
          onRetry={onRetry}
        />
      );
    }

    if (!items.length) {
      return (
        <View style={styles.registrationCard}>
          <Text style={styles.regMetaText}>
            There are no events at the moment.
          </Text>
        </View>
      );
    }

    return (
      <View style={{ gap: 10 }}>
        {items.map((row) => {
          const prog = row.program;
          const starts = prog.starts_at ? new Date(prog.starts_at) : null;
          const dateLabel =
            starts && !Number.isNaN(starts.getTime())
              ? starts.toLocaleDateString([], {
                  month: "short",
                  day: "numeric",
                })
              : "Upcoming";

          return (
            <TouchableOpacity
              key={row.id || prog.id}
              activeOpacity={0.92}
              onPress={() => onSelectRegistration?.(prog)}
              style={styles.registrationCard}
            >
              <Image
                source={
                  prog.poster_url
                    ? { uri: prog.poster_url }
                    : ASSETS.masterclassThumb
                }
                style={styles.regThumb}
                resizeMode="cover"
              />

              <View style={styles.regMiddle}>
                <View style={styles.livePill}>
                  <View style={styles.liveDot} />
                  <Text style={styles.liveText} numberOfLines={1}>
                    {prog.category || "Registered"}
                  </Text>
                </View>
                <Text style={styles.regTitle} numberOfLines={2}>
                  {prog.title}
                </Text>
                <View style={styles.regMetaRow}>
                  <Ionicons
                    name="calendar-outline"
                    size={12}
                    color={RESOURCES_PALETTE.muted}
                  />
                  <Text style={styles.regMetaText} numberOfLines={1}>
                    {dateLabel} • {row.status || "registered"}
                  </Text>
                </View>
              </View>

              <View style={styles.regActions}>
                <TouchableOpacity
                  style={styles.joinBtn}
                  activeOpacity={0.85}
                  onPress={() => onJoinSession?.(prog)}
                >
                  <Ionicons name="videocam" size={13} color="#FFFFFF" />
                  <Text style={styles.joinBtnText} numberOfLines={1}>
                    Join Session
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.calendarBtn}
                  activeOpacity={0.85}
                  onPress={() => onAddToCalendar?.(prog)}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={12}
                    color={RESOURCES_PALETTE.ink}
                  />
                  <Text style={styles.calendarBtnText} numberOfLines={1}>
                    Calendar
                  </Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  return (
    <SectionErrorBoundary
      name="MyRegistrationsSection"
      title="My Registrations unavailable"
      onRetry={onRetry}
    >
      <View style={styles.section}>
        <SectionHeader
          icon="checkmark-circle-outline"
          title="My Registrations"
          subtitle="Your enrolled programs and events"
          onViewAll={onViewAll}
        />
        {renderContent()}
      </View>
    </SectionErrorBoundary>
  );
}
