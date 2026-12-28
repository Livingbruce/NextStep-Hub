import { Text, View } from "react-native";
import { timetableStyles as s } from "../../../styles/(counselor)/programs/Timetable";
import { fmtDayShort, fmtTimeOnly, getSlots } from "./schedule";

export default function Timetable({ program, accent = "#2E7D6B" }) {
  const slots = getSlots(program);
  const today = new Date().toDateString();

  return (
    <View style={s.container}>
      {slots.map((slot, index) => {
        const isToday = slot.start.toDateString() === today;

        return (
          <View
            key={index}
            style={[s.row, index === 0 && s.rowFirst, isToday && s.rowToday]}
          >
            <View style={[s.dayBadge, isToday && { backgroundColor: accent }]}>
              <Text style={[s.dayBadgeText, isToday && s.dayBadgeTextActive]}>
                Day {index + 1}
              </Text>
            </View>
            <Text style={s.dateText}>{fmtDayShort(slot.start)}</Text>
            <Text style={s.timeText}>
              {fmtTimeOnly(slot.start)} – {fmtTimeOnly(slot.end)}
            </Text>
            {isToday && (
              <Text style={[s.todayTag, { color: accent }]}>TODAY</Text>
            )}
          </View>
        );
      })}
    </View>
  );
}
