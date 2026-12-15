'use client';

import React, { useMemo, useState } from 'react';
import type { EquityPoint } from '@/types/trade';
import { formatCurrency, formatDateShort } from '@/lib/analytics';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface EquityCurveChartProps {
  points: EquityPoint[];
}

export function EquityCurveChart({ points }: EquityCurveChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const chartData = useMemo(() => {
    const width = 760;
    const height = 270;
    const padLeft = 58;
    const padRight = 24;
    const padTop = 24;
    const padBottom = 34;

    if (points.length === 0) {
      return {
        width,
        height,
        padLeft,
        padRight,
        padTop,
        padBottom,
        coords: [] as Array<EquityPoint & { x: number; y: number }>,
        linePath: '',
        areaPath: '',
        zeroY: height / 2,
        minVal: -100,
        maxVal: 100,
      };
    }

    const values = [0, ...points.map((p) => p.cumulativeEquity)];
    let minVal = Math.min(...values);
    let maxVal = Math.max(...values);
    if (minVal === maxVal) {
      minVal -= 100;
      maxVal += 100;
    } else {
      const margin = (maxVal - minVal) * 0.14;
      minVal -= margin;
      maxVal += margin;
    }

    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const toY = (val: number) =>
      padTop + ((maxVal - val) / (maxVal - minVal)) * plotH;

    const zeroY = toY(0);

    const coords = points.map((p, i) => {
      const x =
        points.length === 1
          ? padLeft + plotW / 2
          : padLeft + (i / (points.length - 1)) * plotW;
      const y = toY(p.cumulativeEquity);
      return { ...p, x, y };
    });

    const startX = padLeft;
    const lineSegments =
      coords.length === 1
        ? `M ${startX} ${zeroY} L ${coords[0].x} ${coords[0].y}`
        : `M ${coords.map((c) => `${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' L ')}`;

    const firstX = coords.length === 1 ? startX : coords[0].x;
    const lastX = coords[coords.length - 1].x;
    const areaPath = `${lineSegments} L ${lastX.toFixed(1)} ${zeroY.toFixed(1)} L ${firstX.toFixed(1)} ${zeroY.toFixed(1)} Z`;

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      coords,
      linePath: lineSegments,
      areaPath,
      zeroY,
      minVal,
      maxVal,
    };
  }, [points]);

  const activePoint =
    activeIndex !== null && chartData.coords[activeIndex]
      ? chartData.coords[activeIndex]
      : chartData.coords[chartData.coords.length - 1] ?? null;

  const latestEquity =
    points.length > 0 ? points[points.length - 1].cumulativeEquity : 0;
  const isPositive = latestEquity >= 0;

  return (
    <div className="rounded-2xl border-2 border-[#111111] bg-white p-4 sm:p-5 shadow-[3px_3px_0px_#111111]">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-[#111111]">
              Kurva Ekuitas (Equity Curve)
            </h2>
            <span
              className={`inline-flex items-center gap-1 rounded-md border-2 border-[#111111] px-2 py-0.5 text-xs font-bold tabular-nums ${
                isPositive ? 'bg-[#D6F829] text-[#111111]' : 'bg-[#F43F5E] text-white'
              }`}
            >
              {isPositive ? (
                <TrendingUp className="w-3.5 h-3.5" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5" />
              )}
              {formatCurrency(latestEquity)}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#525252] mt-0.5">
            Arahkan kursor atau ketuk titik transaksi untuk melihat detail kumulatif.
          </p>
        </div>

        {activePoint && (
          <div className="rounded-xl border-2 border-[#111111] bg-[#111111] text-white px-3 py-2 text-xs shadow-[2px_2px_0px_#D6F829] flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-bold text-[#D6F829] font-mono-data">
              #{activePoint.index} · {activePoint.symbol}
            </span>
            <span className="text-neutral-300">
              {formatDateShort(activePoint.date)}
            </span>
            <span
              className={`font-bold font-mono-data ${
                activePoint.netPnl >= 0 ? 'text-[#BBF7D0]' : 'text-[#FDA4AF]'
              }`}
            >
              Trade: {formatCurrency(activePoint.netPnl)}
            </span>
            <span className="font-extrabold font-mono-data text-[#D6F829]">
              Ekuitas: {formatCurrency(activePoint.cumulativeEquity)}
            </span>
          </div>
        )}
      </div>

      {points.length === 0 ? (
        <div className="h-[220px] rounded-xl border-2 border-dashed border-[#111111]/40 bg-[#FAFAFA] flex flex-col items-center justify-center text-center p-4">
          <p className="text-sm font-bold text-[#111111]">
            Belum ada data kurva ekuitas
          </p>
          <p className="text-xs text-[#525252] mt-1">
            Catat trade pertama Anda atau ubah filter aset untuk melihat grafik pertumbuhan modal.
          </p>
        </div>
      ) : (
        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${chartData.width} ${chartData.height}`}
            className="w-full h-auto max-h-[280px] overflow-visible select-none"
            role="img"
            aria-label="Grafik Kurva Ekuitas Trading"
          >
            <defs>
              <linearGradient id="lvaraLimeArea" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor={isPositive ? '#D6F829' : '#F43F5E'}
                  stopOpacity="0.65"
                />
                <stop
                  offset="100%"
                  stopColor={isPositive ? '#D6F829' : '#F43F5E'}
                  stopOpacity="0.06"
                />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y =
                chartData.padTop +
                t * (chartData.height - chartData.padTop - chartData.padBottom);
              const val =
                chartData.maxVal - t * (chartData.maxVal - chartData.minVal);
              return (
                <g key={t}>
                  <line
                    x1={chartData.padLeft}
                    y1={y}
                    x2={chartData.width - chartData.padRight}
                    y2={y}
                    stroke="#111111"
                    strokeOpacity="0.1"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={chartData.padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-[#525252] text-[11px] font-mono-data"
                  >
                    {val >= 0 ? `$${Math.round(val)}` : `-$${Math.abs(Math.round(val))}`}
                  </text>
                </g>
              );
            })}

            {/* Zero baseline */}
            <line
              x1={chartData.padLeft}
              y1={chartData.zeroY}
              x2={chartData.width - chartData.padRight}
              y2={chartData.zeroY}
              stroke="#111111"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />

            {/* Area fill */}
            <path d={chartData.areaPath} fill="url(#lvaraLimeArea)" />

            {/* Curve path */}
            <path
              d={chartData.linePath}
              fill="none"
              stroke="#111111"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Interactive data points */}
            {chartData.coords.map((pt, idx) => {
              const isSelected = activePoint?.id === pt.id;
              const fill =
                pt.netPnl >= 0 ? '#D6F829' : '#F43F5E';
              return (
                <g
                  key={pt.id}
                  className="cursor-pointer"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseLeave={() => setActiveIndex(null)}
                  onClick={() => setActiveIndex(idx)}
                >
                  {/* Vertical hover guide */}
                  {isSelected && (
                    <line
                      x1={pt.x}
                      y1={chartData.padTop}
                      x2={pt.x}
                      y2={chartData.height - chartData.padBottom}
                      stroke="#111111"
                      strokeWidth="1.5"
                      strokeDasharray="3 3"
                    />
                  )}
                  {/* Invisible larger touch target */}
                  <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 7 : 5}
                    fill={fill}
                    stroke="#111111"
                    strokeWidth="2.2"
                  />
                </g>
              );
            })}

            {/* X-Axis start/end labels */}
            {chartData.coords.length > 0 && (
              <>
                <text
                  x={chartData.coords[0].x}
                  y={chartData.height - 10}
                  textAnchor="start"
                  className="fill-[#525252] text-[11px] font-medium"
                >
                  {formatDateShort(chartData.coords[0].date)}
                </text>
                {chartData.coords.length > 1 && (
                  <text
                    x={chartData.coords[chartData.coords.length - 1].x}
                    y={chartData.height - 10}
                    textAnchor="end"
                    className="fill-[#525252] text-[11px] font-medium"
                  >
                    {formatDateShort(
                      chartData.coords[chartData.coords.length - 1].date
                    )}
                  </text>
                )}
              </>
            )}
          </svg>
        </div>
      )}
    </div>
  );
}
