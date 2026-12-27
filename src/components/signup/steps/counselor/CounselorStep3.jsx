import FloatingInput from "../../../landing/floatingInput";
import {
  digitsOnly,
  RELATIONSHIP_OPTIONS,
  RELIGION_OPTIONS,
} from "../../constants";
import { ChipGroup, Field } from "../../primitives";

export default function StaffStep3({ formData, errors, loading, updateField }) {
  return (
    <>
      <Field error={errors.age}>
        <FloatingInput
          label="Age"
          icon="calendar-outline"
          value={formData.age}
          onChangeText={(v) => updateField("age", digitsOnly(v))}
          error={!!errors.age}
          editable={!loading}
          keyboardType="number-pad"
          maxLength={3}
        />
      </Field>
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
      <Field error={errors.about}>
        <FloatingInput
          label="About you and your professional background"
          icon="document-text-outline"
          value={formData.about}
          onChangeText={(v) => updateField("about", v)}
          error={!!errors.about}
          editable={!loading}
          multiline
          autoCapitalize="sentences"
          numberOfLines={4}
        />
      </Field>
    </>
  );
}
