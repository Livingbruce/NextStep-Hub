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
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutRight,
  FadeOutUp,
  LinearTransition,
  SlideInDown,
  interpolate,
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
import FloatingInput from "../../components/landing/floatingInput";
import ShimmerButton from "../../components/landing/Shimmerbutton";
import {
  checkPassword,
  isPasswordLeaked,
} from "../../components/signup/passwordPolicy";
import PasswordStrength from "../../components/signup/PasswordStrength";
import SelectChip from "../../components/signup/SelectChip";
import StepIndicator from "../../components/signup/StepIndicator";
import SuccessView from "../../components/signup/SuccessView";
import { sendEmail } from "../../services/emailServer";
import { welcomeEmail } from "../../services/emailTemplates";
import { ACCENT, styles } from "../../styles/(auth)/signup";

const SUPPORT_EMAIL = "nstephub@gmail.com";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const GENDER_OPTIONS = ["Male", "Female", "Prefer not to say"];

const RELATIONSHIP_OPTIONS = [
  "Single",
  "Married",
  "Dating (In a relationship)",
  "Divorced",
  "Separated",
  "Widowed",
  "Prefer not to say",
];

const RELIGION_OPTIONS = [
  "Christian",
  "Islam",
  "Hinduism",
  "Other",
  "Prefer not to say",
];

const ROLE_ICON = {
  Client: "school-outline",
  Counselor: "people-outline",
  Admin: "shield-checkmark-outline",
};

const COUNSELOR_SPECIALIZATIONS = [
  "Career Guidance",
  "Family",
  "Financial",
  "Academic / School",
  "Drug & Substance",
  "Relationships",
  "Mental Health",
  "Trauma",
  "Campus Transition",
  "Grief & Loss",
  "After Campus Transition",
  "Couples & Premarital",
  "Adolescent & Teen Support",
  "Addiction & Behavioral Recovery",
  "Spirituality & Faith-Based",
  "Parenting & Family Dynamics",
  "Life Coaching & Personal Growth",
  "Workplace Stress & Burnout",
];

const digitsOnly = (v) => v.replace(/[^0-9]/g, "");
const phoneChars = (v) => v.replace(/[^0-9+\s\-()]/g, "");

const validateKenyanPhone = (phone) => {
  if (!phone) {
    return {
      isValid: false,
      message: "Enter your phone number.",
    };
  }

  const clean = phone.replace(/[\s\-()]/g, "");

  if (!/^(?:(?:\+?254)|0)?([71]\d{8})$/.test(clean)) {
    return {
      isValid: false,
      message: "Use a Kenyan number starting with 07, 01 or +254.",
    };
  }

  return { isValid: true };
};

const fieldOrder = (step, role, religion) => {
  if (step === 1) {
    return ["email", "password", "confirmPassword"];
  }

  if (step === 2) {
    const base = ["firstName", "middleName", "surname", "phoneNo"];

    if (role === "Client") {
      return [...base, "age", "county"];
    }

    if (role === "Counselor") {
      return [...base, "altPhoneNo", "yearsOfExperience"];
    }

    return [...base, "altPhoneNo"];
  }

  const list = role === "Client" ? [] : ["age"];

  if (religion === "Other") {
    list.push("otherReligion");
  }

  if (role === "Client") {
    list.push("emergencyPhone", "emergencyRelationship");
  } else {
    list.push("about");
  }

  return list;
};

const initialForm = {
  email: "",
  password: "",
  confirmPassword: "",
  firstName: "",
  middleName: "",
  surname: "",
  phoneNo: "",
  altPhoneNo: "",
  gender: "",
  age: "",
  county: "",
  relationshipStatus: "",
  religion: "",
  otherReligion: "",
  about: "",
  yearsOfExperience: "",
  specializations: [],
  customSpecializations: [{ id: 1, text: "" }],
  emergencyPhone: "",
  emergencyRelationship: "",
};

/* ------------------------- small presentational bits ------------------------- */

function Field({ error, children }) {
  return (
    <View>
      {children}

      {!!error && (
        <Animated.Text
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(150)}
          style={styles.fieldError}
        >
          {error}
        </Animated.Text>
      )}
    </View>
  );
}

function ChipGroup({
  label,
  required,
  options,
  value,
  onChange,
  error,
  disabled,
}) {
  return (
    <View>
      <View style={styles.groupLabelRow}>
        <Text style={styles.groupLabel}>
          {label}
          {required && <Text style={styles.requiredStar}> *</Text>}
        </Text>
      </View>

      <View style={styles.chipsGrid}>
        {options.map((option) => (
          <SelectChip
            key={option}
            label={option}
            selected={value === option}
            onPress={() => onChange(option)}
            disabled={disabled}
          />
        ))}
      </View>

      {!!error && (
        <Animated.Text
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(150)}
          style={styles.fieldError}
        >
          {error}
        </Animated.Text>
      )}
    </View>
  );
}

/* ---------------------------------- screen ---------------------------------- */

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
  const specCounter = useRef(3);

  const isTablet = Math.min(width, height) >= 600;

  const sideInsets = {
    paddingLeft: Math.max(insets.left, 0) + 24,
    paddingRight: Math.max(insets.right, 0) + 24,
  };

  /* ---- header collapse while the keyboard is open ---- */

  const headerFull = insets.top + 136;
  const headerCompact = insets.top + 64;

  const collapse = useSharedValue(0);

  useEffect(() => {
    const showEvt =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";

    const hideEvt =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSubscription = Keyboard.addListener(showEvt, () => {
      setKeyboardOpen(true);
      collapse.set(withTiming(1, { duration: 250 }));
    });

    const hideSubscription = Keyboard.addListener(hideEvt, () => {
      setKeyboardOpen(false);
      collapse.set(withTiming(0, { duration: 250 }));
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [collapse]);

  const headerStyle = useAnimatedStyle(() => ({
    height: interpolate(collapse.get(), [0, 1], [headerFull, headerCompact]),
  }));

  const stepperStyle = useAnimatedStyle(() => ({
    opacity: 1 - collapse.get(),
  }));

  /* ---- step slide transition ---- */

  const slide = useSharedValue(0);

  const contentStyle = useAnimatedStyle(() => ({
    opacity: 1 - Math.abs(slide.get()),
    transform: [{ translateX: -slide.get() * 36 }],
  }));

  const goToStep = useCallback(
    (next, after) => {
      if (transitioning.current || next === step) {
        return;
      }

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

        scrollRef.current?.scrollTo({
          y: 0,
          animated: false,
        });

        slide.set(-direction);

        slide.set(
          withTiming(0, {
            duration: 300,
            easing: Easing.out(Easing.cubic),
          }),
        );

        transitioning.current = false;
        after?.();
      }, 170);
    },
    [step, slide],
  );

  /* ---- shake on error ---- */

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

    scrollRef.current?.scrollTo({
      y: 0,
      animated: true,
    });
  };

  /* ---- Android hardware back moves one step back ---- */

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (!done && step > 1) {
          goToStep(step - 1);
          return true;
        }

        return false;
      },
    );

    return () => subscription.remove();
  }, [step, done, goToStep]);

  /* ---- form helpers ---- */

  const updateField = (field, value) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));

    if (errors[field]) {
      setErrors((previous) => ({
        ...previous,
        [field]: undefined,
      }));
    }

    if (formError) {
      setFormError(null);
    }
  };

  /* ---- role detection via staff whitelist ---- */

  const fetchWhitelistRole = async (email) => {
    const { data, error } = await supabase
      .from("staff_whitelist")
      .select("role")
      .eq("email", email.trim().toLowerCase())
      .maybeSingle();

    if (error) {
      throw error;
    }

    const role = data?.role || "Client";

    setSelectedRole(role);

    return role;
  };

  /* ---- validation ---- */

  const validateStep = (number) => {
    const form = formData;
    const fieldErrors = {};

    const isClient = selectedRole === "Client";
    const isCounselor = selectedRole === "Counselor";
    const isStaff = !isClient;

    if (number === 1) {
      const email = form.email.trim();

      if (!email) {
        fieldErrors.email = "Enter your email address.";
      } else if (!EMAIL_REGEX.test(email)) {
        fieldErrors.email = "That doesn't look like a valid email address.";
      }

      if (!form.password) {
        fieldErrors.password = "Create a password.";
      } else {
        const passwordCheck = checkPassword(form.password, { email });

        if (passwordCheck.message) {
          fieldErrors.password = passwordCheck.message;
        }
      }
    }

    if (number === 2) {
      if (!form.firstName.trim()) {
        fieldErrors.firstName = "Enter your first name.";
      }

      if (!form.surname.trim()) {
        fieldErrors.surname = "Enter your surname.";
      }

      const phone = validateKenyanPhone(form.phoneNo.trim());

      if (!phone.isValid) {
        fieldErrors.phoneNo = phone.message;
      }

      if (isStaff && form.altPhoneNo.trim()) {
        const alternativePhone = validateKenyanPhone(form.altPhoneNo.trim());

        if (!alternativePhone.isValid) {
          fieldErrors.altPhoneNo = alternativePhone.message;
        }
      }

      if (isCounselor) {
        if (!form.gender) {
          fieldErrors.gender = "Please choose an option.";
        }

        if (!form.yearsOfExperience) {
          fieldErrors.yearsOfExperience = "Enter your years of experience.";
        } else if (parseInt(form.yearsOfExperience, 10) > 60) {
          fieldErrors.yearsOfExperience = "That looks too high, please check.";
        }

        const hasChip = form.specializations.length > 0;

        const hasCustom = form.customSpecializations.some((specialization) =>
          specialization.text.trim(),
        );

        if (!hasChip && !hasCustom) {
          fieldErrors.specializations =
            "Choose or add at least one area of specialization.";
        }
      }

      if (isClient) {
        if (!form.gender) {
          fieldErrors.gender = "Please choose an option.";
        }

        const age = parseInt(form.age, 10);

        if (!form.age) {
          fieldErrors.age = "Enter your age.";
        } else if (age < 10 || age > 100) {
          fieldErrors.age = "Enter a valid age.";
        }

        if (!form.county.trim()) {
          fieldErrors.county = "Enter your county.";
        }
      }
    }

    if (number === 3) {
      if (!form.relationshipStatus) {
        fieldErrors.relationshipStatus = "Please choose an option.";
      }

      if (!form.religion) {
        fieldErrors.religion = "Please choose an option.";
      } else if (form.religion === "Other" && !form.otherReligion.trim()) {
        fieldErrors.otherReligion = "Please specify your religion.";
      }

      if (isClient) {
        const emergencyPhone = validateKenyanPhone(form.emergencyPhone.trim());

        if (!emergencyPhone.isValid) {
          fieldErrors.emergencyPhone = emergencyPhone.message;
        }

        if (!form.emergencyRelationship.trim()) {
          fieldErrors.emergencyRelationship =
            "Who is this person to you? (e.g. Parent)";
        }
      } else {
        const age = parseInt(form.age, 10);

        if (!form.age) {
          fieldErrors.age = "Enter your age.";
        } else if (age < 18 || age > 100) {
          fieldErrors.age = "Enter a valid age (18 or older).";
        }

        if (!form.about.trim()) {
          fieldErrors.about = "Write a short background about yourself.";
        }
      }
    }

    return fieldErrors;
  };

  /* ---- build profile payload ---- */

  const buildProfilePayload = (userId, cleanEmail, fullName) => {
    const isClient = selectedRole === "Client";
    const isCounselor = selectedRole === "Counselor";
    const isAdmin = selectedRole === "Admin";

    const religion =
      formData.religion === "Other"
        ? formData.otherReligion.trim()
        : formData.religion;

    const payload = {
      id: userId,
      email: cleanEmail,
      first_name: formData.firstName.trim(),
      middle_name: formData.middleName.trim() || null,
      surname: formData.surname.trim(),
      full_name: fullName,
      role: selectedRole,
      phone_no: formData.phoneNo.trim(),
      alt_phone_no: formData.altPhoneNo.trim() || null,
      relationship_status: formData.relationshipStatus,
      religion,
      approved: isClient,
      suspended: false,
    };

    if (isClient) {
      payload.gender = formData.gender;
      payload.age = formData.age ? parseInt(formData.age, 10) : null;
      payload.county = formData.county.trim();
      payload.emergency_phone = formData.emergencyPhone.trim();
      payload.emergency_relationship = formData.emergencyRelationship.trim();
    }

    if (isCounselor) {
      payload.age = formData.age ? parseInt(formData.age, 10) : null;

      payload.gender = formData.gender;

      payload.years_of_experience = formData.yearsOfExperience
        ? parseInt(formData.yearsOfExperience, 10)
        : null;

      const chipSpecializations = formData.specializations;

      const customSpecializations = formData.customSpecializations
        .map((specialization) => specialization.text.trim())
        .filter(Boolean);

      payload.specializations = [
        ...new Set([...chipSpecializations, ...customSpecializations]),
      ];

      payload.about = formData.about.trim();
    }

    if (isAdmin) {
      payload.age = formData.age ? parseInt(formData.age, 10) : null;

      payload.about = formData.about.trim();
    }

    return payload;
  };

  /* ---- signup error handling ---- */

  const handleSignupError = (error) => {
    console.error("Signup error:", error);

    const exists =
      error?.name === "USER_EXISTS" ||
      error?.code === "user_already_exists" ||
      /already registered|already exists/i.test(error?.message || "");

    if (exists) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
        () => {},
      );

      goToStep(1, () => {
        setErrors({
          email: "An account with this email already exists.",
        });

        setFormError({
          message:
            "Looks like you already have an account. Try signing in instead.",
          action: "login",
        });
      });

      return;
    }

    const friendly = getFriendlyErrorMessage(error);

    const message =
      error?.name === "NO_USER_ID" || friendly === error?.message
        ? `We couldn't finish creating your account. Please try again, or contact ${SUPPORT_EMAIL} if it continues.`
        : friendly;

    fail(
      {},
      {
        message,
        action: /permission|support/i.test(message) ? "support" : undefined,
      },
    );
  };

  /* ---- final signup ---- */

  const handleFinalSignup = async () => {
    const passwordCheck = checkPassword(formData.password, {
      email: formData.email,
      firstName: formData.firstName,
      middleName: formData.middleName,
      surname: formData.surname,
    });

    if (!passwordCheck.valid) {
      goToStep(1, () => {
        setErrors({
          password: passwordCheck.message,
        });

        setFormError({
          message: passwordCheck.message,
        });
      });

      return;
    }

    setLoading(true);

    const cleanEmail = formData.email.trim().toLowerCase();

    const fullName = [formData.firstName, formData.middleName, formData.surname]
      .map((name) => name.trim())
      .filter(Boolean)
      .join(" ");

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: cleanEmail,
        password: formData.password,
        options: {
          data: {
            full_name: fullName,
            role: selectedRole,
          },
        },
      });

      if (authError) {
        throw authError;
      }

      if (
        authData?.user &&
        Array.isArray(authData.user.identities) &&
        authData.user.identities.length === 0
      ) {
        const duplicateError = new Error("User already registered");
        duplicateError.name = "USER_EXISTS";
        throw duplicateError;
      }

      const userId = authData?.user?.id;

      if (!userId) {
        const missingUserError = new Error("No user id returned");
        missingUserError.name = "NO_USER_ID";
        throw missingUserError;
      }

      const { error: profileError } = await supabase
        .from("profiles")
        .insert([buildProfilePayload(userId, cleanEmail, fullName)]);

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
    } catch (error) {
      handleSignupError(error);
    } finally {
      setLoading(false);
    }
  };

  /* ---- continue to next step ---- */

  const handleNext = async () => {
    if (loading || transitioning.current) {
      return;
    }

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
      } catch (error) {
        console.error("Whitelist check error:", error);

        fail(
          {},
          "We couldn't verify your email right now. Check your internet connection and try again.",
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

  /* ---- back navigation ---- */

  const handleBack = () => {
    if (step > 1) {
      goToStep(step - 1);
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(auth)/landing");
    }
  };

  const goToLogin = () => {
    router.replace("/(auth)/login");
  };

  /* ---- step content ---- */

  const isClient = selectedRole === "Client";
  const isCounselor = selectedRole === "Counselor";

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

  /* ---- render current step ---- */

  const renderStep = () => {
    let itemIndex = 0;

    const item = (key, node) => (
      <Animated.View
        key={key}
        entering={FadeInDown.delay(60 + itemIndex++ * 45).duration(350)}
        exiting={FadeOut.duration(150)}
        layout={LinearTransition.duration(250)}
      >
        {node}
      </Animated.View>
    );

    const order = fieldOrder(step, selectedRole, formData.religion);

    const textField = (name, label, icon, options = {}) => {
      const { filter, right, ...props } = options;

      const isLast = order[order.length - 1] === name;

      return item(
        name,
        <Field error={errors[name]}>
          <FloatingInput
            label={label}
            icon={icon}
            value={formData[name]}
            onChangeText={(value) =>
              updateField(name, filter ? filter(value) : value)
            }
            error={!!errors[name]}
            editable={!loading}
            returnKeyType={isLast ? "done" : "next"}
            onSubmitEditing={() => Keyboard.dismiss()}
            right={right}
            {...props}
          />
        </Field>,
      );
    };

    const chips = (key, label, options, field, required = true) =>
      item(
        key,
        <ChipGroup
          label={label}
          required={required}
          options={options}
          value={formData[field]}
          onChange={(value) => updateField(field, value)}
          error={errors[field]}
          disabled={loading}
        />,
      );

    const eye = (shown, toggle, extra = null) => (
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
        }}
      >
        {extra}

        <Pressable
          onPress={toggle}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={shown ? "Hide password" : "Show password"}
          style={styles.eye}
        >
          <Ionicons
            name={shown ? "eye-outline" : "eye-off-outline"}
            size={22}
            color="#64748B"
          />
        </Pressable>
      </View>
    );

    /* ---- Step 1 ---- */

    if (step === 1) {
      const matches = formData.confirmPassword.length > 0;

      const passwordsMatch =
        matches && formData.password === formData.confirmPassword;

      return [
        textField("email", "Email address", "mail-outline", {
          keyboardType: "email-address",
          autoCapitalize: "none",
          autoCorrect: false,
          autoComplete: "email",
          textContentType: "emailAddress",
        }),

        textField("password", "Password", "lock-closed-outline", {
          secureTextEntry: !showPassword,
          autoCapitalize: "none",
          autoCorrect: false,
          textContentType: "newPassword",
          right: eye(showPassword, () => setShowPassword((value) => !value)),
        }),

        formData.password
          ? item(
              "strength",
              <PasswordStrength
                password={formData.password}
                email={formData.email}
              />,
            )
          : null,

        textField(
          "confirmPassword",
          "Confirm password",
          "shield-checkmark-outline",
          {
            secureTextEntry: !showConfirm,
            autoCapitalize: "none",
            autoCorrect: false,
            textContentType: "newPassword",
            right: eye(
              showConfirm,
              () => setShowConfirm((value) => !value),
              matches && (
                <Animated.View
                  entering={FadeIn.duration(150)}
                  style={styles.matchIcon}
                >
                  <Ionicons
                    name={passwordsMatch ? "checkmark-circle" : "close-circle"}
                    size={20}
                    color={passwordsMatch ? "#16A34A" : "#EF4444"}
                  />
                </Animated.View>
              ),
            ),
          },
        ),

        item(
          "login",
          <View style={styles.linkRow}>
            <Text style={styles.linkText}>Already have an account?</Text>

            <Pressable onPress={goToLogin} disabled={loading} hitSlop={8}>
              <Text style={styles.linkAccent}>Sign in</Text>
            </Pressable>
          </View>,
        ),
      ];
    }

    /* ---- Step 2 ---- */

    if (step === 2) {
      const list = [
        textField("firstName", "First name", "person-outline", {
          autoCapitalize: "words",
          textContentType: "givenName",
        }),

        textField("middleName", "Middle name (optional)", "person-outline", {
          autoCapitalize: "words",
        }),

        textField("surname", "Surname", "person-outline", {
          autoCapitalize: "words",
          textContentType: "familyName",
        }),

        textField("phoneNo", "Phone number", "call-outline", {
          keyboardType: "phone-pad",
          filter: phoneChars,
          textContentType: "telephoneNumber",
          maxLength: 16,
        }),
      ];

      if (!isClient) {
        list.push(
          textField(
            "altPhoneNo",
            "Alternative phone (optional)",
            "phone-portrait-outline",
            {
              keyboardType: "phone-pad",
              filter: phoneChars,
              maxLength: 16,
            },
          ),
        );
      }

      if (isClient) {
        list.push(
          chips("gender", "Gender", GENDER_OPTIONS, "gender"),

          textField("age", "Age", "calendar-outline", {
            keyboardType: "number-pad",
            filter: digitsOnly,
            maxLength: 3,
          }),

          textField("county", "County of residence", "location-outline", {
            autoCapitalize: "words",
          }),
        );
      }

      if (isCounselor) {
        const toggleSpec = (specification) => {
          setFormData((previous) => {
            const exists = previous.specializations.includes(specification);

            return {
              ...previous,
              specializations: exists
                ? previous.specializations.filter(
                    (item) => item !== specification,
                  )
                : [...previous.specializations, specification],
            };
          });

          if (errors.specializations) {
            setErrors((previous) => ({
              ...previous,
              specializations: undefined,
            }));
          }
        };

        const addCustomSpec = () => {
          if (formData.customSpecializations.length >= 5) {
            return;
          }

          Haptics.selectionAsync().catch(() => {});

          specCounter.current += 1;

          const id = specCounter.current;

          setFormData((previous) => ({
            ...previous,
            customSpecializations: [
              ...previous.customSpecializations,
              { id, text: "" },
            ],
          }));
        };

        const updateCustomSpec = (id, text) => {
          setFormData((previous) => ({
            ...previous,
            customSpecializations: previous.customSpecializations.map(
              (specialization) =>
                specialization.id === id
                  ? { ...specialization, text }
                  : specialization,
            ),
          }));
        };

        const removeCustomSpec = (id) => {
          Haptics.selectionAsync().catch(() => {});

          setFormData((previous) => ({
            ...previous,
            customSpecializations:
              previous.customSpecializations.length <= 1
                ? [{ id: Date.now(), text: "" }]
                : previous.customSpecializations.filter(
                    (specialization) => specialization.id !== id,
                  ),
          }));
        };

        const hasOtherSelected = formData.specializations.includes("Other");

        list.push(
          chips("gender", "Gender", GENDER_OPTIONS, "gender"),

          textField(
            "yearsOfExperience",
            "Years of experience",
            "briefcase-outline",
            {
              keyboardType: "number-pad",
              filter: digitsOnly,
              maxLength: 2,
            },
          ),

          item(
            "specs",
            <View>
              <View style={styles.groupLabelRow}>
                <Text style={styles.groupLabel}>
                  Areas of specialization
                  <Text style={styles.requiredStar}> *</Text>
                </Text>
              </View>

              <View style={styles.chipsGrid}>
                {COUNSELOR_SPECIALIZATIONS.map((specification) => (
                  <SelectChip
                    key={specification}
                    label={specification}
                    selected={formData.specializations.includes(specification)}
                    onPress={() => toggleSpec(specification)}
                    disabled={loading}
                  />
                ))}

                <SelectChip
                  label="Other"
                  selected={hasOtherSelected}
                  onPress={() => toggleSpec("Other")}
                  disabled={loading}
                />
              </View>

              {hasOtherSelected && (
                <Animated.View
                  entering={FadeInDown.duration(250)}
                  style={{ marginTop: 14 }}
                >
                  <View style={styles.groupLabelRow}>
                    <Text style={[styles.groupLabel, { fontSize: 13 }]}>
                      Add other specializations
                    </Text>

                    <Pressable
                      onPress={addCustomSpec}
                      style={styles.addSpecButton}
                      hitSlop={8}
                    >
                      <Ionicons
                        name="add-circle-outline"
                        size={20}
                        color={ACCENT}
                      />

                      <Text style={styles.addSpecText}>Add field</Text>
                    </Pressable>
                  </View>

                  {formData.customSpecializations.map(
                    (specialization, index) => (
                      <Animated.View
                        key={specialization.id}
                        entering={FadeInDown.duration(250)}
                        exiting={FadeOutRight.duration(200)}
                        layout={LinearTransition.duration(250)}
                        style={styles.specRow}
                      >
                        <View style={{ flex: 1 }}>
                          <FloatingInput
                            label={`Custom Specialization ${index + 1}`}
                            icon="ribbon-outline"
                            value={specialization.text}
                            onChangeText={(value) =>
                              updateCustomSpec(specialization.id, value)
                            }
                            editable={!loading}
                            autoCapitalize="sentences"
                          />
                        </View>

                        {formData.customSpecializations.length > 1 && (
                          <Pressable
                            onPress={() => removeCustomSpec(specialization.id)}
                            style={styles.specRemove}
                            accessibilityRole="button"
                            accessibilityLabel={`Remove custom specialization ${index + 1}`}
                          >
                            <Ionicons
                              name="trash-outline"
                              size={20}
                              color="#DC2626"
                            />
                          </Pressable>
                        )}
                      </Animated.View>
                    ),
                  )}
                </Animated.View>
              )}

              {!!errors.specializations && (
                <Animated.Text
                  entering={FadeIn.duration(200)}
                  style={styles.fieldError}
                >
                  {errors.specializations}
                </Animated.Text>
              )}
            </View>,
          ),
        );
      }

      return list;
    }

    /* ---- Step 3 ---- */

    const list = [];

    if (!isClient) {
      list.push(
        textField("age", "Age", "calendar-outline", {
          keyboardType: "number-pad",
          filter: digitsOnly,
          maxLength: 3,
        }),
      );
    }

    list.push(
      chips(
        "relationshipStatus",
        "Relationship status",
        RELATIONSHIP_OPTIONS,
        "relationshipStatus",
      ),

      chips("religion", "Religion", RELIGION_OPTIONS, "religion"),
    );

    if (formData.religion === "Other") {
      list.push(
        textField(
          "otherReligion",
          "Specify your religion",
          "sparkles-outline",
          {
            autoCapitalize: "words",
          },
        ),
      );
    }

    if (isClient) {
      list.push(
        textField("emergencyPhone", "Emergency contact phone", "call-outline", {
          keyboardType: "phone-pad",
          filter: phoneChars,
          maxLength: 16,
        }),

        textField(
          "emergencyRelationship",
          "Their relationship to you (e.g. Parent)",
          "people-outline",
          {
            autoCapitalize: "words",
          },
        ),

        item(
          "privacy",
          <View style={styles.noteRow}>
            <Ionicons
              name="lock-closed-outline"
              size={16}
              color="#64748B"
              style={{ marginTop: 1 }}
            />

            <Text style={styles.noteText}>
              Your emergency contact is only used if we&apos;re worried about
              your safety. Your details are handled under Kenya&apos;s Data
              Protection Act, 2019.
            </Text>
          </View>,
        ),
      );
    } else {
      list.push(
        textField(
          "about",
          "About you and your professional background",
          "document-text-outline",
          {
            multiline: true,
            autoCapitalize: "sentences",
            numberOfLines: 4,
          },
        ),
      );
    }

    return list;
  };

  const bottomInset = (keyboardOpen ? 0 : insets.bottom) + 12;

  /* ---------------------------------- UI ---------------------------------- */

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.root}>
      <LinearGradient
        colors={["#FF7A45", "#F05A2B", "#E14B1F"]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <AuroraBlobs width={width} height={height} />

      {/* ---- Header ---- */}

      <Animated.View style={[styles.header, headerStyle, sideInsets]}>
        <View style={[styles.headerRow, { marginTop: insets.top + 12 }]}>
          {done ? (
            <View style={styles.backSpacer} />
          ) : (
            <Pressable
              onPress={handleBack}
              disabled={loading}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={styles.backButton}
            >
              <Ionicons name="arrow-back" size={20} color="#0F172A" />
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
            onStepPress={(number) =>
              !done && !loading && number < step && goToStep(number)
            }
          />
        </Animated.View>
      </Animated.View>

      {/* ---- Main sheet ---- */}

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

                {step > 1 && (
                  <Animated.View
                    entering={FadeInDown.duration(300)}
                    style={styles.rolePill}
                  >
                    <Ionicons
                      name={ROLE_ICON[selectedRole]}
                      size={14}
                      color="#9A3412"
                    />

                    <Text style={styles.rolePillText}>
                      Signing up as {selectedRole}
                    </Text>
                  </Animated.View>
                )}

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
                  {renderStep()}
                </Animated.View>
              </Animated.View>
            )}
          </View>
        </ScrollView>

        {/* ---- Sticky footer ---- */}

        {!done && (
          <View
            style={[styles.footer, sideInsets, { paddingBottom: bottomInset }]}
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
