import { Ionicons } from "@expo/vector-icons";
import { memo, useState } from "react";
import { Alert, Image, Text, TouchableOpacity, View } from "react-native";
import useRegProgramSlice from "../../../hooks/useRegProgramSlice";
import { PALETTE, styles } from "../../../styles/(client)/programs/regPrograms";
import {
  fmtDayShort,
  fmtTimeOnly,
  getSlots,
} from "../../counselor/programs/schedule";

function WidgetErrorFlag({ message, onRetry }) {
  return (
    <View style={styles.sliceErrorBox}>
      <View style={styles.sliceErrorLeft}>
        <Ionicons name="warning-outline" size={18} color={PALETTE.danger} />
        <Text style={styles.sliceErrorText}>{message}</Text>
      </View>
      {onRetry && (
        <TouchableOpacity onPress={onRetry} activeOpacity={0.8}>
          <Text style={styles.readMoreLink}>Retry</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

function ProgramSections({ programId, userId }) {
  const [expandedAbout, setExpandedAbout] = useState(false);

  const {
    data: program,
    error: programError,
    refresh: refreshProgram,
  } = useRegProgramSlice(programId, userId, "program");

  const {
    data: moderators = [],
    error: moderatorsError,
    refresh: refreshModerators,
  } = useRegProgramSlice(programId, userId, "moderators");

  const aboutText = program?.description || "No description provided.";
  const isLongAbout = aboutText.length > 150;
  const shortAbout =
    isLongAbout && !expandedAbout
      ? `${aboutText.slice(0, 150).trim()}... `
      : `${aboutText} `;

  const leadFacilitator = moderators[0] || null;
  const invigilators = moderators.slice(1);
  const slots = getSlots(program);

  return (
    <>
      {/* About */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About the Program</Text>
        {programError && !program ? (
          <WidgetErrorFlag message={programError} onRetry={refreshProgram} />
        ) : (
          <Text style={styles.aboutBody}>
            {shortAbout}
            {isLongAbout && (
              <Text
                style={styles.readMoreLink}
                onPress={() => setExpandedAbout((prev) => !prev)}
              >
                {expandedAbout ? "Show less" : "Read more"}
              </Text>
            )}
          </Text>
        )}
      </View>

      {/* Lead Facilitator */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Facilitator & Counselor</Text>
        {moderatorsError && !leadFacilitator ? (
          <WidgetErrorFlag
            message={moderatorsError}
            onRetry={refreshModerators}
          />
        ) : leadFacilitator ? (
          <View style={styles.facilitatorCard}>
            <View style={styles.facilitatorLeft}>
              <View style={styles.facilitatorAvatarWrap}>
                {leadFacilitator.avatar_url ? (
                  <Image
                    source={{ uri: leadFacilitator.avatar_url }}
                    style={styles.facilitatorAvatar}
                  />
                ) : (
                  <View
                    style={[
                      styles.facilitatorAvatar,
                      styles.facilitatorAvatarFallback,
                    ]}
                  >
                    <Ionicons name="person" size={22} color={PALETTE.accent} />
                  </View>
                )}
                {leadFacilitator.verified && (
                  <View style={styles.verifiedBadge}>
                    <Ionicons
                      name="checkmark"
                      size={11}
                      color={PALETTE.white}
                    />
                  </View>
                )}
              </View>

              <View style={styles.facilitatorInfo}>
                <Text style={styles.facilitatorName}>
                  {leadFacilitator.full_name}
                </Text>
                <Text style={styles.facilitatorRole}>
                  {leadFacilitator.role || leadFacilitator.email}
                </Text>
              </View>
            </View>

            <View style={styles.facilitatorActions}>
              <TouchableOpacity
                style={styles.contactActionBtn}
                activeOpacity={0.8}
                onPress={() =>
                  Alert.alert(
                    "Message Facilitator",
                    `Chat opened with ${leadFacilitator.full_name}.`,
                  )
                }
                accessibilityLabel="Message facilitator"
              >
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={18}
                  color={PALETTE.accent}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.contactActionBtn}
                activeOpacity={0.8}
                onPress={() =>
                  Alert.alert(
                    "Call Facilitator",
                    `Call prompt for ${leadFacilitator.full_name}.`,
                  )
                }
                accessibilityLabel="Call facilitator"
              >
                <Ionicons
                  name="call-outline"
                  size={18}
                  color={PALETTE.accent}
                />
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.timetableCard}>
            <View style={styles.timetableRow}>
              <Text style={styles.timetableSlot}>
                Facilitator details will appear once assigned.
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Featured Invigilators */}
      {invigilators.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Featured Invigilators</Text>
          <View style={styles.timetableCard}>
            {invigilators.map((person, idx) => (
              <View
                key={person.id}
                style={[
                  styles.timetableRow,
                  idx < invigilators.length - 1 && styles.timetableRowBorder,
                ]}
              >
                <View style={styles.facilitatorAvatarWrap}>
                  {person.avatar_url ? (
                    <Image
                      source={{ uri: person.avatar_url }}
                      style={styles.facilitatorAvatar}
                    />
                  ) : (
                    <View
                      style={[
                        styles.facilitatorAvatar,
                        styles.facilitatorAvatarFallback,
                      ]}
                    >
                      <Ionicons
                        name="person"
                        size={22}
                        color={PALETTE.accent}
                      />
                    </View>
                  )}
                  {person.verified && (
                    <View style={styles.verifiedBadge}>
                      <Ionicons
                        name="checkmark"
                        size={11}
                        color={PALETTE.white}
                      />
                    </View>
                  )}
                </View>

                <View style={styles.timetableContent}>
                  <Text style={styles.timetableTopic}>{person.full_name}</Text>
                  <Text style={styles.timetableSlot}>
                    {person.role || person.email}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Session Timetable */}
      {slots.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Session Timetable</Text>
          {programError && !program ? (
            <WidgetErrorFlag message={programError} onRetry={refreshProgram} />
          ) : (
            <View style={styles.timetableCard}>
              {slots.map((slot, idx) => {
                const scheduleItem = Array.isArray(program?.schedule)
                  ? program.schedule[idx]
                  : null;
                return (
                  <View
                    key={`${slot.start.toISOString()}-${idx}`}
                    style={[
                      styles.timetableRow,
                      idx < slots.length - 1 && styles.timetableRowBorder,
                    ]}
                  >
                    <View style={styles.sessionBadge}>
                      <Text style={styles.sessionBadgeText}>
                        {scheduleItem?.session || `Part ${idx + 1}`}
                      </Text>
                    </View>
                    <View style={styles.timetableContent}>
                      <Text style={styles.timetableTopic}>
                        {scheduleItem?.topic || fmtDayShort(slot.start)}
                      </Text>
                      <Text style={styles.timetableSlot}>
                        {scheduleItem?.topic
                          ? `${fmtDayShort(slot.start)} • ${fmtTimeOnly(slot.start)} – ${fmtTimeOnly(slot.end)}`
                          : `${fmtTimeOnly(slot.start)} – ${fmtTimeOnly(slot.end)}`}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      )}
    </>
  );
}

export default memo(ProgramSections);
