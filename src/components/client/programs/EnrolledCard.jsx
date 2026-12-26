import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";

import { Image, Modal, Text, View } from "react-native";

import Animated, {
  FadeInDown,
  FadeOut,
  LinearTransition,
} from "react-native-reanimated";

import { pg } from "../../../styles/(client)/programsUi";

import Timetable from "../../counselor/programs/Timetable";

import { totalDays } from "../../counselor/programs/schedule";

import PressableScale from "../appointments/PressableScale";
import { formatWhen, relativeLabel } from "../home/time";

const LOCATION = {
  physical: {
    icon: "location-outline",
    label: "In person",
  },
  virtual: {
    icon: "link-outline",
    label: "Online meeting",
  },
  in_app_video: {
    icon: "videocam-outline",
    label: "In-app video",
  },
  in_app_audio: {
    icon: "call-outline",
    label: "In-app audio",
  },
};

export default function EnrolledCard({
  program,
  status,
  past = false,
  index = 0,
  onOpen,
  onAction,
  style,
}) {
  const [modalVisible, setModalVisible] = useState(false);
  const [showTable, setShowTable] = useState(false);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const initialTimer = setTimeout(() => {
      setNow(Date.now());
    }, 0);

    const clockTimer = setInterval(() => {
      setNow(Date.now());
    }, 60000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(clockTimer);
    };
  }, []);

  const loc = LOCATION[program.location_type] || LOCATION.physical;

  const date = new Date(program.starts_at);

  const attended = status === "participated";

  const inApp = ["in_app_video", "in_app_audio"].includes(
    program.location_type,
  );

  const days = totalDays(program);

  const isLive = program.call_status === "live";

  const fee = program.is_paid
    ? `${program.currency || "KES"} ${Number(program.amount).toLocaleString()}`
    : "Free";

  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 6) * 70)
        .duration(400)
        .springify()
        .damping(18)}
      exiting={FadeOut.duration(160)}
      layout={LinearTransition.duration(260)}
      style={style}
    >
      <PressableScale
        scaleTo={0.985}
        haptic
        onPress={onOpen}
        accessibilityLabel={`${program.title}, ${loc.label}`}
        style={[pg.card, past && pg.cardPast]}
      >
        {!!program.poster_url && (
          <PressableScale
            onPress={(e) => {
              e.stopPropagation?.();
              setModalVisible(true);
            }}
          >
            <Image
              source={{ uri: program.poster_url }}
              style={pg.poster}
              resizeMode="cover"
            />
          </PressableScale>
        )}

        <View style={pg.cardBody}>
          {/* Program heading */}
          <View style={pg.cardHead}>
            <View style={pg.dateBlock}>
              <Text style={pg.dateDay}>{date.getDate()}</Text>

              <Text style={pg.dateMonth}>
                {date
                  .toLocaleString("en-US", {
                    month: "short",
                  })
                  .toUpperCase()}
              </Text>
            </View>

            <View style={{ flex: 1 }}>
              <View style={pg.badge}>
                <Text style={pg.badgeText} numberOfLines={1}>
                  {program.category || "Program"}
                </Text>
              </View>

              <Text style={pg.cardTitle} numberOfLines={2}>
                {program.title}
              </Text>
            </View>
          </View>

          {/* Description */}
          {!!program.description && (
            <Text style={pg.cardDesc} numberOfLines={2}>
              {program.description}
            </Text>
          )}

          {/* Program information */}
          <View style={pg.metaWrap}>
            <View style={pg.pill}>
              <Ionicons name="time-outline" size={13} color="#64748B" />

              <Text style={pg.pillText}>{formatWhen(program.starts_at)}</Text>
            </View>

            {days > 1 && (
              <View style={pg.pill}>
                <Ionicons name="layers-outline" size={13} color="#64748B" />

                <Text style={pg.pillText}>{days} days</Text>
              </View>
            )}

            <View style={pg.pill}>
              <Ionicons name={loc.icon} size={13} color="#64748B" />

              <Text style={pg.pillText}>{loc.label}</Text>
            </View>

            <View
              style={[pg.pill, program.is_paid ? pg.pillPaid : pg.pillFree]}
            >
              <Text
                style={[
                  pg.pillText,
                  {
                    color: program.is_paid ? "#B45309" : "#15803D",
                    fontWeight: "800",
                  },
                ]}
              >
                {fee}
              </Text>
            </View>
          </View>

          {/* Multi-day timetable */}
          {days > 1 && (
            <>
              <PressableScale
                onPress={() => setShowTable((value) => !value)}
                style={{
                  marginTop: 12,
                  alignSelf: "flex-start",
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "800",
                    color: "#936D9A",
                  }}
                >
                  {showTable ? "Hide timetable" : "View timetable"}
                </Text>
              </PressableScale>

              {showTable && <Timetable program={program} accent="#936D9A" />}
            </>
          )}

          {/* Program status and action */}
          <View style={pg.cardFoot}>
            {past ? (
              <View style={[pg.statusChip, attended && pg.statusChipOk]}>
                <Text style={[pg.statusText, attended && pg.statusTextOk]}>
                  {attended ? "Attended" : "Ended"}
                </Text>
              </View>
            ) : (
              <View style={pg.whenChip}>
                <Text style={pg.whenText}>
                  {now > 0
                    ? relativeLabel(program.starts_at, now)
                    : formatWhen(program.starts_at)}
                </Text>
              </View>
            )}

            {!past && (
              <PressableScale
                haptic
                disabled={inApp && !isLive}
                containerStyle={{ flexShrink: 1 }}
                style={[
                  pg.action,
                  {
                    backgroundColor: inApp
                      ? "#15803D"
                      : program.location_type === "virtual"
                        ? "#0284C7"
                        : "#475569",
                  },
                ]}
                onPress={() => onAction(program)}
              >
                <Ionicons
                  name={
                    inApp
                      ? "enter-outline"
                      : program.location_type === "virtual"
                        ? "open-outline"
                        : "location"
                  }
                  size={15}
                  color="#FFFFFF"
                />

                <Text style={pg.actionText} numberOfLines={1}>
                  {inApp
                    ? isLive
                      ? "Join now (live)"
                      : "Waiting for host"
                    : program.location_type === "virtual"
                      ? "Join meeting"
                      : "View venue"}
                </Text>
              </PressableScale>
            )}
          </View>
        </View>
      </PressableScale>

      {/* Poster image modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.92)",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <PressableScale
            onPress={() => setModalVisible(false)}
            style={{
              position: "absolute",
              top: 50,
              right: 20,
              zIndex: 10,
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: "rgba(255,255,255,0.2)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </PressableScale>

          <Image
            source={{ uri: program.poster_url }}
            style={{
              width: "100%",
              height: "85%",
            }}
            resizeMode="contain"
          />
        </View>
      </Modal>
    </Animated.View>
  );
}
