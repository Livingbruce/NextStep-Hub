import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Text, TextInput, View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import { b, FOREST } from "../../../../styles/(client)/appointments/booking";
import PressableScale from "../PressableScale";

export function Tick({ on, square }) {
  return (
    <View style={[b.tick, square && { borderRadius: 7 }, on && b.tickOn]}>
      {on && (
        <Animated.View entering={ZoomIn.duration(160)}>
          <Ionicons name="checkmark" size={14} color="#FFFFFF" />
        </Animated.View>
      )}
    </View>
  );
}

export function OptionCard({
  icon,
  title,
  subtitle,
  selected,
  onPress,
  square,
  children,
  right,
}) {
  return (
    <PressableScale
      scaleTo={0.985}
      haptic
      onPress={onPress}
      accessibilityState={{ selected }}
      style={[b.option, selected && b.optionOn]}
    >
      {!!icon && (
        <View style={[b.optionIcon, selected && b.optionIconOn]}>
          <Ionicons
            name={icon}
            size={20}
            color={selected ? FOREST : "#64748B"}
          />
        </View>
      )}
      <View style={b.optionText}>
        <Text style={b.optionTitle}>{title}</Text>
        {!!subtitle && <Text style={b.optionSub}>{subtitle}</Text>}
        {children}
      </View>
      {right}
      <Tick on={selected} square={square} />
    </PressableScale>
  );
}

export function Chip({ label, on, onPress }) {
  return (
    <PressableScale
      scaleTo={0.94}
      haptic
      onPress={onPress}
      style={[b.chip, on && b.chipOn]}
    >
      <Text style={[b.chipText, on && b.chipTextOn]}>{label}</Text>
    </PressableScale>
  );
}

export function Field({ error, style, ...props }) {
  const [focus, setFocus] = useState(false);
  return (
    <View>
      <TextInput
        placeholderTextColor="#94A3B8"
        selectionColor={FOREST}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={[
          b.input,
          focus && b.inputFocus,
          !!error && { borderColor: "#DC2626" },
          style,
        ]}
        {...props}
      />
      {!!error && <Text style={b.error}>{error}</Text>}
    </View>
  );
}
