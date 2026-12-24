import { Ionicons } from "@expo/vector-icons";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { ASSETS } from "../../../data/client/resources/resources";
import {
  RESOURCES_PALETTE,
  resourcesStyles as styles,
} from "../../../styles/(client)/programs";
import SectionHeader from "./SectionHeader";

export default function UpcomingEventsSection({ onRegister, onViewAll }) {
  return (
    <View style={styles.section}>
      <SectionHeader
        icon="calendar-outline"
        title="Upcoming Events"
        subtitle="Join workshops, webinars and live sessions"
        onViewAll={onViewAll}
      />

      <View style={styles.eventCard}>
        <View style={styles.dateBox}>
          <Text style={styles.dateMonth}>DEC</Text>
          <Text style={styles.dateDay}>27</Text>
          <Text style={styles.dateWeekday}>Sat</Text>
        </View>

        <View style={styles.eventMiddle}>
          <View style={styles.eventTypeBadge}>
            <Text style={styles.eventTypeText}>Webinar</Text>
          </View>
          <Text style={styles.eventTitle} numberOfLines={2}>
            Building a Successful Career in the Digital Age
          </Text>
          <View style={styles.eventMetaRow}>
            <Ionicons
              name="time-outline"
              size={12}
              color={RESOURCES_PALETTE.muted}
            />
            <Text style={styles.eventMetaText} numberOfLines={1}>
              4:00 PM - 6:00 PM EAT • Online
            </Text>
          </View>
        </View>

        <View style={styles.eventRight}>
          <View style={styles.avatarStack}>
            <Image source={ASSETS.attendeeOne} style={styles.stackAvatar} />
            <Image
              source={ASSETS.attendeeTwo}
              style={[styles.stackAvatar, styles.stackAvatarOverlap]}
            />
            <View style={styles.stackMorePill}>
              <Text style={styles.stackMoreText}>+1</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.registerBtn}
            activeOpacity={0.85}
            onPress={onRegister}
          >
            <Text style={styles.registerBtnText} numberOfLines={1}>
              Register
            </Text>
            <Ionicons name="arrow-forward" size={12} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}
