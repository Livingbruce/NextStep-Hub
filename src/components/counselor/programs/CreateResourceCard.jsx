import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import {
  PROGRAM_TOKENS as T,
  programsStyles as cp,
} from "../../../styles/(counselor)/programs";
import PressableScale from "../../client/appointments/PressableScale";

export default function CreateResourceCard({ onPress }) {
  return (
    <View style={cp.heroCard}>
      <View style={cp.heroTopRow}>
        <View style={cp.heroPlusCircle}>
          <Ionicons name="add" size={24} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={cp.heroTitle}>Create a resource</Text>
          <Text style={cp.heroSubtitle}>
            Add something meaningful for your clients.
          </Text>
        </View>
      </View>

      <View style={cp.heroHintRow}>
        <Ionicons name="layers-outline" size={15} color={T.accentDeep} />
        <Text style={cp.heroHintText}>
          Single resources or multi-part series
        </Text>
      </View>

      <PressableScale haptic style={cp.heroCta} onPress={onPress}>
        <Text style={cp.heroCtaText}>Add resource</Text>
        <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
      </PressableScale>
    </View>
  );
}
