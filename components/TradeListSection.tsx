'use client';

import React, { useMemo, useState } from 'react';
import type {
  AssetFilter,
  PsychologyState,
  TradeRecord,
} from '@/types/trade';
import {
  formatCurrency,
  formatDateShort,
  formatTimeShort,
} from '@/lib/analytics';
import {
  ArrowDownRight,
  ArrowUpRight,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';

interface TradeListSectionProps {
  trades: TradeRecord[];
  assetFilter: AssetFilter;
  onAssetFilterChange: (filter: AssetFilter) => void;
  onAddTrade: () => void;
  onEditTrade: (trade: TradeRecord) => void;
  onDeleteTrade: (id: string) => void;
}

const ASSET_BG: Record<string, string> = {
  Saham: 'bg-[#BAE6FD]',
  Crypto: 'bg-[#DDD6FE]',
  Forex: 'bg-[#BBF7D0]',
};

function renderAssetDetail(t: TradeRecord): string {
  if (t.assetClass === 'Saham') {
    const lots = t.stockLots ?? 0;
    const shares = t.stockShares ?? lots * 100;
    return `${lots} Lot (${shares.toLocaleString('id-ID')} lbr) · ${t.broker || 'Sekuritas'}`;
  }
  if (t.assetClass === 'Crypto') {
    const mode = t.cryptoMode || 'Spot';
    const lev = mode === 'Futures' ? `${t.leverage ?? 1}x` : '1x';
    return `${mode} · ${lev}`;
  }
  const pips = t.pips ?? 0;
  return `${t.forexLots ?? 0} Lot · ${pips >= 0 ? `+${pips}` : pips} pips · ${t.forexSession || 'London'}`;
}

export function TradeListSection({
  trades,
  assetFilter,
  onAssetFilterChange,
  onAddTrade,
  onEditTrade,
  onDeleteTrade,
}: TradeListSectionProps) {
  const [search, setSearch] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState<'Semua' | 'Profit' | 'Loss'>('Semua');
  const [psychFilter, setPsychFilter] = useState<'Semua' | PsychologyState>('Semua');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'pnl-high' | 'pnl-low'>('newest');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trades
      .filter((t) => {
        if (assetFilter !== 'Semua' && t.assetClass !== assetFilter) return false;
        if (outcomeFilter === 'Profit' && t.netPnl <= 0) return false;
        if (outcomeFilter === 'Loss' && t.netPnl >= 0) return false;
        if (psychFilter !== 'Semua' && t.psychology !== psychFilter) return false;
        if (q) {
          const hay = `${t.symbol} ${t.strategy} ${t.notes} ${t.broker ?? ''} ${t.forexSession ?? ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') return new Date(b.date).getTime() - new Date(a.date).getTime();
        if (sortBy === 'oldest') return new Date(a.date).getTime() - new Date(b.date).getTime();
        if (sortBy === 'pnl-high') return b.netPnl - a.netPnl;
        return a.netPnl - b.netPnl;
      });
  }, [trades, assetFilter, outcomeFilter, psychFilter, sortBy, search]);

  return (
    <div className="space-y-4">
      {/* Filter & Search Toolbar */}
      <div className="rounded-2xl border-2 border-[#111111] bg-[#FAFAFA] p-3.5 sm:p-4 shadow-[3px_3px_0px_#111111] space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          {/* Search input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#525252] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari simbol, strategi, sekuritas, atau catatan..."
              aria-label="Cari transaksi"
              className="w-full min-h-[42px] pl-10 pr-3 py-2 rounded-xl border-2 border-[#111111] bg-white text-sm font-medium text-[#111111] placeholder:text-[#737373] focus:outline-none focus:ring-2 focus:ring-[#111111]"
            />
          </div>

          {/* Selects */}
          <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2">
            <select
              value={outcomeFilter}
              onChange={(e) => setOutcomeFilter(e.target.value as 'Semua' | 'Profit' | 'Loss')}
              aria-label="Filter Hasil"
              className="min-h-[42px] px-3 py-2 rounded-xl border-2 border-[#111111] bg-white text-xs sm:text-sm font-bold text-[#111111] cursor-pointer"
            >
              <option value="Semua">Hasil: Semua</option>
              <option value="Profit">Profit</option>
              <option value="Loss">Loss</option>
            </select>

            <select
              value={psychFilter}
              onChange={(e) => setPsychFilter(e.target.value as 'Semua' | PsychologyState)}
              aria-label="Filter Psikologi"
              className="min-h-[42px] px-3 py-2 rounded-xl border-2 border-[#111111] bg-white text-xs sm:text-sm font-bold text-[#111111] cursor-pointer"
            >
              <option value="Semua">Psikologi: Semua</option>
              <option value="Disiplin">Disiplin</option>
              <option value="Tenang">Tenang</option>
              <option value="FOMO">FOMO</option>
              <option value="Revenge">Revenge</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'newest' | 'oldest' | 'pnl-high' | 'pnl-low')
              }
              aria-label="Urutkan"
              className="min-h-[42px] px-3 py-2 rounded-xl border-2 border-[#111111] bg-white text-xs sm:text-sm font-bold text-[#111111] cursor-pointer"
            >
              <option value="newest">Terbaru</option>
              <option value="oldest">Terlama</option>
              <option value="pnl-high">PnL Tertinggi</option>
              <option value="pnl-low">PnL Terendah</option>
            </select>
          </div>
        </div>

        {/* Asset segmented buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['Semua', 'Saham', 'Crypto', 'Forex'] as AssetFilter[]).map((cls) => {
              const active = assetFilter === cls;
              const bg =
                cls === 'Semua'
                  ? 'bg-[#D6F829]'
                  : ASSET_BG[cls] || 'bg-[#D6F829]';
              return (
                <button
                  key={cls}
                  type="button"
                  onClick={() => onAssetFilterChange(cls)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg border-2 border-[#111111] text-xs font-bold transition-transform whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? `${bg} shadow-[2px_2px_0px_#111111]` : 'bg-white hover:bg-neutral-50'
                  }`}
                >
                  {cls}
                </button>
              );
            })}
          </div>

          <span className="text-xs font-bold text-[#525252] tabular-nums">
            {filtered.length} dari {trades.length} trade
          </span>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-[#111111] bg-[#FAFAFA] p-8 text-center shadow-[3px_3px_0px_#111111]">
          <p className="text-base font-extrabold text-[#111111]">
            Tidak ada catatan trade yang cocok
          </p>
          <p className="text-sm text-[#525252] mt-1 max-w-md mx-auto">
            Sesuaikan kata kunci pencarian atau filter kelas aset Anda, atau mulai catat posisi trading baru.
          </p>
          <button
            type="button"
            onClick={onAddTrade}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-[#111111] bg-[#D6F829] text-sm font-extrabold text-[#111111] shadow-[3px_3px_0px_#111111] active:translate-y-0.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Catat Trade Baru
          </button>
        </div>
      ) : (
        <>
          {/* DESKTOP VIEW: Full Table (hidden on mobile) */}
          <div className="hidden md:block rounded-2xl border-2 border-[#111111] bg-white shadow-[3px_3px_0px_#111111] overflow-hidden">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-[#111111] bg-[#FAFAFA] text-xs font-extrabold text-[#111111]">
                  <th className="py-3 px-4">Waktu & Simbol</th>
                  <th className="py-3 px-3">Kelas & Detail</th>
                  <th className="py-3 px-3 text-right">Entry / Exit</th>
                  <th className="py-3 px-3 text-right">Net PnL</th>
                  <th className="py-3 px-3 text-right">R:R</th>
                  <th className="py-3 px-3">Setup & Psikologi</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#111111]/15 text-sm">
                {filtered.map((t) => {
                  const isWin = t.netPnl >= 0;
                  const isConfirming = confirmDeleteId === t.id;
                  return (
                    <tr
                      key={t.id}
                      className="hover:bg-[#FAFAFA] transition-colors align-top"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center justify-center w-6 h-6 rounded-md border border-[#111111] ${
                              t.direction === 'BUY' ? 'bg-[#BBF7D0]' : 'bg-[#FBCFE8]'
                            }`}
                            title={t.direction}
                          >
                            {t.direction === 'BUY' ? (
                              <ArrowUpRight className="w-3.5 h-3.5 text-[#111111]" />
                            ) : (
                              <ArrowDownRight className="w-3.5 h-3.5 text-[#111111]" />
                            )}
                          </span>
                          <div>
                            <div className="font-extrabold text-[#111111]">
                              {t.symbol}{' '}
                              <span className="text-xs font-bold text-[#525252]">
                                ({t.direction})
                              </span>
                            </div>
                            <div className="text-xs text-[#525252] tabular-nums">
                              {formatDateShort(t.date)} · {formatTimeShort(t.date)}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-block w-2.5 h-2.5 rounded-sm border border-[#111111] ${ASSET_BG[t.assetClass]}`}
                            aria-hidden="true"
                          />
                          <span className="font-bold text-[#111111]">
                            {t.assetClass}
                          </span>
                        </div>
                        <div className="text-xs text-[#525252] mt-0.5">
                          {renderAssetDetail(t)}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono-data text-xs text-[#111111]">
                        <div>In: {t.entryPrice.toLocaleString('en-US')}</div>
                        <div className="text-[#525252]">
                          Out: {t.exitPrice.toLocaleString('en-US')}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-right">
                        <span
                          className={`font-extrabold font-mono-data ${
                            isWin ? 'text-[#111111]' : 'text-[#F43F5E]'
                          }`}
                        >
                          {formatCurrency(t.netPnl)}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono-data text-xs font-bold text-[#111111]">
                        {t.rrRatio >= 0 ? `+${t.rrRatio.toFixed(1)}R` : `${t.rrRatio.toFixed(1)}R`}
                      </td>

                      <td className="py-3.5 px-3 max-w-[240px]">
                        <div className="text-xs font-bold text-[#111111]">
                          {t.strategy}
                          <span className="text-[#525252] font-medium">
                            {' · '}
                            <span
                              className={
                                t.psychology === 'FOMO' || t.psychology === 'Revenge'
                                  ? 'text-[#F43F5E] font-bold'
                                  : 'text-[#111111]'
                              }
                            >
                              {t.psychology}
                            </span>
                          </span>
                        </div>
                        {t.notes && (
                          <p className="text-xs text-[#525252] mt-0.5 line-clamp-2">
                            {t.notes}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteTrade(t.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1.5 rounded-lg border-2 border-[#111111] bg-[#F43F5E] text-white text-xs font-bold cursor-pointer"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1.5 rounded-lg border-2 border-[#111111] bg-white text-[#111111] text-xs font-bold cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onEditTrade(t)}
                              aria-label={`Edit ${t.symbol}`}
                              className="p-2 rounded-lg border-2 border-[#111111] bg-white hover:bg-[#D6F829] text-[#111111] transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(t.id)}
                              aria-label={`Hapus ${t.symbol}`}
                              className="p-2 rounded-lg border-2 border-[#111111] bg-white hover:bg-[#FBCFE8] text-[#111111] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* MOBILE VIEW: Stacked Card List (no horizontal scroll) */}
          <div className="md:hidden space-y-3">
            {filtered.map((t) => {
              const isWin = t.netPnl >= 0;
              const isConfirming = confirmDeleteId === t.id;
              return (
                <article
                  key={t.id}
                  className="rounded-xl border-2 border-[#111111] bg-[#FAFAFA] p-4 shadow-[3px_3px_0px_#111111]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-block w-3 h-3 rounded-sm border border-[#111111] shrink-0 ${ASSET_BG[t.assetClass]}`}
                          aria-hidden="true"
                        />
                        <h3 className="text-base font-extrabold text-[#111111] truncate">
                          {t.symbol}
                        </h3>
                        <span className="text-xs font-bold text-[#525252]">
                          {t.direction}
                        </span>
                      </div>
                      <p className="text-xs text-[#525252] mt-0.5 tabular-nums">
                        {t.assetClass} · {formatDateShort(t.date)} · {formatTimeShort(t.date)}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <div
                        className={`text-base font-extrabold font-mono-data ${
                          isWin ? 'text-[#111111]' : 'text-[#F43F5E]'
                        }`}
                      >
                        {formatCurrency(t.netPnl)}
                      </div>
                      <div className="text-xs font-bold font-mono-data text-[#525252]">
                        {t.rrRatio >= 0 ? `+${t.rrRatio.toFixed(1)}R` : `${t.rrRatio.toFixed(1)}R`}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#111111]/15 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[#525252]">Entry / Exit:</span>
                      <div className="font-mono-data font-bold text-[#111111] mt-0.5">
                        {t.entryPrice.toLocaleString('en-US')} → {t.exitPrice.toLocaleString('en-US')}
                      </div>
                    </div>
                    <div>
                      <span className="text-[#525252]">Setup & Psikologi:</span>
                      <div className="font-bold text-[#111111] mt-0.5 truncate">
                        {t.strategy} ·{' '}
                        <span
                          className={
                            t.psychology === 'FOMO' || t.psychology === 'Revenge'
                              ? 'text-[#F43F5E]'
                              : ''
                          }
                        >
                          {t.psychology}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-2 text-xs text-[#525252]">
                    {renderAssetDetail(t)}
                  </div>

                  {t.notes && (
                    <p className="mt-2 rounded-lg border border-[#111111]/20 bg-white p-2.5 text-xs text-[#262626] leading-relaxed">
                      {t.notes}
                    </p>
                  )}

                  <div className="mt-3 flex items-center justify-end gap-2">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteTrade(t.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[44px] px-4 rounded-xl border-2 border-[#111111] bg-[#F43F5E] text-white text-xs font-bold cursor-pointer"
                        >
                          Konfirmasi Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[44px] px-4 rounded-xl border-2 border-[#111111] bg-white text-[#111111] text-xs font-bold cursor-pointer"
                        >
                          Batal
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onEditTrade(t)}
                          className="min-h-[44px] px-4 rounded-xl border-2 border-[#111111] bg-white text-xs font-bold text-[#111111] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(t.id)}
                          className="min-h-[44px] px-4 rounded-xl border-2 border-[#111111] bg-[#FBCFE8] text-xs font-bold text-[#111111] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
