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
  const [setCounts] = useState(
    () =>
      getCachedAppointmentSliceSync(APPOINTMENT_SCOPES.TABS, userId, {
        upcoming: 0,
        completed: 0,
        canceled: 0,
      }).data,
  );

  useEffect(() => {
    let active = true;

    readCachedAppointmentSliceAsync(APPOINTMENT_SCOPES.TABS, userId, {
      upcoming: 0,
      completed: 0,
      canceled: 0,
    }).then((res) => {
      if (active && res?.data) {
        setCounts(res.data);
      }
    });

    const unsubscribe = subscribeAppointmentScope(
      APPOINTMENT_SCOPES.TABS,
      (payload) => {
        if (!active) return;
        if (!userId || !payload?.userId || payload.userId === userId) {
          if (payload?.data) {
            setCounts(payload.data);
          }
        }
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [userId, setCounts]);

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
              accessibilityState={{ selected: isActive }}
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
