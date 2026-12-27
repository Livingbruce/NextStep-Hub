import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRef } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOutRight,
  LinearTransition,
} from "react-native-reanimated";
import { ACCENT, styles } from "../../../../styles/(auth)/signup";
import FloatingInput from "../../../landing/floatingInput";
import {
  COUNSELOR_SPECIALIZATIONS,
  digitsOnly,
  GENDER_OPTIONS,
  phoneChars,
} from "../../constants";
import { ChipGroup, Field } from "../../primitives";
import SelectChip from "../../SelectChip";

export default function CounselorStep2({
  formData,
  errors,
  loading,
  updateField,
  setErrors,
}) {
  const specCounter = useRef(3);
  const hasOtherSelected = formData.specializations.includes("Other");

  const toggleSpec = (spec) => {
    const exists = formData.specializations.includes(spec);
    updateField(
      "specializations",
      exists
        ? formData.specializations.filter((item) => item !== spec)
        : [...formData.specializations, spec],
    );
    if (errors.specializations) {
      setErrors((prev) => ({ ...prev, specializations: undefined }));
    }
  };

  const addCustomSpec = () => {
    if (formData.customSpecializations.length >= 5) return;
    Haptics.selectionAsync().catch(() => {});
    specCounter.current += 1;
    updateField("customSpecializations", [
      ...formData.customSpecializations,
      { id: specCounter.current, text: "" },
    ]);
  };

  const updateCustomSpec = (id, text) => {
    updateField(
      "customSpecializations",
      formData.customSpecializations.map((s) =>
        s.id === id ? { ...s, text } : s,
      ),
    );
  };

  const removeCustomSpec = (id) => {
    Haptics.selectionAsync().catch(() => {});
    updateField(
      "customSpecializations",
      formData.customSpecializations.length <= 1
        ? [{ id: Date.now(), text: "" }]
        : formData.customSpecializations.filter((s) => s.id !== id),
    );
  };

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
      <ChipGroup
        label="Gender"
        required
        options={GENDER_OPTIONS}
        value={formData.gender}
        onChange={(v) => updateField("gender", v)}
        error={errors.gender}
        disabled={loading}
      />
      <Field error={errors.yearsOfExperience}>
        <FloatingInput
          label="Years of experience"
          icon="briefcase-outline"
          value={formData.yearsOfExperience}
          onChangeText={(v) => updateField("yearsOfExperience", digitsOnly(v))}
          error={!!errors.yearsOfExperience}
          editable={!loading}
          keyboardType="number-pad"
          maxLength={2}
        />
      </Field>
      <View>
        <View style={styles.groupLabelRow}>
          <Text style={styles.groupLabel}>
            Areas of specialization<Text style={styles.requiredStar}> *</Text>
          </Text>
        </View>
        <View style={styles.chipsGrid}>
          {COUNSELOR_SPECIALIZATIONS.map((spec) => (
            <SelectChip
              key={spec}
              label={spec}
              selected={formData.specializations.includes(spec)}
              onPress={() => toggleSpec(spec)}
              disabled={loading}
            />
          ))}
          <SelectChip
            label="Other"
            selected={hasOtherSelected}
            onPress={() => toggleSpec("Other")}
            disabled={loading}
          />
        </View>
        {hasOtherSelected && (
          <Animated.View
            entering={FadeInDown.duration(250)}
            style={{ marginTop: 14 }}
          >
            <View style={styles.groupLabelRow}>
              <Text style={[styles.groupLabel, { fontSize: 13 }]}>
                Add other specializations
              </Text>
              <Pressable
                onPress={addCustomSpec}
                style={styles.addSpecButton}
                hitSlop={8}
              >
                <Ionicons name="add-circle-outline" size={20} color={ACCENT} />
                <Text style={styles.addSpecText}>Add field</Text>
              </Pressable>
            </View>
            {formData.customSpecializations.map((spec, index) => (
              <Animated.View
                key={spec.id}
                entering={FadeInDown.duration(250)}
                exiting={FadeOutRight.duration(200)}
                layout={LinearTransition.duration(250)}
                style={styles.specRow}
              >
                <View style={{ flex: 1 }}>
                  <FloatingInput
                    label={`Custom Specialization ${index + 1}`}
                    icon="ribbon-outline"
                    value={spec.text}
                    onChangeText={(v) => updateCustomSpec(spec.id, v)}
                    editable={!loading}
                    autoCapitalize="sentences"
                  />
                </View>
                {formData.customSpecializations.length > 1 && (
                  <Pressable
                    onPress={() => removeCustomSpec(spec.id)}
                    style={styles.specRemove}
                  >
                    <Ionicons name="trash-outline" size={20} color="#DC2626" />
                  </Pressable>
                )}
              </Animated.View>
            ))}
          </Animated.View>
        )}
        {!!errors.specializations && (
          <Animated.Text
            entering={FadeIn.duration(200)}
            style={styles.fieldError}
          >
            {errors.specializations}
          </Animated.Text>
        )}
      </View>
    </>
  );
}
