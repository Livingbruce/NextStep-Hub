import { Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { b } from "../../../styles/(client)/appointments/booking";

export default function TermsModal({ visible, onClose }) {
  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={b.overlay}>
        <View style={b.modal}>
          <Text style={b.modalTitle}>Terms and Conditions</Text>
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={b.modalBody}>
              1. Nature of services: Online or phone counseling and coaching,
              delivered via in-app video/voice or a phone call.{"\n\n"}
              2. Not an emergency service: We do not provide medical or
              psychiatric emergency intervention.{"\n\n"}
              3. Confidentiality: Sessions are confidential except where there
              is a risk of harm or legal compulsion under Kenyan law.{"\n\n"}
              4. Data protection: Your information is handled under the Data
              Protection Act, 2019 (Kenya).{"\n\n"}
              5. Cancellations & rescheduling: Please reschedule in advance
              where possible so your counselor can adjust availability.
            </Text>
          </ScrollView>
          <TouchableOpacity
            style={[b.btn, b.btnMain, { flex: 0, marginTop: 16 }]}
            onPress={onClose}
          >
            <Text style={b.btnMainText}>I understand</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
