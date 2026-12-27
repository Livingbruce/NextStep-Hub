import { styles } from "../../../../styles/(auth)/signup";
import FloatingInput from "../../../landing/floatingInput";
import { digitsOnly, GENDER_OPTIONS, phoneChars } from "../../constants";
import { ChipGroup, Field } from "../../primitives";

export default function ClientStep2({
  formData,
  errors,
  loading,
  updateField,
}) {
  return (
    <>
      <Field error={errors.firstName}>
        <FloatingInput
          label="First name"
          icon="person-outline"
          value={formData.firstName}
          onChangeText={(v) => updateField("firstName", v)}
          error={!!errors.firstName}
          editable={!loading}
          autoCapitalize="words"
          textContentType="givenName"
        />
      </Field>
      <Field error={errors.middleName}>
        <FloatingInput
          label="Middle name (optional)"
          icon="person-outline"
          value={formData.middleName}
          onChangeText={(v) => updateField("middleName", v)}
          editable={!loading}
          autoCapitalize="words"
        />
      </Field>
      <Field error={errors.surname}>
        <FloatingInput
          label="Surname"
          icon="person-outline"
          value={formData.surname}
          onChangeText={(v) => updateField("surname", v)}
          error={!!errors.surname}
          editable={!loading}
          autoCapitalize="words"
          textContentType="familyName"
        />
      </Field>
      <Field error={errors.phoneNo}>
        <FloatingInput
          label="Phone number"
          icon="call-outline"
          value={formData.phoneNo}
          onChangeText={(v) => updateField("phoneNo", phoneChars(v))}
          error={!!errors.phoneNo}
          editable={!loading}
          keyboardType="phone-pad"
          maxLength={16}
        />
      </Field>
      <ChipGroup
        label="Gender"
        required
        options={GENDER_OPTIONS}
        value={formData.gender}
        onChange={(v) => updateField("gender", v)}
        error={errors.gender}
        disabled={loading}
      />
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
      <Field error={errors.county}>
        <FloatingInput
          label="County of residence"
          icon="location-outline"
          value={formData.county}
          onChangeText={(v) => updateField("county", v)}
          error={!!errors.county}
          editable={!loading}
          autoCapitalize="words"
          style={styles.column}
        />
      </Field>
    </>
  );
}
