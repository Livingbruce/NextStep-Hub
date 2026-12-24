import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";
import {
  BOOK_PALETTE,
  bookStyles as styles,
} from "../../../../styles/(client)/resources/books";

export default function BookSummaryCard({
  heading,
  summary,
  summaryExpandedText,
  expanded,
  onToggle,
}) {
  return (
    <View style={styles.card}>
      <View style={styles.summaryHeader}>
        <Ionicons name="ribbon" size={17} color={BOOK_PALETTE.amber} />
        <Text style={styles.summaryTitle}>{heading}</Text>
      </View>

      <Text style={styles.summaryBody}>
        {summary}
        {expanded ? summaryExpandedText : ""}
      </Text>

      <TouchableOpacity
        style={styles.readMoreRow}
        onPress={onToggle}
        activeOpacity={0.75}
      >
        <Text style={styles.readMoreText}>
          {expanded ? "Show Less" : "Read More"}
        </Text>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={15}
          color={BOOK_PALETTE.green}
        />
      </TouchableOpacity>
    </View>
  );
}
