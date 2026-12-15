'use client';

import React, { useMemo } from 'react';
import type { AssetFilter, TradeRecord } from '@/types/trade';
import {
  computeAssetComparison,
  computeEquityCurve,
  computeMetrics,
  computePsychologyBreakdown,
  computeStrategyBreakdown,
  formatCurrency,
} from '@/lib/analytics';
import { EquityCurveChart } from '@/components/EquityCurveChart';
import {
  Award,
  BarChart3,
  Brain,
  Layers,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';

interface AnalyticsDashboardProps {
  trades: TradeRecord[];
  assetFilter: AssetFilter;
  onAssetFilterChange: (filter: AssetFilter) => void;
  onAddTrade: () => void;
}

const ASSET_FILTERS: { id: AssetFilter; label: string; bg: string }[] = [
  { id: 'Semua', label: 'Semua Aset', bg: 'bg-[#D6F829]' },
  { id: 'Saham', label: 'Saham', bg: 'bg-[#BAE6FD]' },
  { id: 'Crypto', label: 'Crypto', bg: 'bg-[#DDD6FE]' },
  { id: 'Forex', label: 'Forex', bg: 'bg-[#BBF7D0]' },
];

export function AnalyticsDashboard({
  trades,
  assetFilter,
  onAssetFilterChange,
  onAddTrade,
}: AnalyticsDashboardProps) {
  const filteredTrades = useMemo(() => {
    if (assetFilter === 'Semua') return trades;
    return trades.filter((t) => t.assetClass === assetFilter);
  }, [trades, assetFilter]);

  const metrics = useMemo(() => computeMetrics(filteredTrades), [filteredTrades]);
  const equityPoints = useMemo(
    () => computeEquityCurve(filteredTrades),
    [filteredTrades]
  );
  const assetComparison = useMemo(() => computeAssetComparison(trades), [trades]);
  const psychologyStats = useMemo(
    () => computePsychologyBreakdown(filteredTrades),
    [filteredTrades]
  );
  const strategyStats = useMemo(
    () => computeStrategyBreakdown(filteredTrades),
    [filteredTrades]
  );

  const maxAbsAssetPnl = Math.max(
    1,
    ...assetComparison.map((a) => Math.abs(a.totalNetPnl))
  );

  return (
    <div className="space-y-6">
      {/* Asset Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter Kelas Aset">
          {ASSET_FILTERS.map((f) => {
            const active = assetFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onAssetFilterChange(f.id)}
                className={`min-h-[40px] px-4 py-2 rounded-xl border-2 border-[#111111] text-xs sm:text-sm font-bold transition-transform duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? `${f.bg} text-[#111111] shadow-[3px_3px_0px_#111111] -translate-y-0.5`
                    : 'bg-white text-[#111111] hover:bg-[#FAFAFA]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
        <div className="text-xs sm:text-sm font-medium text-[#404040] tabular-nums">
          Menampilkan <strong className="font-extrabold text-[#111111]">{filteredTrades.length}</strong> transaksi
          {assetFilter !== 'Semua' ? ` (${assetFilter})` : ' lintas seluruh aset'}
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl border-2 border-[#111111] bg-[#FAFAFA] p-4 shadow-[3px_3px_0px_#111111]">
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#525252]">
            <span>Total Net PnL</span>
            <Wallet className="w-4 h-4 text-[#111111] shrink-0" />
          </div>
          <div
            className={`mt-2 text-xl sm:text-2xl font-extrabold font-mono-data tracking-tight ${
              metrics.totalNetPnl >= 0 ? 'text-[#111111]' : 'text-[#F43F5E]'
            }`}
          >
            {formatCurrency(metrics.totalNetPnl)}
          </div>
          <div className="mt-1.5 text-xs text-[#525252] tabular-nums">
            <span className="font-bold text-[#111111]">{metrics.wins} Win</span>
            {' · '}
            <span className="font-bold text-[#F43F5E]">{metrics.losses} Loss</span>
          </div>
        </div>

        <div className="rounded-xl border-2 border-[#111111] bg-[#FAFAFA] p-4 shadow-[3px_3px_0px_#111111]">
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#525252]">
            <span>Win Rate</span>
            <Target className="w-4 h-4 text-[#111111] shrink-0" />
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-extrabold font-mono-data tracking-tight text-[#111111]">
            {metrics.winRate.toFixed(1)}%
          </div>
          <div className="mt-1.5 text-xs text-[#525252] tabular-nums">
            {metrics.wins} dari {metrics.totalTrades} eksekusi
          </div>
        </div>

        <div className="rounded-xl border-2 border-[#111111] bg-[#FAFAFA] p-4 shadow-[3px_3px_0px_#111111]">
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#525252]">
            <span>Profit Factor</span>
            <TrendingUp className="w-4 h-4 text-[#111111] shrink-0" />
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-extrabold font-mono-data tracking-tight text-[#111111]">
            {metrics.profitFactor >= 99 ? '∞' : metrics.profitFactor.toFixed(2)}
          </div>
          <div className="mt-1.5 text-xs text-[#525252] tabular-nums truncate">
            Gross +{formatCurrency(metrics.grossProfit, false)} / -{formatCurrency(metrics.grossLoss, false)}
          </div>
        </div>

        <div className="rounded-xl border-2 border-[#111111] bg-[#FAFAFA] p-4 shadow-[3px_3px_0px_#111111]">
          <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#525252]">
            <span>Avg R:R</span>
            <Award className="w-4 h-4 text-[#111111] shrink-0" />
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-extrabold font-mono-data tracking-tight text-[#111111]">
            {metrics.avgRR >= 0 ? `1 : ${metrics.avgRR.toFixed(2)}` : `${metrics.avgRR.toFixed(2)}R`}
          </div>
          <div className="mt-1.5 text-xs text-[#525252]">
            {metrics.avgRR >= 1.5
              ? 'Rasio imbal hasil sehat'
              : metrics.totalTrades === 0
              ? 'Belum ada data'
              : 'Perketat selektivitas setup'}
          </div>
        </div>
      </div>

      {/* Equity Curve Chart */}
      <EquityCurveChart points={equityPoints} />

      {/* Asset Comparison + Psychology & Strategy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* Saham vs Crypto vs Forex */}
        <section className="rounded-2xl border-2 border-[#111111] bg-[#FAFAFA] p-4 sm:p-5 shadow-[3px_3px_0px_#111111]">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg border-2 border-[#111111] bg-[#BAE6FD] flex items-center justify-center">
                <Layers className="w-4 h-4 text-[#111111]" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-[#111111]">
                  Perbandingan Performa Aset
                </h3>
                <p className="text-xs text-[#525252]">Saham vs Crypto vs Forex</p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {assetComparison.map((item) => {
              const colorMap: Record<string, string> = {
                Saham: 'bg-[#BAE6FD]',
                Crypto: 'bg-[#DDD6FE]',
                Forex: 'bg-[#BBF7D0]',
              };
              const barColor = item.totalNetPnl < 0 ? 'bg-[#F43F5E]' : colorMap[item.label] || 'bg-[#D6F829]';
              const widthPct = Math.max(
                8,
                Math.min(100, (Math.abs(item.totalNetPnl) / maxAbsAssetPnl) * 100)
              );

              return (
                <div
                  key={item.label}
                  className="rounded-xl border-2 border-[#111111] bg-white p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-block w-3.5 h-3.5 rounded border-2 border-[#111111] ${colorMap[item.label]}`}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-extrabold text-[#111111]">
                        {item.label}
                      </span>
                      <span className="text-xs text-[#525252] tabular-nums">
                        · {item.totalTrades} trade · WR {item.winRate.toFixed(0)}%
                      </span>
                    </div>
                    <span
                      className={`text-sm font-extrabold font-mono-data ${
                        item.totalNetPnl >= 0 ? 'text-[#111111]' : 'text-[#F43F5E]'
                      }`}
                    >
                      {formatCurrency(item.totalNetPnl)}
                    </span>
                  </div>
                  <div className="mt-2 h-3 w-full rounded-md border border-[#111111] bg-[#FAFAFA] overflow-hidden">
                    <div
                      className={`h-full ${barColor} transition-all duration-300`}
                      style={{ width: `${item.totalTrades === 0 ? 0 : widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Evaluasi Psikologi Trading */}
        <section className="rounded-2xl border-2 border-[#111111] bg-[#FAFAFA] p-4 sm:p-5 shadow-[3px_3px_0px_#111111]">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg border-2 border-[#111111] bg-[#FBCFE8] flex items-center justify-center">
                <Brain className="w-4 h-4 text-[#111111]" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-[#111111]">
                  Evaluasi Kondisi Psikologi
                </h3>
                <p className="text-xs text-[#525252]">
                  Dampak emosi terhadap hasil profit & win rate
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
            {psychologyStats.map((p) => {
              const isAlert = p.label === 'FOMO' || p.label === 'Revenge';
              return (
                <div
                  key={p.label}
                  className={`rounded-xl border-2 border-[#111111] p-3 ${
                    isAlert && p.totalTrades > 0
                      ? 'bg-[#FFF1F2]'
                      : 'bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs sm:text-sm font-extrabold text-[#111111]">
                      {p.label}
                    </span>
                    <span className="text-xs font-bold text-[#525252] tabular-nums">
                      {p.totalTrades}x
                    </span>
                  </div>
                  <div
                    className={`mt-1.5 text-base font-extrabold font-mono-data ${
                      p.totalNetPnl >= 0 ? 'text-[#111111]' : 'text-[#F43F5E]'
                    }`}
                  >
                    {formatCurrency(p.totalNetPnl)}
                  </div>
                  <div className="mt-1 text-xs text-[#525252] tabular-nums">
                    Win Rate {p.winRate.toFixed(0)}% · R:R {p.avgRR.toFixed(1)}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Evaluasi Setup Strategi */}
      <section className="rounded-2xl border-2 border-[#111111] bg-white p-4 sm:p-5 shadow-[3px_3px_0px_#111111]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg border-2 border-[#111111] bg-[#D6F829] flex items-center justify-center">
              <BarChart3 className="w-4 h-4 text-[#111111]" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#111111]">
                Performa Setup Strategi
              </h3>
              <p className="text-xs text-[#525252]">
                Peringkat strategi berdasarkan Net PnL dan konsistensi R:R
              </p>
            </div>
          </div>

          {filteredTrades.length === 0 && (
            <button
              type="button"
              onClick={onAddTrade}
              className="px-4 py-2 rounded-xl border-2 border-[#111111] bg-[#D6F829] text-xs font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] cursor-pointer"
            >
              + Catat Trade Pertama
            </button>
          )}
        </div>

        {strategyStats.length === 0 ? (
          <p className="text-xs sm:text-sm text-[#525252]">
            Belum ada setup strategi yang terekam pada filter saat ini.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {strategyStats.map((s) => (
              <div
                key={s.label}
                className="rounded-xl border-2 border-[#111111] bg-[#FAFAFA] p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-[#111111] truncate">
                    {s.label}
                  </div>
                  <div className="text-xs text-[#525252] mt-0.5 tabular-nums">
                    {s.totalTrades} trade · WR {s.winRate.toFixed(0)}% · R:R {s.avgRR.toFixed(1)}
                  </div>
                </div>
                <div
                  className={`text-sm font-extrabold font-mono-data shrink-0 ${
                    s.totalNetPnl >= 0 ? 'text-[#111111]' : 'text-[#F43F5E]'
                  }`}
                >
                  {formatCurrency(s.totalNetPnl)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
