import React, { useState } from 'react';

export interface BarSeriesPoint {
  label: string;
  primary: number;
  secondary?: number;
}

export const GroupedBarChart: React.FC<{
  data: BarSeriesPoint[];
  primaryLabel: string;
  secondaryLabel?: string;
  primaryColor?: string;
  secondaryColor?: string;
  unitPrefix?: string;
  unitSuffix?: string;
  height?: number;
}> = ({
  data,
  primaryLabel,
  secondaryLabel,
  primaryColor = '#15803d',
  secondaryColor = '#34d399',
  unitPrefix = '',
  unitSuffix = '',
  height = 220,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(
    1,
    ...data.map((d) => Math.max(d.primary, d.secondary ?? 0))
  );

  return (
    <div className="w-full select-none">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs" style={{ backgroundColor: primaryColor }} />
            {primaryLabel}
          </span>
          {secondaryLabel && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs" style={{ backgroundColor: secondaryColor }} />
              {secondaryLabel}
            </span>
          )}
        </div>
        {hoveredIdx !== null && data[hoveredIdx] && (
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-800 dark:bg-slate-800 dark:text-slate-200">
            {data[hoveredIdx].label}: {unitPrefix}
            {data[hoveredIdx].primary.toLocaleString('en-IN')}
            {unitSuffix}
            {secondaryLabel && data[hoveredIdx].secondary !== undefined
              ? ` / ${unitPrefix}${data[hoveredIdx].secondary!.toLocaleString('en-IN')}${unitSuffix}`
              : ''}
          </span>
        )}
      </div>

      <div className="flex items-end justify-between gap-2 pt-3" style={{ height }}>
        {data.map((d, idx) => {
          const h1 = Math.max(6, Math.round((d.primary / maxVal) * (height - 46)));
          const h2 =
            d.secondary !== undefined
              ? Math.max(6, Math.round((d.secondary / maxVal) * (height - 46)))
              : 0;
          return (
            <div
              key={d.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="group flex flex-1 flex-col items-center gap-1.5"
            >
              <div className="flex w-full items-end justify-center gap-1" style={{ height: height - 38 }}>
                <div
                  className="w-full max-w-[20px] rounded-t-md transition-all duration-300 group-hover:opacity-90"
                  style={{ height: h1, backgroundColor: primaryColor }}
                  title={`${primaryLabel}: ${unitPrefix}${d.primary}${unitSuffix}`}
                />
                {d.secondary !== undefined && (
                  <div
                    className="w-full max-w-[20px] rounded-t-md transition-all duration-300 group-hover:opacity-90"
                    style={{ height: h2, backgroundColor: secondaryColor }}
                    title={`${secondaryLabel}: ${unitPrefix}${d.secondary}${unitSuffix}`}
                  />
                )}
              </div>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{d.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const SmoothAreaChart: React.FC<{
  data: { label: string; value: number }[];
  color?: string;
  unitPrefix?: string;
  unitSuffix?: string;
  height?: number;
}> = ({ data, color = '#16a34a', unitPrefix = '₹', unitSuffix = '', height = 190 }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 520;
  const h = height;
  const padX = 22;
  const padY = 20;

  const max = Math.max(1, ...data.map((d) => d.value));
  const min = Math.min(...data.map((d) => d.value)) * 0.85;
  const range = Math.max(1, max - min);

  const pts = data.map((d, i) => {
    const x = padX + (i / Math.max(1, data.length - 1)) * (w - padX * 2);
    const y = h - padY - ((d.value - min) / range) * (h - padY * 2);
    return { x, y, ...d };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1].x} ${h - padY} L ${pts[0].x} ${h - padY} Z`;

  return (
    <div className="w-full">
      <div className="mb-1 flex h-5 items-center justify-end text-xs">
        {hoverIdx !== null && pts[hoverIdx] && (
          <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            {pts[hoverIdx].label}: {unitPrefix}
            {pts[hoverIdx].value.toLocaleString('en-IN')}
            {unitSuffix}
          </span>
        )}
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full overflow-visible">
        <defs>
          <linearGradient id="dairyAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((pct) => (
          <line
            key={pct}
            x1={padX}
            y1={padY + pct * (h - padY * 2)}
            x2={w - padX}
            y2={padY + pct * (h - padY * 2)}
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-800"
            strokeDasharray="4 4"
          />
        ))}
        <path d={areaPath} fill="url(#dairyAreaGrad)" />
        <path d={linePath} fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, idx) => (
          <g key={p.label} onMouseEnter={() => setHoverIdx(idx)} onMouseLeave={() => setHoverIdx(null)}>
            <circle cx={p.x} cy={p.y} r={hoverIdx === idx ? 6 : 4} fill={color} className="cursor-pointer transition-all" />
            <circle cx={p.x} cy={p.y} r={14} fill="transparent" className="cursor-pointer" />
            <text
              x={p.x}
              y={h - 2}
              textAnchor="middle"
              className="fill-slate-500 text-[11px] dark:fill-slate-400"
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

export const DonutBreakdown: React.FC<{
  segments: { label: string; value: number; color: string }[];
  centerTitle: string;
  centerValue: string;
}> = ({ segments, centerTitle, centerValue }) => {
  const total = Math.max(
    1,
    segments.reduce((s, seg) => s + seg.value, 0)
  );
  const r = 48;
  const c = 2 * Math.PI * r;
  const computedSegments = segments.reduce<{ label: string; color: string; dashArray: string; dashOffset: number }[]>(
    (acc, seg) => {
      const prevOffset = acc.length === 0 ? 0 : acc[acc.length - 1].dashOffset - (segments[acc.length - 1].value / total) * c;
      const len = (seg.value / total) * c;
      acc.push({
        label: seg.label,
        color: seg.color,
        dashArray: `${len} ${c - len}`,
        dashOffset: prevOffset,
      });
      return acc;
    },
    []
  );

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeWidth="14" className="text-slate-100 dark:text-slate-800" />
          {computedSegments.map((seg) => (
            <circle
              key={seg.label}
              cx="60"
              cy="60"
              r={r}
              fill="none"
              stroke={seg.color}
              strokeWidth="14"
              strokeDasharray={seg.dashArray}
              strokeDashoffset={seg.dashOffset}
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">{centerTitle}</span>
          <span className="text-sm font-bold text-slate-900 dark:text-white">{centerValue}</span>
        </div>
      </div>
      <div className="flex-1 space-y-2 w-full">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: seg.color }} />
              {seg.label}
            </span>
            <span className="font-semibold text-slate-900 dark:text-white">
              {Math.round((seg.value / total) * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
