import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { supabase } from "../../libs/supabase";

export default function useProgramSync(userId, onChange) {
  const cb = useRef(onChange);
  const appStateRef = useRef(AppState.currentState);

  // Keep the latest callback available to external event handlers.
  useEffect(() => {
    cb.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!userId) return;

    let active = true;

    const notifyChange = () => {
      if (active) {
        cb.current?.({ refreshCards: true });
      }
    };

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
        notifyChange,
      )
      .subscribe();

    const sub = AppState.addEventListener("change", (nextState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;

      if (prevState !== "active" && nextState === "active") {
        notifyChange();
      }
    });

    return () => {
      active = false;
      sub.remove();
      supabase.removeChannel(ch);
    };
  }, [userId]);
}
