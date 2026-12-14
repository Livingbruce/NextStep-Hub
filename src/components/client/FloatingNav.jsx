import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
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
    label: "Home",
    icon: "home-outline",
    activeIcon: "home",
    route: "/",
  },
  {
    key: "appointments",
    label: "Appointments",
    icon: "calendar-outline",
    activeIcon: "calendar",
    route: "/appointment",
  },
  {
    key: "programs",
    label: "Programs",
    icon: "book-outline",
    activeIcon: "book",
    route: "/programs",
  },
  {
    key: "profile",
    label: "Profile",
    icon: "person-outline",
    activeIcon: "person",
    route: "/profile",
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
  const maxActive = avail - (n - 1) * m.minTab;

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

function TabItem({ tab, index, m, layout, labelWidth, onPress, isActive }) {
  const tabStyle = useAnimatedStyle(() => ({
    width: layout.value.widths[index],
  }));

  const labelStyle = useAnimatedStyle(() => {
    const L = layout.value;
    const room = L.widths[index] - m.padX * 2 - m.icon - m.iconGap;
    const box = Math.max(0, Math.min(labelWidth, room));

    return {
      width: box,
      marginLeft: m.iconGap * Math.min(1, box / 12),
      opacity: L.acts[index],
    };
  });

  const activeIconStyle = useAnimatedStyle(() => ({
    opacity: layout.value.acts[index],
  }));

  const idleIconStyle = useAnimatedStyle(() => ({
    opacity: 1 - layout.value.acts[index],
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
        <View style={{ width: m.icon, height: m.icon }}>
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
}

export default function FloatingNav({ activeTab, onSelectTab }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const router = useRouter();

  const m = useMemo(() => getNavMetrics(width), [width]);
  const bottomOffset = Math.max(insets.bottom, 10);
  const showIndicator = true;

  const resolvedTabKey = activeTab ?? "home";

  const activeIndex = Math.max(
    0,
    TABS.findIndex((tab) => tab.key === resolvedTabKey),
  );

  const progress = useSharedValue(activeIndex);
  useEffect(() => {
    progress.value = withTiming(activeIndex, {
      duration: reduceMotion ? 0 : NAV_TRANSITION_MS,
      easing: EASING,
    });
  }, [activeIndex, reduceMotion, progress]);

  const [measured, setMeasured] = useState(() =>
    TABS.map((t) => Math.ceil(t.label.length * m.fontSize * 0.56)),
  );
  const labelWidths = useSharedValue(measured);
  useEffect(() => {
    labelWidths.value = measured;
  }, [measured, labelWidths]);

  const layout = useDerivedValue(() =>
    computeLayout(progress.value, m, labelWidths.value),
  );

  const onMeasure = (i) => (e) => {
    const w = Math.ceil(e.nativeEvent.layout.width) + 1;
    setMeasured((prev) =>
      prev[i] === w ? prev : prev.map((v, j) => (j === i ? w : v)),
    );
  };

  const highlightStyle = useAnimatedStyle(() => ({
    left: layout.value.left,
    width: layout.value.width,
  }));

  const handleTabPress = (tab) => {
    if (tab.key === resolvedTabKey) return;

    onSelectTab?.(tab.key);
    router.replace(tab.route);
  };

  return (
    <View
      style={[
        styles.wrapper,
        {
          bottom: bottomOffset,
          gap: showIndicator ? m.stackGap : 0,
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
        <View style={{ width: m.pillWidth - m.pad * 2, height: m.tabHeight }}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.highlight,
              { height: m.tabHeight, borderRadius: m.tabHeight / 2 },
              highlightStyle,
            ]}
          />
          <View style={[styles.row, { gap: m.gap }]}>
            {TABS.map((tab, i) => (
              <TabItem
                key={tab.key}
                tab={tab}
                index={i}
                m={m}
                layout={layout}
                labelWidth={measured[i]}
                isActive={i === activeIndex}
                onPress={() => handleTabPress(tab)}
              />
            ))}
          </View>
        </View>
      </View>

      {showIndicator && (
        <View
          style={{
            width: m.indicatorWidth,
            height: m.indicatorHeight,
            borderRadius: 999,
            backgroundColor: COLORS.indicator,
          }}
        />
      )}

      <View pointerEvents="none" style={styles.measure}>
        {TABS.map((t, i) => (
          <Text
            key={t.key}
            numberOfLines={1}
            onLayout={onMeasure(i)}
            style={[styles.label, { fontSize: m.fontSize }]}
          >
            {t.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
    shadowOffset: { width: 0, height: 2 },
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
