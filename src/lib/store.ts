import { useCallback, useEffect, useState } from "react";
import type { AreaUnit } from "./engine";

export type Field = {
  cropId: string;
  area: number;
  unit: AreaUnit;
  sowing: string; // yyyy-mm-dd
  district: string;
};

export type SavedCheck = {
  id: string;
  at: number;
  cropId: string;
  conditionId: string;
  symptoms: string[];
  confidence: number;
  area: number;
  unit: AreaUnit;
};

export type State = {
  name: string;
  field: Field | null;
  checks: SavedCheck[];
  done: Record<string, boolean>;
  district: string;
};

const KEY = "fasal.v1";

const initial: State = {
  name: "",
  field: null,
  checks: [],
  done: {},
  district: "Patna",
};

function read(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initial;
    return { ...initial, ...(JSON.parse(raw) as Partial<State>) };
  } catch {
    return initial;
  }
}

export function useStore() {
  const [state, setState] = useState<State>(read);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage full or private mode — the app still works for this session */
    }
  }, [state]);

  const update = useCallback((patch: Partial<State> | ((s: State) => Partial<State>)) => {
    setState((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));
  }, []);

  const toggleDone = useCallback((id: string) => {
    setState((s) => ({ ...s, done: { ...s.done, [id]: !s.done[id] } }));
  }, []);

  return { state, update, toggleDone };
}
