import { useEffect } from "react";
import { Crosshair, Files, KeyRound, ScrollText } from "lucide-react";
import { Mark } from "@/components/bary/mark";
import { Bench } from "@/components/bary/bench";
import { FilesPanel } from "@/components/bary/files-panel";
import { KeysPanel } from "@/components/bary/keys-panel";
import { MemoryPanel } from "@/components/bary/memory-panel";
import { PROVIDER_LABEL, PROVIDER_ORDER, utcDay } from "@/lib/bary/catalog";
import { serverKeyStatus } from "@/lib/bary/complete";
import { isConfigured } from "@/lib/bary/policy";
import { hydrateBary, persistBary, useBary, type Tab } from "@/lib/bary/store";

const TABS: { id: Tab; label: string; icon: typeof Files }[] = [
  { id: "bench", label: "Bench", icon: Crosshair },
  { id: "files", label: "Files", icon: Files },
  { id: "memory", label: "Ghost", icon: ScrollText },
  { id: "keys", label: "Keys", icon: KeyRound },
];

export function BaryApp() {
  useEffect(() => {
    hydrateBary();
    const unsubscribe = useBary.subscribe((state) => persistBary(state));
    // Mark providers the server can supply a key for (its own environment).
    // Booleans only — the key itself never reaches the browser.
    serverKeyStatus()
      .then((status) => {
        (Object.keys(status) as (keyof typeof status)[]).forEach((id) => {
          if (status[id]) useBary.getState().patchProvider(id, { serverEnv: true });
        });
      })
      .catch(() => {
        /* no server relay reachable — browser keys still work */
      });
    return unsubscribe;
  }, []);

  const tab = useBary((state) => state.tab);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-bg text-fg">
      <Header />
      <div className="flex min-h-0 flex-1">
        <nav className="hidden w-20 shrink-0 flex-col gap-1 border-r border-line p-2 lg:flex" aria-label="Sections">
          {TABS.map((item) => (
            <TabButton key={item.id} item={item} current={tab} />
          ))}
        </nav>
        <main className="flex min-w-0 flex-1 flex-col">
          {tab === "bench" ? <Bench /> : null}
          {tab === "files" ? <FilesPanel /> : null}
          {tab === "memory" ? <MemoryPanel /> : null}
          {tab === "keys" ? <KeysPanel /> : null}
        </main>
      </div>
      <nav className="tabbar flex border-t border-line bg-surface lg:hidden" aria-label="Sections">
        {TABS.map((item) => (
          <TabButton key={item.id} item={item} current={tab} wide />
        ))}
      </nav>
    </div>
  );
}

function Header() {
  const providers = useBary((state) => state.providers);
  const ledger = useBary((state) => state.ledger);
  const settings = useBary((state) => state.settings);
  const running = useBary((state) => state.running);
  const armOrReset = useBary((state) => state.armOrReset);
  const armReset = useBary((state) => state.armReset);
  const ready = PROVIDER_ORDER.filter((id) => isConfigured(id, providers[id]));
  const focus = ready.includes("groq") ? "groq" : ready[0];
  let meter = "No key";
  let warn = false;
  if (focus === "local") meter = "Local";
  else if (focus) {
    const usage = ledger.day === utcDay() ? ledger.providers[focus] : { requests: 0, neurons: 0 };
    const cap = focus === "openrouter" && settings.openrouterBoost ? Math.max(providers[focus].rpd, 1000) : providers[focus].rpd;
    if (cap > 0) {
      const left = Math.max(0, cap - usage.requests);
      meter = `${PROVIDER_LABEL[focus]} ${left} left`;
      warn = left < 8;
    } else if (providers[focus].neuronsPerDay > 0) {
      const left = Math.max(0, Math.round(providers[focus].neuronsPerDay - usage.neurons));
      meter = `${left.toLocaleString()} neurons`;
      warn = left < 1000;
    } else meter = PROVIDER_LABEL[focus];
  }

  return (
    <header className="flex items-center gap-3 border-b border-line px-4 py-3">
      <Mark className="size-8 shrink-0 text-fg" />
      <div className="min-w-0">
        <p className="font-display text-2xl leading-none">Bary</p>
        <p className="text-sm text-muted">reflexive builder</p>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <p className={`text-sm ${warn ? "text-danger" : "text-muted"}`}>
          {running ? <span className="bary-live mr-2 inline-block size-2 rounded-full bg-copper" aria-hidden="true" /> : null}
          {meter}
        </p>
        <button type="button" onClick={armOrReset} className="min-h-11 px-2 text-sm text-muted">
          {armReset ? "Confirm clear" : "New"}
        </button>
      </div>
    </header>
  );
}

function TabButton({ item, current, wide = false }: { item: (typeof TABS)[number]; current: Tab; wide?: boolean }) {
  const setTab = useBary((state) => state.setTab);
  const Icon = item.icon;
  const on = current === item.id;
  return (
    <button
      type="button"
      aria-current={on ? "page" : undefined}
      onClick={() => setTab(item.id)}
      className={`${wide ? "flex-1" : ""} flex min-h-11 flex-col items-center justify-center gap-1 rounded-md text-sm ${on ? "text-copper" : "text-muted"}`}
    >
      <Icon className="size-5" aria-hidden="true" />
      {item.label}
    </button>
  );
}
