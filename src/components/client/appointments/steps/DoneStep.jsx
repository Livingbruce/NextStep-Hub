import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import Animated, { FadeInDown, ZoomIn } from "react-native-reanimated";
import { b } from "../../../../styles/(client)/appointments/booking";
import PressableScale from "../PressableScale";

export default function DoneStep({ form, onFinish }) {
  const phone = form.mode === "phone";
  return (
    <View style={b.done}>
      <Animated.View
        entering={ZoomIn.duration(450).springify().damping(10)}
        style={[b.doneCircle, { backgroundColor: "#DCFCE7" }]}
      >
        <Ionicons name="checkmark" size={52} color="#16A34A" />
      </Animated.View>
      <Animated.Text entering={FadeInDown.delay(200)} style={b.doneTitle}>
        You&apos;re booked
      </Animated.Text>
      <Animated.Text entering={FadeInDown.delay(280)} style={b.doneText}>
        {phone
          ? `Your counselor will call you on ${form.callPhone.trim()} at your session time.`
          : "Your counselor will add the meeting link before your session. You'll get a notification when it's ready."}
      </Animated.Text>
      <Animated.View entering={FadeInDown.delay(360)} style={{ width: "100%" }}>
        <PressableScale
          haptic
          style={[b.btn, b.btnMain, { flex: 0 }]}
          onPress={onFinish}
        >
          <Text style={b.btnMainText}>View my appointments</Text>
        </PressableScale>
      </Animated.View>
    </View>
  );
}
