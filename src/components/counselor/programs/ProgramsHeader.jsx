import { Image, Text, View } from "react-native";
import { programsStyles as cp } from "../../../styles/(counselor)/programs";

export default function ProgramsHeader({ avatarUrl, initials }) {
  return (
    <View style={cp.headerRow}>
      <View style={{ flex: 1 }}>
        <Text style={cp.title}>Resources</Text>
        <Text style={cp.subtitle}>
          Create and share tools that support growth.
        </Text>
      </View>

      <View style={cp.avatarWrap}>
        {avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={cp.avatarImg} />
        ) : (
          <View style={cp.avatarFallback}>
            <Text style={cp.avatarFallbackText}>{initials}</Text>
          </View>
        )}
        <View style={cp.onlineDot} />
      </View>
    </View>
  );
}
