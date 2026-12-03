import { CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import type { CheckResult } from "../types";

interface Props {
  result: CheckResult | null;
}

export default function ResultBanner({ result }: Props) {
  if (!result) return null;

  const isAvailable = result.decision === "available";

  return (
    <div
      className={[
        "animate-[fadeIn_0.25s_ease-out] rounded-xl border p-4",
        isAvailable
          ? "border-emerald-200 bg-emerald-50"
          : "border-red-200 bg-red-50",
      ].join(" ")}
    >
      <div className="flex items-center gap-3">
        {isAvailable ? (
          <CheckCircle2 className="h-7 w-7 shrink-0 text-emerald-600" />
        ) : (
          <XCircle className="h-7 w-7 shrink-0 text-red-600" />
        )}
        <div>
          <p
            className={[
              "text-lg font-bold",
              isAvailable ? "text-emerald-700" : "text-red-700",
            ].join(" ")}
          >
            {isAvailable ? "Available" : "Unavailable"}
          </p>
          {isAvailable ? (
            <p className="text-sm text-emerald-600">
              This room is free for the selected time slot.
            </p>
          ) : (
            <p className="text-sm text-red-600">
              The request could not be accepted.
            </p>
          )}
        </div>
      </div>

      {!isAvailable && result.reasons.length > 0 && (
        <ul className="mt-3 space-y-1.5 pl-4">
          {result.reasons.map((reason, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-red-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
