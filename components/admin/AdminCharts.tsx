'use client';

import React from 'react';
import { DailySeriesPoint } from '@/lib/platform/analytics';

interface LineChartSeries {
  key: keyof Pick<DailySeriesPoint, 'registrations' | 'sessions' | 'activePlayers' | 'playtimeMin'>;
  label: string;
  color: string;
}

interface DailyLineChartProps {
  title: string;
  subtitle?: string;
  data: DailySeriesPoint[];
  series: LineChartSeries[];
  emptyMessage?: string;
}

export const DailyLineChart: React.FC<DailyLineChartProps> = ({
  title,
  subtitle,
  data,
  series,
  emptyMessage = 'No recorded activity in this window yet.',
}) => {
  const width = 620;
  const height = 220;
  const padL = 38;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => series.map((s) => Number(d[s.key]) || 0))
  );
  const hasAnyValue = data.some((d) => series.some((s) => (Number(d[s.key]) || 0) > 0));

  const getX = (index: number) => {
    if (data.length <= 1) return padL + chartW / 2;
    return padL + (index / (data.length - 1)) * chartW;
  };
  const getY = (val: number) => padT + chartH - (val / maxVal) * chartH;

  const yTicks = [0, Math.round(maxVal / 2), maxVal];
  const labelStep = Math.max(1, Math.ceil(data.length / 7));

  return (
    <section className="border border-purple-900/50 bg-[#130c22] p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-xl font-bold tracking-wide text-stone-100">
            {title}
          </h3>
          {subtitle && <p className="text-xs text-stone-400">{subtitle}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {series.map((s) => (
            <span key={s.key} className="inline-flex items-center gap-1.5 text-stone-300">
              <span className="h-2.5 w-2.5 inline-block" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      </div>

      {!hasAnyValue ? (
        <div className="mt-4 flex h-[196px] items-center justify-center border border-dashed border-purple-900/50 bg-[#0d0818] text-xs text-stone-500">
          {emptyMessage}
        </div>
      ) : (
        <div className="mt-4 w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={title}
            className="w-full h-auto min-w-[360px]"
          >
            {/* Horizontal grid lines */}
            {yTicks.map((tick, idx) => {
              const y = getY(tick);
              return (
                <g key={idx}>
                  <line
                    x1={padL}
                    x2={width - padR}
                    y1={y}
                    y2={y}
                    stroke="#2a1d47"
                    strokeDasharray={tick === 0 ? undefined : '3 3'}
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="#94a3b8"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Area fill for primary series */}
            {series.length > 0 && data.length > 1 && (
              <path
                d={`M ${getX(0)} ${getY(0)} ${data
                  .map((d, i) => `L ${getX(i)} ${getY(Number(d[series[0].key]) || 0)}`)
                  .join(' ')} L ${getX(data.length - 1)} ${getY(0)} Z`}
                fill={series[0].color}
                fillOpacity="0.12"
              />
            )}

            {/* Series lines and dots */}
            {series.map((s) => {
              const points = data
                .map((d, i) => `${getX(i)},${getY(Number(d[s.key]) || 0)}`)
                .join(' ');
              return (
                <g key={s.key}>
                  <polyline
                    fill="none"
                    stroke={s.color}
                    strokeWidth="2.2"
                    points={points}
                  />
                  {data.map((d, i) => {
                    const val = Number(d[s.key]) || 0;
                    return (
                      <circle
                        key={`${s.key}-${d.dateKey}`}
                        cx={getX(i)}
                        cy={getY(val)}
                        r="3"
                        fill={s.color}
                      >
                        <title>{`${d.label} · ${s.label}: ${val}`}</title>
                      </circle>
                    );
                  })}
                </g>
              );
            })}

            {/* X-axis labels */}
            {data.map((d, i) => {
              if (i % labelStep !== 0 && i !== data.length - 1) return null;
              return (
                <text
                  key={d.dateKey}
                  x={getX(i)}
                  y={height - 8}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {d.label}
                </text>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
};

interface HorizontalBarItem {
  id: string;
  label: string;
  sublabel?: string;
  value: number;
  valueLabel?: string;
}

interface HorizontalBarChartProps {
  title: string;
  subtitle?: string;
  items: HorizontalBarItem[];
  barColor?: string;
  emptyMessage?: string;
}

export const HorizontalBarChart: React.FC<HorizontalBarChartProps> = ({
  title,
  subtitle,
  items,
  barColor = '#eab308',
  emptyMessage = 'No recorded usage yet.',
}) => {
  const maxVal = Math.max(1, ...items.map((i) => i.value));
  const hasAny = items.some((i) => i.value > 0);

  return (
    <section className="border border-purple-900/50 bg-[#130c22] p-5">
      <div>
        <h3 className="font-display text-xl font-bold tracking-wide text-stone-100">
          {title}
        </h3>
        {subtitle && <p className="text-xs text-stone-400">{subtitle}</p>}
      </div>

      {!hasAny ? (
        <div className="mt-4 flex h-[170px] items-center justify-center border border-dashed border-purple-900/50 bg-[#0d0818] text-xs text-stone-500">
          {emptyMessage}
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((item) => {
            const pct = Math.max(2, Math.round((item.value / maxVal) * 100));
            return (
              <div key={item.id}>
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <div className="truncate font-medium text-stone-200">
                    {item.label}
                    {item.sublabel && (
                      <span className="ml-1.5 text-stone-500">{item.sublabel}</span>
                    )}
                  </div>
                  <span className="font-mono font-bold tabular-nums text-amber-300 shrink-0">
                    {item.valueLabel ?? item.value.toLocaleString()}
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full bg-[#0a0613] border border-purple-950/70">
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: `${item.value > 0 ? pct : 0}%`, backgroundColor: barColor }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
