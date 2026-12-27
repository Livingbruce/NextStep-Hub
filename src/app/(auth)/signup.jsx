import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutUp,
  interpolate,
  LinearTransition,
  SlideInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { supabase } from "../../../libs/supabase";
import { getFriendlyErrorMessage } from "../../components/errorHandler";
import AuroraBlobs from "../../components/landing/AuroraBlobs";
import ShimmerButton from "../../components/landing/Shimmerbutton";
import {
  buildProfilePayload,
  EMAIL_REGEX,
  initialForm,
  SUPPORT_EMAIL,
  validateKenyanPhone,
} from "../../components/signup/constants";
import {
  checkPassword,
  isPasswordLeaked,
} from "../../components/signup/passwordPolicy";
import RoleStepRenderer from "../../components/signup/RoleStepRenderer";
import StepIndicator from "../../components/signup/StepIndicator";
import SuccessView from "../../components/signup/SuccessView";
import { sendEmail } from "../../services/emailServer";
import { welcomeEmail } from "../../services/emailTemplates";
import { SIGNUP_PALETTE, styles } from "../../styles/(auth)/signup";

export default function SignupScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const [step, setStep] = useState(1);
  const [selectedRole, setSelectedRole] = useState("Client");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [formData, setFormData] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const scrollRef = useRef(null);
  const transitioning = useRef(false);
  const isTablet = Math.min(width, height) >= 600;

  const sideInsets = {
    paddingLeft: Math.max(insets.left, 0) + 24,
    paddingRight: Math.max(insets.right, 0) + 24,
  };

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
    height: interpolate(
      collapse.get(),
      [0, 1],
      [insets.top + 136, insets.top + 64],
    ),
  }));
  const stepperStyle = useAnimatedStyle(() => ({
    opacity: 1 - collapse.get(),
  }));

  const slide = useSharedValue(0);
  const contentStyle = useAnimatedStyle(() => ({
    opacity: 1 - Math.abs(slide.get()),
    transform: [{ translateX: -slide.get() * 36 }],
  }));

  const goToStep = useCallback(
    (next, after) => {
      if (transitioning.current || next === step) return;
      transitioning.current = true;
      const direction = next > step ? 1 : -1;
      Keyboard.dismiss();
      slide.set(
        withTiming(direction, {
          duration: 160,
          easing: Easing.in(Easing.quad),
        }),
      );
      setTimeout(() => {
        setStep(next);
        setErrors({});
        setFormError(null);
        scrollRef.current?.scrollTo({ y: 0, animated: false });
        slide.set(-direction);
        slide.set(
          withTiming(0, { duration: 300, easing: Easing.out(Easing.cubic) }),
        );
        transitioning.current = false;
        after?.();
      }, 170);
    },
    [step, slide],
  );

  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.get() }],
  }));

  const fail = (fieldErrors, form = null) => {
    setErrors(fieldErrors);
    setFormError(typeof form === "string" ? { message: form } : form);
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
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!done && step > 1) {
        goToStep(step - 1);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [step, done, goToStep]);

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    if (formError) setFormError(null);
  };

  const fetchWhitelistRole = async (email) => {
    const { data, error } = await supabase
      .from("staff_whitelist")
      .select("role")
      .eq("email", email.trim().toLowerCase())
      .maybeSingle();
    if (error) throw error;
    const role = data?.role || "Client";
    setSelectedRole(role);
    return role;
  };

  const validateStep = (number) => {
    const form = formData;
    const fieldErrors = {};
    const isClient = selectedRole === "Client";
    const isCounselor = selectedRole === "Counselor";

    if (number === 1) {
      const email = form.email.trim();
      if (!email) fieldErrors.email = "Enter your email address.";
      else if (!EMAIL_REGEX.test(email))
        fieldErrors.email = "That doesn't look like a valid email address.";
      if (!form.password) fieldErrors.password = "Create a password.";
      else {
        const check = checkPassword(form.password, { email });
        if (check.message) fieldErrors.password = check.message;
      }
      if (form.password !== form.confirmPassword)
        fieldErrors.confirmPassword = "Passwords do not match.";
    }

    if (number === 2) {
      if (!form.firstName.trim())
        fieldErrors.firstName = "Enter your first name.";
      if (!form.surname.trim()) fieldErrors.surname = "Enter your surname.";
      const phone = validateKenyanPhone(form.phoneNo.trim());
      if (!phone.isValid) fieldErrors.phoneNo = phone.message;
      if (!isClient && form.altPhoneNo.trim()) {
        const alt = validateKenyanPhone(form.altPhoneNo.trim());
        if (!alt.isValid) fieldErrors.altPhoneNo = alt.message;
      }
      if (isCounselor) {
        if (!form.gender) fieldErrors.gender = "Please choose an option.";
        if (!form.yearsOfExperience)
          fieldErrors.yearsOfExperience = "Enter your years of experience.";
        else if (parseInt(form.yearsOfExperience, 10) > 60)
          fieldErrors.yearsOfExperience = "That looks too high, please check.";
        const hasChip = form.specializations.length > 0;
        const hasCustom = form.customSpecializations.some((s) => s.text.trim());
        if (!hasChip && !hasCustom)
          fieldErrors.specializations =
            "Choose or add at least one area of specialization.";
      }
      if (isClient) {
        if (!form.gender) fieldErrors.gender = "Please choose an option.";
        const age = parseInt(form.age, 10);
        if (!form.age) fieldErrors.age = "Enter your age.";
        else if (age < 10 || age > 100) fieldErrors.age = "Enter a valid age.";
        if (!form.county.trim()) fieldErrors.county = "Enter your county.";
      }
    }

    if (number === 3) {
      if (!form.relationshipStatus)
        fieldErrors.relationshipStatus = "Please choose an option.";
      if (!form.religion) fieldErrors.religion = "Please choose an option.";
      else if (form.religion === "Other" && !form.otherReligion.trim())
        fieldErrors.otherReligion = "Please specify your religion.";
      if (isClient) {
        const emergency = validateKenyanPhone(form.emergencyPhone.trim());
        if (!emergency.isValid) fieldErrors.emergencyPhone = emergency.message;
        if (!form.emergencyRelationship.trim())
          fieldErrors.emergencyRelationship =
            "Who is this person to you? (e.g. Parent)";
      } else {
        const age = parseInt(form.age, 10);
        if (!form.age) fieldErrors.age = "Enter your age.";
        else if (age < 18 || age > 100)
          fieldErrors.age = "Enter a valid age (18 or older).";
        if (!form.about.trim())
          fieldErrors.about = "Write a short background about yourself.";
      }
    }

    return fieldErrors;
  };

  const handleFinalSignup = async () => {
    const check = checkPassword(formData.password, {
      email: formData.email,
      firstName: formData.firstName,
      middleName: formData.middleName,
      surname: formData.surname,
    });
    if (!check.valid) {
      goToStep(1, () => {
        setErrors({ password: check.message });
        setFormError({ message: check.message });
      });
      return;
    }

    setLoading(true);
    const cleanEmail = formData.email.trim().toLowerCase();
    const fullName = [formData.firstName, formData.middleName, formData.surname]
      .map((n) => n.trim())
      .filter(Boolean)
      .join(" ");

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: cleanEmail,
        password: formData.password,
        options: { data: { full_name: fullName, role: selectedRole } },
      });
      if (authError) throw authError;
      if (
        authData?.user &&
        Array.isArray(authData.user.identities) &&
        authData.user.identities.length === 0
      ) {
        const dup = new Error("User already registered");
        dup.name = "USER_EXISTS";
        throw dup;
      }
      const userId = authData?.user?.id;
      if (!userId) {
        const err = new Error("No user id returned");
        err.name = "NO_USER_ID";
        throw err;
      }

      const payload = buildProfilePayload(
        selectedRole,
        formData,
        userId,
        cleanEmail,
        fullName,
      );
      const { error: profileError } = await supabase
        .from("profiles")
        .insert([payload]);
      if (profileError) {
        await supabase.auth.signOut().catch(() => {});
        throw profileError;
      }

      sendEmail({
        to: cleanEmail,
        ...welcomeEmail({
          firstName: formData.firstName.trim(),
          role: selectedRole,
        }),
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
      Keyboard.dismiss();
      setDone(true);
    } catch (err) {
      const exists =
        err?.name === "USER_EXISTS" ||
        err?.code === "user_already_exists" ||
        /already registered|already exists/i.test(err?.message || "");
      if (exists) {
        goToStep(1, () => {
          setErrors({ email: "An account with this email already exists." });
          setFormError({
            message:
              "Looks like you already have an account. Try signing in instead.",
            action: "login",
          });
        });
        return;
      }
      const friendly = getFriendlyErrorMessage(err);
      fail(
        {},
        {
          message:
            err?.name === "NO_USER_ID" || friendly === err?.message
              ? `We couldn't finish creating your account. Contact ${SUPPORT_EMAIL} if it continues.`
              : friendly,
          action: /permission|support/i.test(friendly) ? "support" : undefined,
        },
      );
    } finally {
      setLoading(false);
    }
  };

  const handleNext = async () => {
    if (loading || transitioning.current) return;
    const foundErrors = validateStep(step);
    if (Object.keys(foundErrors).length > 0) {
      fail(foundErrors, "Please check the highlighted fields.");
      return;
    }
    if (step === 1) {
      setLoading(true);
      try {
        const { leaked } = await isPasswordLeaked(formData.password);
        if (leaked) {
          fail({
            password:
              "This password has appeared in a known data breach. Please choose a different one.",
          });
          return;
        }
        await fetchWhitelistRole(formData.email);
        goToStep(2);
      } catch {
        fail(
          {},
          "We couldn't verify your email right now. Check your connection and try again.",
        );
      } finally {
        setLoading(false);
      }
    } else if (step === 2) {
      goToStep(3);
    } else {
      await handleFinalSignup();
    }
  };

  const handleBack = () => {
    if (step > 1) goToStep(step - 1);
    else if (router.canGoBack()) router.back();
    else router.replace("/(auth)/landing");
  };

  const goToLogin = () => router.replace("/(auth)/login");
  const isClient = selectedRole === "Client";
  const META = {
    1: {
      title: "Create your account",
      subtitle: "Start with your email and a secure password.",
    },
    2: {
      title: isClient ? "Tell us about you" : "Your details",
      subtitle: isClient
        ? "So your mentor knows who they're helping."
        : "Your professional details for the NextStep team.",
    },
    3: {
      title: "Almost there",
      subtitle: isClient
        ? "A few last details, plus an emergency contact."
        : "Share a little about your background.",
    },
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <LinearGradient
        colors={SIGNUP_PALETTE.gradient}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={{ position: "absolute", inset: 0 }}
      />
      <AuroraBlobs width={width} height={height} />

      <Animated.View style={[styles.header, headerStyle, sideInsets]}>
        <View style={[styles.headerRow, { marginTop: insets.top + 12 }]}>
          {done ? (
            <View style={styles.backSpacer} />
          ) : (
            <Pressable
              onPress={handleBack}
              disabled={loading}
              hitSlop={8}
              style={styles.backButton}
            >
              <Ionicons
                name="arrow-back"
                size={20}
                color={SIGNUP_PALETTE.support}
              />
            </Pressable>
          )}
          <Animated.Text
            entering={FadeInDown.duration(500)}
            style={styles.headerTitle}
          >
            {done ? "All done!" : "Create account"}
          </Animated.Text>
          <View style={styles.stepPill}>
            <Text style={styles.stepPillText}>{done ? "✓" : `${step}/3`}</Text>
          </View>
        </View>
        <Animated.View style={stepperStyle}>
          <StepIndicator
            step={done ? 4 : step}
            onStepPress={(n) => !done && !loading && n < step && goToStep(n)}
          />
        </Animated.View>
      </Animated.View>

      <Animated.View
        entering={SlideInDown.duration(700).springify().damping(20)}
        style={styles.sheet}
      >
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.sheetContent,
            sideInsets,
            { paddingBottom: 28 },
          ]}
        >
          <View style={styles.column}>
            {done ? (
              <SuccessView
                role={selectedRole}
                firstName={formData.firstName.trim()}
                onContinue={goToLogin}
              />
            ) : (
              <Animated.View style={contentStyle}>
                <Text style={[styles.stepTitle, isTablet && { fontSize: 30 }]}>
                  {META[step].title}
                </Text>
                <Text style={styles.stepSubtitle}>{META[step].subtitle}</Text>
                {/* 
                {step > 1 && (
                  <Animated.View
                    entering={FadeInDown.duration(300)}
                    style={styles.rolePill}
                  >
                    <Ionicons
                      name={ROLE_ICON[selectedRole]}
                      size={14}
                      color={ACCENT}
                    />
                    <Text style={styles.rolePillText}>
                      Signing up as {selectedRole}
                    </Text>
                  </Animated.View>
                )}
                  */}
                {formError && (
                  <Animated.View
                    entering={FadeInDown.duration(300)}
                    exiting={FadeOutUp.duration(200)}
                    style={styles.errorBanner}
                  >
                    <Ionicons name="alert-circle" size={20} color="#DC2626" />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.errorText}>{formError.message}</Text>
                      {formError.action === "login" && (
                        <Pressable onPress={goToLogin} hitSlop={8}>
                          <Text style={styles.errorAction}>
                            Sign in instead →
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
                          <Text style={styles.errorAction}>
                            Email support →
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  </Animated.View>
                )}
                <Animated.View key={step} style={[styles.form, shakeStyle]}>
                  <RoleStepRenderer
                    step={step}
                    role={selectedRole}
                    formData={formData}
                    errors={errors}
                    loading={loading}
                    showPassword={showPassword}
                    showConfirm={showConfirm}
                    setShowPassword={setShowPassword}
                    setShowConfirm={setShowConfirm}
                    updateField={updateField}
                    setErrors={setErrors}
                    onGoToLogin={goToLogin}
                  />
                </Animated.View>
              </Animated.View>
            )}
          </View>
        </ScrollView>

        {!done && (
          <View
            style={[
              styles.footer,
              sideInsets,
              { paddingBottom: (keyboardOpen ? 0 : insets.bottom) + 12 },
            ]}
          >
            <View style={styles.footerInner}>
              {step > 1 && (
                <Animated.View
                  entering={FadeIn.duration(200)}
                  exiting={FadeOut.duration(150)}
                  style={styles.footerBack}
                >
                  <ShimmerButton
                    variant="secondary"
                    label="Back"
                    onPress={handleBack}
                    disabled={loading}
                  />
                </Animated.View>
              )}
              <Animated.View
                layout={LinearTransition.duration(250)}
                style={styles.footerNext}
              >
                <ShimmerButton
                  label={step === 3 ? "Create account" : "Continue"}
                  onPress={handleNext}
                  loading={loading}
                />
              </Animated.View>
            </View>
          </View>
        )}
      </Animated.View>
    </KeyboardAvoidingView>
  );
}
