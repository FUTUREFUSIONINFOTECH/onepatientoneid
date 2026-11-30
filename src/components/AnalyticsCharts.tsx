import React from 'react';

interface BarSeriesItem {
  label: string;
  value: number;
  secondaryValue?: number;
}

export function MonthlyActivityChart({
  title,
  subtitle,
  data,
}: {
  title: string;
  subtitle: string;
  data: BarSeriesItem[];
}) {
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <div className="flex items-start justify-between gap-4 mb-5">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-teal-700 inline-block" />
            Records
          </span>
        </div>
      </div>

      <div className="h-44 flex items-end gap-2 sm:gap-4 pt-4 border-b border-slate-100 pb-2">
        {data.map((item) => {
          const heightPct = Math.max(8, Math.round((item.value / maxVal) * 100));
          return (
            <div key={item.label} className="flex-1 flex flex-col items-center gap-2 group">
              <span className="text-[11px] font-mono tabular-nums text-slate-500 group-hover:text-teal-800 transition-colors">
                {item.value}
              </span>
              <div className="w-full max-w-[36px] h-28 flex items-end justify-center bg-slate-50 rounded-md overflow-hidden">
                <div
                  className="w-full bg-teal-700 group-hover:bg-emerald-500 transition-colors rounded-t-md"
                  style={{ height: `${heightPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-2 sm:gap-4 pt-2">
        {data.map((item) => (
          <div
            key={item.label}
            className="flex-1 text-center text-[11px] font-medium text-slate-500 truncate"
          >
            {item.label}
          </div>
        ))}
      </div>
    </div>
  );
}

export function HorizontalBreakdownChart({
  title,
  subtitle,
  items,
}: {
  title: string;
  subtitle: string;
  items: { label: string; count: number; total: number }[];
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <div className="mb-4">
        <h3 className="font-display text-sm font-semibold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
      </div>

      <div className="space-y-3.5">
        {items.map((item) => {
          const pct = item.total > 0 ? Math.round((item.count / item.total) * 100) : 0;
          return (
            <div key={item.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700 truncate pr-2">{item.label}</span>
                <span className="font-mono tabular-nums text-slate-600 shrink-0">
                  {item.count} ({pct}%)
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(4, pct)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
