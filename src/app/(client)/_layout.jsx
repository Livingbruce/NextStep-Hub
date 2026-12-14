import { Stack, usePathname } from "expo-router";
import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import FloatingNav from "../../components/client/FloatingNav";

function normalizePath(path) {
  if (!path) return "/";
  const normalized = path.replace(/\/+$/, "");
  return normalized || "/";
}

function getActiveTab(pathname) {
  const path = normalizePath(pathname);

  // Profile
  if (path === "/profile" || path.startsWith("/profile/")) {
    return "profile";
  }

  // Programs
  if (path === "/programs" || path.startsWith("/programs/")) {
    return "programs";
  }

  // Appointments
  if (
    path === "/appointment" ||
    path.startsWith("/appointment/") ||
    path === "/appointments" ||
    path.startsWith("/appointments/")
  ) {
    return "appointments";
  }

  // Home
  if (path === "/" || path === "/index") {
    return "home";
  }

  return "home";
}

export default function ClientLayout() {
  const pathname = usePathname();

  const activeTab = useMemo(() => getActiveTab(pathname), [pathname]);

  return (
    <View style={styles.container}>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "fade",
          animationDuration: 160,
          contentStyle: {
            backgroundColor: "#F7F8FA",
          },
        }}
      />

      <FloatingNav activeTab={activeTab} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F7F8FA",
  },
});
