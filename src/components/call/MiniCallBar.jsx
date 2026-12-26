import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import {
  Animated,
  PanResponder,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { RtcTextureView } from "react-native-agora";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCall, useCallTimer } from "../../context/CallContext";
import { cs } from "../../styles/call";
import { initials } from "./CallModal";

const W = 124;
const H = 176;
const M = 12;

export default function MiniCallBar() {
  const {
    session,
    expanded,
    status,
    remoteUid,
    remoteVideoOn,
    muted,
    startedAt,
    expand,
    toggleMute,
  } = useCall();

  const timer = useCallTimer(startedAt);
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const initialPosition = {
    x: width - W - M,
    y: insets.top + 64,
  };

  const [position, setPosition] = useState(initialPosition);

  const [pan] = useState(() => new Animated.ValueXY(initialPosition));

  const responder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, gesture) =>
          Math.abs(gesture.dx) > 5 || Math.abs(gesture.dy) > 5,

        onPanResponderMove: (_, gesture) => {
          pan.setValue({
            x: position.x + gesture.dx,
            y: position.y + gesture.dy,
          });
        },

        onPanResponderRelease: (_, gesture) => {
          // Snap to the nearest horizontal edge.
          const x =
            position.x + gesture.dx + W / 2 < width / 2 ? M : width - W - M;

          // Keep the mini call window inside the visible screen.
          const minY = insets.top + 8;
          const maxY = Math.max(minY, height - H - insets.bottom - 90);

          const y = Math.min(Math.max(position.y + gesture.dy, minY), maxY);

          const nextPosition = { x, y };

          setPosition(nextPosition);

          Animated.spring(pan, {
            toValue: nextPosition,
            useNativeDriver: false,
            friction: 8,
          }).start();
        },
      }),
    [position, width, height, insets.top, insets.bottom, pan],
  );

  if (!session || expanded) return null;

  const showVideo = remoteUid != null && remoteVideoOn;

  const accent = session.role === "counselor" ? "#2563EB" : "#16A34A";

  return (
    <Animated.View
      {...responder.panHandlers}
      style={[
        cs.mini,
        {
          transform: pan.getTranslateTransform(),
          zIndex: 2000,
        },
      ]}
    >
      <Pressable
        style={{ flex: 1 }}
        onPress={expand}
        accessibilityLabel="Return to call"
      >
        {showVideo ? (
          <RtcTextureView style={{ flex: 1 }} canvas={{ uid: remoteUid }} />
        ) : (
          <View style={cs.miniCenter}>
            <View style={[cs.miniAvatar, { backgroundColor: accent }]}>
              <Text style={cs.miniAvatarText}>
                {initials(session.peerName)}
              </Text>
            </View>

            <Text style={cs.miniWait}>
              {status === "live" ? session.peerName.split(" ")[0] : "Waiting…"}
            </Text>
          </View>
        )}
      </Pressable>

      <View style={cs.miniTimer} pointerEvents="none">
        <View
          style={[
            cs.dot,
            {
              backgroundColor: status === "live" ? "#4ADE80" : "#FACC15",
            },
          ]}
        />

        <Text style={cs.miniTimerText}>
          {status === "live" ? timer : "Live"}
        </Text>
      </View>

      <View style={cs.miniActions}>
        <Pressable style={cs.miniBtn} onPress={toggleMute} hitSlop={6}>
          <Ionicons
            name={muted ? "mic-off" : "mic"}
            size={16}
            color="#FFFFFF"
          />
        </Pressable>

        <Pressable style={cs.miniBtn} onPress={expand} hitSlop={6}>
          <Ionicons name="expand" size={16} color="#FFFFFF" />
        </Pressable>
      </View>
    </Animated.View>
  );
}
