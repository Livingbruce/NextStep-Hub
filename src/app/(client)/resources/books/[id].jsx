import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import { Alert, ScrollView, useWindowDimensions, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { getNavClearance } from "../../../../components/client/FloatingNav";
import BookAboutAccordion from "../../../../components/client/resources/books/BookAboutAccordion";
import BookHeaderBar from "../../../../components/client/resources/books/BookHeaderBar";
import BookHeroSection from "../../../../components/client/resources/books/BookHeroSection";
import BookModeBar from "../../../../components/client/resources/books/BookModeBar";
import BookPricingCard from "../../../../components/client/resources/books/BookPricingCard";
import BookSummaryCard from "../../../../components/client/resources/books/BookSummaryCard";
import { resolveBookFromParams } from "../../../../data/client/resources/books";
import { bookStyles as styles } from "../../../../styles/(client)/resources/books";

export default function BookDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const navClearance = getNavClearance(width, insets.bottom, true);

  const book = useMemo(() => resolveBookFromParams(params), [params]);

  const [bookmarked, setBookmarked] = useState(false);
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const [activeMode, setActiveMode] = useState("read");
  const [aboutExpanded, setAboutExpanded] = useState(false);

  const isFreeBook = book.isFree || !book.price || book.price <= 0;

  const handlePrimaryAction = () => {
    if (isFreeBook) {
      router.push({
        pathname: "/(client)/resources/books/[id]",
        params: { id: book.id, title: book.title },
      });
      return;
    }

    router.push({
      pathname: "/(client)/resources/books/[id]",
      params: {
        id: book.id,
        title: book.title,
        price: String(book.price),
      },
    });
  };

  const handleModePress = (mode) => {
    setActiveMode(mode);
    if (mode === "read") {
      if (isFreeBook) {
        router.push({
          pathname: "/(client)/resources/books/[id]",
          params: { id: book.id, title: book.title },
        });
      } else {
        Alert.alert(
          "Preview / Purchase Required",
          "Purchase this book to unlock the full reader, or tap Buy Now.",
        );
      }
    } else if (mode === "watch") {
      Alert.alert("Watch", `Video companion for "${book.title}".`);
    } else {
      Alert.alert("Listen", `Audio companion for "${book.title}".`);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <StatusBar style="dark" />

      <View style={styles.topWaveWrap}>
        <View style={styles.waveCircleSecondary} />
        <View style={styles.waveCirclePrimary} />
      </View>

      <BookHeaderBar
        bookmarked={bookmarked}
        onBack={() => router.replace("/(client)/programs")}
        onToggleBookmark={() => setBookmarked((prev) => !prev)}
        onShare={() =>
          Alert.alert("Share", `Sharing "${book.title}" by ${book.author}.`)
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: navClearance + 16 },
        ]}
      >
        <BookHeroSection
          book={book}
          onPressAuthor={() => Alert.alert("Author", book.author)}
        />

        <BookSummaryCard
          heading={book.summaryHeading}
          summary={book.summary}
          summaryExpandedText={book.summaryExpanded}
          expanded={summaryExpanded}
          onToggle={() => setSummaryExpanded((prev) => !prev)}
        />

        <BookPricingCard
          isFreeBook={isFreeBook}
          price={book.price}
          originalPrice={book.originalPrice}
          discountLabel={book.discountLabel}
          onPressAction={handlePrimaryAction}
        />

        <BookModeBar activeMode={activeMode} onSelectMode={handleModePress} />

        <BookAboutAccordion
          chaptersInfo={book.chaptersInfo}
          aboutDetails={book.aboutDetails}
          expanded={aboutExpanded}
          onToggle={() => setAboutExpanded((prev) => !prev)}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
