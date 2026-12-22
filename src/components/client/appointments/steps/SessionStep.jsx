import { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { b } from "../../../../styles/(client)/appointments/booking";
import { MODES } from "../../booking/slots";
import PressableScale from "../PressableScale";
import { Field, OptionCard } from "./StepPrimitives";

export default function SessionStep({ form, update, phoneError }) {
  const isOneHour = ["Individual", "Student", "Teen"].includes(form.type);
  const isFamilyOrCouple = ["Family", "Couple"].includes(form.type);
  const isGroup = form.type === "Group";

  useEffect(() => {
    if (isOneHour && form.duration !== 60) {
      update({ duration: 60 });
    } else if (isFamilyOrCouple && form.duration !== 180) {
      update({ duration: 180 });
    } else if (isGroup && form.duration !== 120 && form.duration !== 180) {
      update({ duration: 120 });
    }
  }, [form.type, form.duration, isFamilyOrCouple, isGroup, isOneHour, update]);

  const availableDurations = isOneHour
    ? [{ min: 60, caption: "1 Hour" }]
    : isFamilyOrCouple
      ? [{ min: 180, caption: "3 Hours" }]
      : [
          { min: 120, caption: "2 Hours" },
          { min: 180, caption: "3 Hours" },
        ];

  return (
    <View>
      <Text style={b.groupLabel}>Session length</Text>
      <View style={b.tiles}>
        {availableDurations.map((d) => {
          const on = form.duration === d.min;
          return (
            <PressableScale
              key={d.min}
              containerStyle={{ flexGrow: 1, flexBasis: "47%" }}
              scaleTo={0.96}
              haptic
              disabled={isOneHour || isFamilyOrCouple}
              onPress={() => update({ duration: d.min })}
              accessibilityState={{ selected: on }}
              style={[b.tile, on && b.tileOn]}
            >
              <Text style={[b.tileNum, on && b.tileNumOn]}>{d.min}</Text>
              <Text style={b.tileUnit}>minutes</Text>
              <Text style={b.tileCap}>{d.caption}</Text>
            </PressableScale>
          );
        })}
      </View>

      <View style={b.gap} />
      <Text style={b.groupLabel}>How should we meet?</Text>
      <View style={b.stack}>
        {MODES.map((m) => (
          <OptionCard
            key={m.value}
            icon={m.icon}
            title={m.title}
            subtitle={m.text}
            selected={form.mode === m.value}
            onPress={() => update({ mode: m.value })}
          />
        ))}
      </View>

      {form.mode === "phone" && (
        <Animated.View
          entering={FadeInDown.duration(260)}
          style={{ marginTop: 16 }}
        >
          <Text style={b.groupLabel}>Number your counselor should call</Text>
          <Field
            keyboardType="phone-pad"
            placeholder="07XX XXX XXX"
            maxLength={16}
            value={form.callPhone}
            onChangeText={(t) =>
              update({ callPhone: t.replace(/[^0-9+\s\-()]/g, "") })
            }
            error={phoneError}
          />
          {!phoneError && (
            <Text style={b.hint}>
              Keep your phone nearby and on at your session time.
            </Text>
          )}
        </Animated.View>
      )}
    </View>
  );
}
