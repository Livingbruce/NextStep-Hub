import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";
import {
  BOOK_PALETTE,
  bookStyles as styles,
} from "../../../../styles/(client)/resources/books";

export default function BookAboutAccordion({
  chaptersInfo,
  aboutDetails,
  expanded,
  onToggle,
}) {
  return (
    <View style={styles.card}>
      <TouchableOpacity
        style={styles.accordionHeader}
        onPress={onToggle}
        activeOpacity={0.8}
      >
        <View style={styles.accordionLeft}>
          <View style={styles.infoBadge}>
            <Ionicons name="information" size={15} color={BOOK_PALETTE.white} />
          </View>
          <Text style={styles.accordionTitle}>About This Book</Text>
        </View>
        <Ionicons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={20}
          color={BOOK_PALETTE.ink}
        />
      </TouchableOpacity>

      <View style={styles.accordionSubRow}>
        <Ionicons name="book-outline" size={15} color={BOOK_PALETTE.muted} />
        <Text style={styles.accordionSubText}>{chaptersInfo}</Text>
      </View>

      {expanded ? (
        <Text style={styles.accordionBody}>{aboutDetails}</Text>
      ) : null}
    </View>
  );
}
