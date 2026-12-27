import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, { FadeInDown, SlideInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { supabase } from "../../../libs/supabase";
import AuroraBlobs from "../../components/landing/AuroraBlobs";
import FloatingInput from "../../components/landing/floatingInput";
import ShimmerButton from "../../components/landing/Shimmerbutton";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REDIRECT_TO = "nextstephub://resetPassword";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const [email, setEmail] = useState(
    typeof params?.email === "string" ? params.email : "",
  );
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const goToResetWithEmail = (targetEmail) => {
    const clean = (targetEmail || "").trim().toLowerCase();
    router.push({
      pathname: "/(auth)/resetPassword",
      params: clean ? { email: clean } : undefined,
    });
  };

  const handleSend = async () => {
    if (loading) return;
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError("Enter your email address.");
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError("That doesn't look like a valid email address.");
      return;
    }

    Keyboard.dismiss();
    setError("");
    setLoading(true);

    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        cleanEmail,
        { redirectTo: REDIRECT_TO },
      );
      if (resetError) throw resetError;

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
      setSent(true);
    } catch (err) {
      setError(err?.message || "Could not send reset email. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <LinearGradient
        colors={["#FF7A45", "#F05A2B", "#E14B1F"]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <AuroraBlobs width={width} height={height} />

      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Pressable
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/(auth)/login")
          }
          style={styles.backButton}
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color="#0F172A" />
        </Pressable>
        <Text style={styles.brand}>NextStep Hub</Text>
        <View style={{ width: 40 }} />
      </View>

      <Animated.View
        entering={SlideInDown.duration(600).springify().damping(20)}
        style={styles.sheet}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.sheetContent,
            { paddingBottom: Math.max(insets.bottom, 20) + 16 },
          ]}
        >
          <Animated.View
            entering={FadeInDown.duration(400)}
            style={styles.column}
          >
            <Text style={styles.title}>Reset password</Text>
            <Text style={styles.subtitle}>
              {sent
                ? "We sent a reset email with a verification code. Tap the link or enter the code next."
                : "Enter your account email and we'll send a reset code."}
            </Text>

            {!sent ? (
              <>
                <View>
                  <FloatingInput
                    label="Email address"
                    icon="mail-outline"
                    value={email}
                    onChangeText={(t) => {
                      setEmail(t);
                      if (error) setError("");
                    }}
                    error={!!error}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    editable={!loading}
                  />
                  {!!error && <Text style={styles.fieldError}>{error}</Text>}
                </View>

                <ShimmerButton
                  label="Send reset code"
                  onPress={handleSend}
                  loading={loading}
                />

                <Pressable
                  onPress={() => goToResetWithEmail(email)}
                  disabled={loading}
                  hitSlop={8}
                  style={styles.secondaryLinkBtn}
                >
                  <Text style={styles.secondaryLinkText}>
                    Already have a code? Enter it
                  </Text>
                </Pressable>
              </>
            ) : (
              <>
                <ShimmerButton
                  label="Enter code & new password"
                  onPress={() => goToResetWithEmail(email)}
                />
                <ShimmerButton
                  variant="secondary"
                  label="Back to sign in"
                  onPress={() => router.replace("/(auth)/login")}
                />
              </>
            )}
          </Animated.View>
        </ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F05A2B" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  brand: { fontSize: 20, fontWeight: "900", color: "#0F172A" },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  sheet: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    overflow: "hidden",
  },
  sheetContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  column: { width: "100%", maxWidth: 460, alignSelf: "center", gap: 16 },
  title: { fontSize: 28, fontWeight: "900", color: "#0F172A" },
  subtitle: { fontSize: 14, color: "#64748B", lineHeight: 20 },
  fieldError: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: "600",
    color: "#DC2626",
  },
  secondaryLinkBtn: { alignItems: "center", paddingVertical: 6 },
  secondaryLinkText: { fontSize: 13, fontWeight: "700", color: "#F05A2B" },
});
