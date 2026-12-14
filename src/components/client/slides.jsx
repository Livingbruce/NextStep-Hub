import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";

const PALETTE = {
  cardBg: "#FBFAF8",
  support: "#202A40",
  accent: "#2E806D",
  highlight: "#E6B84C",
  border: "#E6E2DA",
  white: "#FFFFFF",
};

const AUTO_SLIDE_MS = 5500;
const RESUME_DELAY_MS = 6500;

const DEFAULT_SLIDES = [
  {
    id: "counseling",
    badge: "Counseling",
    title: "Mental Wellness Support",
    subtitle: "Private 1-on-1 sessions to ease stress, anxiety, and burnout.",
    buttonText: "Book Session",
    icon: "heart-outline",
    actionKey: "book_session",
    image: require("../../../assets/images/client/counseling.png"),
  },
  {
    id: "mentorship",
    badge: "Mentorship",
    title: "Career Growth Guidance",
    subtitle:
      "Practical direction for academic choices, internships, and work.",
    buttonText: "Find Mentor",
    icon: "compass-outline",
    actionKey: "find_mentor",
    image: require("../../../assets/images/client/mentorship.png"),
  },
  {
    id: "personal-growth",
    badge: "Personal Growth",
    title: "Structured Programs",
    subtitle: "Guided workshops and habits to build confidence and resilience.",
    buttonText: "Explore Programs",
    icon: "sparkles-outline",
    actionKey: "explore_programs",
    image: require("../../../assets/images/client/growth.png"),
  },
];

export default function Slides({
  slides = DEFAULT_SLIDES,
  onActionPress = () => {},
  height = 204,
}) {
  const { width } = useWindowDimensions();
  const listRef = useRef(null);
  const timerRef = useRef(null);
  const resumeTimeoutRef = useRef(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isInteracting, setIsInteracting] = useState(false);

  const cardWidth = Math.max(280, Math.min(width - 32, 680));
  const slideCount = slides.length;

  const clearAutoTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const clearResumeTimer = useCallback(() => {
    if (resumeTimeoutRef.current) {
      clearTimeout(resumeTimeoutRef.current);
      resumeTimeoutRef.current = null;
    }
  }, []);

  const goToIndex = useCallback(
    (nextIndex) => {
      if (slideCount === 0) return;
      const wrapped = ((nextIndex % slideCount) + slideCount) % slideCount;
      setActiveIndex(wrapped);
      listRef.current?.scrollToOffset({
        offset: wrapped * cardWidth,
        animated: true,
      });
    },
    [cardWidth, slideCount],
  );

  useEffect(() => {
    clearAutoTimer();
    if (isInteracting || slideCount <= 1) return;

    timerRef.current = setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % slideCount;
        listRef.current?.scrollToOffset({
          offset: next * cardWidth,
          animated: true,
        });
        return next;
      });
    }, AUTO_SLIDE_MS);

    return clearAutoTimer;
  }, [isInteracting, slideCount, cardWidth, clearAutoTimer]);

  useEffect(() => {
    return () => {
      clearAutoTimer();
      clearResumeTimer();
    };
  }, [clearAutoTimer, clearResumeTimer]);

  const pauseAndScheduleResume = useCallback(() => {
    setIsInteracting(true);
    clearResumeTimer();
    resumeTimeoutRef.current = setTimeout(() => {
      setIsInteracting(false);
    }, RESUME_DELAY_MS);
  }, [clearResumeTimer]);

  const handleMomentumScrollEnd = useCallback(
    (event) => {
      const offsetX = event.nativeEvent.contentOffset.x;
      const index = Math.round(offsetX / cardWidth);
      const clamped = Math.max(0, Math.min(index, slideCount - 1));
      setActiveIndex(clamped);
      pauseAndScheduleResume();
    },
    [cardWidth, slideCount, pauseAndScheduleResume],
  );

  const handleDotPress = useCallback(
    (index) => {
      pauseAndScheduleResume();
      goToIndex(index);
    },
    [pauseAndScheduleResume, goToIndex],
  );

  const renderSlide = useCallback(
    ({ item }) => (
      <View style={[styles.slideItem, { width: cardWidth, height }]}>
        <Image
          source={
            typeof item.image === "string" ? { uri: item.image } : item.image
          }
          style={styles.slideImage}
          resizeMode="cover"
          pointerEvents="none"
        />

        <LinearGradient
          colors={[
            "rgba(13, 19, 32, 0.56)",
            "rgba(13, 19, 32, 0.84)",
            "rgba(13, 19, 32, 0.96)",
          ]}
          locations={[0, 0.5, 1]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientOverlay}
          pointerEvents="none"
        />

        <View style={styles.slideContent} pointerEvents="box-none">
          <View style={styles.topGroup}>
            <View style={styles.badge}>
              <Ionicons
                name={item.icon || "star-outline"}
                size={13}
                color={PALETTE.highlight}
              />
              <Text style={styles.badgeText}>{item.badge}</Text>
            </View>

            <View style={styles.textBlock}>
              <Text style={styles.slideTitle} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={styles.slideSubtitle} numberOfLines={2}>
                {item.subtitle}
              </Text>
            </View>
          </View>

          <View style={styles.bottomRow} pointerEvents="box-none">
            <TouchableOpacity
              style={styles.ctaButton}
              onPress={() => onActionPress(item)}
              activeOpacity={0.85}
              accessibilityRole="button"
            >
              <Text style={styles.ctaText}>{item.buttonText}</Text>
              <Ionicons name="arrow-forward" size={14} color={PALETTE.white} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    ),
    [cardWidth, height, onActionPress],
  );

  const getItemLayout = useCallback(
    (_, index) => ({
      length: cardWidth,
      offset: cardWidth * index,
      index,
    }),
    [cardWidth],
  );

  return (
    <View style={[styles.container, { width: cardWidth }]}>
      <View style={[styles.carouselFrame, { width: cardWidth, height }]}>
        <FlatList
          ref={listRef}
          data={slides}
          keyExtractor={(item) => item.id}
          renderItem={renderSlide}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          bounces={false}
          decelerationRate="fast"
          snapToInterval={cardWidth}
          snapToAlignment="start"
          disableIntervalMomentum
          getItemLayout={getItemLayout}
          removeClippedSubviews={false}
          onScrollBeginDrag={() => {
            clearResumeTimer();
            setIsInteracting(true);
          }}
          onMomentumScrollEnd={handleMomentumScrollEnd}
        />

        {slideCount > 1 ? (
          <View style={styles.dotsOverlay} pointerEvents="box-none">
            {slides.map((slide, index) => {
              const isActive = index === activeIndex;
              return (
                <TouchableOpacity
                  key={slide.id}
                  onPress={() => handleDotPress(index)}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                  accessibilityRole="button"
                  accessibilityLabel={`Go to slide ${index + 1}: ${slide.badge}`}
                  style={[
                    styles.dot,
                    isActive ? styles.dotActive : styles.dotInactive,
                  ]}
                />
              );
            })}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: "center",
  },
  carouselFrame: {
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: PALETTE.border,
    backgroundColor: "#0D1320",
    shadowColor: PALETTE.support,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
  },
  slideItem: {
    position: "relative",
    overflow: "hidden",
    backgroundColor: "#0D1320",
  },
  slideImage: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: "100%",
    height: "100%",
    opacity: 0.68,
    zIndex: 0,
  },
  gradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1,
    elevation: 1,
  },
  slideContent: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 2,
    elevation: 2,
    paddingHorizontal: 18,
    paddingTop: 15,
    paddingBottom: 16,
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  topGroup: {
    width: "100%",
    gap: 10,
  },
  badge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(13, 19, 32, 0.82)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.16)",
  },
  badgeText: {
    color: PALETTE.white,
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 0.3,
    textTransform: "uppercase",
  },
  textBlock: {
    width: "100%",
    gap: 4,
  },
  slideTitle: {
    color: PALETTE.white,
    fontSize: 19.5,
    fontWeight: "800",
    lineHeight: 24.5,
    letterSpacing: -0.2,
  },
  slideSubtitle: {
    color: "rgba(255, 255, 255, 0.9)",
    fontSize: 12.5,
    fontWeight: "400",
    lineHeight: 17.5,
    maxWidth: "94%",
  },
  bottomRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingRight: 84,
  },
  ctaButton: {
    zIndex: 3,
    elevation: 3,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: PALETTE.accent,
    paddingHorizontal: 15,
    paddingVertical: 8.5,
    borderRadius: 10,
  },
  ctaText: {
    color: PALETTE.white,
    fontSize: 12.5,
    fontWeight: "700",
  },
  dotsOverlay: {
    position: "absolute",
    bottom: 22,
    right: 18,
    zIndex: 5,
    elevation: 5,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  dot: {
    height: 7,
    borderRadius: 999,
  },
  dotActive: {
    width: 20,
    backgroundColor: PALETTE.highlight,
  },
  dotInactive: {
    width: 7,
    backgroundColor: "rgba(255, 255, 255, 0.55)",
  },
});
