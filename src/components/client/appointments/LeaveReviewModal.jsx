import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  PALETTE,
  modalStyles as baseModalStyles,
} from "../../../styles/(client)/appointments/Appointments";

const STAR_SIZE = 38;
const STAR_GAP = 8;
const TOTAL_STARS = 5;

function getInitialRating(existingReview) {
  if (!existingReview) return 1;

  const savedRating = Number(existingReview.rating);

  return Number.isFinite(savedRating) ? savedRating : 1;
}

function getInitialFeedback(existingReview) {
  return existingReview?.feedback_text || "";
}

function useKeyboardOffset(active = true) {
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!active) return undefined;

    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";

    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) => {
      const height = e?.endCoordinates?.height ?? 0;
      setKeyboardHeight(height > 0 ? height : 0);
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [active]);

  return active ? keyboardHeight : 0;
}

function StarDisplayRow({ value = 0, size = 28, gap = 6 }) {
  const clampedValue = Math.max(0, Math.min(TOTAL_STARS, Number(value) || 0));

  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      {Array.from({ length: TOTAL_STARS }).map((_, idx) => {
        const starNum = idx + 1;
        const fillRatio = Math.max(0, Math.min(1, clampedValue - idx));

        return (
          <View
            key={starNum}
            style={{
              width: size,
              height: size,
              marginRight: idx < TOTAL_STARS - 1 ? gap : 0,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Ionicons name="star-outline" size={size} color="#CBD5E1" />

            {fillRatio > 0 ? (
              <View
                pointerEvents="none"
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: size * fillRatio,
                  overflow: "hidden",
                  justifyContent: "center",
                  alignItems: "flex-start",
                }}
              >
                <Ionicons
                  name="star"
                  size={size}
                  color={PALETTE.dotAlert || "#F59E0B"}
                />
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

function HalfStarRow({ value, onChange, disabled = false }) {
  const trackRef = useRef(null);
  const trackMetricsRef = useRef({ pageX: 0, width: 0 });

  const measureTrack = () => {
    trackRef.current?.measureInWindow((x, _y, width) => {
      if (typeof x === "number" && typeof width === "number" && width > 0) {
        trackMetricsRef.current = { pageX: x, width };
      }
    });
  };

  const applyFromPageX = (pageX) => {
    const { pageX: startX, width } = trackMetricsRef.current;

    const fallbackWidth =
      TOTAL_STARS * STAR_SIZE + (TOTAL_STARS - 1) * STAR_GAP;

    const totalWidth = width > 0 ? width : fallbackWidth;

    const relX = Math.max(0, Math.min(totalWidth, pageX - startX));
    const slot = totalWidth / TOTAL_STARS;

    const starIndex = Math.min(TOTAL_STARS - 1, Math.floor(relX / slot));

    const offsetInStar = relX - starIndex * slot;

    const next = offsetInStar <= slot * 0.5 ? starIndex + 0.5 : starIndex + 1;

    const clamped = Math.max(1, Math.min(TOTAL_STARS, next));

    onChange(clamped);
  };

  const trackWidth = TOTAL_STARS * STAR_SIZE + (TOTAL_STARS - 1) * STAR_GAP;

  return (
    <View
      ref={trackRef}
      style={[styles.starTrack, { width: trackWidth }]}
      onLayout={measureTrack}
      onStartShouldSetResponder={() => !disabled}
      onMoveShouldSetResponder={() => !disabled}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(evt) => {
        measureTrack();
        applyFromPageX(evt.nativeEvent.pageX);
      }}
      onResponderMove={(evt) => {
        applyFromPageX(evt.nativeEvent.pageX);
      }}
      onResponderRelease={(evt) => {
        applyFromPageX(evt.nativeEvent.pageX);
      }}
      accessibilityRole="adjustable"
      accessibilityLabel="Session rating"
      accessibilityValue={{ min: 1, max: 5, now: value }}
    >
      {Array.from({ length: TOTAL_STARS }).map((_, idx) => {
        const starNum = idx + 1;
        const fillRatio = Math.max(0, Math.min(1, value - idx));

        return (
          <View
            key={starNum}
            pointerEvents="none"
            style={{
              width: STAR_SIZE,
              height: STAR_SIZE,
              marginRight: idx < TOTAL_STARS - 1 ? STAR_GAP : 0,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Ionicons name="star-outline" size={STAR_SIZE} color="#CBD5E1" />

            {fillRatio > 0 ? (
              <View
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: STAR_SIZE * fillRatio,
                  overflow: "hidden",
                  justifyContent: "center",
                  alignItems: "flex-start",
                }}
              >
                <Ionicons
                  name="star"
                  size={STAR_SIZE}
                  color={PALETTE.dotAlert || "#F59E0B"}
                />
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

export default function LeaveReviewModal({
  visible = false,
  session = null,
  existingReview = null,
  submitting = false,
  onClose = () => {},
  onSubmit = async () => {},
}) {
  const sessionId = session?.id ? String(session.id) : "no-session";

  const reviewKey = [
    sessionId,
    visible ? "open" : "closed",
    existingReview?.id || "new",
    existingReview?.rating ?? "",
    existingReview?.feedback_text ?? "",
  ].join(":");

  if (!session) return null;

  return (
    <LeaveReviewModalContent
      key={reviewKey}
      visible={visible}
      session={session}
      existingReview={existingReview}
      submitting={submitting}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  );
}

function LeaveReviewModalContent({
  visible,
  session,
  existingReview,
  submitting,
  onClose,
  onSubmit,
}) {
  const [rating, setRating] = useState(() => getInitialRating(existingReview));

  const [feedbackText, setFeedbackText] = useState(() =>
    getInitialFeedback(existingReview),
  );

  const keyboardOffset = useKeyboardOffset(visible);

  const isLocked = Boolean(existingReview);

  const handleConfirm = async () => {
    if (submitting || isLocked) return;

    const normalizedRating = Math.max(
      1,
      Math.min(5, Math.round(Number(rating) * 2) / 2),
    );

    const trimmedFeedback = feedbackText.trim();

    await onSubmit({
      rating: normalizedRating,
      feedback_text: trimmedFeedback || null,
      feedbackText: trimmedFeedback,
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={[
          baseModalStyles.modalRoot,
          keyboardOffset > 0 && { paddingBottom: keyboardOffset },
        ]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable
          style={baseModalStyles.backdrop}
          onPress={onClose}
          accessibilityLabel="Close review modal backdrop"
        />

        <View style={baseModalStyles.sheetCard}>
          <View style={baseModalStyles.handle} />

          <View style={baseModalStyles.sheetHeader}>
            <Text style={baseModalStyles.sheetTitle}>
              {isLocked ? "Review Submitted" : "Leave a Review"}
            </Text>

            <TouchableOpacity
              style={baseModalStyles.closeBtn}
              onPress={onClose}
              disabled={submitting}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Close review modal"
            >
              <Ionicons name="close" size={18} color={PALETTE.support} />
            </TouchableOpacity>
          </View>

          {isLocked ? (
            <View style={styles.content}>
              <View style={styles.successBanner}>
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color={PALETTE.accent || "#2E7D6B"}
                />

                <Text style={styles.successText}>
                  Your review has been submitted and cannot be changed.
                </Text>
              </View>

              <Text style={styles.counselorCaption}>
                Session with{" "}
                <Text style={styles.counselorBold}>
                  {session.counselorName || "your counselor"}
                </Text>
              </Text>

              <View style={styles.ratingBox}>
                <StarDisplayRow value={rating} size={30} gap={6} />

                <Text style={styles.ratingValueText}>
                  {Number(rating).toFixed(1)} / 5.0
                </Text>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Comment</Text>

                <View style={styles.readonlyBox}>
                  <Text style={styles.readonlyComment}>
                    {feedbackText.trim()
                      ? feedbackText.trim()
                      : "No comment provided."}
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <View style={styles.content}>
              <Text style={styles.counselorCaption}>
                How was your session with{" "}
                <Text style={styles.counselorBold}>
                  {session.counselorName || "your counselor"}
                </Text>
                ?
              </Text>

              <View style={styles.ratingBox}>
                <HalfStarRow
                  value={rating}
                  onChange={setRating}
                  disabled={submitting}
                />

                <Text style={styles.ratingValueText}>
                  {rating.toFixed(1)} / 5.0
                </Text>

                <Text style={styles.ratingHint}>
                  Tap a star or drag across the row for half stars (min 1.0)
                </Text>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Comment (optional)</Text>

                <TextInput
                  style={styles.input}
                  value={feedbackText}
                  onChangeText={setFeedbackText}
                  placeholder="Share how the session went..."
                  placeholderTextColor={PALETTE.mutedText}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  editable={!submitting}
                  maxLength={1000}
                />
              </View>
            </View>
          )}

          <View style={baseModalStyles.footerBtns}>
            {isLocked ? (
              <TouchableOpacity
                style={baseModalStyles.secondaryBtn}
                onPress={onClose}
                activeOpacity={0.85}
              >
                <Text style={baseModalStyles.secondaryBtnText}>Cancel</Text>
              </TouchableOpacity>
            ) : (
              <>
                <TouchableOpacity
                  style={[
                    baseModalStyles.primaryBtn,
                    submitting && { opacity: 0.7 },
                  ]}
                  onPress={handleConfirm}
                  disabled={submitting}
                  activeOpacity={0.85}
                >
                  {submitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={baseModalStyles.primaryBtnText}>
                      Submit Review
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={baseModalStyles.secondaryBtn}
                  onPress={onClose}
                  disabled={submitting}
                  activeOpacity={0.85}
                >
                  <Text style={baseModalStyles.secondaryBtnText}>Cancel</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 14,
    gap: 16,
  },
  successBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#E5F2EE",
  },
  successText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: "#1E293B",
    lineHeight: 18,
  },
  counselorCaption: {
    fontSize: 14,
    color: PALETTE.mutedText,
    lineHeight: 20,
  },
  counselorBold: {
    color: PALETTE.support,
    fontWeight: "700",
  },
  ratingBox: {
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8E4DC",
    gap: 8,
  },
  starTrack: {
    flexDirection: "row",
    alignItems: "center",
  },
  ratingValueText: {
    fontSize: 16,
    fontWeight: "800",
    color: PALETTE.support,
  },
  ratingHint: {
    fontSize: 12,
    color: PALETTE.mutedText,
    textAlign: "center",
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: PALETTE.support,
  },
  input: {
    minHeight: 104,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8E4DC",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: PALETTE.support,
  },
  readonlyBox: {
    minHeight: 84,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8E4DC",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  readonlyComment: {
    fontSize: 14,
    color: PALETTE.support,
    lineHeight: 20,
  },
});
