import { Ionicons } from "@expo/vector-icons";
import { decode } from "base64-arraybuffer";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  RefreshControl,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { NOTIFICATION_TYPES, notifyAdmins } from "../../../libs/notifications";
import { supabase } from "../../../libs/supabase";

import useJoinSession from "../../components/call/useJoinSession";
import AnimatedTabs from "../../components/client/appointments/AnimatedTabs";
import PressableScale from "../../components/client/appointments/PressableScale";
import ProgramsSkeleton from "../../components/client/programs/ProgramSkeleton";
import CounselorProgramCard from "../../components/counselor/programs/CounselorProgramCard";
import ParticipantsModal from "../../components/counselor/programs/ParticipantsModal";
import ProgramFormModal from "../../components/counselor/programs/ProgramFormModal";
import { isProgramOver } from "../../components/counselor/programs/schedule";
import useProgramSync from "../../hooks/useProgramSync";
import { useAuth } from "../_layout";

import { cp } from "../../styles/(counselor)/programsUi";

const GAP = 16;

const mapProgram = (row) => ({
  id: row.id,
  createdBy: row.created_by,
  title: row.title,
  category: row.category,
  description: row.description || "",
  startsAt: row.starts_at,
  callStatus: row.call_status,

  // Supported delivery types:
  // physical | online | in_app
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
  const { width } = useWindowDimensions();

  const cols = width >= 720 ? 2 : 1;
  const itemWidth = cols === 2 ? "48.5%" : "100%";

  const join = useJoinSession();
  const { user } = useAuth();

  const userId = user?.id;

  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState("upcoming");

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
        program_moderators (
          id,
          full_name,
          email,
          phone_no
        ),
        program_participants (
          id,
          status,
          role,
          client:profiles!program_participants_client_id_fkey (
            id,
            full_name,
            first_name,
            surname,
            email,
            phone_no,
            county
          )
        )
      `,
      )
      .order("starts_at", { ascending: true });

    if (error) throw error;

    let invigilatingIds = [];

    if (userId) {
      const { data: inv, error: invError } = await supabase
        .from("program_participants")
        .select("program_id")
        .eq("client_id", userId)
        .eq("role", "invigilator");

      if (invError) throw invError;

      invigilatingIds = (inv || []).map((r) => r.program_id);
    }

    return {
      programs: (data || []).map(mapProgram),
      invigilating: new Set(invigilatingIds),
    };
  }, [userId]);

  const applyProgramsResult = useCallback((result) => {
    setPrograms(result.programs);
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
      .then((result) => {
        if (active) {
          applyProgramsResult(result);
        }
      })
      .catch((error) => {
        if (active) {
          console.error("Fetch programs error:", error);

          Alert.alert(
            "Couldn't load programs",
            error?.message || "Pull down to try again.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [fetchPrograms, applyProgramsResult]);

  useEffect(() => {
    fetchPrograms();
  }, [fetchPrograms]);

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

  const onRefresh = () => {
    setRefreshing(true);
    refreshPrograms();
  };

  const mine = useMemo(
    () =>
      programs.filter(
        (p) => p.createdBy === user?.id || invigilating.has(p.id),
      ),
    [programs, invigilating, user?.id],
  );

  const available = useMemo(
    () => mine.filter((p) => p.status === "Available"),
    [mine],
  );
  const past = useMemo(
    () =>
      mine
        .filter((p) => p.status === "Past")
        .sort((a, b) => new Date(b.startsAt) - new Date(a.startsAt)),
    [mine],
  );

  const selected = programs.find((p) => p.id === participantsId);

  const tabs = [
    {
      key: "upcoming",
      label: "Upcoming",
      count: available.length,
    },
    {
      key: "past",
      label: "Past",
      count: past.length,
    },
  ];

  /* ------------------------------------------------------------------ */
  /* CREATE / EDIT                                                      */
  /* ------------------------------------------------------------------ */

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (program) => {
    setEditing(program);
    setFormOpen(true);
  };

  /* ------------------------------------------------------------------ */
  /* LIVE PROGRAM                                                       */
  /* ------------------------------------------------------------------ */

  const start = useCallback(
    async (program) => {
      if (!program?.id) {
        Alert.alert("Unable to start session", "Invalid program ID.");
        return;
      }
      const isHost = program.createdBy === user?.id;
      await join({
        kind: "program",
        roomId: program.id,
        role: isHost ? "counselor" : "client",
        peerName: program.title,
        subtitle: isHost ? "Live program" : "Invigilating",
        video: program.locationType === "in_app_video",
      });
    },
    [join, user?.id],
  );

  const goLive = useCallback(
    (program) => {
      start(program);
    },
    [start],
  );

  const handleSave = async (form) => {
    let unmatched = [];
    try {
      setSaving(true);

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        Alert.alert(
          "Authentication error",
          "Your session has expired. Please log in again.",
        );
        return;
      }

      /* Poster upload */
      const oldPath = editing?.posterPath || null;

      let posterUrl = editing?.posterUrl || null;
      let posterPath = oldPath;
      let removeOld = false;

      if (form.poster?.isNew) {
        const path = `${user.id}/${Date.now()}.${form.poster.ext}`;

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

      if (locationType === "physical" && !locationDetails) {
        Alert.alert("Venue required", "Enter the physical venue or address.");
        return;
      }

      if (locationType === "virtual" && !locationDetails) {
        Alert.alert(
          "Meeting link required",
          "Enter the external meeting link.",
        );
        return;
      }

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
          .insert({
            ...payload,
            created_by: user.id,
          })
          .select("id")
          .single();

        if (error) throw error;

        programId = data.id;
      }

      /* Replace moderators */
      if (editing) {
        const { error } = await supabase
          .from("program_moderators")
          .delete()
          .eq("program_id", programId);

        if (error) throw error;
      }

      if (form.moderators.length > 0) {
        const { error } = await supabase.from("program_moderators").insert(
          form.moderators.map((moderator) => ({
            program_id: programId,
            full_name: moderator.name.trim(),
            email: moderator.email.trim().toLowerCase(),
            phone_no: moderator.phone.trim(),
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

      /* Remove replaced poster */
      if (removeOld && oldPath) {
        await supabase.storage.from("posters").remove([oldPath]);
      }

      /* Notify admins about new programs */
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
      await refreshPrograms();

      if (unmatched.length) {
        Alert.alert(
          "Some invigilators have no account yet",
          `${unmatched.join(", ")}\n\nThey'll be registered once they sign up and you save the program again.`,
        );
      }
    } catch (error) {
      console.error("Save program error:", error);

      buzz(Haptics.NotificationFeedbackType.Success);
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
        {
          text: "Cancel",
          style: "cancel",
        },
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

              setPrograms((previous) =>
                previous.filter((p) => p.id !== program.id),
              );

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

      if (!data?.length) {
        throw new Error("Could not update this participant.");
      }

      buzz(Haptics.NotificationFeedbackType.Success);
      fetchPrograms();
    } catch (error) {
      Alert.alert("Update failed", error?.message || "Please try again.");
    }
  };

  const handleRemove = (id) => {
    Alert.alert(
      "Remove participant",
      "Remove this client from the registered list?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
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

  const rows = tab === "upcoming" ? available : past;

  const isPast = tab === "past";

  const body = loading ? (
    <ProgramsSkeleton count={cols * 2} itemWidth={itemWidth} gap={GAP} />
  ) : rows.length === 0 ? (
    <View key={`empty-${tab}`} style={cp.empty}>
      <Animated.View
        entering={ZoomIn.duration(400).springify().damping(12)}
        style={cp.emptyCircle}
      >
        <Ionicons
          name={isPast ? "time-outline" : "calendar-outline"}
          size={40}
          color="#1E3A8A"
        />
      </Animated.View>

      <Animated.Text entering={FadeIn.delay(150)} style={cp.emptyTitle}>
        {isPast ? "No past programs" : "No upcoming programs"}
      </Animated.Text>

      <Animated.Text entering={FadeIn.delay(220)} style={cp.emptyText}>
        {isPast
          ? "Programs you've run will be archived here."
          : "Create a workshop or mentorship event for clients to join."}
      </Animated.Text>

      {!isPast && (
        <PressableScale haptic style={cp.newBtn} onPress={openCreate}>
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={cp.newBtnText}>New program</Text>
        </PressableScale>
      )}
    </View>
  ) : (
    <View key={tab} style={[cp.grid, { gap: GAP }]}>
      {rows.map((program, index) => (
        <CounselorProgramCard
          key={program.id}
          program={program}
          index={index}
          past={isPast}
          style={{ width: itemWidth }}
          onEdit={() => openEdit(program)}
          onDelete={() => handleDelete(program)}
          onViewParticipants={() => setParticipantsId(program.id)}
          onGoLive={() => goLive(program)}
          invigilating={
            invigilating.has(program.id) && program.createdBy !== user?.id
          }
          onJoin={() => start(program)}
        />
      ))}
    </View>
  );

  return (
    <SafeAreaView style={cp.container} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={cp.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#1E3A8A"
            colors={["#1E3A8A"]}
          />
        }
      >
        <View style={cp.content}>
          <View style={cp.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={cp.title}>Mentorship programs</Text>

              <Text style={cp.subtitle}>
                Create events and track attendance
              </Text>
            </View>

            <PressableScale haptic style={cp.newBtn} onPress={openCreate}>
              <Ionicons name="add" size={18} color="#FFFFFF" />
              <Text style={cp.newBtnText}>New</Text>
            </PressableScale>
          </View>

          <AnimatedTabs tabs={tabs} active={tab} onChange={setTab} />

          {body}
        </View>
      </ScrollView>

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
        onClose={() => setFormOpen(false)}
        onSubmit={handleSave}
      />
    </SafeAreaView>
  );
}
