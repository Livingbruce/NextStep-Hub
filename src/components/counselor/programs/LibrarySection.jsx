import { Ionicons } from "@expo/vector-icons";
import { Text, TextInput, View } from "react-native";
import {
  PROGRAM_TOKENS as T,
  programsStyles as cp,
} from "../../../styles/(counselor)/programs";
import PressableScale from "../../client/appointments/PressableScale";

const STATUS_CHIPS = [
  { key: "all", label: "All" },
  { key: "published", label: "Published" },
  { key: "drafts", label: "Drafts" },
];

export default function LibrarySection({
  search,
  onSearchChange,
  statusFilter,
  onStatusChange,
  onViewAll,
}) {
  return (
    <View>
      <View style={cp.sectionHeader}>
        <View style={cp.sectionTitleWrap}>
          <View style={cp.sectionBar} />
          <Text style={cp.sectionTitle}>Your library</Text>
        </View>
        <PressableScale style={cp.sectionLink} onPress={onViewAll}>
          <Text style={cp.sectionLinkText}>View all</Text>
          <Ionicons name="arrow-forward" size={15} color={T.ink} />
        </PressableScale>
      </View>

      <View style={cp.searchBox}>
        <Ionicons name="search" size={18} color={T.inkSubtle} />
        <TextInput
          value={search}
          onChangeText={onSearchChange}
          placeholder="Search your resources..."
          placeholderTextColor={T.inkSubtle}
          style={cp.searchInput}
          returnKeyType="search"
        />
        {!!search && (
          <PressableScale onPress={() => onSearchChange("")}>
            <Ionicons name="close-circle" size={18} color={T.inkSubtle} />
          </PressableScale>
        )}
      </View>

      <View style={cp.chipsRow}>
        {STATUS_CHIPS.map((chip) => {
          const active = statusFilter === chip.key;
          return (
            <PressableScale
              key={chip.key}
              haptic
              style={[cp.filterChip, active && cp.filterChipActive]}
              onPress={() => onStatusChange(chip.key)}
            >
              <Text
                style={[cp.filterChipText, active && cp.filterChipTextActive]}
              >
                {chip.label}
              </Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}
