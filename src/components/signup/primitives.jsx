import { Text, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { styles } from "../../styles/(auth)/signup";
import SelectChip from "./SelectChip";

export function Field({ error, children }) {
  return (
    <View>
      {children}
      {!!error && (
        <Animated.Text
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(150)}
          style={styles.fieldError}
        >
          {error}
        </Animated.Text>
      )}
    </View>
  );
}

export function ChipGroup({
  label,
  required,
  options,
  value,
  onChange,
  error,
  disabled,
}) {
  return (
    <View>
      <View style={styles.groupLabelRow}>
        <Text style={styles.groupLabel}>
          {label}
          {required && <Text style={styles.requiredStar}> *</Text>}
        </Text>
      </View>
      <View style={styles.chipsGrid}>
        {options.map((option) => (
          <SelectChip
            key={option}
            label={option}
            selected={value === option}
            onPress={() => onChange(option)}
            disabled={disabled}
          />
        ))}
      </View>
      {!!error && (
        <Animated.Text
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(150)}
          style={styles.fieldError}
        >
          {error}
        </Animated.Text>
      )}
    </View>
  );
}
