'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { AssetFilter, TradeRecord } from '@/types/trade';
import { SAMPLE_TRADES } from '@/lib/sampleTrades';
import { exportTradesToExcel } from '@/lib/exportExcel';
import {
  useOnlineStatus,
  usePlatformRuntime,
  usePWAInstall,
} from '@/hooks/useMultiplatform';
import {
  BrandLogoMark,
  HeartDoodle,
  LoopDoodle,
  SparkleDoodle,
} from '@/components/Doodles';
import { AnalyticsDashboard } from '@/components/AnalyticsDashboard';
import { TradeListSection } from '@/components/TradeListSection';
import { TradeFormModal } from '@/components/TradeFormModal';
import { DataBackupModal } from '@/components/DataBackupModal';
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  HardDrive,
  Plus,
  WifiOff,
} from 'lucide-react';

const STORAGE_KEY = 'lvara_journal_trades_v1';
const META_SAVED_KEY = 'lvara_journal_saved_at_v1';
const STORE_EVENT = 'lvara-trades-updated';

let cachedRaw: string | null = null;
let cachedParsed: TradeRecord[] = SAMPLE_TRADES;

function readTradesFromStorage(): TradeRecord[] {
  if (typeof window === 'undefined') return SAMPLE_TRADES;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SAMPLE_TRADES));
      cachedRaw = JSON.stringify(SAMPLE_TRADES);
      cachedParsed = SAMPLE_TRADES;
      return cachedParsed;
    }
    if (raw === cachedRaw) return cachedParsed;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      cachedRaw = raw;
      cachedParsed = parsed;
      return cachedParsed;
    }
  } catch {
    // Fallback safely to cached/sample trades
  }
  return SAMPLE_TRADES;
}

function writeTradesToStorage(nextTrades: TradeRecord[]) {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(nextTrades);
    localStorage.setItem(STORAGE_KEY, serialized);
    localStorage.setItem(
      META_SAVED_KEY,
      new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      })
    );
    cachedRaw = serialized;
    cachedParsed = nextTrades;
    window.dispatchEvent(new Event(STORE_EVENT));
  } catch {
    // Ignore quota errors safely
  }
}

function subscribeTrades(callback: () => void) {
  window.addEventListener(STORE_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(STORE_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
}

function readLastSavedAt(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(META_SAVED_KEY);
  } catch {
    return null;
  }
}

type ActiveTab = 'analytics' | 'jurnal';

export function TradingJournalApp() {
  const trades = useSyncExternalStore(
    subscribeTrades,
    readTradesFromStorage,
    () => SAMPLE_TRADES
  );
  const lastSavedAt = useSyncExternalStore(
    subscribeTrades,
    readLastSavedAt,
    () => null
  );

  const [activeTab, setActiveTab] = useState<ActiveTab>('analytics');
  const [assetFilter, setAssetFilter] = useState<AssetFilter>('Semua');

  const [isTradeModalOpen, setIsTradeModalOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState<TradeRecord | null>(null);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const platform = usePlatformRuntime();
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const showToast = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleOpenAdd = () => {
    setEditingTrade(null);
    setIsTradeModalOpen(true);
  };

  const handleOpenEdit = (trade: TradeRecord) => {
    setEditingTrade(trade);
    setIsTradeModalOpen(true);
  };

  const handleSaveTrade = (record: TradeRecord) => {
    const exists = trades.some((t) => t.id === record.id);
    const next = exists
      ? trades.map((t) => (t.id === record.id ? record : t))
      : [record, ...trades];
    writeTradesToStorage(next);
    showToast(
      editingTrade
        ? `Perubahan ${record.symbol} disimpan.`
        : `Trade ${record.symbol} ditambahkan ke jurnal.`
    );
  };

  const handleDeleteTrade = (id: string) => {
    const target = trades.find((t) => t.id === id);
    const next = trades.filter((t) => t.id !== id);
    writeTradesToStorage(next);
    if (target) {
      showToast(`Catatan ${target.symbol} dihapus.`);
    }
  };

  const handleImportTrades = (
    incoming: TradeRecord[],
    mode: 'replace' | 'merge'
  ) => {
    if (mode === 'replace') {
      writeTradesToStorage(incoming);
    } else {
      const existingIds = new Set(trades.map((t) => t.id));
      const uniqueIncoming = incoming.filter((t) => !existingIds.has(t.id));
      writeTradesToStorage([...uniqueIncoming, ...trades]);
    }
    showToast(`Impor data selesai (${incoming.length} trade).`);
  };

  const handleResetSample = () => {
    writeTradesToStorage(SAMPLE_TRADES);
    showToast('Data contoh berhasil dipulihkan.');
  };

  const handleExportExcel = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const result = await exportTradesToExcel(trades);
      showToast(result.message);
    } catch {
      showToast('Gagal mengekspor Excel. Coba lagi.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-dvh p-2.5 sm:p-4 md:p-6 lg:p-8 pb-24 md:pb-8">
      {/* Main Neo-Brutalist Container */}
      <div className="mx-auto max-w-[1280px] rounded-[24px] border-2 border-[#111111] bg-micro-dots shadow-[5px_5px_0px_#111111] overflow-hidden">
        {/* DESKTOP TOP HEADER */}
        <header className="hidden md:flex items-center justify-between gap-4 px-6 py-4 border-b-2 border-[#111111] bg-white">
          {/* Brand + Active Platform Indicator */}
          <div className="flex items-center gap-3 shrink-0">
            <BrandLogoMark className="w-10 h-10" />
            <div className="flex items-center gap-2.5">
              <span className="text-lg font-extrabold tracking-tight text-[#111111] whitespace-nowrap">
                Lvara,Journal
              </span>
              <span
                className="rounded-md border-2 border-[#111111] bg-[#FAFAFA] px-2 py-0.5 text-[11px] font-extrabold tracking-wide text-[#111111] whitespace-nowrap"
                title="Lingkungan platform aktif"
              >
                {platform}
              </span>
            </div>
          </div>

          {/* Center Navigation Tabs */}
          <nav
            className="flex items-center gap-2"
            aria-label="Navigasi Utama"
          >
            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className={`min-h-[42px] px-4 py-2 rounded-xl border-2 border-[#111111] text-sm font-extrabold inline-flex items-center gap-2 transition-transform whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'analytics'
                  ? 'bg-[#D6F829] shadow-[3px_3px_0px_#111111] -translate-y-0.5'
                  : 'bg-white hover:bg-[#FAFAFA]'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Analytics Dashboard
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('jurnal')}
              className={`min-h-[42px] px-4 py-2 rounded-xl border-2 border-[#111111] text-sm font-extrabold inline-flex items-center gap-2 transition-transform whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'jurnal'
                  ? 'bg-[#D6F829] shadow-[3px_3px_0px_#111111] -translate-y-0.5'
                  : 'bg-white hover:bg-[#FAFAFA]'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              Jurnal Trading
            </button>
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="min-h-[42px] px-3 py-2 rounded-xl border-2 border-[#111111] bg-[#BAE6FD] text-xs font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Install PWA
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsBackupModalOpen(true)}
              aria-label="Backup & Penyimpanan Lokal"
              title="Backup JSON, PWA & Reset Data"
              className="min-h-[42px] px-3 py-2 rounded-xl border-2 border-[#111111] bg-white hover:bg-[#FAFAFA] text-xs font-extrabold text-[#111111] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Database className="w-4 h-4" />
              Backup
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={isExporting}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border-2 border-[#111111] bg-[#BBF7D0] hover:bg-[#a7f3c2] text-xs font-extrabold text-[#111111] shadow-[3px_3px_0px_#111111] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 active:translate-y-0.5 cursor-pointer disabled:opacity-60"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export Excel (.xlsx)
            </button>

            <button
              type="button"
              onClick={handleOpenAdd}
              className="min-h-[42px] px-4 py-2 rounded-xl border-2 border-[#111111] bg-[#D6F829] hover:brightness-95 text-sm font-extrabold text-[#111111] shadow-[3px_3px_0px_#111111] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 active:translate-y-0.5 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              Catat Trade
            </button>
          </div>
        </header>

        {/* MOBILE TOP BAR */}
        <header className="flex md:hidden items-center justify-between gap-2 px-4 h-14 border-b-2 border-[#111111] bg-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogoMark className="w-8 h-8" />
            <span className="text-base font-extrabold tracking-tight text-[#111111] truncate">
              Lvara,Journal
            </span>
            <span className="rounded-md border-2 border-[#111111] bg-[#FAFAFA] px-1.5 py-0.5 text-[10px] font-extrabold text-[#111111] shrink-0">
              {platform}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isInstalled && (isInstallable || isIOS) && (
              <button
                type="button"
                onClick={() => {
                  if (isInstallable) install();
                  else setIsBackupModalOpen(true);
                }}
                className="min-h-[38px] px-2.5 rounded-lg border-2 border-[#111111] bg-[#BAE6FD] text-xs font-extrabold text-[#111111] cursor-pointer"
              >
                Install
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsBackupModalOpen(true)}
              aria-label="Backup & Pengaturan"
              className="min-h-[40px] min-w-[40px] rounded-xl border-2 border-[#111111] bg-[#FAFAFA] flex items-center justify-center cursor-pointer"
            >
              <Database className="w-4 h-4 text-[#111111]" />
            </button>
          </div>
        </header>

        {/* HERO / WORKSPACE HEADER */}
        <div className="px-4 sm:px-6 pt-5 pb-4 border-b-2 border-[#111111]/15 bg-white/75 backdrop-blur-[1px]">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="relative">
              <div className="flex items-center gap-2 mb-1.5">
                <SparkleDoodle className="w-5 h-5" />
                <span className="text-xs font-bold text-[#525252]">
                  Saham · Crypto · Forex
                </span>
                <HeartDoodle className="w-4 h-4" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111] text-balance">
                Catat Setiap Eksekusi,{' '}
                <span className="relative inline-block">
                  <span className="relative z-10">Ukur Disiplin Trading</span>
                  <span
                    className="absolute left-0 right-0 bottom-0.5 h-[6px] bg-[#D6F829] z-0"
                    aria-hidden="true"
                  />
                </span>
              </h1>
            </div>

            {/* Offline Sync & Doodle Accent */}
            <div className="flex flex-wrap items-center gap-3">
              <LoopDoodle className="hidden sm:block w-11 h-7 shrink-0" />
              <button
                type="button"
                onClick={() => setIsBackupModalOpen(true)}
                className="rounded-xl border-2 border-[#111111] bg-[#FAFAFA] hover:bg-white px-3 py-2 text-xs font-bold text-[#111111] inline-flex items-center gap-2 shadow-[2px_2px_0px_#111111] cursor-pointer"
              >
                {isOnline ? (
                  <HardDrive className="w-3.5 h-3.5 text-[#111111]" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-[#F43F5E]" />
                )}
                <span className="tabular-nums">
                  {isOnline ? 'Tersimpan Lokal' : 'Offline Mode'}
                  {lastSavedAt ? ` · ${lastSavedAt}` : ''}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* MAIN VIEWPORT CONTENT */}
        <main className="p-4 sm:p-6">
          <AnimatePresence mode="wait">
            {activeTab === 'analytics' ? (
              <motion.div
                key="analytics"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                <AnalyticsDashboard
                  trades={trades}
                  assetFilter={assetFilter}
                  onAssetFilterChange={setAssetFilter}
                  onAddTrade={handleOpenAdd}
                />
              </motion.div>
            ) : (
              <motion.div
                key="jurnal"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                <TradeListSection
                  trades={trades}
                  assetFilter={assetFilter}
                  onAssetFilterChange={setAssetFilter}
                  onAddTrade={handleOpenAdd}
                  onEditTrade={handleOpenEdit}
                  onDeleteTrade={handleDeleteTrade}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* MOBILE FIXED BOTTOM NAVIGATION BAR */}
      <nav
        aria-label="Navigasi Bawah Mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t-2 border-[#111111] bg-white pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 items-center h-16 px-2 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('analytics')}
            className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold cursor-pointer ${
              activeTab === 'analytics'
                ? 'bg-[#D6F829] border-2 border-[#111111] text-[#111111]'
                : 'text-[#525252]'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            <span>Analytics</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="min-h-[48px] rounded-xl border-2 border-[#111111] bg-[#D6F829] shadow-[2px_2px_0px_#111111] flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold text-[#111111] active:translate-y-0.5 cursor-pointer"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>+ Trade</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('jurnal')}
            className={`min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold cursor-pointer ${
              activeTab === 'jurnal'
                ? 'bg-[#D6F829] border-2 border-[#111111] text-[#111111]'
                : 'text-[#525252]'
            }`}
          >
            <BookOpen className="w-5 h-5" />
            <span>Jurnal</span>
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={isExporting}
            className="min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold text-[#111111] hover:bg-[#BBF7D0] cursor-pointer disabled:opacity-60"
          >
            <FileSpreadsheet className="w-5 h-5" />
            <span>Export</span>
          </button>
        </div>
      </nav>

      {/* TOAST FEEDBACK */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm rounded-xl border-2 border-[#111111] bg-[#111111] text-white px-4 py-3 text-xs sm:text-sm font-bold shadow-[3px_3px_0px_#D6F829] flex items-center gap-2.5"
            role="status"
          >
            <CheckCircle2 className="w-4 h-4 text-[#D6F829] shrink-0" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TRADE FORM MODAL */}
      <TradeFormModal
        isOpen={isTradeModalOpen}
        editingTrade={editingTrade}
        onClose={() => {
          setIsTradeModalOpen(false);
          setEditingTrade(null);
        }}
        onSave={handleSaveTrade}
      />

      {/* BACKUP, PWA & MULTIPLATFORM MODAL */}
      <DataBackupModal
        isOpen={isBackupModalOpen}
        onClose={() => setIsBackupModalOpen(false)}
        trades={trades}
        platform={platform}
        isOnline={isOnline}
        lastSavedAt={lastSavedAt}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onInstallPWA={install}
        onExportExcel={handleExportExcel}
        onImportTrades={handleImportTrades}
        onResetSample={handleResetSample}
      />
    </div>
  );
}
