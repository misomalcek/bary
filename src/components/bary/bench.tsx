import { Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PROVIDER_LABEL } from "@/lib/bary/catalog";
import { rehearse, runGoal, runQuinn, runShake, stopRun } from "@/lib/bary/run";
import { useBary } from "@/lib/bary/store";
import type { TraceEvent } from "@/lib/bary/types";

const CHIPS = [
  {
    label: "Bakery page",
    goal: "Build a single index.html for a small bakery. Warm paper background, one serif headline, today’s hours, and a short menu. No external images, fonts, or libraries.",
  },
  {
    label: "Habit tracker",
    goal: "Build one index.html habit tracker for three habits. Save checks in localStorage. No libraries. Quiet, high contrast, usable on a phone.",
  },
  {
    label: "Field notes",
    goal: "Build index.html that lists three short field notes. Tapping one expands it. No libraries. Dark, warm, and readable.",
  },
];

export function Bench() {
  const goal = useBary((state) => state.goal);
  const setGoal = useBary((state) => state.setGoal);
  const events = useBary((state) => state.events);
  const running = useBary((state) => state.running);
  const status = useBary((state) => state.status);
  const rounds = useBary((state) => state.settings.maxRounds);
  const patchSettings = useBary((state) => state.patchSettings);
  const clearTrace = useBary((state) => state.clearTrace);

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {events.length === 0 ? <Empty onPick={(text) => setGoal(text)} /> : <ol className="mx-auto flex max-w-3xl flex-col gap-3">{events.map((event) => <Trace key={event.id} event={event} />)}</ol>}
      </div>
      <form
        className="border-t border-line bg-surface px-4 py-3"
        onSubmit={(event) => {
          event.preventDefault();
          void runGoal();
        }}
      >
        <label className="mx-auto block max-w-3xl">
          <span className="sr-only">Goal</span>
          <textarea
            value={goal}
            onChange={(event) => setGoal(event.target.value)}
            rows={3}
            placeholder="What should the harness build?"
            className="w-full resize-none rounded-md border border-line bg-bg px-3 py-3 text-base text-fg outline-none focus:border-copper"
          />
        </label>
        <div className="mx-auto mt-3 flex max-w-3xl flex-wrap items-center gap-2">
          {running ? (
            <Button type="button" variant="line" onClick={stopRun}>
              <Square className="size-4" aria-hidden="true" />
              Stop
            </Button>
          ) : (
            <Button type="submit">
              <Play className="size-4" aria-hidden="true" />
              Run
            </Button>
          )}
          <Button type="button" variant="line" onClick={rehearse} disabled={running}>
            Rehearse
          </Button>
          <Button type="button" variant="ghost" onClick={() => void runQuinn()} disabled={running}>
            Quinn
          </Button>
          <Button type="button" variant="ghost" onClick={() => void runShake()} disabled={running}>
            Shake
          </Button>
          <div className="flex items-center gap-1" role="group" aria-label="Round cap">
            {[4, 6, 8, 12].map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={rounds === value}
                onClick={() => patchSettings({ maxRounds: value })}
                className={`min-h-11 min-w-11 rounded-md text-sm ${rounds === value ? "bg-copper text-copper-ink" : "text-muted hover:bg-surface-2"}`}
              >
                {value}
              </button>
            ))}
          </div>
          <button type="button" onClick={clearTrace} className="min-h-11 px-2 text-sm text-muted hover:text-fg">
            Clear trace
          </button>
          <p className="min-h-6 w-full text-sm text-muted" aria-live="polite">
            {running ? status || "Working" : "Rounds are requests. 6 is the default so a 100-request day still has room."}
          </p>
        </div>
      </form>
    </section>
  );
}

function Empty({ onPick }: { onPick: (goal: string) => void }) {
  return (
    <div className="mx-auto max-w-3xl pt-6">
      <p className="font-display text-3xl leading-tight text-fg">The loop writes files, then stops.</p>
      <p className="mt-3 max-w-xl text-base leading-relaxed text-muted">
        It will not chat its way through a free-tier day. Paste a key, or rehearse to watch the shape of a run with no model attached.
      </p>
      <ol className="mt-6 flex flex-wrap gap-2 text-sm text-muted">
        {["Goal", "Weaver", "Model", "Tools", "Stop"].map((step, index) => (
          <li key={step} className="flex items-center gap-2">
            {index > 0 ? <span className="size-1.5 rounded-full bg-copper" aria-hidden="true" /> : null}
            {step}
          </li>
        ))}
      </ol>
      <div className="mt-6 flex flex-wrap gap-2">
        {CHIPS.map((chip) => (
          <button key={chip.label} type="button" onClick={() => onPick(chip.goal)} className="min-h-11 rounded-md border border-line bg-surface px-3 text-sm text-fg hover:border-copper">
            {chip.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Trace({ event }: { event: TraceEvent }) {
  if (event.kind === "you") return <Item kicker="You" body={event.text} />;
  if (event.kind === "round") {
    return (
      <Item
        kicker={`${event.zone} · ${PROVIDER_LABEL[event.provider]} · ${event.temp}`}
        body={`${event.model}. ${event.reason}`}
      />
    );
  }
  if (event.kind === "tool") return <Item kicker={event.ok ? event.tool : `${event.tool} failed`} body={event.detail} warn={!event.ok} />;
  if (event.kind === "reflex") return <Item kicker="Reflex" body={event.text} />;
  if (event.kind === "halt") return <Item kicker="Stop" body={event.text} warn />;
  if (event.kind === "done") return <Item kicker="Done" body={event.text} />;
  if (event.kind === "note") return <Item kicker="Note" body={event.text} />;
  return (
    <li className="rounded-md border border-line bg-surface p-3">
      <p className="text-sm text-copper">Shake</p>
      <p className="mt-2 text-sm text-muted">{event.leftName}</p>
      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{event.left}</p>
      <p className="mt-3 text-sm text-muted">{event.rightName}</p>
      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{event.right}</p>
      <p className="mt-3 text-sm text-copper">{event.consensus}</p>
    </li>
  );
}

function Item({ kicker, body, warn = false }: { kicker: string; body: string; warn?: boolean }) {
  return (
    <li className="rounded-md border border-line bg-bg px-3 py-3">
      <p className={`text-sm ${warn ? "text-danger" : "text-copper"}`}>{kicker}</p>
      <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-fg">{body}</p>
    </li>
  );
}
