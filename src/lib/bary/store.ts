import { create } from "zustand";
import { defaultLedger, defaultProviders, defaultSettings, utcDay } from "@/lib/bary/catalog";
import type { GhostEntry, Ledger, ProviderConfig, ProviderId, Settings, TraceEvent, VFile } from "@/lib/bary/types";

export type Tab = "bench" | "files" | "memory" | "keys";

const KEY = "bary.v1";

type Persisted = {
  goal: string;
  settings: Settings;
  providers: Record<ProviderId, ProviderConfig>;
  ledger: Ledger;
  ghost: GhostEntry[];
  files: VFile[];
  events: TraceEvent[];
  activePath: string | null;
};

export type BaryState = Persisted & {
  tab: Tab;
  running: boolean;
  status: string;
  preview: boolean;
  armReset: boolean;
  setTab: (tab: Tab) => void;
  setGoal: (goal: string) => void;
  patchSettings: (patch: Partial<Settings>) => void;
  patchProvider: (id: ProviderId, patch: Partial<ProviderConfig>) => void;
  setUsed: (id: ProviderId, requests: number) => void;
  setFile: (path: string, content: string) => void;
  addFile: (path: string) => void;
  removeFile: (path: string) => void;
  setActive: (path: string) => void;
  setPreview: (preview: boolean) => void;
  armOrReset: () => void;
  clearTrace: () => void;
  addGhost: (entry: GhostEntry) => void;
  removeGhost: (id: string) => void;
};

function emptyPersisted(): Persisted {
  return {
    goal: "",
    settings: defaultSettings(),
    providers: defaultProviders(),
    ledger: defaultLedger(),
    ghost: [],
    files: [],
    events: [],
    activePath: null,
  };
}

export const useBary = create<BaryState>((set) => ({
  ...emptyPersisted(),
  tab: "bench",
  running: false,
  status: "",
  preview: false,
  armReset: false,
  setTab: (tab) => set({ tab }),
  setGoal: (goal) => set({ goal }),
  patchSettings: (patch) => set((state) => ({ settings: { ...state.settings, ...patch } })),
  patchProvider: (id, patch) =>
    set((state) => ({ providers: { ...state.providers, [id]: { ...state.providers[id], ...patch } } })),
  setUsed: (id, requests) =>
    set((state) => {
      const day = utcDay();
      const ledger = state.ledger.day === day ? state.ledger : defaultLedger(day);
      const safe = Math.max(0, Math.min(100_000, Math.floor(requests) || 0));
      const current = ledger.providers[id];
      const model = state.providers[id].model;
      const models = current.models
        ? { ...current.models, [model]: { ...(current.models[model] ?? { requests: 0, tokens: 0, neurons: 0, stamps: [] }), requests: safe } }
        : current.models;
      return {
        ledger: {
          day,
          providers: {
            ...ledger.providers,
            [id]: { ...current, requests: safe, models },
          },
        },
      };
    }),
  setFile: (path, content) =>
    set((state) => ({ files: state.files.map((file) => (file.path === path ? { path, content } : file)) })),
  addFile: (path) =>
    set((state) => {
      if (state.files.some((file) => file.path === path)) return { activePath: path, tab: "files" };
      return { files: [...state.files, { path, content: "" }], activePath: path, tab: "files" };
    }),
  removeFile: (path) =>
    set((state) => {
      const files = state.files.filter((file) => file.path !== path);
      return { files, activePath: state.activePath === path ? (files[0]?.path ?? null) : state.activePath };
    }),
  setActive: (path) => set({ activePath: path, tab: "files" }),
  setPreview: (preview) => set({ preview }),
  armOrReset: () =>
    set((state) => {
      if (!state.armReset) return { armReset: true };
      return { ...emptyPersisted(), providers: state.providers, settings: state.settings, ghost: state.ghost, ledger: state.ledger, armReset: false, tab: "bench" };
    }),
  clearTrace: () => set({ events: [] }),
  addGhost: (entry) => set((state) => ({ ghost: [...state.ghost, entry].slice(-80) })),
  removeGhost: (id) => set((state) => ({ ghost: state.ghost.filter((entry) => entry.id !== id) })),
}));

export function hydrateBary() {
  if (typeof localStorage === "undefined") return;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Partial<Persisted>;
    const base = emptyPersisted();
    useBary.setState({
      goal: typeof parsed.goal === "string" ? parsed.goal : base.goal,
      settings: { ...base.settings, ...(parsed.settings ?? {}) },
      providers: mergeProviders(base.providers, parsed.providers),
      ledger: parsed.ledger?.day && parsed.ledger.providers ? parsed.ledger : base.ledger,
      ghost: Array.isArray(parsed.ghost) ? parsed.ghost.slice(-80) : [],
      files: Array.isArray(parsed.files) ? parsed.files.slice(0, 40) : [],
      events: Array.isArray(parsed.events) ? parsed.events.slice(-80) : [],
      activePath: typeof parsed.activePath === "string" ? parsed.activePath : null,
    });
  } catch {
    /* keep defaults */
  }
}

function mergeProviders(
  base: Record<ProviderId, ProviderConfig>,
  incoming: Partial<Record<ProviderId, ProviderConfig>> | undefined,
): Record<ProviderId, ProviderConfig> {
  if (!incoming) return base;
  const next = { ...base };
  (Object.keys(base) as ProviderId[]).forEach((id) => {
    if (incoming[id]) next[id] = { ...base[id], ...incoming[id] };
  });
  return next;
}

export function persistBary(state: BaryState) {
  if (typeof localStorage === "undefined") return;
  const data: Persisted = {
    goal: state.goal,
    settings: state.settings,
    providers: state.providers,
    ledger: state.ledger,
    ghost: state.ghost,
    files: state.files,
    events: state.events,
    activePath: state.activePath,
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* quota — the bench still works this session */
  }
}
