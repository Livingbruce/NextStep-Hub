import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import Animated, {
  FadeIn,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { PROFILE_PALETTE } from "../../../styles/(client)/Profile";
import PressableScale from "../appointments/PressableScale";

export function ProfileField({
  label,
  value,
  editing,
  onChangeText,
  readOnlyHint,
  placeholder,
  ...inputProps
}) {
  const [focused, setFocused] = useState(false);
  const focus = useSharedValue(0);

  useEffect(() => {
    focus.set(withTiming(focused ? 1 : 0, { duration: 180 }));
  }, [focused, focus]);

  const box = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      focus.get(),
      [0, 1],
      [PROFILE_PALETTE.border, PROFILE_PALETTE.teal],
    ),
    backgroundColor: interpolateColor(
      focus.get(),
      [0, 1],
      [PROFILE_PALETTE.cream, PROFILE_PALETTE.surface],
    ),
  }));

  return (
    <View style={fieldStyles.field}>
      <Text style={fieldStyles.label}>{label}</Text>
      {editing && onChangeText ? (
        <Animated.View
          entering={FadeIn.duration(200)}
          style={[fieldStyles.inputBox, box]}
        >
          <TextInput
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={PROFILE_PALETTE.muted}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            selectionColor={PROFILE_PALETTE.teal}
            style={fieldStyles.input}
            {...inputProps}
          />
        </Animated.View>
      ) : (
        <Text style={[fieldStyles.value, !value && fieldStyles.muted]}>
          {value || "Not provided"}
        </Text>
      )}
      {editing && readOnlyHint ? (
        <Text style={fieldStyles.hint}>{readOnlyHint}</Text>
      ) : null}
    </View>
  );
}

export function OptionChips({ label, options, value, onChange, editing }) {
  return (
    <View style={fieldStyles.field}>
      <Text style={fieldStyles.label}>{label}</Text>
      {editing ? (
        <Animated.View
          entering={FadeIn.duration(200)}
          style={fieldStyles.chips}
        >
          {options.map((o) => {
            const selected = value === o;
            return (
              <PressableScale
                key={o}
                scaleTo={0.94}
                accessibilityState={{ selected }}
                style={[fieldStyles.chip, selected && fieldStyles.chipSelected]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  onChange(o);
                }}
              >
                <Text
                  style={[
                    fieldStyles.chipText,
                    selected && fieldStyles.chipTextSelected,
                  ]}
                >
                  {o}
                </Text>
              </PressableScale>
            );
          })}
        </Animated.View>
      ) : (
        <Text style={[fieldStyles.value, !value && fieldStyles.muted]}>
          {value || "Not provided"}
        </Text>
      )}
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  field: {
    gap: 6,
  },
  label: {
    fontSize: 12.5,
    fontWeight: "700",
    color: PROFILE_PALETTE.muted,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  inputBox: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  input: {
    fontSize: 15,
    color: PROFILE_PALETTE.ink,
    padding: 0,
  },
  value: {
    fontSize: 15,
    fontWeight: "500",
    color: PROFILE_PALETTE.ink,
    paddingVertical: 4,
  },
  muted: {
    color: PROFILE_PALETTE.muted,
    fontStyle: "italic",
  },
  hint: {
    fontSize: 12,
    color: PROFILE_PALETTE.muted,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingTop: 2,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: PROFILE_PALETTE.border,
    backgroundColor: PROFILE_PALETTE.surface,
  },
  chipSelected: {
    backgroundColor: PROFILE_PALETTE.teal,
    borderColor: PROFILE_PALETTE.teal,
  },
  chipText: {
    fontSize: 13,
    fontWeight: "600",
    color: PROFILE_PALETTE.ink,
  },
  chipTextSelected: {
    color: PROFILE_PALETTE.surface,
  },
});
