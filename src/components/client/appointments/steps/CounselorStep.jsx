import { ActivityIndicator, Image, Text, View } from "react-native";
import {
  formatGender,
  getCounselorInitials,
} from "../../../../data/client/appointment/CounselorDetailsData";
import { b, FOREST } from "../../../../styles/(client)/appointments/booking";
import PressableScale from "../PressableScale";
import { Tick } from "./StepPrimitives";

function formatExperience(years) {
  if (years == null || years === "") return null;
  const num = Number(years);
  if (Number.isNaN(num)) return `${years} yrs experience`;
  return `${num} ${num === 1 ? "year" : "years"} of experience`;
}

export default function CounselorStep({
  counselors,
  fetching,
  form,
  update,
  onInspectCounselor,
}) {
  if (fetching) {
    return (
      <ActivityIndicator
        size="large"
        color={FOREST}
        style={b.counselorLoader}
      />
    );
  }

  if (!counselors.length) {
    return (
      <Text style={b.hint}>
        No counselors are available right now. Please check back later.
      </Text>
    );
  }

  return (
    <View style={b.stack}>
      {counselors.map((c) => {
        const selected = form.counselorId === c.id;
        const displayName =
          `${c.first_name || ""} ${c.surname || ""}`.trim() || "Counselor";
        const accessibilityLabel = `View details for Counselor ${displayName}`;
        const initials = getCounselorInitials(c);
        const gender = formatGender(c.gender);
        const exp = formatExperience(c.years_of_experience);
        const metaParts = [gender, exp].filter(Boolean);
        const specs =
          Array.isArray(c.specializations) && c.specializations.length
            ? c.specializations.slice(0, 3).join(" • ")
            : "General counseling";

        const handleCardPress = () => {
          update({ counselorId: c.id });
          if (typeof onInspectCounselor === "function") {
            onInspectCounselor(c);
          }
        };

        return (
          <PressableScale
            key={c.id}
            scaleTo={0.985}
            haptic
            onPress={handleCardPress}
            accessibilityState={{ selected }}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            style={[b.counselorCard, selected && b.optionOn]}
          >
            <View style={b.counselorLeftCol}>
              {c.avatar_url ? (
                <Image
                  source={{ uri: c.avatar_url }}
                  style={b.counselorAvatar}
                />
              ) : (
                <View style={[b.counselorAvatar, b.counselorInitialsBox]}>
                  <Text style={b.counselorInitialsText}>{initials}</Text>
                </View>
              )}
              <View style={b.counselorStatusPill}>
                <Text style={b.counselorStatusText}>• Available</Text>
              </View>
            </View>

            <View style={b.counselorRightCol}>
              <View style={b.counselorTopRow}>
                <View style={b.counselorNameBlock}>
                  <Text style={b.counselorRoleLabel}>Counselor</Text>
                  <Text style={b.optionTitle} numberOfLines={2}>
                    {displayName}
                  </Text>
                </View>
                <Tick on={selected} />
              </View>

              {metaParts.length > 0 && (
                <View style={b.counselorMetaPill}>
                  <Text style={b.counselorMetaText} numberOfLines={1}>
                    {metaParts.join(" • ")}
                  </Text>
                </View>
              )}

              <Text style={b.counselorSpecsText} numberOfLines={2}>
                {specs}
              </Text>

              <View style={b.counselorFooterRow}>
                <Text style={b.profileLinkText}>View full details →</Text>
              </View>
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}
