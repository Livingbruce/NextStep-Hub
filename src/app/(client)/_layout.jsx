import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MiniAudioBar from "../../components/client/resources/audio/miniPlayer/MiniAudioBar";

export const NAV_TRANSITION_MS = 220;

const EASING = Easing.out(Easing.cubic);

const COLORS = {
  surface: "#FBF9F6",
  border: "#E6E2DA",
  highlight: "#E5F2EE",
  active: "#2E7D6B",
  inactive: "#5A5475",
  indicator: "#2D264B",
  shadow: "#2D264B",
};

const TABS = [
  {
    key: "home",
    routeName: "index",
    label: "Home",
    icon: "home-outline",
    activeIcon: "home",
  },
  {
    key: "appointments",
    routeName: "appointment",
    label: "Appointments",
    icon: "calendar-outline",
    activeIcon: "calendar",
  },
  {
    key: "programs",
    routeName: "programs",
    label: "Resources",
    icon: "book-outline",
    activeIcon: "book",
  },
  {
    key: "profile",
    routeName: "profile",
    label: "Profile",
    icon: "person-outline",
    activeIcon: "person",
  },
];

export function getNavMetrics(width) {
  const tablet = width >= 768;
  const compact = width < 360;

  const edge = compact ? 12 : 18;
  const maxWidth = tablet ? 560 : 420;
  const height = tablet ? 68 : 56;
  const pad = tablet ? 8 : 6;

  return {
    pillWidth: Math.round(Math.min(width - edge * 2, maxWidth)),
    height,
    pad,
    tabHeight: height - pad * 2,
    gap: tablet ? 8 : 6,
    icon: tablet ? 26 : 24,
    iconGap: tablet ? 10 : 8,
    padX: tablet ? 20 : compact ? 10 : 14,
    fontSize: tablet ? 15 : compact ? 13 : 14,
    minTab: tablet ? 52 : 44,
    minActive: tablet ? 112 : 94,
    indicatorWidth: tablet ? 160 : 134,
    indicatorHeight: 5,
    stackGap: 10,
  };
}

export function getNavClearance(width, bottomInset = 0, showIndicator = true) {
  const m = getNavMetrics(width);

  const indicatorSpace = showIndicator ? m.stackGap + m.indicatorHeight : 0;

  return m.height + indicatorSpace + Math.max(bottomInset, 10) + 16;
}

function computeLayout(p, m, labelW) {
  "worklet";

  const n = 4;

  const avail = m.pillWidth - m.pad * 2 - m.gap * (n - 1);

  const maxActive = Math.max(0, avail - (n - 1) * m.minTab);

  const acts = [];
  const activeW = [];

  let used = 0;

  for (let i = 0; i < n; i++) {
    const act = Math.max(0, 1 - Math.abs(p - i));

    const natural = m.padX * 2 + m.icon + m.iconGap + labelW[i];

    const wa = Math.min(Math.max(natural, m.minActive), maxActive);

    acts.push(act);
    activeW.push(wa);

    used += act * wa;
  }

  const rest = avail - used;

  const widths = [];
  const lefts = [];

  let x = 0;

  for (let i = 0; i < n; i++) {
    const w = acts[i] * activeW[i] + (rest * (1 - acts[i])) / (n - 1);

    widths.push(w);
    lefts.push(x);

    x += w + m.gap;
  }

  const c = Math.min(Math.max(p, 0), n - 1);

  const i0 = Math.floor(c);
  const i1 = Math.min(i0 + 1, n - 1);
  const f = c - i0;

  return {
    acts,
    widths,
    left: lefts[i0] + (lefts[i1] - lefts[i0]) * f,
    width: widths[i0] + (widths[i1] - widths[i0]) * f,
  };
}

const TabItem = memo(function TabItem({
  tab,
  index,
  m,
  layout,
  labelWidth,
  onPress,
  isActive,
}) {
  const tabStyle = useAnimatedStyle(() => ({
    width: layout.get().widths[index],
  }));

  const labelStyle = useAnimatedStyle(() => {
    const L = layout.get();

    const room = L.widths[index] - m.padX * 2 - m.icon - m.iconGap;

    const box = Math.max(0, Math.min(labelWidth, room));

    return {
      width: box,
      marginLeft: m.iconGap * Math.min(1, box / 12),
      opacity: L.acts[index],
    };
  });

  const activeIconStyle = useAnimatedStyle(() => ({
    opacity: layout.get().acts[index],
  }));

  const idleIconStyle = useAnimatedStyle(() => ({
    opacity: 1 - layout.get().acts[index],
  }));

  return (
    <Animated.View style={[{ height: m.tabHeight }, tabStyle]}>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onPress}
        accessibilityRole="tab"
        accessibilityState={{ selected: isActive }}
        accessibilityLabel={tab.label}
        style={styles.tabButton}
      >
        <View
          style={{
            width: m.icon,
            height: m.icon,
          }}
        >
          <Animated.View style={[StyleSheet.absoluteFill, idleIconStyle]}>
            <Ionicons name={tab.icon} size={m.icon} color={COLORS.inactive} />
          </Animated.View>

          <Animated.View style={[StyleSheet.absoluteFill, activeIconStyle]}>
            <Ionicons
              name={tab.activeIcon}
              size={m.icon}
              color={COLORS.active}
            />
          </Animated.View>
        </View>

        <Animated.View style={[styles.labelClip, labelStyle]}>
          <Text
            numberOfLines={1}
            style={[
              styles.label,
              {
                fontSize: m.fontSize,
                width: labelWidth,
              },
            ]}
          >
            {tab.label}
          </Text>
        </Animated.View>
      </TouchableOpacity>
    </Animated.View>
  );
});

const OriginalFloatingTabBar = memo(function OriginalFloatingTabBar({
  state,
  navigation,
}) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();

  const m = useMemo(() => getNavMetrics(width), [width]);
  const bottomOffset = Math.max(insets.bottom, 10);

  const activeRouteName = state.routes[state.index]?.name;

  const isTabRoute = TABS.some((tab) => tab.routeName === activeRouteName);

  const activeIndex = Math.max(
    0,
    TABS.findIndex((tab) => tab.routeName === activeRouteName),
  );

  const progress = useSharedValue(activeIndex);

  const navigationPending = useRef(false);
  const requestedIndex = useRef(null);
  const navigationFrame = useRef(null);

  // Calculate fallback label widths directly from current metrics.
  const estimatedWidths = useMemo(
    () => TABS.map((tab) => Math.ceil(tab.label.length * m.fontSize * 0.56)),
    [m.fontSize],
  );

  // Keep actual measurements together with the font size they belong to.
  // Measurements from an older font size are ignored automatically.
  const [measurement, setMeasurement] = useState(() => ({
    fontSize: m.fontSize,
    widths: estimatedWidths,
  }));

  // Use actual measurements when valid, otherwise use calculated estimates.
  const measured = useMemo(() => {
    if (measurement.fontSize !== m.fontSize) {
      return estimatedWidths;
    }

    return measurement.widths;
  }, [measurement, m.fontSize, estimatedWidths]);

  const labelWidths = useSharedValue(measured);

  // Synchronize the React measurements with Reanimated's shared value.
  useEffect(() => {
    labelWidths.set(measured);
  }, [measured, labelWidths]);

  const layout = useDerivedValue(() =>
    computeLayout(progress.get(), m, labelWidths.get()),
  );

  useEffect(() => {
    if (requestedIndex.current !== null) {
      if (requestedIndex.current === activeIndex) {
        navigationPending.current = false;
        requestedIndex.current = null;
        return;
      }

      navigationPending.current = false;
      requestedIndex.current = null;
    }

    progress.set(
      withTiming(activeIndex, {
        duration: reduceMotion ? 0 : NAV_TRANSITION_MS,
        easing: EASING,
      }),
    );
  }, [activeIndex, reduceMotion, progress]);

  // Text measurement updates happen in onLayout, not inside an effect.
  const onMeasure = useCallback(
    (index) => (event) => {
      const measuredWidth = Math.ceil(event.nativeEvent.layout.width) + 1;

      setMeasurement((previous) => {
        const baseWidths =
          previous.fontSize === m.fontSize ? previous.widths : estimatedWidths;

        if (
          baseWidths[index] === measuredWidth &&
          previous.fontSize === m.fontSize
        ) {
          return previous;
        }

        const nextWidths = baseWidths.map((value, i) =>
          i === index ? measuredWidth : value,
        );

        return {
          fontSize: m.fontSize,
          widths: nextWidths,
        };
      });
    },
    [m.fontSize, estimatedWidths],
  );

  const highlightStyle = useAnimatedStyle(() => {
    const L = layout.get();

    return {
      left: L.left,
      width: L.width,
    };
  });

  const handleTabPress = useCallback(
    (tab, index) => {
      if (tab.routeName === activeRouteName) return;

      if (navigationPending.current) return;

      navigationPending.current = true;
      requestedIndex.current = index;

      progress.set(
        withTiming(index, {
          duration: reduceMotion ? 0 : NAV_TRANSITION_MS,
          easing: EASING,
        }),
      );

      navigationFrame.current = requestAnimationFrame(() => {
        navigationFrame.current = null;

        navigation.navigate({
          name: tab.routeName,
          merge: true,
        });
      });
    },
    [activeRouteName, navigation, progress, reduceMotion],
  );

  useEffect(() => {
    return () => {
      if (navigationFrame.current !== null) {
        cancelAnimationFrame(navigationFrame.current);
      }
    };
  }, []);

  if (!isTabRoute) {
    return null;
  }

  return (
    <View
      style={[
        styles.wrapper,
        {
          bottom: bottomOffset,
          gap: m.stackGap,
        },
      ]}
      pointerEvents="box-none"
    >
      <View
        accessibilityRole="tablist"
        style={[
          styles.pill,
          {
            width: m.pillWidth,
            height: m.height,
            borderRadius: m.height / 2,
            padding: m.pad - 1,
          },
        ]}
      >
        <View
          style={{
            width: m.pillWidth - m.pad * 2,
            height: m.tabHeight,
          }}
        >
          <Animated.View
            pointerEvents="none"
            style={[
              styles.highlight,
              {
                height: m.tabHeight,
                borderRadius: m.tabHeight / 2,
              },
              highlightStyle,
            ]}
          />

          <View style={[styles.row, { gap: m.gap }]}>
            {TABS.map((tab, index) => (
              <TabItem
                key={tab.key}
                tab={tab}
                index={index}
                m={m}
                layout={layout}
                labelWidth={measured[index]}
                isActive={index === activeIndex}
                onPress={() => handleTabPress(tab, index)}
              />
            ))}
          </View>
        </View>
      </View>

      <View
        style={{
          width: m.indicatorWidth,
          height: m.indicatorHeight,
          borderRadius: 999,
          backgroundColor: COLORS.indicator,
        }}
      />

      <View pointerEvents="none" style={styles.measure}>
        {TABS.map((tab, index) => (
          <Text
            key={tab.key}
            numberOfLines={1}
            onLayout={onMeasure(index)}
            style={[
              styles.label,
              {
                fontSize: m.fontSize,
              },
            ]}
          >
            {tab.label}
          </Text>
        ))}
      </View>
    </View>
  );
});

const renderTabBar = (props) => <OriginalFloatingTabBar {...props} />;

export default function ClientTabsLayout() {
  return (
    <View style={styles.root}>
      <Tabs
        tabBar={renderTabBar}
        screenOptions={{
          headerShown: false,
          lazy: true,
        }}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="appointment" />
        <Tabs.Screen name="programs" />
        <Tabs.Screen name="profile" />

        <Tabs.Screen
          name="appointments/newAppointment"
          options={{ href: null }}
        />

        <Tabs.Screen name="programs/[id]" options={{ href: null }} />

        <Tabs.Screen name="programs/regPrograms" options={{ href: null }} />

        <Tabs.Screen name="resources/books/[id]" options={{ href: null }} />

        <Tabs.Screen name="resources/audio/[id]" options={{ href: null }} />

        <Tabs.Screen name="resources/audio/player" options={{ href: null }} />
      </Tabs>

      <MiniAudioBar hasFloatingNav={true} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#F7F8FA",
  },
  wrapper: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  pill: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: COLORS.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  highlight: {
    position: "absolute",
    top: 0,
    backgroundColor: COLORS.highlight,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  tabButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  labelClip: {
    overflow: "hidden",
  },
  label: {
    fontWeight: "600",
    color: COLORS.active,
    includeFontPadding: false,
  },
  measure: {
    position: "absolute",
    left: -2000,
    opacity: 0,
    alignItems: "flex-start",
  },
});
