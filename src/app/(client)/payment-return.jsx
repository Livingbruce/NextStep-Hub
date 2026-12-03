import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, Text, View } from "react-native";

export default function PaymentReturnScreen() {
  const router = useRouter();
  const { reference } = useLocalSearchParams();
  const refStr = Array.isArray(reference) ? reference[0] : reference || "";
  const isProgram = String(refStr).startsWith("nsh_program_");

  useEffect(() => {
    console.log("[Payment Return] Reference:", refStr);

    const timer = setTimeout(() => {
      router.replace(isProgram ? "/" : "/appointment");
    }, 500);

    return () => clearTimeout(timer);
  }, [refStr, isProgram, router]);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: "#090D16",
        justifyContent: "center",
        alignItems: "center",
        padding: 24,
      }}
    >
      <ActivityIndicator size="large" color="#936D9A" />

      <Text
        style={{
          color: "#FFFFFF",
          fontSize: 17,
          fontWeight: "600",
          marginTop: 20,
        }}
      >
        Returning to NextStep Hub...
      </Text>

      <Text
        style={{
          color: "#94A3B8",
          fontSize: 13,
          marginTop: 8,
          textAlign: "center",
        }}
      >
        {isProgram
          ? "Please wait while we return you to your home page."
          : "Please wait while we return you to your appointments."}
      </Text>
    </View>
  );
}
