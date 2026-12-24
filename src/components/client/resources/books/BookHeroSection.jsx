import { Ionicons } from "@expo/vector-icons";
import { Image, Text, TouchableOpacity, View } from "react-native";
import {
  BOOK_PALETTE,
  bookStyles as styles,
} from "../../../../styles/(client)/resources/books";

export default function BookHeroSection({ book, onPressAuthor }) {
  return (
    <View style={styles.heroRow}>
      <View style={styles.coverStage}>
        <View style={styles.spineBar}>
          <Text style={styles.spineText} numberOfLines={1}>
            {book.title.toUpperCase()}
          </Text>
        </View>
        <View style={styles.coverCard}>
          <Image
            source={book.cover}
            style={styles.coverImage}
            resizeMode="cover"
          />
        </View>
      </View>

      <View style={styles.heroMeta}>
        <View style={styles.typePill}>
          <Ionicons name="book" size={13} color={BOOK_PALETTE.green} />
          <Text style={styles.typePillText}>Book</Text>
        </View>

        <Text style={styles.bookTitle}>{book.title}</Text>
        <Text style={styles.bookSubtitle}>{book.subtitle}</Text>

        <View style={styles.statsRow}>
          <View style={styles.statCol}>
            <View style={styles.statRatingTop}>
              <Ionicons name="star" size={13} color={BOOK_PALETTE.gold} />
              <Text style={styles.statValue}>{book.rating}</Text>
            </View>
            <Text style={styles.statLabel}>{book.reviewsCount}</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statCol}>
            <Ionicons
              name="book-outline"
              size={15}
              color={BOOK_PALETTE.green}
            />
            <Text style={styles.statLabel}>{book.pages}</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statCol}>
            <Ionicons name="bar-chart" size={15} color={BOOK_PALETTE.green} />
            <Text style={styles.statLabel}>{book.topic}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.authorRow}
          activeOpacity={0.75}
          onPress={onPressAuthor}
        >
          <Image source={book.authorAvatar} style={styles.authorAvatar} />
          <Text style={styles.authorText} numberOfLines={1}>
            By {book.author}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={BOOK_PALETTE.ink} />
        </TouchableOpacity>
      </View>
    </View>
  );
}
