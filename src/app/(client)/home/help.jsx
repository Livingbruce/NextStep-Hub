import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { getNavClearance } from "../../../components/client/FloatingNav";

const PALETTE = {
  mainBg: "#F7F8FA",
  cardBg: "#FBF9F6",
  surfaceTint: "#FFFFFF",
  support: "#2D264B",
  mutedText: "#5A5475",
  accent: "#2E7D6B",
  accentSoft: "#E5F2EE",
  border: "#E6E2DA",
  white: "#FFFFFF",
};

const SUPPORT_CONTACTS = {
  phone: "+254 700 000 000",
  email: "support@nextstephub.co.ke",
};

const FAQ_PROMPTS = [
  {
    id: "privacy",
    category: "Privacy",
    question: "Are my counseling and mentorship sessions private?",
    answer:
      "Yes. Your sessions and personal details are kept confidential within NextStep Hub so you can speak openly, subject only to standard safety duties if someone is at risk of serious harm.",
  },
  {
    id: "booking",
    category: "Booking",
    question: "How do I book a session or join a live call?",
    answer:
      "Tap Book Session or go to Appointments to pick a focus area, choose a date and time slot, and confirm. When your session time arrives, use Join Session directly from your upcoming booking or Join Call for active calls.",
  },
  {
    id: "pricing",
    category: "Programs & Fees",
    question: "Are programs and sessions free or paid?",
    answer:
      "Many wellness programs and workshops are free, while specialized sessions or paid programs display their exact fee upfront before you confirm or complete payment.",
  },
  {
    id: "reschedule",
    category: "Scheduling",
    question: "Can I reschedule if my schedule changes?",
    answer:
      "Yes—open your Upcoming Session or Appointments tab to reschedule or manage your booking before your scheduled start time.",
  },
  {
    id: "urgent-help",
    category: "Support",
    question: "What if I need immediate help outside a scheduled session?",
    answer:
      "NextStep Hub bookings are for scheduled counseling, mentorship, and programs rather than emergency dispatch. If you or someone nearby is in immediate danger, please contact local emergency services right away.",
  },
];

const INITIAL_MESSAGES = [
  {
    id: "welcome-1",
    sender: "bot",
    tag: "Help Assistant",
    text: "Hi there! Tap any FAQ above for an instant answer, or write your issue in the box below.",
  },
];

export default function Help() {
  const router = useRouter();
  const scrollRef = useRef(null);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [issueText, setIssueText] = useState("");

  const floatingNavClearance = getNavClearance(width, insets.bottom);

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
  }, []);

  const handleFaqSelect = useCallback(
    (faq) => {
      const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setMessages((prev) => [
        ...prev,
        {
          id: `faq-q-${stamp}`,
          sender: "user",
          text: faq.question,
        },
        {
          id: `faq-a-${stamp}`,
          sender: "bot",
          tag: faq.category,
          text: faq.answer,
        },
      ]);
      scrollToBottom();
    },
    [scrollToBottom],
  );

  // Wire this function to your live bot API/edge function when ready
  const handleSendIssue = useCallback(() => {
    const trimmed = issueText.trim();
    if (!trimmed) return;

    const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setMessages((prev) => [
      ...prev,
      {
        id: `user-${stamp}`,
        sender: "user",
        text: trimmed,
      },
      {
        id: `bot-${stamp}`,
        sender: "bot",
        tag: "Assistant",
        text: `We have noted your issue: "${trimmed}". Live bot responses will be connected here, or you can reach our team directly via phone or email above.`,
      },
    ]);
    setIssueText("");
    scrollToBottom();
  }, [issueText, scrollToBottom]);

  const handleCallPhone = async () => {
    const cleanPhone = SUPPORT_CONTACTS.phone.replace(/[^0-9+]/g, "");
    try {
      await Linking.openURL(`tel:${cleanPhone}`);
    } catch {
      Alert.alert("Phone Support", SUPPORT_CONTACTS.phone);
    }
  };

  const handleSendEmail = async () => {
    const mailUrl = `mailto:${SUPPORT_CONTACTS.email}?subject=${encodeURIComponent(
      "NextStep Hub Support Request",
    )}`;
    try {
      await Linking.openURL(mailUrl);
    } catch {
      Alert.alert("Email Support", SUPPORT_CONTACTS.email);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* Fixed Top Header */}
        <View style={styles.header}>
          <View style={styles.headerInner}>
            <TouchableOpacity
              style={styles.backBtn}
              onPress={() => router.back()}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="arrow-back" size={19} color={PALETTE.support} />
            </TouchableOpacity>
            <View style={styles.headerTitleWrap}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                Help & Support
              </Text>
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                FAQs, direct contacts, and issue assistant
              </Text>
            </View>
          </View>
        </View>

        {/* Scrollable Middle Area (Between Header and TextInput) */}
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.contentInner}>
            {/* Direct Contacts Card */}
            <View style={styles.contactCard}>
              <Text style={styles.cardHeading}>Contact Support</Text>
              <View style={styles.contactRows}>
                <TouchableOpacity
                  style={styles.contactChip}
                  onPress={handleCallPhone}
                  activeOpacity={0.8}
                >
                  <View style={styles.contactIconBox}>
                    <Ionicons
                      name="call-outline"
                      size={16}
                      color={PALETTE.accent}
                    />
                  </View>
                  <View style={styles.contactTextCol}>
                    <Text style={styles.contactLabel}>Phone</Text>
                    <Text style={styles.contactValue} numberOfLines={1}>
                      {SUPPORT_CONTACTS.phone}
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.contactChip}
                  onPress={handleSendEmail}
                  activeOpacity={0.8}
                >
                  <View style={styles.contactIconBox}>
                    <Ionicons
                      name="mail-outline"
                      size={16}
                      color={PALETTE.accent}
                    />
                  </View>
                  <View style={styles.contactTextCol}>
                    <Text style={styles.contactLabel}>Email</Text>
                    <Text style={styles.contactValue} numberOfLines={1}>
                      {SUPPORT_CONTACTS.email}
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>

            {/* Pre-Asked Questions (FAQs) */}
            <View style={styles.faqSection}>
              <Text style={styles.cardHeading}>
                Frequently-Asked Questions (FAQs)
              </Text>
              <View style={styles.faqChipsWrap}>
                {FAQ_PROMPTS.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.faqChip}
                    onPress={() => handleFaqSelect(item)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.faqChipCategory}>{item.category}</Text>
                    <Text style={styles.faqChipQuestion}>{item.question}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Chat Conversation Thread */}
            <View style={styles.chatThread}>
              <Text style={styles.cardHeading}>Conversation</Text>
              {messages.map((msg) => {
                const isUser = msg.sender === "user";
                return (
                  <View
                    key={msg.id}
                    style={[
                      styles.bubble,
                      isUser ? styles.userBubble : styles.botBubble,
                    ]}
                  >
                    {!isUser && msg.tag ? (
                      <Text style={styles.botTag}>{msg.tag}</Text>
                    ) : null}
                    <Text
                      style={[
                        styles.bubbleText,
                        isUser ? styles.userBubbleText : styles.botBubbleText,
                      ]}
                    >
                      {msg.text}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </ScrollView>

        {/* Pinned Composer Permanently Above FloatingNav */}
        <View
          style={[
            styles.composerWrapper,
            { paddingBottom: floatingNavClearance },
          ]}
        >
          <View style={styles.composerInner}>
            <TextInput
              value={issueText}
              onChangeText={setIssueText}
              placeholder="Write your issue here..."
              placeholderTextColor={PALETTE.mutedText}
              style={styles.input}
              multiline
              maxLength={600}
              onSubmitEditing={handleSendIssue}
              returnKeyType="send"
            />
            <TouchableOpacity
              style={[
                styles.sendBtn,
                !issueText.trim() && styles.sendBtnDisabled,
              ]}
              onPress={handleSendIssue}
              disabled={!issueText.trim()}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Send issue"
            >
              <Ionicons name="send" size={17} color={PALETTE.white} />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: PALETTE.mainBg,
  },
  flex: {
    flex: 1,
  },
  header: {
    backgroundColor: PALETTE.mainBg,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: PALETTE.border,
  },
  headerInner: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: PALETTE.surfaceTint,
    borderWidth: 1,
    borderColor: PALETTE.border,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitleWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16.5,
    fontWeight: "800",
    color: PALETTE.support,
  },
  headerSubtitle: {
    fontSize: 12,
    color: PALETTE.mutedText,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 18,
  },
  contentInner: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
    gap: 16,
  },
  contactCard: {
    backgroundColor: PALETTE.cardBg,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 13,
    gap: 10,
  },
  cardHeading: {
    fontSize: 14,
    fontWeight: "700",
    color: PALETTE.support,
  },
  contactRows: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  contactChip: {
    flex: 1,
    minWidth: 150,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    backgroundColor: PALETTE.surfaceTint,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: PALETTE.border,
    padding: 10,
  },
  contactIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: PALETTE.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  contactTextCol: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 10.5,
    fontWeight: "600",
    color: PALETTE.mutedText,
  },
  contactValue: {
    fontSize: 12,
    fontWeight: "700",
    color: PALETTE.support,
  },
  faqSection: {
    gap: 8,
  },
  faqChipsWrap: {
    gap: 8,
  },
  faqChip: {
    backgroundColor: PALETTE.cardBg,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 3,
  },
  faqChipCategory: {
    fontSize: 10,
    fontWeight: "700",
    color: PALETTE.accent,
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  faqChipQuestion: {
    fontSize: 13,
    fontWeight: "600",
    color: PALETTE.support,
    lineHeight: 18,
  },
  chatThread: {
    gap: 10,
  },
  bubble: {
    maxWidth: "88%",
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderWidth: 1,
  },
  botBubble: {
    alignSelf: "flex-start",
    backgroundColor: PALETTE.cardBg,
    borderColor: PALETTE.border,
  },
  userBubble: {
    alignSelf: "flex-end",
    backgroundColor: PALETTE.accent,
    borderColor: PALETTE.accent,
  },
  botTag: {
    fontSize: 10,
    fontWeight: "700",
    color: PALETTE.accent,
    marginBottom: 3,
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  bubbleText: {
    fontSize: 13,
    lineHeight: 18.5,
  },
  botBubbleText: {
    color: PALETTE.support,
  },
  userBubbleText: {
    color: PALETTE.white,
    fontWeight: "500",
  },
  composerWrapper: {
    backgroundColor: PALETTE.mainBg,
    borderTopWidth: 1,
    borderTopColor: PALETTE.border,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  composerInner: {
    width: "100%",
    maxWidth: 680,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 100,
    backgroundColor: PALETTE.surfaceTint,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: PALETTE.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13.5,
    color: PALETTE.support,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: PALETTE.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnDisabled: {
    opacity: 0.45,
  },
});
