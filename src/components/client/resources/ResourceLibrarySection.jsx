import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import {
  RESOURCES_PALETTE,
  resourcesStyles as styles,
} from "../../../styles/(client)/programs";
import SectionHeader from "./SectionHeader";

const GRID_GAP = 12;

export default function ResourceLibrarySection({
  items = [],
  vertical = false,
  onSelectItem,
  onViewAll,
}) {
  const router = useRouter();
  const safeItems = Array.isArray(items) ? items : [];
  const [containerWidth, setContainerWidth] = useState(0);

  const gridCardWidth = useMemo(() => {
    if (containerWidth <= 0) return null;
    const columns = containerWidth >= 700 ? 3 : 2;
    return (containerWidth - GRID_GAP * (columns - 1)) / columns;
  }, [containerWidth]);

  const handlePressItem = (item) => {
    if (item.type === "book") {
      const numericPrice = item.isFree
        ? "0"
        : String(item.priceLabel || "").replace(/[^0-9]/g, "");

      router.push({
        pathname: "/(client)/resources/books/[id]",
        params: {
          id: item.id,
          title: item.title,
          price: numericPrice,
          isFree: String(Boolean(item.isFree)),
        },
      });
      return;
    }

    if (item.type === "video") {
      router.push({
        pathname: "/(client)/resources/video/[id]",
        params: { id: item.id, title: item.title },
      });
      return;
    }

    if (item.type === "audio" || item.type === "podcast") {
      const numericPrice = item.isFree
        ? "0"
        : String(item.priceLabel || "").replace(/[^0-9]/g, "");

      router.push({
        pathname: "/(client)/resources/audio/[id]",
        params: {
          id: item.id,
          title: item.title,
          price: numericPrice,
          isFree: String(Boolean(item.isFree)),
        },
      });
      return;
    }

    onSelectItem?.(item);
  };

  const cards = safeItems.map((item) => (
    <TouchableOpacity
      key={item.id}
      style={[
        styles.libraryCard,
        vertical && styles.libraryCardVertical,
        vertical && gridCardWidth
          ? { width: gridCardWidth, flexBasis: gridCardWidth, flexGrow: 0 }
          : null,
      ]}
      activeOpacity={0.9}
      onPress={() => handlePressItem(item)}
    >
      <View style={styles.libraryThumbWrap}>
        <Image
          source={item.image}
          style={styles.libraryThumb}
          resizeMode="cover"
        />
        <View
          style={[styles.libraryBadge, { backgroundColor: item.badgeColor }]}
        >
          <Text style={styles.libraryBadgeText}>{item.badge}</Text>
        </View>
      </View>

      <View style={styles.libraryBody}>
        <Text style={styles.libraryTitle} numberOfLines={2}>
          {item.title}
        </Text>

        <View style={styles.libraryFooter}>
          <Text style={item.isFree ? styles.libraryFree : styles.libraryPrice}>
            {item.priceLabel}
          </Text>

          {item.isFree ? (
            <View style={styles.libraryPlayCircle}>
              <Ionicons name="play" size={13} color="#FFFFFF" />
            </View>
          ) : (
            <View style={styles.libraryActionCircle}>
              <Ionicons
                name="cart-outline"
                size={14}
                color={RESOURCES_PALETTE.green}
              />
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  ));

  return (
    <View style={styles.section}>
      <SectionHeader
        icon="book-outline"
        title="Resource Library"
        subtitle="Books, videos and other helpful materials"
        onViewAll={onViewAll}
      />

      {vertical ? (
        <View
          style={styles.libraryGrid}
          onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
        >
          {cards}
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.libraryRow}
        >
          {cards}
        </ScrollView>
      )}
    </View>
  );
}
