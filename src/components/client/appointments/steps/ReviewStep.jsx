import { Text, View } from "react-native";
import { b } from "../../../../styles/(client)/appointments/booking";
import { addMinutes, atMinutes, fmtTime } from "../../booking/slots";
import PressableScale from "../PressableScale";
import { Tick } from "./StepPrimitives";

export default function ReviewStep({
  form,
  update,
  counselor,
  price,
  currency,
  onOpenTerms,
}) {
  const start =
    form.dateStr && form.slot != null
      ? atMinutes(form.dateStr, form.slot)
      : null;
  const end = start ? addMinutes(start, form.duration) : null;

  const rows = [
    ["Counseling", `${form.type} session`],
    [
      "Reasons",
      form.reasons
        .map((r) => (r === "Other" ? `Other: ${form.otherReason}` : r))
        .join(", "),
    ],
    [
      "Counselor",
      counselor
        ? `${counselor.first_name} ${counselor.surname}`
        : "Not selected",
    ],
    [
      "Date",
      start
        ? start.toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })
        : "",
    ],
    [
      "Time",
      end
        ? `${fmtTime(form.slot)} to ${fmtTime(form.slot + form.duration)}`
        : "",
    ],
    ["Length", `${form.duration} minutes`],
    [
      "How",
      form.mode === "phone"
        ? `Phone call on ${form.callPhone.trim()} or Via app`
        : "Online (Via app)",
    ],
  ];

  return (
    <View>
      <View style={b.summary}>
        {rows.map(([label, value], i) => (
          <View key={label} style={[b.row, i === rows.length - 1 && b.rowLast]}>
            <Text style={b.rowLabel}>{label}</Text>
            <Text style={b.rowValue}>{value}</Text>
          </View>
        ))}
      </View>

      <View style={b.price}>
        <Text style={b.priceLabel}>Session fee</Text>
        <Text style={b.priceValue}>
          {currency} {price != null ? Number(price).toLocaleString() : "..."}
        </Text>
      </View>

      <PressableScale
        scaleTo={0.99}
        style={b.terms}
        onPress={() => update({ agreed: !form.agreed })}
      >
        <Tick on={form.agreed} square />
        <Text style={b.termsText}>
          I agree to the{" "}
          <Text style={b.link} onPress={onOpenTerms}>
            Terms and Conditions
          </Text>{" "}
          and consent to virtual counseling services.
        </Text>
      </PressableScale>
    </View>
  );
}
