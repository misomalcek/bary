import { useState } from "react";
import { CAPS, MODEL_HINTS, PROVIDER_LABEL, PROVIDER_ORDER } from "@/lib/bary/catalog";
import { testProvider } from "@/lib/bary/run";
import { useBary } from "@/lib/bary/store";
import type { ProviderId } from "@/lib/bary/types";

const inputClass = "w-full min-h-11 rounded-md border border-line bg-bg px-3 text-base text-fg outline-none focus:border-copper";

const ENV_NAME: Record<ProviderId, string> = {
  groq: "GROQ_API_KEY",
  openrouter: "OPENROUTER_API_KEY",
  cloudflare: "CLOUDFLARE_API_TOKEN",
  local: "",
};

export function KeysPanel() {
  const settings = useBary((state) => state.settings);
  const patchSettings = useBary((state) => state.patchSettings);
  const providers = useBary((state) => state.providers);
  const ledger = useBary((state) => state.ledger);

  return (
    <section className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
      <div className="mx-auto flex max-w-3xl flex-col gap-5">
        <header>
          <h2 className="font-display text-3xl">Keys</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Keys stay in this browser. Cloud calls are relayed so the browser is allowed to reach the provider; the key is forwarded once and not saved on the server. A local model is called directly from this page.
          </p>
        </header>
        <div>
          <p className="text-sm text-muted">Route</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["weaver", ...PROVIDER_ORDER] as const).map((route) => (
              <button
                key={route}
                type="button"
                aria-pressed={settings.route === route}
                onClick={() => patchSettings({ route })}
                className={`min-h-11 rounded-md px-3 text-sm ${settings.route === route ? "bg-copper text-copper-ink" : "border border-line text-muted"}`}
              >
                {route === "weaver" ? "Weaver" : PROVIDER_LABEL[route]}
              </button>
            ))}
          </div>
          <label className="mt-3 flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={settings.preferLocalForCode}
              onChange={(event) => patchSettings({ preferLocalForCode: event.target.checked })}
              className="size-4 accent-copper"
            />
            Prefer a local model for code when one is configured
          </label>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={settings.openrouterBoost}
              onChange={(event) => patchSettings({ openrouterBoost: event.target.checked })}
              className="size-4 accent-copper"
            />
            OpenRouter account has bought $10 of credits (1,000 free requests/day, not 50)
          </label>
        </div>
        {PROVIDER_ORDER.map((id) => (
          <ProviderCard key={id} id={id} used={ledger.day === new Date().toISOString().slice(0, 10) ? ledger.providers[id].requests : 0} model={providers[id].model} />
        ))}
        <p className="text-sm leading-relaxed text-muted">
          Caps checked 17 Dec 2026. Groq’s free plan is {CAPS.groq.rpm} requests/min, {CAPS.groq.rpd}/day, {CAPS.groq.tpm.toLocaleString()} tokens/min and {CAPS.groq.tpd.toLocaleString()} tokens/day on gpt-oss and Qwen. OpenRouter free models are {CAPS.openrouter.rpm}/min and {CAPS.openrouter.rpd}/day. Cloudflare is {CAPS.cloudflare.rpm}/min and {CAPS.cloudflare.neuronsPerDay.toLocaleString()} neurons/day, resetting 00:00 UTC. If your console still shows older numbers, edit the caps. The same governor — zones, ghost weight, one reflex — is the Rust harness that travels with this project.
        </p>
      </div>
    </section>
  );
}

function ProviderCard({ id, used, model }: { id: ProviderId; used: number; model: string }) {
  const patchProvider = useBary((state) => state.patchProvider);
  const setUsed = useBary((state) => state.setUsed);
  const cfg = useBary((state) => state.providers[id]);
  const running = useBary((state) => state.running);
  const [show, setShow] = useState(false);
  const [message, setMessage] = useState("");
  const [openCaps, setOpenCaps] = useState(false);

  return (
    <article className="rounded-md border border-line bg-surface p-4">
      <h3 className="font-display text-2xl">{PROVIDER_LABEL[id]}</h3>
      <p className="mt-1 text-sm leading-relaxed text-muted">{blurb(id)}</p>
      {cfg.serverEnv && !cfg.apiKey.trim() && id !== "local" ? (
        <p className="mt-2 text-sm leading-relaxed text-copper">
          Server key ready — the server holds {ENV_NAME[id]} in its environment. Leave the key field empty to use it; a pasted key overrides it.
        </p>
      ) : null}
      <div className="mt-3 flex flex-col gap-2">
        {id !== "local" ? (
          <label className="text-sm text-muted">
            API key
            <div className="mt-1 flex gap-2">
              <input
                type={show ? "text" : "password"}
                value={cfg.apiKey}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => patchProvider(id, { apiKey: event.target.value })}
                className={inputClass}
              />
              <button type="button" onClick={() => setShow((value) => !value)} className="min-h-11 min-w-16 rounded-md border border-line text-sm">
                {show ? "Hide" : "Show"}
              </button>
            </div>
          </label>
        ) : (
          <label className="text-sm text-muted">
            Optional key
            <input
              type={show ? "text" : "password"}
              value={cfg.apiKey}
              autoComplete="off"
              onChange={(event) => patchProvider(id, { apiKey: event.target.value })}
              className={`${inputClass} mt-1`}
            />
          </label>
        )}
        {id === "cloudflare" ? (
          <label className="text-sm text-muted">
            Account id
            <input value={cfg.accountId} onChange={(event) => patchProvider(id, { accountId: event.target.value.trim() })} className={`${inputClass} mt-1`} spellCheck={false} autoComplete="off" />
          </label>
        ) : null}
        {id === "local" ? (
          <label className="text-sm text-muted">
            Base URL
            <input value={cfg.baseUrl} onChange={(event) => patchProvider(id, { baseUrl: event.target.value })} placeholder="http://192.168.1.20:11434/v1" className={`${inputClass} mt-1`} spellCheck={false} autoComplete="off" />
          </label>
        ) : null}
        <label className="text-sm text-muted">
          Model
          <input value={model} onChange={(event) => patchProvider(id, { model: event.target.value.trim() })} className={`${inputClass} mt-1`} spellCheck={false} list={`models-${id}`} />
          <datalist id={`models-${id}`}>
            {MODEL_HINTS[id].map((hint) => (
              <option key={hint.id} value={hint.id}>
                {hint.note}
              </option>
            ))}
          </datalist>
        </label>
        <div className="flex flex-wrap gap-2">
          {MODEL_HINTS[id].map((hint) => (
            <button
              key={hint.id}
              type="button"
              onClick={() =>
                patchProvider(id, {
                  model: hint.id,
                  ...(hint.neuronInPerM ? { neuronInPerM: hint.neuronInPerM, neuronOutPerM: hint.neuronOutPerM ?? 0 } : {}),
                })
              }
              className="min-h-11 rounded-md border border-line px-3 text-left text-sm text-muted hover:border-copper"
            >
              {hint.id}
            </button>
          ))}
        </div>
        <label className="text-sm text-muted">
          Requests already used today
          <input
            type="number"
            min={0}
            value={used}
            onChange={(event) => setUsed(id, Number(event.target.value))}
            className={`${inputClass} mt-1 max-w-40`}
          />
        </label>
        <button type="button" onClick={() => setOpenCaps((value) => !value)} className="min-h-11 self-start text-sm text-copper">
          {openCaps ? "Hide caps" : "Edit caps"}
        </button>
        {openCaps ? (
          <div className="grid grid-cols-2 gap-2">
            <Cap label="Per minute" value={cfg.rpm} onChange={(rpm) => patchProvider(id, { rpm })} />
            <Cap label="Per day" value={cfg.rpd} onChange={(rpd) => patchProvider(id, { rpd })} />
            <Cap label="Tokens / min" value={cfg.tpm} onChange={(tpm) => patchProvider(id, { tpm })} />
            <Cap label="Tokens / day" value={cfg.tpd} onChange={(tpd) => patchProvider(id, { tpd })} />
            {id === "cloudflare" ? <Cap label="Neurons / day" value={cfg.neuronsPerDay} onChange={(neuronsPerDay) => patchProvider(id, { neuronsPerDay })} /> : null}
          </div>
        ) : null}
        <button
          type="button"
          disabled={running}
          onClick={() => {
            setMessage("Calling… this spends one request.");
            void testProvider(id).then(setMessage);
          }}
          className="min-h-11 self-start rounded-md border border-line px-4 text-sm disabled:opacity-40"
        >
          Test key
        </button>
        {message ? <p className="text-sm leading-relaxed text-fg">{message}</p> : null}
      </div>
    </article>
  );
}

function Cap({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="text-sm text-muted">
      {label}
      <input type="number" min={0} value={value} onChange={(event) => onChange(Math.max(0, Number(event.target.value) || 0))} className={`${inputClass} mt-1`} />
    </label>
  );
}

function blurb(id: ProviderId): string {
  if (id === "groq") return "Fastest free loop. Default model is gpt-oss-20b. A test or a round both count against the daily 100 per model. Qwen caps output at 1,000 tokens/min — Bary clamps its requests and fails over to GPT-OSS if it trips.";
  if (id === "openrouter") return "Use a model id that ends in :free. Fifty requests a day unless you have bought credits.";
  if (id === "cloudflare") return "Workers AI token plus the 32-character account id. gpt-oss-20b spends fewer neurons than 120b.";
  return "OpenAI-compatible URL. From a phone, use the computer’s LAN address — localhost is the phone itself. Ollama needs OLLAMA_ORIGINS to allow this site.";
}
