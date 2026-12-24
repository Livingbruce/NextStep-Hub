import { Ionicons } from "@expo/vector-icons";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { ASSETS } from "../../../data/client/resources/resources";
import {
  RESOURCES_PALETTE,
  resourcesStyles as styles,
} from "../../../styles/(client)/programs";
import SectionHeader from "./SectionHeader";

export default function MyRegistrationsSection({
  onJoinSession,
  onAddToCalendar,
  onViewAll,
}) {
  return (
    <View style={styles.section}>
      <SectionHeader
        icon="checkmark-circle-outline"
        title="My Registrations"
        subtitle="Your enrolled programs and events"
        onViewAll={onViewAll}
      />

      <View style={styles.registrationCard}>
        <Image
          source={ASSETS.masterclassThumb}
          style={styles.regThumb}
          resizeMode="cover"
        />

        <View style={styles.regMiddle}>
          <View style={styles.livePill}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText} numberOfLines={1}>
              Upcoming Event
            </Text>
          </View>
          <Text style={styles.regTitle} numberOfLines={2}>
            Stress & Burnout Masterclass
          </Text>
          <View style={styles.regMetaRow}>
            <Ionicons
              name="calendar-outline"
              size={12}
              color={RESOURCES_PALETTE.muted}
            />
            <Text style={styles.regMetaText} numberOfLines={1}>
              Dec 24 • 4:00 PM - 6:00 PM EAT
            </Text>
          </View>
        </View>

        <View style={styles.regActions}>
          <TouchableOpacity
            style={styles.joinBtn}
            activeOpacity={0.85}
            onPress={onJoinSession}
          >
            <Ionicons name="videocam" size={13} color="#FFFFFF" />
            <Text style={styles.joinBtnText} numberOfLines={1}>
              Join Session
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.calendarBtn}
            activeOpacity={0.85}
            onPress={onAddToCalendar}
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
      </View>
    </View>
  );
}
