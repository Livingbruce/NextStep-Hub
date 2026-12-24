import { Ionicons } from "@expo/vector-icons";
import { TouchableOpacity, View } from "react-native";
import {
  BOOK_PALETTE,
  bookStyles as styles,
} from "../../../../styles/(client)/resources/books";

export default function BookHeaderBar({
  bookmarked,
  onBack,
  onToggleBookmark,
  onShare,
}) {
  return (
    <View style={styles.headerBar}>
      <TouchableOpacity
        style={styles.circleIconBtn}
        onPress={onBack}
        activeOpacity={0.8}
      >
        <Ionicons name="arrow-back" size={20} color={BOOK_PALETTE.ink} />
      </TouchableOpacity>

      <View style={styles.headerActions}>
        <TouchableOpacity
          style={styles.circleIconBtn}
          onPress={onToggleBookmark}
          activeOpacity={0.8}
        >
          <Ionicons
            name={bookmarked ? "bookmark" : "bookmark-outline"}
            size={19}
            color={bookmarked ? BOOK_PALETTE.green : BOOK_PALETTE.ink}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.circleIconBtn}
          onPress={onShare}
          activeOpacity={0.8}
        >
          <Ionicons
            name="share-social-outline"
            size={19}
            color={BOOK_PALETTE.ink}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}
