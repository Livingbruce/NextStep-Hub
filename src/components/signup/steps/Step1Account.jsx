import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { SIGNUP_PALETTE, styles } from "../../../styles/(auth)/signup";
import FloatingInput from "../../landing/floatingInput";
import PasswordStrength from "../PasswordStrength";
import { Field } from "../primitives";

export default function Step1Account({
  formData,
  errors,
  loading,
  showPassword,
  showConfirm,
  setShowPassword,
  setShowConfirm,
  updateField,
  onGoToLogin,
}) {
  const matches = formData.confirmPassword.length > 0;
  const passwordsMatch =
    matches && formData.password === formData.confirmPassword;

  const eye = (shown, toggle, extra = null) => (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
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
          color={SIGNUP_PALETTE.mutedText}
        />
      </Pressable>
    </View>
  );

  return (
    <>
      <Field error={errors.email}>
        <FloatingInput
          label="Email address"
          icon="mail-outline"
          value={formData.email}
          onChangeText={(v) => updateField("email", v)}
          error={!!errors.email}
          editable={!loading}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
        />
      </Field>

      <Field error={errors.password}>
        <FloatingInput
          label="Password"
          icon="lock-closed-outline"
          value={formData.password}
          onChangeText={(v) => updateField("password", v)}
          error={!!errors.password}
          editable={!loading}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="newPassword"
          right={eye(showPassword, () => setShowPassword((v) => !v))}
        />
      </Field>

      {!!formData.password && (
        <PasswordStrength password={formData.password} email={formData.email} />
      )}

      <Field error={errors.confirmPassword}>
        <FloatingInput
          label="Confirm password"
          icon="shield-checkmark-outline"
          value={formData.confirmPassword}
          onChangeText={(v) => updateField("confirmPassword", v)}
          error={!!errors.confirmPassword}
          editable={!loading}
          secureTextEntry={!showConfirm}
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="newPassword"
          right={eye(
            showConfirm,
            () => setShowConfirm((v) => !v),
            matches && (
              <Animated.View
                entering={FadeIn.duration(150)}
                style={styles.matchIcon}
              >
                <Ionicons
                  name={passwordsMatch ? "checkmark-circle" : "close-circle"}
                  size={20}
                  color={passwordsMatch ? SIGNUP_PALETTE.accent : "#EF4444"}
                />
              </Animated.View>
            ),
          )}
        />
      </Field>

      <View style={styles.linkRow}>
        <Text style={styles.linkText}>Already have an account?</Text>
        <Pressable onPress={onGoToLogin} disabled={loading} hitSlop={8}>
          <Text style={styles.linkAccent}>Sign in</Text>
        </Pressable>
      </View>
    </>
  );
}
