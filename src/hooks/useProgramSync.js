import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { supabase } from "../../libs/supabase";

export default function useProgramSync(userId, onChange) {
  const cb = useRef(onChange);
  cb.current = onChange;

  useEffect(() => {
    if (!userId) return;
    const ch = supabase
      .channel(`enroll-${userId}-${Date.now()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "program_participants",
          filter: `client_id=eq.${userId}`,
        },
        () => cb.current?.(),
      )
      .subscribe();
    const sub = AppState.addEventListener(
      "change",
      (s) => s === "active" && cb.current?.(),
    );
    return () => {
      supabase.removeChannel(ch);
      sub.remove();
    };
  }, [userId]);
}
