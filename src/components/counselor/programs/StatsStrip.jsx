import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import {
  PROGRAM_TOKENS as T,
  programsStyles as cp,
} from "../../../styles/(counselor)/programs";

export default function StatsStrip({ published = 0, drafts = 0, views = 0 }) {
  return (
    <View style={cp.statsStrip}>
      <View style={cp.statCell}>
        <View style={cp.statIconCircle}>
          <Ionicons name="play" size={16} color={T.accentDeep} />
        </View>
        <View style={cp.statTextCol}>
          <Text style={cp.statValue}>{published}</Text>
          <Text style={cp.statLabel} numberOfLines={1}>
            Published
          </Text>
        </View>
      </View>

      <View style={cp.statDivider} />

      <View style={cp.statCell}>
        <View style={cp.statIconCircle}>
          <Ionicons name="document-text" size={16} color={T.accentDeep} />
        </View>
        <View style={cp.statTextCol}>
          <Text style={cp.statValue}>{drafts}</Text>
          <Text style={cp.statLabel} numberOfLines={1}>
            Drafts
          </Text>
        </View>
      </View>

      <View style={cp.statDivider} />

      <View style={cp.statCell}>
        <View style={cp.statIconCircle}>
          <Ionicons name="eye" size={16} color={T.accentDeep} />
        </View>
        <View style={cp.statTextCol}>
          <Text style={cp.statValue}>{views}</Text>
          <Text style={cp.statLabel} numberOfLines={1}>
            Views
          </Text>
        </View>
      </View>
    </View>
  );
}
