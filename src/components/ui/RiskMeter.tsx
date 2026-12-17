import React from "react";

interface RiskMeterProps {
  score: number;
  compact?: boolean;
}

export function RiskMeter({ score, compact = false }: RiskMeterProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const barColor =
    clamped < 55
      ? "bg-rose-500"
      : clamped < 80
        ? "bg-amber-500"
        : "bg-emerald-500";
  const textColor =
    clamped < 55
      ? "text-rose-700"
      : clamped < 80
        ? "text-amber-700"
        : "text-emerald-700";

  return (
    <div className={compact ? "space-y-1" : "space-y-1.5"}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">Safety Score</span>
        <span className={`text-sm font-bold tabular-nums ${textColor}`}>
          {clamped}/100
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
