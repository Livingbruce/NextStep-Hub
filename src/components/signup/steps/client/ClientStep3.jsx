import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import { SIGNUP_PALETTE, styles } from "../../../../styles/(auth)/signup";
import FloatingInput from "../../../landing/floatingInput";
import {
  phoneChars,
  RELATIONSHIP_OPTIONS,
  RELIGION_OPTIONS,
} from "../../constants";
import { ChipGroup, Field } from "../../primitives";

export default function ClientStep3({
  formData,
  errors,
  loading,
  updateField,
}) {
  return (
    <>
      <ChipGroup
        label="Relationship status"
        required
        options={RELATIONSHIP_OPTIONS}
        value={formData.relationshipStatus}
        onChange={(v) => updateField("relationshipStatus", v)}
        error={errors.relationshipStatus}
        disabled={loading}
      />
      <ChipGroup
        label="Religion"
        required
        options={RELIGION_OPTIONS}
        value={formData.religion}
        onChange={(v) => updateField("religion", v)}
        error={errors.religion}
        disabled={loading}
      />
      {formData.religion === "Other" && (
        <Field error={errors.otherReligion}>
          <FloatingInput
            label="Specify your religion"
            icon="sparkles-outline"
            value={formData.otherReligion}
            onChangeText={(v) => updateField("otherReligion", v)}
            error={!!errors.otherReligion}
            editable={!loading}
            autoCapitalize="words"
          />
        </Field>
      )}
      <Field error={errors.emergencyPhone}>
        <FloatingInput
          label="Emergency contact phone"
          icon="call-outline"
          value={formData.emergencyPhone}
          onChangeText={(v) => updateField("emergencyPhone", phoneChars(v))}
          error={!!errors.emergencyPhone}
          editable={!loading}
          keyboardType="phone-pad"
          maxLength={16}
        />
      </Field>
      <Field error={errors.emergencyRelationship}>
        <FloatingInput
          label="Their relationship to you (e.g. Parent)"
          icon="people-outline"
          value={formData.emergencyRelationship}
          onChangeText={(v) => updateField("emergencyRelationship", v)}
          error={!!errors.emergencyRelationship}
          editable={!loading}
          autoCapitalize="words"
        />
      </Field>
      <View style={styles.noteRow}>
        <Ionicons
          name="lock-closed-outline"
          size={16}
          color={SIGNUP_PALETTE.mutedText}
          style={{ marginTop: 1 }}
        />
        <Text style={styles.noteText}>
          Your emergency contact is only used if we&apos;re worried about your
          safety. Your details are handled under Kenya&apos;s Data Protection
          Act, 2019.
        </Text>
      </View>
    </>
  );
}
