import { useEffect, useRef, useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import {
  explainAvailability,
  type ExplainInput,
  type ExplainResult,
  type ExplainScenario,
} from "../lib/explain";

interface Props {
  input: ExplainInput | null;
}

const SCENARIOS: { value: ExplainScenario; label: string }[] = [
  { value: "success", label: "Success" },
  { value: "timeout", label: "Timeout" },
  { value: "error", label: "API error" },
  { value: "missing-key", label: "Missing key" },
];

export default function ExplainPanel({ input }: Props) {
  const [scenario, setScenario] = useState<ExplainScenario>("success");
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");
  const [result, setResult] = useState<ExplainResult | null>(null);
  const requestId = useRef(0);

  // Reset whenever the underlying confirmed result changes.
  useEffect(() => {
    setStatus("idle");
    setResult(null);
    requestId.current += 1;
  }, [input]);

  const handleExplain = async () => {
    if (!input) return;
    const id = ++requestId.current;
    setStatus("loading");
    // explainAvailability never throws; it returns a fallback on any failure.
    const res = await explainAvailability(input, scenario);
    if (id !== requestId.current) return;
    setResult(res);
    setStatus("done");
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleExplain}
          disabled={!input || status === "loading"}
          className="inline-flex items-center gap-2 rounded-lg border border-sky-300 bg-sky-50 px-3 py-2 text-sm font-medium text-sky-700 transition-colors hover:bg-sky-100 focus:outline-none focus:ring-2 focus:ring-sky-200 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {status === "loading" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          Explain availability
        </button>

        <label className="flex items-center gap-2 text-xs text-slate-500">
          Mock response
          <select
            value={scenario}
            onChange={(e) => setScenario(e.target.value as ExplainScenario)}
            className="rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-700 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
          >
            {SCENARIOS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {status === "done" && result && (
        <div className="mt-3 rounded-lg bg-slate-50 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Generated explanation
          </p>
          <p className="mt-1 text-sm text-slate-700">{result.explanation}</p>
          <p className="mt-2 text-xs text-slate-400">
            Generated explanation — not a confirmed decision. The confirmed
            status is shown above.
            {result.source === "fallback"
              ? " A model response was unavailable, so a deterministic fallback is shown."
              : ""}
          </p>
        </div>
      )}
    </div>
  );
}
