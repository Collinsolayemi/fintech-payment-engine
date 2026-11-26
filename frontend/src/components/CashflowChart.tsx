"use client";

import { useState } from "react";
import { TrendingUp, ArrowUpRight, ArrowDownLeft } from "lucide-react";

const SERIES_DATA: Record<"7D" | "30D" | "90D", { labels: string[]; values: number[]; inflow: number; outflow: number }> = {
  "7D": {
    labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    values: [39200, 41800, 40500, 44100, 46900, 45800, 48290],
    inflow: 22700,
    outflow: 13610,
  },
  "30D": {
    labels: ["W1", "W2", "W3", "W4", "W5", "W6", "Now"],
    values: [28400, 31900, 35200, 34100, 39800, 44500, 48290],
    inflow: 66710,
    outflow: 46820,
  },
  "90D": {
    labels: ["Sep", "Mid-Sep", "Oct", "Mid-Oct", "Nov", "Mid-Nov", "Now"],
    values: [18200, 22400, 26900, 31500, 38200, 42900, 48290],
    inflow: 184500,
    outflow: 154410,
  },
};

export function CashflowChart({ currentBalance = 48290.5, currency = "USD" }: { currentBalance?: number; currency?: string }) {
  const [period, setPeriod] = useState<"7D" | "30D" | "90D">("30D");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const series = SERIES_DATA[period];
  const values = [...series.values.slice(0, -1), Math.max(100, currentBalance)];
  const minVal = Math.min(...values) * 0.9;
  const maxVal = Math.max(...values) * 1.06;
  const width = 560;
  const height = 160;
  const padX = 12;
  const padY = 16;

  const points = values.map((val, i) => {
    const x = padX + (i / (values.length - 1)) * (width - padX * 2);
    const y = height - padY - ((val - minVal) / (maxVal - minVal || 1)) * (height - padY * 2);
    return { x, y, val, label: series.labels[i] };
  });

  const linePath = points
    .map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`))
    .join(" ");

  const areaPath = `${linePath} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`;

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];
  const pctChange = (((values[values.length - 1] - values[0]) / (values[0] || 1)) * 100).toFixed(1);

  return (
    <div className="glass-panel rounded-3xl p-6 flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Liquidity &amp; Cashflow ({currency})
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-mono font-semibold text-emerald-400">
              <TrendingUp className="w-3 h-3" /> +{pctChange}%
            </span>
          </div>
          <div className="mt-1 flex items-baseline gap-3">
            <span className="text-2xl font-extrabold font-mono tabular-nums text-white">
              ${activePoint.val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className="text-xs font-mono text-slate-400">{activePoint.label}</span>
          </div>
        </div>

        {/* Period Switcher */}
        <div className="flex items-center rounded-xl bg-[#04070f] p-1 border border-white/[0.06]">
          {(["7D", "30D", "90D"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1 rounded-lg text-[11px] font-mono font-semibold transition-all ${
                period === p
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* SVG Area Chart */}
      <div className="relative w-full h-40 select-none">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible" preserveAspectRatio="none">
          <defs>
            <linearGradient id="cashflowGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="cashflowStroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="50%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#6366f1" />
            </linearGradient>
          </defs>

          {/* Subtle Horizontal Gridlines */}
          {[0.25, 0.5, 0.75].map((ratio) => (
            <line
              key={ratio}
              x1={padX}
              x2={width - padX}
              y1={height * ratio}
              y2={height * ratio}
              stroke="rgba(255,255,255,0.05)"
              strokeDasharray="4 4"
            />
          ))}

          {/* Area Fill & Stroke */}
          <path d={areaPath} fill="url(#cashflowGrad)" />
          <path
            d={linePath}
            fill="none"
            stroke="url(#cashflowStroke)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Interactive Hover Points */}
          {points.map((pt, idx) => (
            <g key={pt.label}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={hoveredIdx === idx ? 5 : 3}
                fill={hoveredIdx === idx ? "#22d3ee" : "#3b82f6"}
                stroke="#04070f"
                strokeWidth="2"
                className="transition-all duration-150"
              />
              <rect
                x={pt.x - 32}
                y={0}
                width={64}
                height={height}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            </g>
          ))}
        </svg>
      </div>

      {/* Inflow / Outflow Summary */}
      <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 text-emerald-400 font-mono tabular-nums">
          <ArrowDownLeft className="w-3.5 h-3.5" />
          <span className="text-slate-400">Inflows:</span>
          <span className="font-semibold">+${series.inflow.toLocaleString()}</span>
        </div>
        <div className="flex items-center gap-2 text-rose-400 font-mono tabular-nums">
          <ArrowUpRight className="w-3.5 h-3.5" />
          <span className="text-slate-400">Outflows:</span>
          <span className="font-semibold">-${series.outflow.toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
}
