import {
  ActivityIndicator,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { b, FOREST } from "../../../../styles/(client)/appointments/booking";
import { fmtTime, toDateStr } from "../../booking/slots";
import PressableScale from "../PressableScale";

export default function TimeStep({
  form,
  update,
  dates,
  absentDays,
  slots,
  loadingSlots,
}) {
  const { width } = useWindowDimensions();
  const cols = width >= 520 ? 4 : 3;
  const usable = Math.min(width, 640) - 40;
  const slotW = (usable - 8 * (cols - 1)) / cols;
  const anyFree = slots.some((s) => s.available);

  return (
    <View>
      <Text style={b.groupLabel}>Pick a day</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={b.dateStrip}
      >
        {dates.map((d) => {
          const str = toDateStr(d);
          const off = absentDays.includes(str);
          const on = form.dateStr === str;
          return (
            <PressableScale
              key={str}
              scaleTo={0.94}
              haptic
              disabled={off}
              onPress={() => update({ dateStr: str, slot: null })}
              accessibilityLabel={`${d.toDateString()}${off ? ", counselor unavailable" : ""}`}
              style={[b.date, on && b.dateOn, off && b.dateOff]}
            >
              <Text style={[b.dateDow, on && b.dateTextOn]}>
                {d.toLocaleDateString("en-US", { weekday: "short" })}
              </Text>
              <Text style={[b.dateNum, on && b.dateTextOn]}>{d.getDate()}</Text>
              <Text style={[b.dateMon, on && b.dateTextOn]}>
                {d.toLocaleDateString("en-US", { month: "short" })}
              </Text>
            </PressableScale>
          );
        })}
      </ScrollView>

      <View style={b.gap} />
      <Text style={b.groupLabel}>Pick a start time</Text>
      {!form.dateStr ? (
        <Text style={b.hint}>Choose a day to see open times.</Text>
      ) : loadingSlots ? (
        <ActivityIndicator color={FOREST} style={{ marginVertical: 20 }} />
      ) : !anyFree ? (
        <Text style={b.hint}>
          No {form.duration}-minute times left on this day. Try another day.
        </Text>
      ) : (
        <Animated.View
          key={form.dateStr}
          entering={FadeIn.duration(250)}
          style={b.slots}
        >
          {slots.map((s) => {
            const on = form.slot === s.start;
            return (
              <PressableScale
                key={s.start}
                containerStyle={{ width: slotW }}
                scaleTo={0.95}
                haptic
                disabled={!s.available}
                onPress={() => update({ slot: s.start })}
                style={[b.slot, on && b.slotOn, !s.available && b.slotOff]}
              >
                <Text
                  style={[
                    b.slotText,
                    on && b.slotTextOn,
                    !s.available && b.slotTextOff,
                  ]}
                >
                  {s.label}
                </Text>
              </PressableScale>
            );
          })}
        </Animated.View>
      )}

      {form.slot != null && (
        <Animated.Text entering={FadeIn} style={b.endsAt}>
          {fmtTime(form.slot)} to {fmtTime(form.slot + form.duration)} (
          {form.duration} min)
        </Animated.Text>
      )}
    </View>
  );
}
