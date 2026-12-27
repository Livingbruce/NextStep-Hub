import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutUp,
  SlideInDown,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import * as Device from "expo-device";
import { supabase } from "../../../libs/supabase";
import AuroraBlobs from "../../components/landing/AuroraBlobs";
import FloatingInput from "../../components/landing/floatingInput";
import HeroIllustration, {
  HERO_BASE_HEIGHT,
  HERO_BASE_WIDTH,
} from "../../components/landing/Heroillustration";
import ShimmerButton from "../../components/landing/Shimmerbutton";
import {
  PROFILE_MISSING,
  SUPPORT_EMAIL,
  getLoginError,
} from "../../components/loginErrors";
import { sendEmail } from "../../services/emailServer";
import { formatWhen, loginAlertEmail } from "../../services/emailTemplates";
import { LOGIN_PALETTE, styles } from "../../styles/(auth)/loginPage";
import { useAuth } from "../_layout";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const passwordRef = useRef(null);
  const emailRef = useRef(null);

  const isTablet = Math.min(width, height) >= 600;
  const headerFull = insets.top + Math.min(height * 0.26, 250);
  const headerCompact = insets.top + 60;
  const heroScale = Math.min(
    1.5,
    Math.max(
      0.7,
      Math.min(
        (width * 0.5) / HERO_BASE_WIDTH,
        (headerFull - insets.top - 64) / HERO_BASE_HEIGHT,
      ),
    ),
  );

  const collapse = useSharedValue(0);
  useEffect(() => {
    const showEvt =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvt =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const s = Keyboard.addListener(showEvt, () => {
      setKeyboardOpen(true);
      collapse.set(withTiming(1, { duration: 250 }));
    });
    const h = Keyboard.addListener(hideEvt, () => {
      setKeyboardOpen(false);
      collapse.set(withTiming(0, { duration: 250 }));
    });
    return () => {
      s.remove();
      h.remove();
    };
  }, [collapse]);

  const headerStyle = useAnimatedStyle(() => ({
    height: interpolate(collapse.get(), [0, 1], [headerFull, headerCompact]),
  }));
  const heroStyle = useAnimatedStyle(() => ({
    opacity: 1 - collapse.get(),
    transform: [
      {
        scale: interpolate(collapse.get(), [0, 1], [1, 0.6]),
      },
    ],
  }));

  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.get() }],
  }));

  const fail = (fields, form = null) => {
    setFieldErrors(fields);
    setFormError(form);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
      () => {},
    );
    shake.set(
      withSequence(
        withTiming(-10, { duration: 60 }),
        withRepeat(withTiming(10, { duration: 110 }), 4, true),
        withTiming(0, { duration: 60 }),
      ),
    );
  };

  const handleLogin = async () => {
    if (loading) return;

    const cleanEmail = email.trim().toLowerCase();
    const errors = {};

    if (!cleanEmail) errors.email = "Enter your email address.";
    else if (!EMAIL_REGEX.test(cleanEmail))
      errors.email = "That doesn't look like a valid email address.";
    if (!password) errors.password = "Enter your password.";

    if (errors.email || errors.password) {
      fail(errors);
      (errors.email ? emailRef : passwordRef).current?.focus();
      return;
    }

    Keyboard.dismiss();
    setFieldErrors({});
    setFormError(null);
    setLoading(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
      if (authError) throw authError;
      if (!authData?.user) throw new Error("No user returned");

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select(
          "role, id, full_name, first_name, approved, suspended, last_login_at",
        )
        .eq("id", authData.user.id)
        .maybeSingle();

      if (profileError) {
        await supabase.auth.signOut();
        throw profileError;
      }

      if (!profile) {
        await supabase.auth.signOut();
        const missing = new Error("Profile not found");
        missing.name = PROFILE_MISSING;
        throw missing;
      }

      if (profile.last_login_at) {
        sendEmail({
          to: cleanEmail,
          ...loginAlertEmail({
            firstName: profile.first_name || "there",
            device:
              [Device.brand, Device.modelName, Device.osName]
                .filter(Boolean)
                .join(" ") || "Unknown device",
            time: formatWhen(new Date().toISOString()),
          }),
        });
      }
      supabase
        .from("profiles")
        .update({ last_login_at: new Date().toISOString() })
        .eq("id", profile.id)
        .then(() => {});

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
      await login(cleanEmail, profile.role, profile);
    } catch (err) {
      console.error("Login error:", err);
      fail({}, getLoginError(err));
    } finally {
      setLoading(false);
    }
  };

  const goToSignup = () => router.replace("/(auth)/signup");

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/(auth)/landing");
  };

  const bottomPad = (keyboardOpen ? 0 : insets.bottom) + 20;

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <LinearGradient
        colors={LOGIN_PALETTE.gradient}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <AuroraBlobs width={width} height={height} />

      <Animated.View style={[styles.header, headerStyle]}>
        <Animated.Text
          entering={FadeInDown.duration(550)}
          style={[styles.brand, { marginTop: insets.top + 12 }]}
        >
          NextStep Hub
        </Animated.Text>

        <Animated.View style={[styles.heroWrap, heroStyle]}>
          <HeroIllustration scale={heroScale} />
        </Animated.View>

        <Pressable
          onPress={handleBack}
          disabled={loading}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={8}
          style={[
            styles.backButton,
            { top: insets.top + 6, left: Math.max(insets.left, 0) + 16 },
          ]}
        >
          <Ionicons name="arrow-back" size={20} color={LOGIN_PALETTE.support} />
        </Pressable>
      </Animated.View>

      <Animated.View
        entering={SlideInDown.duration(700).springify().damping(20)}
        style={styles.sheet}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.sheetContent,
            {
              paddingBottom: bottomPad,
              paddingLeft: Math.max(insets.left, 0) + 24,
              paddingRight: Math.max(insets.right, 0) + 24,
            },
          ]}
        >
          <View style={styles.column}>
            <Animated.View entering={FadeInDown.delay(250).duration(500)}>
              <Text style={[styles.title, isTablet && { fontSize: 32 }]}>
                Welcome back
              </Text>
              <Text style={styles.subtitle}>
                Sign in to pick up your next step.
              </Text>
            </Animated.View>

            {formError && (
              <Animated.View
                entering={FadeInDown.duration(300)}
                exiting={FadeOutUp.duration(200)}
                style={styles.errorBanner}
                accessibilityRole="alert"
              >
                <Ionicons name="alert-circle" size={20} color="#DC2626" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.errorText}>{formError.message}</Text>

                  {formError.action === "signup" && (
                    <Pressable onPress={goToSignup} hitSlop={8}>
                      <Text style={styles.errorAction}>
                        Create an account →
                      </Text>
                    </Pressable>
                  )}
                  {formError.action === "support" && (
                    <Pressable
                      onPress={() =>
                        Linking.openURL(`mailto:${SUPPORT_EMAIL}`).catch(
                          () => {},
                        )
                      }
                      hitSlop={8}
                    >
                      <Text style={styles.errorAction}>Email support →</Text>
                    </Pressable>
                  )}
                </View>
              </Animated.View>
            )}

            <Animated.View entering={FadeInDown.delay(350).duration(500)}>
              <Animated.View style={[styles.form, shakeStyle]}>
                <View>
                  <FloatingInput
                    inputRef={emailRef}
                    label="Email address"
                    icon="mail-outline"
                    value={email}
                    onChangeText={(t) => {
                      setEmail(t);
                      if (fieldErrors.email || formError) {
                        setFieldErrors((p) => ({ ...p, email: undefined }));
                        setFormError(null);
                      }
                    }}
                    error={!!fieldErrors.email}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="email"
                    textContentType="emailAddress"
                    returnKeyType="next"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    editable={!loading}
                  />
                  {fieldErrors.email && (
                    <Animated.Text
                      entering={FadeIn}
                      exiting={FadeOut}
                      style={styles.fieldError}
                    >
                      {fieldErrors.email}
                    </Animated.Text>
                  )}
                </View>

                <View>
                  <FloatingInput
                    inputRef={passwordRef}
                    label="Password"
                    icon="lock-closed-outline"
                    value={password}
                    onChangeText={(t) => {
                      setPassword(t);
                      if (fieldErrors.password || formError) {
                        setFieldErrors((p) => ({ ...p, password: undefined }));
                        setFormError(null);
                      }
                    }}
                    error={!!fieldErrors.password}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="current-password"
                    textContentType="password"
                    returnKeyType="go"
                    onSubmitEditing={handleLogin}
                    editable={!loading}
                    right={
                      <Pressable
                        onPress={() => setShowPassword((v) => !v)}
                        hitSlop={10}
                        disabled={loading}
                        accessibilityRole="button"
                        accessibilityLabel={
                          showPassword ? "Hide password" : "Show password"
                        }
                        style={styles.eye}
                      >
                        <Ionicons
                          name={
                            showPassword ? "eye-outline" : "eye-off-outline"
                          }
                          size={22}
                          color={LOGIN_PALETTE.mutedText}
                        />
                      </Pressable>
                    }
                  />
                  {fieldErrors.password && (
                    <Animated.Text
                      entering={FadeIn}
                      exiting={FadeOut}
                      style={styles.fieldError}
                    >
                      {fieldErrors.password}
                    </Animated.Text>
                  )}
                </View>
              </Animated.View>
            </Animated.View>

            <Animated.View entering={FadeInDown.delay(450).duration(500)}>
              <ShimmerButton
                label="Sign in"
                onPress={handleLogin}
                loading={loading}
              />
            </Animated.View>

            <Animated.View
              entering={FadeInDown.delay(550).duration(500)}
              style={styles.footer}
            >
              <Text style={styles.footerText}>New to NextStep Hub?</Text>
              <Pressable onPress={goToSignup} disabled={loading} hitSlop={8}>
                <Text style={styles.footerLink}>Create an account</Text>
              </Pressable>
            </Animated.View>

            <View style={styles.forgotRow}>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/(auth)/forgotPassword",
                    params: email.trim()
                      ? { email: email.trim().toLowerCase() }
                      : undefined,
                  })
                }
                disabled={loading}
                hitSlop={8}
              >
                <Text style={styles.forgotLink}>Forgot password?</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}
