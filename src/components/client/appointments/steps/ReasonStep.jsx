import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { b } from "../../../../styles/(client)/appointments/booking";
import { Chip, Field } from "./StepPrimitives";

export const REASONS = [
  "Career Guidance",
  "Family",
  "Financial",
  "Academic / School",
  "Drug & Substance",
  "Relationships",
  "Mental Health",
  "Trauma",
  "Campus Transition",
  "Grief & Loss",
  "After Campus Transition",
  "Couples & Premarital",
  "Adolescent & Teen Support",
  "Addiction & Behavioral Recovery",
  "Spirituality & Faith-Based",
  "Parenting & Family Dynamics",
  "Life Coaching & Personal Growth",
  "Workplace Stress & Burnout",
  "Other",
];

export default function ReasonsStep({ form, update }) {
  const toggle = (r) =>
    update({
      reasons: form.reasons.includes(r)
        ? form.reasons.filter((x) => x !== r)
        : [...form.reasons, r],
    });

  return (
    <View>
      <View style={b.chips}>
        {REASONS.map((r) => (
          <Chip
            key={r}
            label={r}
            on={form.reasons.includes(r)}
            onPress={() => toggle(r)}
          />
        ))}
      </View>
      {form.reasons.includes("Other") && (
        <Animated.View
          entering={FadeInDown.duration(250)}
          style={{ marginTop: 18 }}
        >
          <Text style={b.groupLabel}>Tell us more</Text>
          <Field
            multiline
            style={b.textArea}
            placeholder="Describe your reason..."
            value={form.otherReason}
            onChangeText={(otherReason) => update({ otherReason })}
          />
        </Animated.View>
      )}
    </View>
  );
}
