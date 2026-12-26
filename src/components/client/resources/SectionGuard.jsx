import { Ionicons } from "@expo/vector-icons";
import { Component, useEffect, useState } from "react";
import { Animated, Text, TouchableOpacity, View } from "react-native";
import { RESOURCES_PALETTE } from "../../../styles/(client)/programs";

export class SectionErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error(
      `[SectionErrorBoundary:${this.props.name || "Section"}]`,
      error,
      info?.componentStack,
    );
  }

  handleRetry = () => {
    this.setState({ hasError: false });
    this.props.onRetry?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <SectionErrorCard
          title={this.props.title || "Couldn't load this section"}
          message={
            this.props.message || "Something went wrong rendering this section."
          }
          onRetry={this.handleRetry}
        />
      );
    }

    return this.props.children;
  }
}

export function SectionErrorCard({
  title = "Couldn't load section",
  message = "Tap retry to try again.",
  onRetry,
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        backgroundColor: RESOURCES_PALETTE.surface,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: RESOURCES_PALETTE.border,
        padding: 14,
      }}
    >
      <Ionicons name="alert-circle-outline" size={20} color="#DC2626" />

      <View style={{ flex: 1, gap: 2 }}>
        <Text
          style={{
            fontSize: 13.5,
            fontWeight: "700",
            color: RESOURCES_PALETTE.ink,
          }}
        >
          {title}
        </Text>

        <Text style={{ fontSize: 12, color: RESOURCES_PALETTE.muted }}>
          {message}
        </Text>
      </View>

      {onRetry ? (
        <TouchableOpacity
          onPress={onRetry}
          activeOpacity={0.8}
          style={{
            paddingHorizontal: 12,
            paddingVertical: 7,
            borderRadius: 10,
            backgroundColor: RESOURCES_PALETTE.greenSoft,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: "700",
              color: RESOURCES_PALETTE.green,
            }}
          >
            Retry
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function SkeletonBlock({ style }) {
  const [pulse] = useState(() => new Animated.Value(0.45));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.95,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 650,
          useNativeDriver: true,
        }),
      ]),
    );

    loop.start();

    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={[
        {
          backgroundColor: "#E4E8E5",
          borderRadius: 12,
          opacity: pulse,
        },
        style,
      ]}
    />
  );
}
