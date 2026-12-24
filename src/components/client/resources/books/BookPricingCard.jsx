import { Ionicons } from "@expo/vector-icons";
import { Text, TouchableOpacity, View } from "react-native";
import {
  BOOK_PALETTE,
  bookStyles as styles,
} from "../../../../styles/(client)/resources/books";

export default function BookPricingCard({
  isFreeBook,
  price,
  originalPrice,
  discountLabel,
  onPressAction,
}) {
  return (
    <View style={styles.pricingCard}>
      <View style={styles.pricingTopRow}>
        <View style={styles.priceGroup}>
          <Text style={styles.priceCurrent}>
            {isFreeBook ? "Free" : `KES ${Number(price).toLocaleString()}`}
          </Text>

          {!isFreeBook && originalPrice ? (
            <Text style={styles.priceOriginal}>
              KES {Number(originalPrice).toLocaleString()}
            </Text>
          ) : null}

          {!isFreeBook && discountLabel ? (
            <View style={styles.saveBadge}>
              <Text style={styles.saveBadgeText}>{discountLabel}</Text>
            </View>
          ) : null}
        </View>

        <TouchableOpacity
          style={styles.buyBtn}
          onPress={onPressAction}
          activeOpacity={0.88}
        >
          <Ionicons
            name={isFreeBook ? "book-open-outline" : "cart"}
            size={17}
            color={BOOK_PALETTE.white}
          />
          <Text style={styles.buyBtnText}>
            {isFreeBook ? "Read Free" : "Buy Now"}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.accessFootnote}>
        <Ionicons name="gift" size={14} color={BOOK_PALETTE.amber} />
        <Text style={styles.accessFootnoteText}>
          Instant Access • Read Anytime, Anywhere
        </Text>
      </View>
    </View>
  );
}
