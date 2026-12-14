import { useCallback, useEffect, useState } from "react";
import {
  getRegSnapshot,
  hydrateRegSnapshot,
  patchRegProgramStore,
  subscribeRegProgramStore,
  syncRegProgramFromServer,
} from "../services/regProgramsStore";

function extractSlice(snapshot, slice) {
  if (slice === "moderators") {
    return {
      data: snapshot.moderators || [],
      error: snapshot.errors?.moderators || null,
    };
  }
  if (slice === "participant") {
    return {
      data: snapshot.participant || null,
      error: snapshot.errors?.participant || null,
    };
  }
  return {
    data: snapshot.program || null,
    error: snapshot.errors?.program || null,
  };
}

export default function useRegProgramSlice(
  programId,
  userId,
  slice = "program",
) {
  const [state, setState] = useState(() => {
    const initial = getRegSnapshot(programId, userId);
    const extracted = extractSlice(initial, slice);
    return {
      data: extracted.data,
      error: extracted.error,
      loading: initial.loading && !extracted.data,
      updatedAt: initial.updatedAt,
    };
  });

  useEffect(() => {
    if (!programId) {
      setState((prev) => ({ ...prev, loading: false }));
      return;
    }

    let active = true;

    const applySnapshot = (snap) => {
      if (!active) return;
      const extracted = extractSlice(snap, slice);
      setState((prev) => {
        const sameData = prev.data === extracted.data;
        const sameError = prev.error === extracted.error;
        const nextLoading = snap.loading && !extracted.data;
        const sameLoading = prev.loading === nextLoading;
        const sameUpdated = prev.updatedAt === snap.updatedAt;

        if (sameData && sameError && sameLoading && sameUpdated) {
          return prev;
        }

        return {
          data: extracted.data,
          error: extracted.error,
          loading: nextLoading,
          updatedAt: snap.updatedAt,
        };
      });
    };

    const unsub = subscribeRegProgramStore(programId, userId, applySnapshot);

    (async () => {
      const hydrated = await hydrateRegSnapshot(programId, userId);
      applySnapshot(hydrated);
      await syncRegProgramFromServer(programId, userId);
    })();

    return () => {
      active = false;
      unsub();
    };
  }, [programId, userId, slice]);

  const refresh = useCallback(async () => {
    if (!programId) return null;
    setState((prev) => ({ ...prev, loading: !prev.data, error: null }));
    return syncRegProgramFromServer(programId, userId);
  }, [programId, userId]);

  const patchSlice = useCallback(
    async (value) => {
      if (!programId) return null;
      return patchRegProgramStore(programId, userId, {
        [slice]: value,
        errors: { [slice]: null },
      });
    },
    [programId, userId, slice],
  );

  return {
    data: state.data,
    error: state.error,
    loading: state.loading,
    updatedAt: state.updatedAt,
    refresh,
    patchSlice,
  };
}
