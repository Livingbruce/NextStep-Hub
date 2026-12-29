import { decode } from "base64-arraybuffer";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Linking,
  RefreshControl,
  ScrollView,
  useWindowDimensions,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { NOTIFICATION_TYPES, notifyAdmins } from "../../../libs/notifications";
import { supabase } from "../../../libs/supabase";

import useJoinSession from "../../components/call/useJoinSession";
import CreateResourceCard from "../../components/counselor/programs/CreateResourceCard";
import CreateResourcePromptModal from "../../components/counselor/programs/CreateResourcePromptModal";
import LibrarySection from "../../components/counselor/programs/LibrarySection";
import ParticipantsModal from "../../components/counselor/programs/ParticipantsModal";
import ProgramFormModal from "../../components/counselor/programs/ProgramFormModal";
import ProgramsHeader from "../../components/counselor/programs/ProgramsHeader";
import ProgramsListSection from "../../components/counselor/programs/ProgramsListSection";
import QuickTilesRow from "../../components/counselor/programs/QuickTilesRow";
import { isProgramOver } from "../../components/counselor/programs/schedule";
import StatsStrip from "../../components/counselor/programs/StatsStrip";
import useProgramSync from "../../hooks/useProgramSync";
import { useAuth } from "../_layout";

import {
  programsStyles as cp,
  PROGRAM_TOKENS as T,
} from "../../styles/(counselor)/programs";

const GAP = 14;
const VIDEO_UPLOAD_ROUTE = "/(counselor)/resources/video/videoUpload";
const VIDEO_BUCKET = "program-videos";
const THUMBNAIL_BUCKET = "programs-thumpnails";

const mapProgram = (row) => ({
  id: row.id,
  createdBy: row.created_by,
  title: row.title,
  category: row.category,
  description: row.description || "",
  startsAt: row.starts_at,
  callStatus: row.call_status,
  locationType: row.location_type || "physical",
  locationDetails: row.location_details || "",
  isPaid: row.is_paid,
  amount: row.amount,
  currency: row.currency || "KES",
  posterUrl: row.poster_url,
  posterPath: row.poster_path,
  totalDays: row.total_days || 1,
  schedule: row.schedule || [],
  endsAt: row.ends_at,
  status: isProgramOver(row) ? "Past" : "Available",
  moderators: (row.program_moderators || []).map((m) => ({
    id: m.id,
    name: m.full_name,
    email: m.email,
    phone: m.phone_no,
  })),
  participants: (row.program_participants || [])
    .filter((p) => p.role !== "invigilator")
    .map((p) => {
      const c = Array.isArray(p.client) ? p.client[0] : p.client;
      return {
        id: p.id,
        name:
          c?.full_name ||
          [c?.first_name, c?.surname].filter(Boolean).join(" ") ||
          "Unknown client",
        email: c?.email || "Not provided",
        phone: c?.phone_no || "Not provided",
        county: c?.county || "Not provided",
        status: p.status === "participated" ? "Participated" : "Registered",
      };
    }),
});

export default function Programs() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isWide = width >= 820;
  const itemWidth = isWide ? "49%" : "100%";

  const join = useJoinSession();
  const { user } = useAuth();
  const userId = user?.id;

  const [programs, setPrograms] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [statusFilter, setStatusFilter] = useState("all");
  const [quickFilter, setQuickFilter] = useState(null);
  const [search, setSearch] = useState("");

  const [resourcePromptOpen, setResourcePromptOpen] = useState(false);
  const [participantsId, setParticipantsId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [invigilating, setInvigilating] = useState(new Set());

  const buzz = (type) => Haptics.notificationAsync(type).catch(() => {});

  const fetchPrograms = useCallback(async () => {
    const { data, error } = await supabase
      .from("programs")
      .select(
        `
        *,
        program_moderators (id, full_name, email, phone_no),
        program_participants (
          id,
          status,
          role,
          client:profiles!program_participants_client_id_fkey (
            id, full_name, first_name, surname, email, phone_no, county
          )
        )
      `,
      )
      .order("starts_at", { ascending: true });

    if (error) throw error;

    let invigilatingIds = [];
    let counselorVideos = [];

    if (userId) {
      const [invRes, vidRes] = await Promise.all([
        supabase
          .from("program_participants")
          .select("program_id")
          .eq("client_id", userId)
          .eq("role", "invigilator"),
        supabase
          .from("videos")
          .select("*")
          .eq("counselor_id", userId)
          .order("published_at", { ascending: false, nullsFirst: false })
          .order("created_at", { ascending: false }),
      ]);

      if (invRes.error) throw invRes.error;
      if (vidRes.error) throw vidRes.error;

      invigilatingIds = (invRes.data || []).map((r) => r.program_id);
      counselorVideos = vidRes.data || [];
    }

    return {
      programs: (data || []).map(mapProgram),
      videos: counselorVideos,
      invigilating: new Set(invigilatingIds),
    };
  }, [userId]);

  const applyProgramsResult = useCallback((result) => {
    setPrograms(result.programs);
    setVideos(result.videos || []);
    setInvigilating(result.invigilating);
  }, []);

  const refreshPrograms = useCallback(async () => {
    try {
      const result = await fetchPrograms();
      applyProgramsResult(result);
    } catch (error) {
      console.error("Fetch programs error:", error);
      Alert.alert(
        "Couldn't load programs",
        error?.message || "Pull down to try again.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [fetchPrograms, applyProgramsResult]);

  useEffect(() => {
    let active = true;
    fetchPrograms()
      .then((result) => active && applyProgramsResult(result))
      .catch((error) => {
        if (!active) return;
        console.error("Fetch programs error:", error);
        Alert.alert(
          "Couldn't load programs",
          error?.message || "Pull down to try again.",
        );
      })
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [fetchPrograms, applyProgramsResult]);

  useProgramSync(userId, refreshPrograms);

  useEffect(() => {
    const ch = supabase
      .channel(`cp-live-${Date.now()}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "programs" },
        ({ new: row }) =>
          setPrograms((prev) =>
            prev.map((p) =>
              p.id === row.id ? { ...p, callStatus: row.call_status } : p,
            ),
          ),
      )
      .subscribe();
    return () => supabase.removeChannel(ch);
  }, []);

  useEffect(() => {
    if (!userId) return;
    const ch = supabase
      .channel(`cp-videos-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "videos",
          filter: `counselor_id=eq.${userId}`,
        },
        () => {
          refreshPrograms();
        },
      )
      .subscribe();
    return () => supabase.removeChannel(ch);
  }, [userId, refreshPrograms]);

  const onRefresh = () => {
    setRefreshing(true);
    refreshPrograms();
  };

  const mine = useMemo(
    () =>
      programs.filter((p) => p.createdBy === userId || invigilating.has(p.id)),
    [programs, invigilating, userId],
  );

  const filteredVideos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return videos.filter((v) => {
      const status = String(v.status || "published").toLowerCase();
      if (statusFilter === "published" && status !== "published") return false;
      if (statusFilter === "drafts" && status !== "draft") return false;

      if (quickFilter && quickFilter !== "video") return false;

      if (!q) return true;
      return (
        v.title?.toLowerCase().includes(q) ||
        v.description?.toLowerCase().includes(q)
      );
    });
  }, [videos, statusFilter, quickFilter, search]);

  const stats = useMemo(() => {
    const publishedPrograms = mine.filter(
      (p) => p.status === "Available",
    ).length;
    const draftPrograms = mine.filter((p) => p.status === "Past").length;
    const publishedVideos = videos.filter(
      (v) => String(v.status || "published").toLowerCase() === "published",
    ).length;
    const draftVideos = videos.filter(
      (v) => String(v.status || "").toLowerCase() === "draft",
    ).length;
    const programViews = mine.reduce(
      (sum, p) => sum + (p.participants?.length || 0),
      0,
    );
    const videoViews = videos.reduce(
      (sum, v) => sum + Number(v.views_count ?? v.views ?? 0),
      0,
    );
    return {
      published: publishedPrograms + publishedVideos,
      drafts: draftPrograms + draftVideos,
      views: programViews + videoViews,
    };
  }, [mine, videos]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mine
      .filter((p) => {
        if (statusFilter === "published" && p.status !== "Available")
          return false;
        if (statusFilter === "drafts" && p.status !== "Past") return false;

        if (quickFilter === "video") {
          return false;
        }
        if (quickFilter === "audio") {
          if (p.locationType !== "in_app_audio") return false;
        } else if (quickFilter === "books") {
          if (!p.category?.toLowerCase().includes("book")) return false;
        } else if (quickFilter === "events") {
          if (!p.id) return false;
        }

        if (!q) return true;
        return (
          p.title?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q) ||
          p.locationDetails?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        statusFilter === "drafts"
          ? new Date(b.startsAt) - new Date(a.startsAt)
          : new Date(a.startsAt) - new Date(b.startsAt),
      );
  }, [mine, statusFilter, quickFilter, search]);

  const selected = useMemo(
    () => programs.find((p) => p.id === participantsId) || null,
    [programs, participantsId],
  );

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = useCallback((program) => {
    setEditing(program);
    setFormOpen(true);
  }, []);

  const goToVideoUpload = useCallback(() => {
    router.push(VIDEO_UPLOAD_ROUTE);
  }, [router]);

  const comingSoon = useCallback((label) => {
    Alert.alert("Coming soon", `${label} upload will be available soon.`);
  }, []);

  const handlePlayVideo = useCallback(async (video) => {
    try {
      let playUrl = video?.video_url;
      if (video?.video_path) {
        const { data, error } = await supabase.storage
          .from(VIDEO_BUCKET)
          .createSignedUrl(video.video_path, 60 * 60);
        if (!error && data?.signedUrl) {
          playUrl = data.signedUrl;
        }
      }
      if (!playUrl) {
        Alert.alert("Unavailable", "No video stream URL is available yet.");
        return;
      }
      await Linking.openURL(playUrl);
    } catch (error) {
      Alert.alert("Playback error", error?.message || "Could not open video.");
    }
  }, []);

  const handleToggleVideoStatus = useCallback(async (video) => {
    const nextStatus = video?.status === "published" ? "draft" : "published";
    try {
      const { error } = await supabase
        .from("videos")
        .update({
          status: nextStatus,
          published_at:
            nextStatus === "published"
              ? video.published_at || new Date().toISOString()
              : video.published_at,
        })
        .eq("id", video.id);
      if (error) throw error;
      setVideos((prev) =>
        prev.map((v) => (v.id === video.id ? { ...v, status: nextStatus } : v)),
      );
      buzz(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      Alert.alert(
        "Update failed",
        error?.message || "Could not update video status.",
      );
    }
  }, []);

  const handleDeleteVideo = useCallback((video) => {
    Alert.alert(
      "Delete video",
      `Delete "${video.title || "Untitled Video"}" and its files?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const { error } = await supabase
                .from("videos")
                .delete()
                .eq("id", video.id);
              if (error) throw error;

              const cleanup = [];
              if (video.video_path) {
                cleanup.push(
                  supabase.storage
                    .from(VIDEO_BUCKET)
                    .remove([video.video_path]),
                );
              }
              if (video.thumbnail_path) {
                cleanup.push(
                  supabase.storage
                    .from(THUMBNAIL_BUCKET)
                    .remove([video.thumbnail_path]),
                );
              }
              await Promise.allSettled(cleanup);

              setVideos((prev) => prev.filter((v) => v.id !== video.id));
              buzz(Haptics.NotificationFeedbackType.Success);
            } catch (error) {
              Alert.alert(
                "Delete failed",
                error?.message || "Please try again.",
              );
            }
          },
        },
      ],
    );
  }, []);

  const start = useCallback(
    async (program) => {
      if (!program?.id) {
        Alert.alert("Unable to start session", "Invalid program ID.");
        return;
      }
      const isHost = program.createdBy === userId;
      await join({
        kind: "program",
        roomId: program.id,
        role: isHost ? "counselor" : "client",
        peerName: program.title,
        subtitle: isHost ? "Live program" : "Invigilating",
        video: program.locationType === "in_app_video",
      });
    },
    [join, userId],
  );

  const handleSave = async (form) => {
    let unmatched = [];
    try {
      setSaving(true);

      const {
        data: { user: authUser },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !authUser) {
        Alert.alert(
          "Authentication error",
          "Your session has expired. Please log in again.",
        );
        return;
      }

      const oldPath = editing?.posterPath || null;
      let posterUrl = editing?.posterUrl || null;
      let posterPath = oldPath;
      let removeOld = false;

      if (form.poster?.isNew) {
        const path = `${authUser.id}/${Date.now()}.${form.poster.ext}`;
        const { error: uploadError } = await supabase.storage
          .from("posters")
          .upload(path, decode(form.poster.base64), {
            contentType: `image/${form.poster.ext}`,
            upsert: false,
          });
        if (uploadError) throw uploadError;

        posterUrl = supabase.storage.from("posters").getPublicUrl(path)
          .data.publicUrl;
        posterPath = path;
        removeOld = !!oldPath;
      } else if (!form.poster) {
        posterUrl = null;
        posterPath = null;
        removeOld = !!oldPath;
      }

      const locationType = form.locationType || "physical";
      const locationDetails =
        locationType === "physical" || locationType === "virtual"
          ? (form.locationDetails || "").trim()
          : "";

      const payload = {
        title: form.title.trim(),
        category: form.category.trim() || "General Mentorship",
        description: form.description.trim() || null,
        starts_at: form.startsAt.toISOString(),
        ends_at: form.endsAt.toISOString(),
        total_days: form.days,
        schedule: form.schedule.map((s) => ({
          start: s.start.toISOString(),
          end: s.end.toISOString(),
        })),
        location_type: locationType,
        location_details: locationDetails || null,
        is_paid: form.isPaid,
        amount: form.isPaid ? parseFloat(form.amount) : null,
        poster_url: posterUrl,
        poster_path: posterPath,
        moderator_count: form.moderators.length,
      };

      let programId = editing?.id;
      if (editing) {
        const { data, error } = await supabase
          .from("programs")
          .update(payload)
          .eq("id", editing.id)
          .select("id");
        if (error) throw error;
        if (!data?.length) {
          throw new Error("You do not have permission to edit this program.");
        }
      } else {
        const { data, error } = await supabase
          .from("programs")
          .insert({ ...payload, created_by: authUser.id })
          .select("id")
          .single();
        if (error) throw error;
        programId = data.id;
      }

      if (editing) {
        const { error } = await supabase
          .from("program_moderators")
          .delete()
          .eq("program_id", programId);
        if (error) throw error;
      }

      if (form.moderators.length > 0) {
        const { error } = await supabase.from("program_moderators").insert(
          form.moderators.map((m) => ({
            program_id: programId,
            full_name: m.name.trim(),
            email: m.email.trim().toLowerCase(),
            phone_no: m.phone.trim(),
          })),
        );
        if (error) throw error;
      }

      const { data: missing, error: syncError } = await supabase.rpc(
        "sync_program_moderators",
        { p_program_id: programId },
      );
      if (syncError) throw syncError;
      unmatched = missing || [];

      if (removeOld && oldPath) {
        await supabase.storage.from("posters").remove([oldPath]);
      }

      if (!editing) {
        await notifyAdmins({
          type: NOTIFICATION_TYPES.NEW_PROGRAM,
          title: "New Program Created",
          body: `"${form.title.trim()}" was added by a counselor.`,
          data: { programId },
        });
      }

      buzz(Haptics.NotificationFeedbackType.Success);
      setFormOpen(false);
      setEditing(null);
      await refreshPrograms();

      if (unmatched.length) {
        Alert.alert(
          "Some invigilators have no account yet",
          `${unmatched.join(", ")}\n\nThey'll be registered once they sign up and you save the program again.`,
        );
      }
    } catch (error) {
      console.error("Save program error:", error);
      refreshPrograms();
      Alert.alert(
        "Save failed",
        error?.message || "Could not save the program.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (program) => {
    Alert.alert(
      "Delete program",
      "Its participants and moderators will be removed too.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const { data, error } = await supabase
                .from("programs")
                .delete()
                .eq("id", program.id)
                .select("id");
              if (error) throw error;
              if (!data?.length) {
                throw new Error(
                  "You do not have permission to delete this program.",
                );
              }
              if (program.posterPath) {
                await supabase.storage
                  .from("posters")
                  .remove([program.posterPath]);
              }
              if (participantsId === program.id) {
                setParticipantsId(null);
              }
              setPrograms((prev) => prev.filter((p) => p.id !== program.id));
              buzz(Haptics.NotificationFeedbackType.Success);
            } catch (error) {
              Alert.alert(
                "Delete failed",
                error?.message || "Please try again.",
              );
            }
          },
        },
      ],
    );
  };

  const handleMark = async (id) => {
    try {
      const { data, error } = await supabase
        .from("program_participants")
        .update({ status: "participated" })
        .eq("id", id)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("Could not update this participant.");
      buzz(Haptics.NotificationFeedbackType.Success);
      refreshPrograms();
    } catch (error) {
      Alert.alert("Update failed", error?.message || "Please try again.");
    }
  };

  const handleRemove = (id) => {
    Alert.alert(
      "Remove participant",
      "Remove this client from the registered list?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            try {
              const { data, error } = await supabase
                .from("program_participants")
                .delete()
                .eq("id", id)
                .select("id");
              if (error) throw error;
              if (!data?.length) {
                throw new Error("Could not remove this participant.");
              }
              refreshPrograms();
            } catch (error) {
              Alert.alert(
                "Remove failed",
                error?.message || "Please try again.",
              );
            }
          },
        },
      ],
    );
  };

  const avatarUrl =
    user?.user_metadata?.avatar_url || user?.user_metadata?.picture || null;
  const initials = (user?.user_metadata?.full_name || user?.email || "C")
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <SafeAreaView style={cp.container} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={cp.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={T.accent}
            colors={[T.accent]}
          />
        }
      >
        <View style={cp.content}>
          <ProgramsHeader avatarUrl={avatarUrl} initials={initials} />

          <StatsStrip
            published={stats.published}
            drafts={stats.drafts}
            views={stats.views}
          />

          <CreateResourceCard onPress={() => setResourcePromptOpen(true)} />

          <QuickTilesRow
            activeKey={quickFilter}
            onSelect={setQuickFilter}
            onOpenEvents={openCreate}
            onOpenVideo={goToVideoUpload}
            onOpenAudio={() => comingSoon("Audio")}
            onOpenBooks={() => comingSoon("Books")}
          />

          <LibrarySection
            search={search}
            onSearchChange={setSearch}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
            onViewAll={() => {
              setQuickFilter(null);
              setStatusFilter("all");
              setSearch("");
            }}
          />

          <ProgramsListSection
            loading={loading}
            programs={filteredRows}
            videos={filteredVideos}
            typeFilter={quickFilter === "video" ? "videos" : "all"}
            userId={userId}
            invigilating={invigilating}
            isWide={isWide}
            itemWidth={itemWidth}
            gap={GAP}
            hasFilters={Boolean(
              search || quickFilter || statusFilter !== "all",
            )}
            onCreate={openCreate}
            onEdit={openEdit}
            onDelete={handleDelete}
            onViewParticipants={setParticipantsId}
            onGoLive={start}
            onJoin={start}
            onPlayVideo={handlePlayVideo}
            onDeleteVideo={handleDeleteVideo}
            onToggleVideoStatus={handleToggleVideoStatus}
          />
        </View>
      </ScrollView>

      <CreateResourcePromptModal
        visible={resourcePromptOpen}
        onClose={() => setResourcePromptOpen(false)}
        onSelectEvent={openCreate}
        onSelectVideo={goToVideoUpload}
        onSelectAudio={() => comingSoon("Audio")}
        onSelectBooks={() => comingSoon("Books")}
      />

      <ParticipantsModal
        program={selected}
        visible={!!participantsId}
        onClose={() => setParticipantsId(null)}
        onMark={handleMark}
        onRemove={handleRemove}
      />

      <ProgramFormModal
        open={formOpen}
        program={editing}
        saving={saving}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
      />
    </SafeAreaView>
  );
}
