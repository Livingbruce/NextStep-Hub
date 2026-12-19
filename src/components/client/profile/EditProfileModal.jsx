import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { PROFILE_PALETTE } from "../../../styles/(client)/Profile";
import { OptionChips, ProfileField } from "./ProfileField";

const GENDERS = ["Male", "Female", "Prefer not to say"];
const RELATIONSHIPS = [
  "Single",
  "Married",
  "Dating (In a relationship)",
  "Divorced",
  "Separated",
  "Widowed",
  "Prefer not to say",
];

export default function EditProfileModal({
  visible = false,
  draft,
  saving = false,
  onChangeField = () => {},
  onChangeName = () => {},
  onSave = () => {},
  onClose = () => {},
}) {
  if (!draft) return null;

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="slide"
      onRequestClose={() => !saving && onClose()}
    >
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => !saving && onClose()}
        />

        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>Edit Profile</Text>
            <TouchableOpacity
              onPress={() => !saving && onClose()}
              style={styles.closeBtn}
            >
              <Ionicons name="close" size={20} color={PROFILE_PALETTE.ink} />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            <ProfileField
              label="Full name"
              value={draft.fullName}
              editing
              onChangeText={onChangeName}
              placeholder="First Middle Surname"
            />
            <ProfileField
              label="Email address"
              value={draft.email}
              editing={false}
            />
            <ProfileField
              label="Phone number"
              value={draft.phoneNo}
              editing
              onChangeText={onChangeField("phoneNo")}
              keyboardType="phone-pad"
              placeholder="07XX XXX XXX"
            />
            <OptionChips
              label="Gender"
              options={GENDERS}
              value={draft.gender}
              editing
              onChange={onChangeField("gender")}
            />
            <ProfileField
              label="Age"
              value={draft.age}
              editing
              onChangeText={(t) =>
                onChangeField("age")(t.replace(/[^0-9]/g, ""))
              }
              keyboardType="number-pad"
              maxLength={3}
            />
            <ProfileField
              label="County"
              value={draft.county}
              editing
              onChangeText={onChangeField("county")}
              placeholder="e.g. Kisumu"
            />
            <OptionChips
              label="Relationship status"
              options={RELATIONSHIPS}
              value={draft.relationshipStatus}
              editing
              onChange={onChangeField("relationshipStatus")}
            />
            <ProfileField
              label="Religion"
              value={draft.religion}
              editing
              onChangeText={onChangeField("religion")}
            />
            <ProfileField
              label="Emergency contact phone"
              value={draft.emergencyPhone}
              editing
              onChangeText={onChangeField("emergencyPhone")}
              keyboardType="phone-pad"
            />
            <ProfileField
              label="Emergency contact relationship"
              value={draft.emergencyRelationship}
              editing
              onChangeText={onChangeField("emergencyRelationship")}
            />
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.saveBtn, saving && { opacity: 0.65 }]}
              disabled={saving}
              onPress={onSave}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveText}>Save changes</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: "flex-end" },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
  },
  card: {
    maxHeight: "86%",
    backgroundColor: PROFILE_PALETTE.cream,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: PROFILE_PALETTE.border,
    backgroundColor: PROFILE_PALETTE.surface,
  },
  title: { fontSize: 17, fontWeight: "700", color: PROFILE_PALETTE.ink },
  closeBtn: { padding: 4 },
  body: { padding: 18, gap: 14 },
  footer: {
    padding: 16,
    backgroundColor: PROFILE_PALETTE.surface,
    borderTopWidth: 1,
    borderTopColor: PROFILE_PALETTE.border,
  },
  saveBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: PROFILE_PALETTE.teal,
    alignItems: "center",
    justifyContent: "center",
  },
  saveText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
});
