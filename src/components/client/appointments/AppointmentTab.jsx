import { useEffect, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";

import {
  APPOINTMENT_SCOPES,
  getCachedAppointmentSliceSync,
  readCachedAppointmentSliceAsync,
  subscribeAppointmentScope,
} from "../../../../libs/appointmentsSync";

import { tabStyles as styles } from "../../../styles/(client)/appointments/Appointments";

import Skeleton from "../home/Skeleton";

export const APPOINTMENT_TABS = [
  { key: "upcoming", label: "Upcoming" },
  { key: "completed", label: "Completed" },
  { key: "canceled", label: "Canceled" },
];

const EMPTY_COUNTS = {
  upcoming: 0,
  completed: 0,
  canceled: 0,
};

export function AppointmentTabsSkeleton() {
  return (
    <View style={styles.container}>
      <View style={styles.tabRow}>
        <Skeleton width="32%" height={36} radius={10} />
        <Skeleton width="32%" height={36} radius={10} />
        <Skeleton width="32%" height={36} radius={10} />
      </View>
    </View>
  );
}

export default function AppointmentTabs({
  userId = null,
  activeTab = "upcoming",
  onChange = () => {},
  loading = false,
}) {
  // Read the cached counts immediately.
  // The first array position is intentionally unused.
  const [, setCounts] = useState(
    () =>
      getCachedAppointmentSliceSync(
        APPOINTMENT_SCOPES.TABS,
        userId,
        EMPTY_COUNTS,
      ).data,
  );

  useEffect(() => {
    let active = true;

    // Load the latest cached appointment counts asynchronously.
    readCachedAppointmentSliceAsync(
      APPOINTMENT_SCOPES.TABS,
      userId,
      EMPTY_COUNTS,
    )
      .then((res) => {
        if (!active || !res?.data) {
          return;
        }

        setCounts(res.data);
      })
      .catch((error) => {
        console.error(
          "[AppointmentTabs] Failed to read cached appointment counts:",
          error,
        );
      });

    // Subscribe to appointment count updates.
    const unsubscribe = subscribeAppointmentScope(
      APPOINTMENT_SCOPES.TABS,
      (payload) => {
        if (!active) {
          return;
        }

        // Ignore updates belonging to another user.
        if (userId && payload?.userId && payload.userId !== userId) {
          return;
        }

        if (payload?.data) {
          setCounts(payload.data);
        }
      },
    );

    return () => {
      active = false;

      if (typeof unsubscribe === "function") {
        unsubscribe();
      }
    };
  }, [userId]);

  if (loading) {
    return <AppointmentTabsSkeleton />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.tabRow} accessibilityRole="tablist">
        {APPOINTMENT_TABS.map((tab) => {
          const isActive = activeTab === tab.key;

          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabBtn, isActive && styles.tabBtnActive]}
              onPress={() => onChange(tab.key)}
              activeOpacity={0.82}
              accessibilityRole="tab"
              accessibilityState={{
                selected: isActive,
              }}
              accessibilityLabel={tab.label}
              testID={`tab-${tab.key}`}
            >
              <Text
                style={[styles.tabText, isActive && styles.tabTextActive]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
