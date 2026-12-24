import { Ionicons } from "@expo/vector-icons";
import {
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  RESOURCES_PALETTE,
  resourcesStyles as styles,
} from "../../../styles/(client)/programs";

export default function ResourcesHeader({
  query,
  onChangeQuery,
  categories,
  selectedCategory,
  onSelectCategory,
  onBack,
  onOpenNotifications,
  onOpenSettings,
}) {
  const insets = useSafeAreaInsets();
  const topInset = insets.top > 0 ? insets.top : 24;

  return (
    <>
      <View style={styles.headerWrap}>
        <View style={[styles.headerContent, { paddingTop: topInset + 8 }]}>
          <View style={styles.topBar}>
            <View style={styles.topBarLeft}>
              <TouchableOpacity
                style={styles.iconCircleBtn}
                onPress={onBack}
                activeOpacity={0.8}
              >
                <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Resources</Text>
            </View>

            <View style={styles.topBarRight}>
              <TouchableOpacity
                style={styles.iconCircleBtn}
                onPress={onOpenNotifications}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="notifications-outline"
                  size={20}
                  color="#FFFFFF"
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconCircleBtn}
                onPress={onOpenSettings}
                activeOpacity={0.8}
              >
                <Ionicons name="settings-outline" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.searchBox}>
            <Ionicons
              name="search-outline"
              size={19}
              color={RESOURCES_PALETTE.muted}
            />
            <TextInput
              value={query}
              onChangeText={onChangeQuery}
              placeholder="Search programs, events, books, audio..."
              placeholderTextColor={RESOURCES_PALETTE.muted}
              style={styles.searchInput}
              returnKeyType="search"
            />
          </View>
        </View>
      </View>

      <View style={styles.chipsWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {categories.map((category) => {
            const active = selectedCategory === category;
            return (
              <TouchableOpacity
                key={category}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => onSelectCategory(category)}
                activeOpacity={0.82}
              >
                <Text
                  numberOfLines={1}
                  style={[styles.chipText, active && styles.chipTextActive]}
                >
                  {category}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    </>
  );
}
