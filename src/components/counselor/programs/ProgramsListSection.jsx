import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import {
  PROGRAM_TOKENS as T,
  programsStyles as cp,
} from "../../../styles/(counselor)/programs";
import PressableScale from "../../client/appointments/PressableScale";
import ProgramsSkeleton from "../../client/programs/ProgramSkeleton";
import CounselorProgramCard from "./CounselorProgramCard";

export default function ProgramsListSection({
  loading,
  programs,
  userId,
  invigilating,
  isWide,
  itemWidth,
  gap = 14,
  hasFilters,
  onCreate,
  onEdit,
  onDelete,
  onViewParticipants,
  onGoLive,
  onJoin,
}) {
  if (loading) {
    return (
      <ProgramsSkeleton
        count={isWide ? 4 : 3}
        itemWidth={itemWidth}
        gap={gap}
      />
    );
  }

  if (programs.length === 0) {
    return (
      <View style={cp.empty}>
        <Animated.View
          entering={ZoomIn.duration(400).springify().damping(12)}
          style={cp.emptyCircle}
        >
          <Ionicons name="calendar-outline" size={36} color={T.accentDeep} />
        </Animated.View>
        <Animated.Text entering={FadeIn.delay(140)} style={cp.emptyTitle}>
          No matching programs
        </Animated.Text>
        <Animated.Text entering={FadeIn.delay(200)} style={cp.emptyText}>
          {hasFilters
            ? "Try clearing your search or filter selections."
            : "Create a workshop or mentorship event for clients to join."}
        </Animated.Text>
        <PressableScale haptic style={cp.newBtn} onPress={onCreate}>
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={cp.newBtnText}>Add resource</Text>
        </PressableScale>
      </View>
    );
  }

  return (
    <View style={isWide ? [cp.grid, { gap }] : cp.listStack}>
      {programs.map((program, index) => (
        <CounselorProgramCard
          key={program.id}
          program={program}
          index={index}
          past={program.status === "Past"}
          style={isWide ? { width: itemWidth } : undefined}
          onEdit={() => onEdit(program)}
          onDelete={() => onDelete(program)}
          onViewParticipants={() => onViewParticipants(program.id)}
          onGoLive={() => onGoLive(program)}
          invigilating={
            invigilating.has(program.id) && program.createdBy !== userId
          }
          onJoin={() => onJoin(program)}
        />
      ))}
    </View>
  );
}
