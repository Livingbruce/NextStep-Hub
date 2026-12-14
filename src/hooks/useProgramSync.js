import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { supabase } from "../../libs/supabase";

export default function useProgramSync(userId, onChange) {
  const cb = useRef(onChange);
  cb.current = onChange;

  const appStateRef = useRef(AppState.currentState);

  useEffect(() => {
    if (!userId) return;

    const channelName = `enroll-${userId}-${Date.now()}`;
    const ch = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "program_participants",
          filter: `client_id=eq.${userId}`,
        },
        () => cb.current?.({ refreshCards: true }),
      )
      .subscribe();

    const sub = AppState.addEventListener("change", (nextState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;

      if (prevState !== "active" && nextState === "active") {
        cb.current?.({ refreshCards: true });
      }
    });

    return () => {
      sub.remove();
      supabase.removeChannel(ch);
    };
  }, [userId]);
}
