import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  fetchCounselorReviews,
  formatGender,
  getCounselorInitials,
} from "../../../data/client/appointment/CounselorDetailsData";
import {
  BOOKING_PALETTE,
  cp,
  FOREST,
} from "../../../styles/(client)/appointments/booking";

const INITIAL_REVIEW_STATE = {
  reviews: [],
  averageRating: null,
  totalReviews: 0,
  totalSessions: 0,
};

export default function CounselorProfileModal(props) {
  const { counselor } = props;

  if (!counselor?.id) return null;

  return <CounselorProfileModalContent key={counselor.id} {...props} />;
}

function CounselorProfileModalContent({
  counselor,
  price,
  currency = "KES",
  onClose,
  onSelectAndContinue,
}) {
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [reviewState, setReviewState] = useState(INITIAL_REVIEW_STATE);

  useEffect(() => {
    let active = true;

    fetchCounselorReviews(counselor.id)
      .then((res) => {
        if (active) {
          setReviewState(res || INITIAL_REVIEW_STATE);
        }
      })
      .catch((error) => {
        console.error("Failed to fetch counselor reviews:", error);

        if (active) {
          setReviewState(INITIAL_REVIEW_STATE);
        }
      })
      .finally(() => {
        if (active) {
          setLoadingReviews(false);
        }
      });

    return () => {
      active = false;
    };
  }, [counselor.id]);

  const fullName =
    `Counselor ${counselor.first_name || ""} ${counselor.surname || ""}`.trim();

  const initials = getCounselorInitials(counselor);
  const gender = formatGender(counselor.gender);

  const expText =
    counselor.years_of_experience != null
      ? `${counselor.years_of_experience} ${
          counselor.years_of_experience === 1 ? "year" : "years"
        } of experience`
      : null;

  const heroMeta = [gender, expText].filter(Boolean).join(" • ");

  const specs = Array.isArray(counselor.specializations)
    ? counselor.specializations
    : [];

  return (
    <Modal
      visible={Boolean(counselor)}
      animationType="slide"
      onRequestClose={onClose}
    >
      <SafeAreaView style={cp.root} edges={["top", "bottom"]}>
        <View style={cp.topBar}>
          <TouchableOpacity
            style={cp.iconBtn}
            onPress={onClose}
            accessibilityLabel="Back"
          >
            <Ionicons name="arrow-back" size={20} color={BOOKING_PALETTE.ink} />
          </TouchableOpacity>

          <View style={cp.topCenter}>
            <Text style={cp.topTitle}>Counselor Details</Text>
            <Text style={cp.topSub}>Step 5 of 7 • Counselor Details</Text>
          </View>

          <View style={cp.spacer} />
        </View>

        <ScrollView
          contentContainerStyle={cp.body}
          showsVerticalScrollIndicator={false}
        >
          <View style={cp.heroCard}>
            <View style={cp.heroTop}>
              <View style={cp.leftHeroCol}>
                {counselor.avatar_url ? (
                  <Image
                    source={{ uri: counselor.avatar_url }}
                    style={cp.avatar}
                  />
                ) : (
                  <View style={[cp.avatar, cp.initialsBox]}>
                    <Text style={cp.initialsText}>{initials}</Text>
                  </View>
                )}

                <View style={cp.badge}>
                  <Text style={cp.badgeText}>• Online today</Text>
                </View>
              </View>

              <View style={cp.heroDetailsCol}>
                <Text style={cp.name}>{fullName}</Text>

                {!!heroMeta && (
                  <View style={cp.metaPill}>
                    <Text style={cp.metaPillText}>{heroMeta}</Text>
                  </View>
                )}

                <Text style={cp.role}>Verified Counselor</Text>
              </View>
            </View>

            <View style={cp.statsRow}>
              <View style={cp.statPill}>
                <Text style={cp.statText}>
                  ★{" "}
                  {reviewState.averageRating != null
                    ? `${reviewState.averageRating.toFixed(1)} (${reviewState.totalReviews})`
                    : "No ratings yet"}
                </Text>
              </View>

              <View style={cp.statPill}>
                <Text style={cp.statText}>
                  {reviewState.totalSessions} Completed
                </Text>
              </View>

              <View style={cp.statPill}>
                <Text style={cp.statText}>
                  {currency}{" "}
                  {price != null ? Number(price).toLocaleString() : "2,000"} /
                  session
                </Text>
              </View>
            </View>
          </View>

          {specs.length > 0 && (
            <View style={cp.section}>
              <Text style={cp.sectionTitle}>Specializations</Text>

              <View style={cp.chips}>
                {specs.map((spec) => (
                  <View key={spec} style={cp.chip}>
                    <Text style={cp.chipText}>{spec}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          <View style={cp.section}>
            <Text style={cp.sectionTitle}>
              About {counselor.first_name || "Counselor"}
            </Text>

            <Text style={cp.paragraph}>
              {counselor.about || "No bio provided yet."}
            </Text>
          </View>

          <View style={cp.section}>
            <Text style={cp.sectionTitle}>Availability</Text>

            <Text style={cp.paragraph}>
              Mon – Fri, 8:00 AM – 5:00 PM (Lunch 1:00 PM – 2:00 PM) • Online &
              Phone
            </Text>
          </View>

          <View style={cp.section}>
            <Text style={cp.sectionTitle}>Client Reviews</Text>

            {loadingReviews ? (
              <ActivityIndicator color={FOREST} style={cp.loader} />
            ) : !reviewState.reviews.length ? (
              <Text style={cp.mutedText}>No client reviews yet.</Text>
            ) : (
              reviewState.reviews.map((rev) => (
                <View key={rev.id} style={cp.reviewCard}>
                  <View style={cp.reviewHeader}>
                    <Text style={cp.reviewerName}>{rev.reviewerName}</Text>

                    {rev.rating != null && (
                      <Text style={cp.reviewRating}>
                        ★ {rev.rating.toFixed(1)}
                      </Text>
                    )}
                  </View>

                  {!!rev.feedbackText && (
                    <Text style={cp.reviewBody}>{rev.feedbackText}</Text>
                  )}
                </View>
              ))
            )}
          </View>
        </ScrollView>

        <View style={cp.footer}>
          <TouchableOpacity
            style={cp.cta}
            onPress={() => onSelectAndContinue(counselor)}
          >
            <Text style={cp.ctaTitle}>
              Select {counselor.first_name || "Counselor"} & Continue →
            </Text>

            <Text style={cp.ctaSub}>Proceed to date & time selection</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
