import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  PROFILE_PALETTE,
  journeyModalStyles as modalStyles,
  userGrowthStyles as styles,
} from "../../../styles/(client)/Profile";
import { SkeletonBlock, useShimmerProgress } from "./SkeletonPrimitives";
import { DEFAULT_STEPS } from "./steps";

function UserGrowthSkeleton() {
  const progress = useShimmerProgress();

  return (
    <View style={styles.growthSection} accessibilityLabel="Loading journey">
      <Text style={styles.sectionHeading}>NextStep Progress / Growth</Text>

      <View style={[styles.journeyCard, { gap: 10 }]}>
        <View style={styles.journeyTopRow}>
          <SkeletonBlock
            progress={progress}
            width={110}
            height={16}
            radius={6}
          />

          <SkeletonBlock
            progress={progress}
            width={76}
            height={22}
            radius={8}
          />
        </View>

        <SkeletonBlock
          progress={progress}
          width="100%"
          height={8}
          radius={999}
        />

        <SkeletonBlock progress={progress} width="65%" height={13} radius={6} />
      </View>
    </View>
  );
}

export default function UserGrowth(props) {
  const {
    journey,
    steps = DEFAULT_STEPS,
    currentStep = 4,
    loading = false,
    error = null,
    onRetry = null,
    onPressJourney,
  } = props;

  const growthKey = `${currentStep}-${loading ? "loading" : "loaded"}`;

  return (
    <UserGrowthContent
      key={growthKey}
      journey={journey}
      steps={steps}
      currentStep={currentStep}
      loading={loading}
      error={error}
      onRetry={onRetry}
      onPressJourney={onPressJourney}
    />
  );
}

function UserGrowthContent({
  journey,
  steps,
  currentStep,
  loading,
  error,
  onRetry,
  onPressJourney,
}) {
  const {
    title = "My Journey",
    xpLabel = "+150 XP",
    progressRatio = 0.68,
    milestoneText = "Step 4 of 6: Wellness Milestone",
  } = journey || {};

  const [sheetVisible, setSheetVisible] = useState(false);
  const [expandedStep, setExpandedStep] = useState(currentStep);

  if (loading) {
    return <UserGrowthSkeleton />;
  }

  if (error) {
    return (
      <View style={styles.growthSection}>
        <Text style={styles.sectionHeading}>NextStep Progress / Growth</Text>

        <View
          style={[
            styles.journeyCard,
            {
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            },
          ]}
        >
          <Text style={styles.milestoneText}>{error}</Text>

          {onRetry ? (
            <TouchableOpacity onPress={onRetry}>
              <Text style={{ color: PROFILE_PALETTE.teal, fontWeight: "700" }}>
                Retry
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    );
  }

  const clampedPct = `${Math.max(0, Math.min(1, progressRatio)) * 100}%`;

  const handleOpenSheet = () => {
    setExpandedStep(currentStep);
    setSheetVisible(true);

    if (onPressJourney) {
      onPressJourney();
    }
  };

  const handleToggleStep = (stepNumber) => {
    setExpandedStep((prev) => (prev === stepNumber ? null : stepNumber));
  };

  return (
    <View style={styles.growthSection}>
      <Text style={styles.sectionHeading}>NextStep Progress / Growth</Text>

      <TouchableOpacity
        style={styles.journeyCard}
        onPress={handleOpenSheet}
        activeOpacity={0.82}
      >
        <View style={styles.journeyTopRow}>
          <Text style={styles.journeyTitle}>{title}</Text>

          <View style={styles.xpBadge}>
            <Text style={styles.xpBadgeText}>{xpLabel}</Text>
          </View>
        </View>

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: clampedPct }]} />
        </View>

        <Text style={styles.milestoneText}>{milestoneText}</Text>
      </TouchableOpacity>

      <Modal
        visible={sheetVisible}
        transparent
        statusBarTranslucent
        animationType="slide"
        onRequestClose={() => setSheetVisible(false)}
      >
        <View style={[modalStyles.backdrop, StyleSheet.absoluteFillObject]}>
          <Pressable
            style={modalStyles.dismissArea}
            onPress={() => setSheetVisible(false)}
          />

          <View style={modalStyles.sheet}>
            <View style={modalStyles.handle} />

            <View style={modalStyles.headerRow}>
              <View>
                <Text style={modalStyles.title}>Journey Roadmap</Text>

                <Text style={modalStyles.subtitle}>
                  {milestoneText} • {xpLabel}
                </Text>
              </View>

              <TouchableOpacity
                style={modalStyles.closeBtn}
                onPress={() => setSheetVisible(false)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Close journey roadmap"
              >
                <Ionicons name="close" size={20} color={PROFILE_PALETTE.ink} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={modalStyles.listContent}
            >
              {steps.map((item) => {
                const isCurrent =
                  item.status === "current" || item.step === currentStep;

                const isCompleted = item.status === "completed";
                const isExpanded = expandedStep === item.step;

                return (
                  <View
                    key={item.step}
                    style={[
                      modalStyles.stepCard,
                      isCurrent && modalStyles.stepCardCurrent,
                    ]}
                  >
                    <TouchableOpacity
                      style={modalStyles.stepHeader}
                      onPress={() => handleToggleStep(item.step)}
                      activeOpacity={0.78}
                    >
                      <View style={modalStyles.stepLeft}>
                        <View
                          style={[
                            modalStyles.stepBadge,
                            isCompleted && modalStyles.stepBadgeCompleted,
                            isCurrent && modalStyles.stepBadgeCurrent,
                            !isCompleted &&
                              !isCurrent &&
                              modalStyles.stepBadgeUpcoming,
                          ]}
                        >
                          {isCompleted ? (
                            <Ionicons
                              name="checkmark"
                              size={16}
                              color={PROFILE_PALETTE.teal}
                            />
                          ) : (
                            <Text
                              style={{
                                fontSize: 12.5,
                                fontWeight: "800",
                                color: isCurrent
                                  ? PROFILE_PALETTE.surface
                                  : PROFILE_PALETTE.muted,
                              }}
                            >
                              {item.step}
                            </Text>
                          )}
                        </View>

                        <View style={modalStyles.stepTextWrap}>
                          <Text style={modalStyles.stepTitle}>
                            Step {item.step}: {item.title}
                          </Text>

                          <View style={modalStyles.stepMetaRow}>
                            <Text
                              style={[
                                modalStyles.stepStatusText,
                                isCurrent && modalStyles.stepStatusCurrent,
                              ]}
                            >
                              {isCurrent
                                ? "Current Step"
                                : isCompleted
                                  ? "Completed"
                                  : "Upcoming"}
                            </Text>

                            <Text style={modalStyles.stepXpText}>
                              {item.xp}
                            </Text>
                          </View>
                        </View>
                      </View>

                      <Ionicons
                        name={isExpanded ? "chevron-up" : "chevron-down"}
                        size={18}
                        color={PROFILE_PALETTE.muted}
                      />
                    </TouchableOpacity>

                    {isExpanded ? (
                      <View style={modalStyles.stepBody}>
                        <Text style={modalStyles.stepDescription}>
                          {item.summary}
                        </Text>

                        <Text style={modalStyles.stepFocus}>{item.focus}</Text>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
