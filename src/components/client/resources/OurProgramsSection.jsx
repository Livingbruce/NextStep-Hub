import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import {
  RESOURCES_PALETTE,
  resourcesStyles as styles,
} from "../../../styles/(client)/programs";
import SectionHeader from "./SectionHeader";

const GRID_GAP = 12;

export default function OurProgramsSection({
  programs = [],
  vertical = false,
  onSelectProgram,
  onViewAll,
}) {
  const [containerWidth, setContainerWidth] = useState(0);

  const gridCardWidth = useMemo(() => {
    if (containerWidth <= 0) return null;
    const columns = containerWidth >= 700 ? 3 : 2;
    return (containerWidth - GRID_GAP * (columns - 1)) / columns;
  }, [containerWidth]);

  const cards = programs.map((item) => (
    <TouchableOpacity
      key={item.id}
      style={[
        styles.programCard,
        vertical && styles.programCardGrid,
        vertical && gridCardWidth
          ? { width: gridCardWidth, flexBasis: gridCardWidth, flexGrow: 0 }
          : null,
      ]}
      activeOpacity={0.9}
      onPress={() => onSelectProgram?.(item)}
    >
      <View style={styles.programImageWrap}>
        <Image
          source={item.image}
          style={styles.programImage}
          resizeMode="cover"
        />
        <View style={styles.programTagPill}>
          <Text style={styles.programTagText}>{item.tag}</Text>
        </View>
      </View>

      <View style={styles.programBody}>
        <View style={{ gap: 3 }}>
          <Text style={styles.programTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.programDesc} numberOfLines={2}>
            {item.description}
          </Text>
        </View>

        <View style={styles.programFooter}>
          <View style={styles.programDurationRow}>
            <Ionicons
              name="time-outline"
              size={13}
              color={RESOURCES_PALETTE.muted}
            />
            <Text style={styles.programDurationText}>{item.duration}</Text>
          </View>
          <View style={styles.programArrowBtn}>
            <Ionicons
              name="arrow-forward"
              size={14}
              color={RESOURCES_PALETTE.green}
            />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  ));

  return (
    <View style={styles.section}>
      <SectionHeader
        icon="school-outline"
        title="Our Programs"
        subtitle="Structured mentorship and growth programs"
        onViewAll={onViewAll}
      />

      {vertical ? (
        <View
          style={styles.programsGrid}
          onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
        >
          {cards}
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.programsRow}
        >
          {cards}
        </ScrollView>
      )}
    </View>
  );
}
