import { Clock, RefreshCw } from "lucide-react";
import { minutesToLabel } from "../lib/time";

interface Props {
  startLabel: string;
  endLabel: string;
  currentTime: number;
  canCheck: boolean;
  onStartChange: (value: string) => void;
  onEndChange: (value: string) => void;
  onCurrentTimeChange: (value: number) => void;
  onCheck: () => void;
  onReset: () => void;
}

interface TimeFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function TimeField({ label, value, onChange }: TimeFieldProps) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      <input
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-200"
      />
    </label>
  );
}

export default function BookingForm({
  startLabel,
  endLabel,
  currentTime,
  canCheck,
  onStartChange,
  onEndChange,
  onCurrentTimeChange,
  onCheck,
  onReset,
}: Props) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-600">
        <Clock className="h-4 w-4" /> Booking Request
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <TimeField label="Start time" value={startLabel} onChange={onStartChange} />
        <TimeField label="End time" value={endLabel} onChange={onEndChange} />
      </div>

      {/* Current time slider */}
      <div className="mt-4">
        <label className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600">
          <span>Current time</span>
          <span className="font-mono text-sky-700">{minutesToLabel(currentTime)}</span>
        </label>
        <input
          type="range"
          min={0}
          max={1439}
          step={5}
          value={currentTime}
          onChange={(e) => onCurrentTimeChange(Number(e.target.value))}
          className="w-full accent-sky-600"
        />
        <p className="mt-1 text-xs text-slate-400">
          Simulated &ldquo;now&rdquo; — a candidate must start after this.
        </p>
      </div>

      {/* Actions */}
      <div className="mt-5 flex gap-3">
        <button
          type="button"
          onClick={onCheck}
          disabled={!canCheck}
          className="flex-1 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-sky-300 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-sky-600"
        >
          Check Availability
        </button>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4" /> Reset
        </button>
      </div>
    </div>
  );
}
