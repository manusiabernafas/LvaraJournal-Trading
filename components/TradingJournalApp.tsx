'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { AssetFilter, TradeRecord } from '@/types/trade';
import { SAMPLE_TRADES } from '@/lib/sampleTrades';
import { exportTradesToExcel } from '@/lib/exportExcel';
import { exportTradesToPdf } from '@/lib/exportPdf';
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
import { DataBackupModal, type SQLiteMeta } from '@/components/DataBackupModal';
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  HardDrive,
  Plus,
  WifiOff,
  X,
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

  const [storageMode, setStorageMode] = useState<'sqlite' | 'local'>('local');
  const [dbMeta, setDbMeta] = useState<SQLiteMeta | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('analytics');
  const [assetFilter, setAssetFilter] = useState<AssetFilter>('Semua');

  const [isTradeModalOpen, setIsTradeModalOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState<TradeRecord | null>(null);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isMobileExportOpen, setIsMobileExportOpen] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const exportMenuRef = useRef<HTMLDivElement>(null);

  const platform = usePlatformRuntime();
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  // Initial sync from SQLite backend API (falls back gracefully to localStorage on static export / offline)
  useEffect(() => {
    let active = true;
    async function hydrateFromSQLite() {
      try {
        const res = await fetch('/api/trades', { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        if (Array.isArray(data?.trades)) {
          writeTradesToStorage(data.trades);
          setStorageMode('sqlite');
          if (data.meta) setDbMeta(data.meta);
        }
      } catch {
        if (active) setStorageMode('local');
      }
    }
    hydrateFromSQLite();
    return () => {
      active = false;
    };
  }, []);

  // Close desktop export menu on outside click
  useEffect(() => {
    if (!isExportMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setIsExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [isExportMenuOpen]);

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

  const handleSaveTrade = async (record: TradeRecord) => {
    const exists = trades.some((t) => t.id === record.id);
    const optimistic = exists
      ? trades.map((t) => (t.id === record.id ? record : t))
      : [record, ...trades];
    writeTradesToStorage(optimistic);

    if (storageMode === 'sqlite') {
      try {
        const res = await fetch(
          exists ? `/api/trades/${encodeURIComponent(record.id)}` : '/api/trades',
          {
            method: exists ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(record),
          }
        );
        if (res.ok) {
          const data = await res.json();
          if (data.meta) setDbMeta(data.meta);
          showToast(
            exists
              ? `Perubahan ${record.symbol} disimpan ke SQLite.`
              : `Trade ${record.symbol} disimpan ke SQLite.`
          );
          return;
        }
      } catch {
        setStorageMode('local');
      }
    }

    showToast(
      exists
        ? `Perubahan ${record.symbol} disimpan (lokal).`
        : `Trade ${record.symbol} ditambahkan (lokal).`
    );
  };

  const handleDeleteTrade = async (id: string) => {
    const target = trades.find((t) => t.id === id);
    const next = trades.filter((t) => t.id !== id);
    writeTradesToStorage(next);

    if (storageMode === 'sqlite') {
      try {
        const res = await fetch(`/api/trades/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        if (res.ok) {
          const data = await res.json();
          if (data.meta) setDbMeta(data.meta);
          if (target) showToast(`Catatan ${target.symbol} dihapus dari SQLite.`);
          return;
        }
      } catch {
        setStorageMode('local');
      }
    }

    if (target) {
      showToast(`Catatan ${target.symbol} dihapus.`);
    }
  };

  const handleImportTrades = async (
    incoming: TradeRecord[],
    mode: 'replace' | 'merge'
  ) => {
    if (storageMode === 'sqlite') {
      try {
        const res = await fetch('/api/trades/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ trades: incoming, mode }),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.trades)) writeTradesToStorage(data.trades);
          if (data.meta) setDbMeta(data.meta);
          showToast(`Impor selesai ke SQLite (${incoming.length} trade).`);
          return;
        }
      } catch {
        setStorageMode('local');
      }
    }

    if (mode === 'replace') {
      writeTradesToStorage(incoming);
    } else {
      const existingIds = new Set(trades.map((t) => t.id));
      const uniqueIncoming = incoming.filter((t) => !existingIds.has(t.id));
      writeTradesToStorage([...uniqueIncoming, ...trades]);
    }
    showToast(`Impor data selesai (${incoming.length} trade).`);
  };

  const handleResetSample = async () => {
    if (storageMode === 'sqlite') {
      try {
        const res = await fetch('/api/trades/reset', { method: 'POST' });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.trades)) writeTradesToStorage(data.trades);
          if (data.meta) setDbMeta(data.meta);
          showToast('Database SQLite dikembalikan ke data contoh.');
          return;
        }
      } catch {
        setStorageMode('local');
      }
    }

    writeTradesToStorage(SAMPLE_TRADES);
    showToast('Data contoh berhasil dipulihkan.');
  };

  const handleExportExcel = async () => {
    if (isExporting) return;
    setIsExportMenuOpen(false);
    setIsMobileExportOpen(false);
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

  const handleExportPdf = async () => {
    if (isExporting) return;
    setIsExportMenuOpen(false);
    setIsMobileExportOpen(false);
    setIsExporting(true);
    try {
      const result = await exportTradesToPdf(trades);
      showToast(result.message);
    } catch {
      showToast('Gagal mengekspor PDF. Coba lagi.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-dvh p-2.5 sm:p-4 md:p-6 lg:p-8 pb-24 md:pb-8">
      {/* Main Neo-Brutalist Container */}
      <div className="mx-auto max-w-[1280px] rounded-[24px] border-2 border-[#111111] bg-micro-dots shadow-[5px_5px_0px_#111111] overflow-visible">
        {/* DESKTOP TOP HEADER */}
        <header className="hidden md:flex items-center justify-between gap-4 px-6 py-3.5 border-b-2 border-[#111111] bg-white rounded-t-[22px]">
          <div className="flex items-center gap-3 shrink-0">
            <BrandLogoMark className="w-16 h-11" />
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold tracking-tight text-[#111111] whitespace-nowrap">
                Lvara.Lab
              </span>
              <span
                className="rounded-md border-2 border-[#111111] bg-[#FAFAFA] px-2 py-0.5 text-[11px] font-extrabold tracking-wide text-[#111111] whitespace-nowrap"
                title="Lingkungan platform aktif"
              >
                {platform}
              </span>
            </div>
          </div>

          <nav className="flex items-center gap-2" aria-label="Navigasi Utama">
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
              aria-label="Database SQLite & Backup"
              title="SQLite Database, Backup JSON & PWA"
              className="min-h-[42px] px-3 py-2 rounded-xl border-2 border-[#111111] bg-white hover:bg-[#FAFAFA] text-xs font-extrabold text-[#111111] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Database className="w-4 h-4" />
              Backup
            </button>

            {/* Export Dropdown (Excel .xlsx & PDF .pdf) */}
            <div className="relative" ref={exportMenuRef}>
              <button
                type="button"
                onClick={() => setIsExportMenuOpen((v) => !v)}
                disabled={isExporting}
                aria-expanded={isExportMenuOpen}
                aria-haspopup="menu"
                className="min-h-[42px] px-3.5 py-2 rounded-xl border-2 border-[#111111] bg-[#BBF7D0] hover:bg-[#a7f3c2] text-xs font-extrabold text-[#111111] shadow-[3px_3px_0px_#111111] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 active:translate-y-0.5 cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                {isExporting ? 'Mengekspor...' : 'Export'}
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              <AnimatePresence>
                {isExportMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    role="menu"
                    className="absolute right-0 mt-2 w-56 z-50 rounded-2xl border-2 border-[#111111] bg-white p-2 shadow-[4px_4px_0px_#111111] space-y-1.5"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleExportExcel}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border-2 border-[#111111] bg-[#BBF7D0] hover:brightness-95 text-left text-xs font-extrabold text-[#111111] flex items-center gap-2.5 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-4 h-4 shrink-0" />
                      <div>
                        <div>Export Excel (.xlsx)</div>
                        <div className="text-[10px] font-medium text-[#333333]">3 sheet siap analisis</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleExportPdf}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border-2 border-[#111111] bg-[#FBCFE8] hover:brightness-95 text-left text-xs font-extrabold text-[#111111] flex items-center gap-2.5 cursor-pointer"
                    >
                      <FileText className="w-4 h-4 shrink-0" />
                      <div>
                        <div>Export PDF (.pdf)</div>
                        <div className="text-[10px] font-medium text-[#333333]">Laporan lengkap berlogo</div>
                      </div>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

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
        <header className="flex md:hidden items-center justify-between gap-2 px-4 h-14 border-b-2 border-[#111111] bg-white rounded-t-[22px]">
          <div className="flex items-center gap-2 min-w-0">
            <BrandLogoMark className="w-12 h-9" />
            <span className="text-base font-extrabold tracking-tight text-[#111111] truncate">
              Lvara.Lab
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
              aria-label="Database SQLite & Pengaturan"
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
                  Lvara.Lab · Saham · Crypto · Forex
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

            {/* Database Status & Doodle Accent */}
            <div className="flex flex-wrap items-center gap-3">
              <LoopDoodle className="hidden sm:block w-11 h-7 shrink-0" />
              <button
                type="button"
                onClick={() => setIsBackupModalOpen(true)}
                className="rounded-xl border-2 border-[#111111] bg-[#FAFAFA] hover:bg-white px-3 py-2 text-xs font-bold text-[#111111] inline-flex items-center gap-2 shadow-[2px_2px_0px_#111111] cursor-pointer"
              >
                {!isOnline ? (
                  <WifiOff className="w-3.5 h-3.5 text-[#F43F5E]" />
                ) : storageMode === 'sqlite' ? (
                  <Database className="w-3.5 h-3.5 text-[#111111]" />
                ) : (
                  <HardDrive className="w-3.5 h-3.5 text-[#111111]" />
                )}
                <span className="tabular-nums">
                  {!isOnline
                    ? 'Offline Mode'
                    : storageMode === 'sqlite'
                    ? 'SQLite Aktif'
                    : 'Tersimpan Lokal'}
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
            onClick={() => setIsMobileExportOpen(true)}
            disabled={isExporting}
            className="min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-extrabold text-[#111111] hover:bg-[#BBF7D0] cursor-pointer disabled:opacity-60"
          >
            <Download className="w-5 h-5" />
            <span>Export</span>
          </button>
        </div>
      </nav>

      {/* MOBILE EXPORT FORMAT CHOICE SHEET */}
      <AnimatePresence>
        {isMobileExportOpen && (
          <div
            className="fixed inset-0 z-50 md:hidden flex items-end bg-black/55 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label="Pilih Format Export"
          >
            <motion.div
              initial={{ y: 120, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 120, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="w-full rounded-t-[24px] border-t-2 border-x-2 border-[#111111] bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-[#111111]">
                    Pilih Format Export
                  </h2>
                  <p className="text-xs text-[#525252]">
                    Unduh laporan jurnal trading Lvara.Lab ({trades.length} trade)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileExportOpen(false)}
                  aria-label="Tutup pilihan export"
                  className="min-h-[40px] min-w-[40px] rounded-xl border-2 border-[#111111] bg-[#FAFAFA] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4 text-[#111111]" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleExportExcel}
                className="w-full min-h-[52px] px-4 rounded-xl border-2 border-[#111111] bg-[#BBF7D0] shadow-[3px_3px_0px_#111111] flex items-center gap-3 text-left cursor-pointer"
              >
                <FileSpreadsheet className="w-5 h-5 text-[#111111] shrink-0" />
                <div>
                  <div className="text-sm font-extrabold text-[#111111]">Export Excel (.xlsx)</div>
                  <div className="text-xs text-[#333333]">3 sheet: Jurnal, Analitik Aset & Strategi</div>
                </div>
              </button>

              <button
                type="button"
                onClick={handleExportPdf}
                className="w-full min-h-[52px] px-4 rounded-xl border-2 border-[#111111] bg-[#FBCFE8] shadow-[3px_3px_0px_#111111] flex items-center gap-3 text-left cursor-pointer"
              >
                <FileText className="w-5 h-5 text-[#111111] shrink-0" />
                <div>
                  <div className="text-sm font-extrabold text-[#111111]">Export PDF (.pdf)</div>
                  <div className="text-xs text-[#333333]">Laporan siap cetak lengkap dengan logo Lvara.Lab</div>
                </div>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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

      {/* BACKUP, SQLITE, PWA & MULTIPLATFORM MODAL */}
      <DataBackupModal
        isOpen={isBackupModalOpen}
        onClose={() => setIsBackupModalOpen(false)}
        trades={trades}
        platform={platform}
        isOnline={isOnline}
        lastSavedAt={lastSavedAt}
        storageMode={storageMode}
        dbMeta={dbMeta}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isIOS={isIOS}
        onInstallPWA={install}
        onExportExcel={handleExportExcel}
        onExportPdf={handleExportPdf}
        onImportTrades={handleImportTrades}
        onResetSample={handleResetSample}
      />
    </div>
  );
}
