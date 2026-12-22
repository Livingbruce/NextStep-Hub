import { Text, View } from "react-native";
import { b } from "../../../../styles/(client)/appointments/booking";
import { Chip, Field } from "./StepPrimitives";

export default function GoalsStep({ form, update }) {
  return (
    <View>
      <Text style={b.groupLabel}>What do you hope to achieve?</Text>
      <Field
        multiline
        style={b.textArea}
        placeholder="Share your goals and expectations..."
        value={form.goals}
        onChangeText={(goals) => update({ goals })}
      />
      <View style={b.gap} />
      <Text style={b.groupLabel}>
        Have you had counseling or therapy before?
      </Text>
      <View style={b.chips}>
        <Chip
          label="Yes"
          on={form.therapy === true}
          onPress={() => update({ therapy: true })}
        />
        <Chip
          label="No"
          on={form.therapy === false}
          onPress={() => update({ therapy: false })}
        />
      </View>
    </View>
  );
}
