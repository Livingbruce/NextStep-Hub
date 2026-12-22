import { View } from "react-native";
import { b } from "../../../../styles/(client)/appointments/booking";
import { OptionCard } from "./StepPrimitives";

export const COUNSELING_TYPES = [
  {
    value: "Individual",
    icon: "person-outline",
    text: "One-on-one, just you and your counselor.",
  },
  {
    value: "Group",
    icon: "people-outline",
    text: "A guided session with others.",
  },
  { value: "Couple", icon: "heart-outline", text: "For you and your partner." },
  {
    value: "Family",
    icon: "home-outline",
    text: "Bring family members into the conversation.",
  },
  {
    value: "Student",
    icon: "school-outline",
    text: "Study, course and campus life support.",
  },
  {
    value: "Teen",
    icon: "happy-outline",
    text: "A space designed for teenagers.",
  },
];

export default function TypeStep({ form, update }) {
  return (
    <View style={b.stack}>
      {COUNSELING_TYPES.map((t) => (
        <OptionCard
          key={t.value}
          icon={t.icon}
          title={t.value}
          subtitle={t.text}
          selected={form.type === t.value}
          onPress={() => update({ type: t.value })}
        />
      ))}
    </View>
  );
}
