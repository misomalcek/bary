import { useState } from "react";
import { useBary } from "@/lib/bary/store";
import type { GhostKind } from "@/lib/bary/types";

const KINDS: GhostKind[] = ["decision", "failure", "emergence", "preference", "success", "project"];

export function MemoryPanel() {
  const ghost = useBary((state) => state.ghost);
  const addGhost = useBary((state) => state.addGhost);
  const removeGhost = useBary((state) => state.removeGhost);
  const [kind, setKind] = useState<GhostKind>("preference");
  const [content, setContent] = useState("");

  return (
    <section className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
      <div className="mx-auto max-w-3xl">
        <h2 className="font-display text-3xl">Ghost</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
          Decisions, failures, and emergence stay in the prompt. Preferences fade to the latest fifteen. Nothing here is deleted unless you remove a line.
        </p>
        <form
          className="mt-5 flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const text = content.trim();
            if (!text) return;
            addGhost({ id: `g${Date.now().toString(36)}`, at: new Date().toISOString(), kind, content: text.slice(0, 400) });
            setContent("");
          }}
        >
          <div className="flex flex-wrap gap-2">
            {KINDS.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={kind === item}
                onClick={() => setKind(item)}
                className={`min-h-11 rounded-md px-3 text-sm ${kind === item ? "bg-copper text-copper-ink" : "border border-line text-muted"}`}
              >
                {item}
              </button>
            ))}
          </div>
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            rows={3}
            placeholder="Always use a warm paper background."
            aria-label="Memory"
            className="w-full resize-none rounded-md border border-line bg-surface px-3 py-3 text-base text-fg outline-none focus:border-copper"
          />
          <button type="submit" className="min-h-11 self-start rounded-md bg-copper px-4 text-sm font-medium text-copper-ink">
            Remember
          </button>
        </form>
        <ul className="mt-6 flex flex-col gap-2">
          {ghost.length === 0 ? <li className="text-sm text-muted">No memory yet. A goal that says always or never is kept on its own.</li> : null}
          {[...ghost].reverse().map((entry) => (
            <li key={entry.id} className="rounded-md border border-line px-3 py-3">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm text-copper">{entry.kind}</p>
                <button type="button" onClick={() => removeGhost(entry.id)} className="min-h-11 text-sm text-muted">
                  Remove
                </button>
              </div>
              <p className="text-sm leading-relaxed">{entry.content}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
