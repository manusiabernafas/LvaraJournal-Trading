'use client';

import React, { useRef, useState } from 'react';
import type { PlatformRuntime, TradeRecord } from '@/types/trade';
import {
  Download,
  FileSpreadsheet,
  HardDrive,
  RotateCcw,
  Smartphone,
  Upload,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';

interface DataBackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  trades: TradeRecord[];
  platform: PlatformRuntime;
  isOnline: boolean;
  lastSavedAt: string | null;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstallPWA: () => Promise<boolean>;
  onExportExcel: () => Promise<void>;
  onImportTrades: (incoming: TradeRecord[], mode: 'replace' | 'merge') => void;
  onResetSample: () => void;
}

export function DataBackupModal({
  isOpen,
  onClose,
  trades,
  platform,
  isOnline,
  lastSavedAt,
  isInstallable,
  isInstalled,
  isIOS,
  onInstallPWA,
  onExportExcel,
  onImportTrades,
  onResetSample,
}: DataBackupModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMode, setImportMode] = useState<'replace' | 'merge'>('merge');
  const [confirmReset, setConfirmReset] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleExportJSON = () => {
    const payload = {
      app: 'Lvara,Journal',
      exportedAt: new Date().toISOString(),
      version: 1,
      trades,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const dateStamp = new Date().toISOString().slice(0, 10);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Lvara-Journal-Backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 500);
    setFeedback({ type: 'ok', text: `Backup JSON (${trades.length} trade) berhasil diunduh.` });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw);
      const list = Array.isArray(parsed) ? parsed : parsed?.trades;
      if (!Array.isArray(list)) {
        setFeedback({ type: 'err', text: 'Format file JSON tidak valid.' });
        return;
      }
      const sanitized: TradeRecord[] = list.filter(
        (item) =>
          item &&
          typeof item.symbol === 'string' &&
          typeof item.assetClass === 'string' &&
          typeof item.netPnl === 'number'
      );
      if (sanitized.length === 0) {
        setFeedback({ type: 'err', text: 'Tidak ditemukan data trade valid dalam file.' });
        return;
      }
      onImportTrades(sanitized, importMode);
      setFeedback({
        type: 'ok',
        text: `Berhasil mengimpor ${sanitized.length} trade (${importMode === 'replace' ? 'timpa' : 'gabung'}).`,
      });
    } catch {
      setFeedback({ type: 'err', text: 'Gagal membaca file JSON backup.' });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/55 backdrop-blur-xs p-0 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backup-modal-title"
    >
      <div className="w-full max-w-xl max-h-[90dvh] flex flex-col rounded-t-[24px] md:rounded-[24px] border-2 border-[#111111] bg-white shadow-[5px_5px_0px_#111111] overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b-2 border-[#111111] bg-[#FAFAFA]">
          <div>
            <h2 id="backup-modal-title" className="text-lg font-extrabold text-[#111111]">
              Offline Storage, Backup & PWA
            </h2>
            <p className="text-xs text-[#525252]">
              Kelola penyimpanan lokal, cadangan JSON, ekspor Excel, dan instalasi aplikasi.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan"
            className="min-h-[40px] min-w-[40px] rounded-xl border-2 border-[#111111] bg-white hover:bg-[#FBCFE8] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5 text-[#111111]" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          {feedback && (
            <div
              className={`rounded-xl border-2 border-[#111111] px-3.5 py-2.5 text-xs font-bold ${
                feedback.type === 'ok' ? 'bg-[#BBF7D0] text-[#111111]' : 'bg-[#FFF1F2] text-[#F43F5E]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Status Penyimpanan Lokal */}
          <div className="rounded-xl border-2 border-[#111111] bg-[#FAFAFA] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#111111]">
                <HardDrive className="w-4 h-4" />
                <span>Sinkronisasi Lokal (Offline-First)</span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#111111]">
                {isOnline ? (
                  <>
                    <Wifi className="w-3.5 h-3.5" /> Online
                  </>
                ) : (
                  <>
                    <WifiOff className="w-3.5 h-3.5 text-[#F43F5E]" /> Mode Offline
                  </>
                )}
              </span>
            </div>
            <p className="text-xs text-[#525252] tabular-nums">
              Platform aktif: <strong className="text-[#111111]">{platform}</strong> · Tersimpan{' '}
              <strong className="text-[#111111]">{trades.length} transaksi</strong> di{' '}
              <code>localStorage</code>
              {lastSavedAt ? ` · Pembaruan terakhir: ${lastSavedAt}` : ''}
            </p>
          </div>

          {/* PWA Install Section */}
          {!isInstalled && (isInstallable || isIOS) && (
            <div className="rounded-xl border-2 border-[#111111] bg-[#D6F829] p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#111111]">
                <Smartphone className="w-4 h-4" />
                <span>Pasang Lvara,Journal sebagai Aplikasi (PWA)</span>
              </div>
              <p className="text-xs text-[#111111]">
                Akses instan layar penuh dan tetap berfungsi mulus tanpa koneksi internet.
              </p>
              {isInstallable ? (
                <button
                  type="button"
                  onClick={onInstallPWA}
                  className="min-h-[42px] px-4 py-2 rounded-xl border-2 border-[#111111] bg-white text-xs font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] cursor-pointer"
                >
                  Install Aplikasi Sekarang
                </button>
              ) : (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowIOSGuide((v) => !v)}
                    className="min-h-[42px] px-4 py-2 rounded-xl border-2 border-[#111111] bg-white text-xs font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] cursor-pointer"
                  >
                    Panduan Pasang di iPhone / iPad
                  </button>
                  {showIOSGuide && (
                    <ol className="mt-2.5 list-decimal list-inside text-xs text-[#111111] space-y-1 bg-white/80 rounded-lg p-3 border border-[#111111]">
                      <li>Ketuk tombol <strong>Share</strong> di bilah Safari.</li>
                      <li>Gulir ke bawah lalu pilih <strong>Add to Home Screen</strong>.</li>
                      <li>Ketuk <strong>Add</strong> di pojok kanan atas.</li>
                    </ol>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Export / Import JSON & Excel */}
          <div className="rounded-xl border-2 border-[#111111] bg-white p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-[#111111]">
              Ekspor & Impor Data
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onExportExcel}
                className="min-h-[44px] px-4 py-2 rounded-xl border-2 border-[#111111] bg-[#BBF7D0] text-xs font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] flex items-center justify-center gap-2 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Export Excel (.xlsx)
              </button>

              <button
                type="button"
                onClick={handleExportJSON}
                className="min-h-[44px] px-4 py-2 rounded-xl border-2 border-[#111111] bg-[#BAE6FD] text-xs font-extrabold text-[#111111] shadow-[2px_2px_0px_#111111] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Export Backup JSON
              </button>
            </div>

            <div className="pt-2 border-t border-[#111111]/15 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#111111]">
                  Impor Backup JSON:
                </span>
                <div className="flex items-center gap-2 text-xs">
                  <label className="inline-flex items-center gap-1 cursor-pointer font-bold">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'merge'}
                      onChange={() => setImportMode('merge')}
                    />
                    Gabungkan
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer font-bold">
                    <input
                      type="radio"
                      name="importMode"
                      checked={importMode === 'replace'}
                      onChange={() => setImportMode('replace')}
                    />
                    Timpa Semua
                  </label>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl border-2 border-[#111111] bg-[#FAFAFA] hover:bg-[#DDD6FE] text-xs font-extrabold text-[#111111] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Pilih File Backup (.json)
              </button>
            </div>
          </div>

          {/* Reset Data Contoh */}
          <div className="rounded-xl border-2 border-[#111111] bg-[#FFF1F2] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-[#111111]">
                Reset Data Contoh
              </h3>
              <p className="text-xs text-[#525252]">
                Kembalikan jurnal ke 12 data contoh awal Saham, Crypto, & Forex.
              </p>
            </div>
            {confirmReset ? (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onResetSample();
                    setConfirmReset(false);
                    setFeedback({ type: 'ok', text: 'Data contoh berhasil dipulihkan.' });
                  }}
                  className="min-h-[40px] px-3 rounded-xl border-2 border-[#111111] bg-[#F43F5E] text-white text-xs font-extrabold cursor-pointer"
                >
                  Ya, Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[40px] px-3 rounded-xl border-2 border-[#111111] bg-white text-[#111111] text-xs font-bold cursor-pointer"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[40px] px-3.5 rounded-xl border-2 border-[#111111] bg-white text-xs font-extrabold text-[#111111] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Contoh
              </button>
            )}
          </div>

          {/* Multiplatform Build Note */}
          <div className="rounded-xl border-2 border-dashed border-[#111111]/40 bg-[#FAFAFA] p-3.5 text-xs text-[#525252]">
            <strong className="text-[#111111]">Build Capacitor & Tauri:</strong>{' '}
            Gunakan <code className="font-mono-data text-[#111111]">STATIC_EXPORT=true npm run build</code>{' '}
            untuk menghasilkan direktori statis <code className="font-mono-data text-[#111111]">/out</code>{' '}
            (mengaktifkan <code className="font-mono-data text-[#111111]">output: &apos;export&apos;</code> dan{' '}
            <code className="font-mono-data text-[#111111]">images.unoptimized: true</code>).
          </div>
        </div>
      </div>
    </div>
  );
}
