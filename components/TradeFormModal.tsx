'use client';

import React, { useState } from 'react';
import type {
  AssetClass,
  CryptoMarketType,
  ForexSession,
  PsychologyState,
  TradeDirection,
  TradeRecord,
} from '@/types/trade';
import { X } from 'lucide-react';

interface TradeFormModalProps {
  isOpen: boolean;
  editingTrade: TradeRecord | null;
  onClose: () => void;
  onSave: (trade: TradeRecord) => void;
}

const STRATEGY_PRESETS = [
  'Pullback EMA',
  'Breakout',
  'Order Block',
  'Support/Resistance',
  'Trend Continuation',
  'Scalp Liquidity',
];

const PSYCHOLOGY_OPTIONS: {
  value: PsychologyState;
  bg: string;
}[] = [
  { value: 'Disiplin', bg: 'bg-[#D6F829]' },
  { value: 'Tenang', bg: 'bg-[#BBF7D0]' },
  { value: 'FOMO', bg: 'bg-[#FBCFE8]' },
  { value: 'Revenge', bg: 'bg-[#F43F5E] text-white' },
];

function getNowLocalInput(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

function TradeFormInner({
  editingTrade,
  onClose,
  onSave,
}: {
  editingTrade: TradeRecord | null;
  onClose: () => void;
  onSave: (trade: TradeRecord) => void;
}) {
  const [assetClass, setAssetClass] = useState<AssetClass>(
    editingTrade?.assetClass ?? 'Saham'
  );
  const [date, setDate] = useState(editingTrade?.date ?? getNowLocalInput());
  const [symbol, setSymbol] = useState(editingTrade?.symbol ?? '');
  const [direction, setDirection] = useState<TradeDirection>(
    editingTrade?.direction ?? 'BUY'
  );
  const [entryPrice, setEntryPrice] = useState(
    editingTrade ? String(editingTrade.entryPrice) : ''
  );
  const [exitPrice, setExitPrice] = useState(
    editingTrade ? String(editingTrade.exitPrice) : ''
  );
  const [netPnl, setNetPnl] = useState(
    editingTrade ? String(editingTrade.netPnl) : ''
  );
  const [rrRatio, setRrRatio] = useState(
    editingTrade ? String(editingTrade.rrRatio) : '2.0'
  );
  const [strategy, setStrategy] = useState(
    editingTrade?.strategy ?? 'Pullback EMA'
  );
  const [psychology, setPsychology] = useState<PsychologyState>(
    editingTrade?.psychology ?? 'Disiplin'
  );
  const [notes, setNotes] = useState(editingTrade?.notes ?? '');

  // Dynamic Saham
  const [stockLots, setStockLots] = useState(
    String(editingTrade?.stockLots ?? 10)
  );
  const [stockShares, setStockShares] = useState(
    String(editingTrade?.stockShares ?? 1000)
  );
  const [broker, setBroker] = useState(editingTrade?.broker ?? 'Stockbit');

  // Dynamic Crypto
  const [cryptoMode, setCryptoMode] = useState<CryptoMarketType>(
    editingTrade?.cryptoMode ?? 'Spot'
  );
  const [leverage, setLeverage] = useState(
    String(editingTrade?.leverage ?? 1)
  );

  // Dynamic Forex
  const [forexLots, setForexLots] = useState(
    String(editingTrade?.forexLots ?? '0.10')
  );
  const [pips, setPips] = useState(String(editingTrade?.pips ?? 35));
  const [forexSession, setForexSession] = useState<ForexSession>(
    editingTrade?.forexSession ?? 'London'
  );

  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSymbol = symbol.trim().toUpperCase();
    const entry = Number(entryPrice);
    const exit = Number(exitPrice);
    const pnl = Number(netPnl);
    const rr = Number(rrRatio);

    if (!cleanSymbol) {
      setErrorMsg('Simbol / Pair wajib diisi.');
      return;
    }
    if (Number.isNaN(entry) || Number.isNaN(exit) || entry <= 0 || exit <= 0) {
      setErrorMsg('Harga Entry dan Exit harus angka valid lebih dari 0.');
      return;
    }
    if (Number.isNaN(pnl)) {
      setErrorMsg('Net PnL harus berupa angka valid.');
      return;
    }

    const record: TradeRecord = {
      id: editingTrade?.id || `trd-${Date.now()}`,
      date: date || getNowLocalInput(),
      assetClass,
      symbol: cleanSymbol,
      direction,
      entryPrice: entry,
      exitPrice: exit,
      netPnl: pnl,
      rrRatio: Number.isNaN(rr) ? 0 : rr,
      strategy: strategy.trim() || 'Manual Setup',
      psychology,
      notes: notes.trim(),
    };

    if (assetClass === 'Saham') {
      const lots = Number(stockLots) || 0;
      record.stockLots = lots;
      record.stockShares = Number(stockShares) || lots * 100;
      record.broker = broker.trim() || 'Sekuritas';
    } else if (assetClass === 'Crypto') {
      record.cryptoMode = cryptoMode;
      record.leverage = cryptoMode === 'Spot' ? 1 : Math.max(1, Number(leverage) || 1);
    } else {
      record.forexLots = Number(forexLots) || 0.01;
      record.pips = Number(pips) || 0;
      record.forexSession = forexSession;
    }

    onSave(record);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 backdrop-blur-xs p-0 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trade-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-t-[24px] md:rounded-[24px] border-2 border-[#111111] bg-white shadow-[5px_5px_0px_#111111] overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b-2 border-[#111111] bg-[#FAFAFA] shrink-0">
          <div>
            <h2 id="trade-modal-title" className="text-lg font-extrabold text-[#111111]">
              {editingTrade ? 'Edit Catatan Trade' : 'Catat Trade Baru'}
            </h2>
            <p className="text-xs text-[#525252]">
              Field menyesuaikan otomatis untuk Saham, Crypto, atau Forex.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="min-h-[40px] min-w-[40px] rounded-xl border-2 border-[#111111] bg-white hover:bg-[#FBCFE8] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5 text-[#111111]" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-4">
          {errorMsg && (
            <div className="rounded-xl border-2 border-[#111111] bg-[#FFF1F2] px-3.5 py-2.5 text-xs font-bold text-[#F43F5E]">
              {errorMsg}
            </div>
          )}

          {/* Asset Class Switcher */}
          <div>
            <label className="block text-xs font-extrabold text-[#111111] mb-1.5">
              Kelas Aset
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'Saham', bg: 'bg-[#BAE6FD]' },
                  { id: 'Crypto', bg: 'bg-[#DDD6FE]' },
                  { id: 'Forex', bg: 'bg-[#BBF7D0]' },
                ] as { id: AssetClass; bg: string }[]
              ).map((item) => {
                const active = assetClass === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAssetClass(item.id)}
                    className={`min-h-[44px] rounded-xl border-2 border-[#111111] text-sm font-extrabold transition-transform cursor-pointer ${
                      active
                        ? `${item.bg} shadow-[3px_3px_0px_#111111] -translate-y-0.5`
                        : 'bg-white text-[#111111]'
                    }`}
                  >
                    {item.id}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Core Row 1 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">
                Simbol / Pair
              </label>
              <input
                type="text"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                placeholder={
                  assetClass === 'Saham'
                    ? 'cth: BBCA'
                    : assetClass === 'Crypto'
                    ? 'cth: BTC/USDT'
                    : 'cth: XAU/USD'
                }
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border-2 border-[#111111] bg-white text-sm font-bold text-[#111111]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">
                Arah Posisi
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['BUY', 'SELL'] as TradeDirection[]).map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => setDirection(dir)}
                    className={`min-h-[42px] rounded-xl border-2 border-[#111111] text-xs font-extrabold cursor-pointer ${
                      direction === dir
                        ? dir === 'BUY'
                          ? 'bg-[#BBF7D0] shadow-[2px_2px_0px_#111111]'
                          : 'bg-[#FBCFE8] shadow-[2px_2px_0px_#111111]'
                        : 'bg-white'
                    }`}
                  >
                    {dir === 'BUY' ? 'BUY / LONG' : 'SELL / SHORT'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">
                Tanggal & Waktu
              </label>
              <input
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border-2 border-[#111111] bg-white text-xs font-bold text-[#111111]"
                required
              />
            </div>
          </div>

          {/* Dynamic Asset-Specific Box */}
          <div className="rounded-xl border-2 border-[#111111] bg-[#FAFAFA] p-3.5">
            <div className="text-xs font-extrabold text-[#111111] mb-2.5">
              Detail Khusus {assetClass}
            </div>

            {assetClass === 'Saham' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#525252] mb-1">
                    Jumlah Lot
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    value={stockLots}
                    onChange={(e) => {
                      const val = e.target.value;
                      setStockLots(val);
                      const num = Number(val);
                      if (!Number.isNaN(num)) setStockShares(String(num * 100));
                    }}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border-2 border-[#111111] bg-white text-sm font-mono-data font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#525252] mb-1">
                    Lembar Saham
                  </label>
                  <input
                    type="number"
                    step="100"
                    min="1"
                    value={stockShares}
                    onChange={(e) => setStockShares(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border-2 border-[#111111] bg-white text-sm font-mono-data font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#525252] mb-1">
                    Sekuritas
                  </label>
                  <input
                    type="text"
                    value={broker}
                    onChange={(e) => setBroker(e.target.value)}
                    placeholder="Stockbit / Mirae / Ajaib"
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border-2 border-[#111111] bg-white text-sm font-bold"
                  />
                </div>
              </div>
            )}

            {assetClass === 'Crypto' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#525252] mb-1">
                    Tipe Pasar
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Spot', 'Futures'] as CryptoMarketType[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setCryptoMode(m);
                          if (m === 'Spot') setLeverage('1');
                          else if (leverage === '1') setLeverage('5');
                        }}
                        className={`min-h-[40px] rounded-lg border-2 border-[#111111] text-xs font-extrabold cursor-pointer ${
                          cryptoMode === m
                            ? 'bg-[#DDD6FE] shadow-[2px_2px_0px_#111111]'
                            : 'bg-white'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#525252] mb-1">
                    Leverage (x)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="125"
                    disabled={cryptoMode === 'Spot'}
                    value={cryptoMode === 'Spot' ? '1' : leverage}
                    onChange={(e) => setLeverage(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border-2 border-[#111111] bg-white text-sm font-mono-data font-bold disabled:bg-neutral-100 disabled:text-[#737373]"
                  />
                </div>
              </div>
            )}

            {assetClass === 'Forex' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#525252] mb-1">
                    Lot Forex
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={forexLots}
                    onChange={(e) => setForexLots(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border-2 border-[#111111] bg-white text-sm font-mono-data font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#525252] mb-1">
                    Hasil Pips (+/-)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={pips}
                    onChange={(e) => setPips(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border-2 border-[#111111] bg-white text-sm font-mono-data font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#525252] mb-1">
                    Sesi Pasar
                  </label>
                  <select
                    value={forexSession}
                    onChange={(e) => setForexSession(e.target.value as ForexSession)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border-2 border-[#111111] bg-white text-sm font-bold"
                  >
                    <option value="Asia">Asia</option>
                    <option value="London">London</option>
                    <option value="New York">New York</option>
                    <option value="Overlap">Overlap</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Price, PnL, R:R */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">
                Entry Price
              </label>
              <input
                type="number"
                step="any"
                value={entryPrice}
                onChange={(e) => setEntryPrice(e.target.value)}
                placeholder="0.00"
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border-2 border-[#111111] bg-white text-sm font-mono-data font-bold"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">
                Exit Price
              </label>
              <input
                type="number"
                step="any"
                value={exitPrice}
                onChange={(e) => setExitPrice(e.target.value)}
                placeholder="0.00"
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border-2 border-[#111111] bg-white text-sm font-mono-data font-bold"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">
                Net PnL ($)
              </label>
              <input
                type="number"
                step="any"
                value={netPnl}
                onChange={(e) => setNetPnl(e.target.value)}
                placeholder="cth: 250 atau -100"
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border-2 border-[#111111] bg-white text-sm font-mono-data font-bold"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">
                R:R Realized
              </label>
              <input
                type="number"
                step="0.1"
                value={rrRatio}
                onChange={(e) => setRrRatio(e.target.value)}
                placeholder="cth: 2.5 atau -1.0"
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border-2 border-[#111111] bg-white text-sm font-mono-data font-bold"
              />
            </div>
          </div>

          {/* Setup & Psychology */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">
                Setup Strategi
              </label>
              <input
                type="text"
                list="strategy-presets"
                value={strategy}
                onChange={(e) => setStrategy(e.target.value)}
                placeholder="Pilih atau ketik setup..."
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border-2 border-[#111111] bg-white text-sm font-bold"
              />
              <datalist id="strategy-presets">
                {STRATEGY_PRESETS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111111] mb-1">
                Kondisi Psikologi
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {PSYCHOLOGY_OPTIONS.map((opt) => {
                  const active = psychology === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setPsychology(opt.value)}
                      className={`min-h-[42px] px-2 rounded-xl border-2 border-[#111111] text-xs font-extrabold cursor-pointer ${
                        active ? `${opt.bg} shadow-[2px_2px_0px_#111111]` : 'bg-white text-[#111111]'
                      }`}
                    >
                      {opt.value}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-[#111111] mb-1">
              Catatan Evaluasi
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Alasan entry, manajemen risiko, atau pelajaran dari eksekusi ini..."
              className="w-full px-3 py-2 rounded-xl border-2 border-[#111111] bg-white text-sm text-[#111111] placeholder:text-[#737373]"
            />
          </div>

          {/* Sticky Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t-2 border-[#111111]/10">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border-2 border-[#111111] bg-white text-sm font-bold text-[#111111] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl border-2 border-[#111111] bg-[#D6F829] text-sm font-extrabold text-[#111111] shadow-[3px_3px_0px_#111111] active:translate-y-0.5 cursor-pointer"
            >
              {editingTrade ? 'Simpan Perubahan' : 'Simpan Trade'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function TradeFormModal({
  isOpen,
  editingTrade,
  onClose,
  onSave,
}: TradeFormModalProps) {
  if (!isOpen) return null;
  return (
    <TradeFormInner
      key={editingTrade?.id ?? 'new'}
      editingTrade={editingTrade}
      onClose={onClose}
      onSave={onSave}
    />
  );
}
