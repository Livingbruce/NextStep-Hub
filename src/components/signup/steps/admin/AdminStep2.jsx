import FloatingInput from "../../../landing/floatingInput";
import { phoneChars } from "../../constants";
import { Field } from "../../primitives";

export default function AdminStep2({ formData, errors, loading, updateField }) {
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
      <Field error={errors.altPhoneNo}>
        <FloatingInput
          label="Alternative phone (optional)"
          icon="phone-portrait-outline"
          value={formData.altPhoneNo}
          onChangeText={(v) => updateField("altPhoneNo", phoneChars(v))}
          error={!!errors.altPhoneNo}
          editable={!loading}
          keyboardType="phone-pad"
          maxLength={16}
        />
      </Field>
    </>
  );
}
