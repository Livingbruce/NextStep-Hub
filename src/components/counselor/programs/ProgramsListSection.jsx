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
import CounselorVideoCard from "./CounselorVideoCard";

export default function ProgramsListSection({
  loading,
  programs = [],
  videos = [],
  typeFilter = "all",
  userId,
  invigilating = new Set(),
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
  onPlayVideo,
  onEditVideo,
  onDeleteVideo,
  onToggleVideoStatus,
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

  const showPrograms = typeFilter === "all" || typeFilter === "programs";
  const showVideos = typeFilter === "all" || typeFilter === "videos";

  const libraryItems = [
    ...(showVideos
      ? videos.map((video) => ({
          kind: "video",
          id: `video-${video.id}`,
          sortDate: new Date(
            video.published_at || video.created_at || 0,
          ).getTime(),
          data: video,
        }))
      : []),
    ...(showPrograms
      ? programs.map((program) => ({
          kind: "program",
          id: `program-${program.id}`,
          sortDate: new Date(
            program.startsAt || program.createdAt || 0,
          ).getTime(),
          data: program,
        }))
      : []),
  ].sort((a, b) => b.sortDate - a.sortDate);

  if (libraryItems.length === 0) {
    return (
      <View style={cp.empty}>
        <Animated.View
          entering={ZoomIn.duration(400).springify().damping(12)}
          style={cp.emptyCircle}
        >
          <Ionicons name="folder-open-outline" size={36} color={T.accentDeep} />
        </Animated.View>
        <Animated.Text entering={FadeIn.delay(140)} style={cp.emptyTitle}>
          No matching resources
        </Animated.Text>
        <Animated.Text entering={FadeIn.delay(200)} style={cp.emptyText}>
          {hasFilters
            ? "Try clearing your search or filter selections."
            : "Create a workshop, mentorship event, or video for clients."}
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
      {libraryItems.map((item, index) => {
        if (item.kind === "video") {
          return (
            <CounselorVideoCard
              key={item.id}
              video={item.data}
              index={index}
              style={isWide ? { width: itemWidth } : undefined}
              onPlay={onPlayVideo}
              onEdit={onEditVideo}
              onDelete={onDeleteVideo}
              onToggleStatus={onToggleVideoStatus}
            />
          );
        }

        const program = item.data;
        return (
          <CounselorProgramCard
            key={item.id}
            program={program}
            index={index}
            past={program.status === "Past"}
            style={isWide ? { width: itemWidth } : undefined}
            onEdit={onEdit}
            onDelete={onDelete}
            onViewParticipants={onViewParticipants}
            onGoLive={onGoLive}
            invigilating={
              invigilating.has(program.id) && program.createdBy !== userId
            }
            onJoin={onJoin}
          />
        );
      })}
    </View>
  );
}
