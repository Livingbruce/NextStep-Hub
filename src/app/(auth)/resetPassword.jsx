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
import { checkPassword } from "../../components/signup/passwordPolicy";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ResetPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const [email, setEmail] = useState(
    typeof params?.email === "string" ? params.email : "",
  );
  const [otp, setOtp] = useState("");
  const [verified, setVerified] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const handleVerifyOtp = async () => {
    if (verifying) return;
    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otp.trim();

    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      setError("Enter the email address that received the code.");
      return;
    }
    if (!cleanOtp) {
      setError("Enter the verification code from your email.");
      return;
    }

    Keyboard.dismiss();
    setError("");
    setVerifying(true);

    try {
      const { error: otpError } = await supabase.auth.verifyOtp({
        email: cleanEmail,
        token: cleanOtp,
        type: "recovery",
      });
      if (otpError) throw otpError;

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
      setVerified(true);
    } catch (err) {
      setError(err?.message || "Invalid or expired code. Request a new one.");
    } finally {
      setVerifying(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (saving) return;

    const policy = checkPassword(password, { email: email.trim() });
    if (!policy.valid) {
      setError(policy.message || "Choose a stronger password.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    Keyboard.dismiss();
    setError("");
    setSaving(true);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });
      if (updateError) throw updateError;

      await supabase.auth.signOut().catch(() => {});
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
      setDone(true);
    } catch (err) {
      setError(err?.message || "Could not update password. Try again.");
    } finally {
      setSaving(false);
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
        <Text style={styles.brand}>NextStep Hub</Text>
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
            {done ? (
              <>
                <Text style={styles.title}>Password updated</Text>
                <Text style={styles.subtitle}>
                  Your password has been changed. Sign in with your new
                  password.
                </Text>
                <ShimmerButton
                  label="Go to sign in"
                  onPress={() => router.replace("/(auth)/login")}
                />
              </>
            ) : !verified ? (
              <>
                <Text style={styles.title}>Verify reset code</Text>
                <Text style={styles.subtitle}>
                  Enter your email and the code from your reset email to
                  continue.
                </Text>

                <FloatingInput
                  label="Email address"
                  icon="mail-outline"
                  value={email}
                  onChangeText={(t) => {
                    setEmail(t);
                    if (error) setError("");
                  }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!verifying}
                />

                <FloatingInput
                  label="Verification code (OTP)"
                  icon="keypad-outline"
                  value={otp}
                  onChangeText={(t) => {
                    setOtp(t);
                    if (error) setError("");
                  }}
                  keyboardType="number-pad"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!verifying}
                />

                {!!error && <Text style={styles.fieldError}>{error}</Text>}

                <ShimmerButton
                  label="Verify code"
                  onPress={handleVerifyOtp}
                  loading={verifying}
                />

                <Pressable
                  onPress={() =>
                    router.replace({
                      pathname: "/(auth)/forgotPassword",
                      params: email.trim()
                        ? { email: email.trim().toLowerCase() }
                        : undefined,
                    })
                  }
                  disabled={verifying}
                  hitSlop={8}
                  style={styles.secondaryLinkBtn}
                >
                  <Text style={styles.secondaryLinkText}>
                    Request a new code
                  </Text>
                </Pressable>
              </>
            ) : (
              <>
                <Text style={styles.title}>Create new password</Text>
                <Text style={styles.subtitle}>
                  Choose a strong password you haven&apos;t used here before.
                </Text>

                <FloatingInput
                  label="New password"
                  icon="lock-closed-outline"
                  value={password}
                  onChangeText={(t) => {
                    setPassword(t);
                    if (error) setError("");
                  }}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="newPassword"
                  editable={!saving}
                  right={
                    <Pressable
                      onPress={() => setShowPassword((v) => !v)}
                      hitSlop={10}
                    >
                      <Ionicons
                        name={showPassword ? "eye-outline" : "eye-off-outline"}
                        size={22}
                        color="#64748B"
                      />
                    </Pressable>
                  }
                />

                <FloatingInput
                  label="Confirm new password"
                  icon="shield-checkmark-outline"
                  value={confirmPassword}
                  onChangeText={(t) => {
                    setConfirmPassword(t);
                    if (error) setError("");
                  }}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="newPassword"
                  editable={!saving}
                />

                {!!error && <Text style={styles.fieldError}>{error}</Text>}

                <ShimmerButton
                  label="Update password"
                  onPress={handleUpdatePassword}
                  loading={saving}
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
  header: { alignItems: "center", paddingBottom: 20 },
  brand: { fontSize: 20, fontWeight: "900", color: "#0F172A" },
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
  fieldError: { fontSize: 12, fontWeight: "600", color: "#DC2626" },
  secondaryLinkBtn: { alignItems: "center", paddingVertical: 6 },
  secondaryLinkText: { fontSize: 13, fontWeight: "700", color: "#F05A2B" },
});
