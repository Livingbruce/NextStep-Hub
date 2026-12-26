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
      programId,
      userId,
      slice,
      data: extracted.data,
      error: extracted.error,
      loading: initial.loading && !extracted.data,
      updatedAt: initial.updatedAt,
    };
  });

  const stateMatchesCurrent =
    state.programId === programId &&
    state.userId === userId &&
    state.slice === slice;

  useEffect(() => {
    if (!programId) return;

    let active = true;

    const applySnapshot = (snap) => {
      if (!active) return;

      const extracted = extractSlice(snap, slice);

      setState((prev) => {
        const sameContext =
          prev.programId === programId &&
          prev.userId === userId &&
          prev.slice === slice;

        const sameData = sameContext && prev.data === extracted.data;
        const sameError = sameContext && prev.error === extracted.error;
        const nextLoading = snap.loading && !extracted.data;
        const sameLoading = sameContext && prev.loading === nextLoading;
        const sameUpdated = sameContext && prev.updatedAt === snap.updatedAt;

        if (sameData && sameError && sameLoading && sameUpdated) {
          return prev;
        }

        return {
          programId,
          userId,
          slice,
          data: extracted.data,
          error: extracted.error,
          loading: nextLoading,
          updatedAt: snap.updatedAt,
        };
      });
    };

    const unsub = subscribeRegProgramStore(programId, userId, applySnapshot);

    const initialize = async () => {
      try {
        const hydrated = await hydrateRegSnapshot(programId, userId);

        if (!active) return;

        applySnapshot(hydrated);

        await syncRegProgramFromServer(programId, userId);
      } catch (error) {
        if (active) {
          console.error("Registration program sync failed:", error);
        }
      }
    };

    initialize();

    return () => {
      active = false;
      unsub();
    };
  }, [programId, userId, slice]);

  const refresh = useCallback(async () => {
    if (!programId) return null;

    setState((prev) => ({
      ...prev,
      loading: !prev.data,
      error: null,
    }));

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

  const currentState = stateMatchesCurrent
    ? state
    : (() => {
        const snapshot = getRegSnapshot(programId, userId);
        const extracted = extractSlice(snapshot, slice);

        return {
          data: extracted.data,
          error: extracted.error,
          loading: !!programId && snapshot.loading && !extracted.data,
          updatedAt: snapshot.updatedAt,
        };
      })();

  return {
    data: currentState.data,
    error: currentState.error,
    loading: currentState.loading,
    updatedAt: currentState.updatedAt,
    refresh,
    patchSlice,
  };
}
