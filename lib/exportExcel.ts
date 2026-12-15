import * as XLSX from 'xlsx';
import type { TradeRecord } from '@/types/trade';
import {
  computeAssetComparison,
  computeMetrics,
  computePsychologyBreakdown,
  computeStrategyBreakdown,
} from '@/lib/analytics';

export interface ExportResult {
  ok: boolean;
  filename: string;
  method: 'web-download' | 'native-share' | 'blob-fallback';
  message: string;
}

function formatDetailSpesifik(t: TradeRecord): string {
  if (t.assetClass === 'Saham') {
    const lot = t.stockLots ?? 0;
    const shares = t.stockShares ?? lot * 100;
    const broker = t.broker || '-';
    return `${lot} Lot (${shares} lbr) · ${broker}`;
  }
  if (t.assetClass === 'Crypto') {
    const mode = t.cryptoMode || 'Spot';
    const lev = mode === 'Futures' ? `${t.leverage ?? 1}x` : '1x';
    return `${mode} · Leverage ${lev}`;
  }
  const lot = t.forexLots ?? 0;
  const pips = t.pips ?? 0;
  const session = t.forexSession || '-';
  return `${lot} Lot · ${pips >= 0 ? `+${pips}` : pips} Pips · Sesi ${session}`;
}

function getLocalDateStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function exportTradesToExcel(trades: TradeRecord[]): Promise<ExportResult> {
  const filename = `Lvara-Journal-${getLocalDateStamp()}.xlsx`;

  // Sheet 1: Jurnal_Trading
  const sortedTrades = [...trades].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  const jurnalRows = sortedTrades.map((t, idx) => ({
    No: idx + 1,
    Tanggal: t.date.replace('T', ' '),
    Kelas_Aset: t.assetClass,
    Simbol: t.symbol,
    Arah: t.direction,
    Entry: t.entryPrice,
    Exit: t.exitPrice,
    Net_PnL_USD: Number(t.netPnl.toFixed(2)),
    RR_Ratio: Number(t.rrRatio.toFixed(2)),
    Setup_Strategi: t.strategy,
    Psikologi: t.psychology,
    Detail_Aset: formatDetailSpesifik(t),
    Lot_Saham: t.assetClass === 'Saham' ? (t.stockLots ?? '') : '',
    Sekuritas: t.assetClass === 'Saham' ? (t.broker ?? '') : '',
    Mode_Crypto: t.assetClass === 'Crypto' ? (t.cryptoMode ?? '') : '',
    Leverage: t.assetClass === 'Crypto' ? (t.leverage ?? 1) : '',
    Lot_Forex: t.assetClass === 'Forex' ? (t.forexLots ?? '') : '',
    Pips: t.assetClass === 'Forex' ? (t.pips ?? '') : '',
    Sesi_Pasar: t.assetClass === 'Forex' ? (t.forexSession ?? '') : '',
    Catatan: t.notes,
  }));

  const wsJurnal = XLSX.utils.json_to_sheet(
    jurnalRows.length > 0
      ? jurnalRows
      : [{ Info: 'Belum ada data transaksi tercatat.' }]
  );
  wsJurnal['!cols'] = [
    { wch: 5 },
    { wch: 18 },
    { wch: 12 },
    { wch: 12 },
    { wch: 8 },
    { wch: 12 },
    { wch: 12 },
    { wch: 14 },
    { wch: 10 },
    { wch: 20 },
    { wch: 12 },
    { wch: 28 },
    { wch: 10 },
    { wch: 14 },
    { wch: 12 },
    { wch: 10 },
    { wch: 10 },
    { wch: 10 },
    { wch: 14 },
    { wch: 42 },
  ];

  // Sheet 2: Analitik_Per_Aset
  const overall = computeMetrics(trades);
  const perAsset = computeAssetComparison(trades);
  const assetRows = [
    {
      Kategori: 'Semua Aset',
      Total_Trade: overall.totalTrades,
      Win: overall.wins,
      Loss: overall.losses,
      Win_Rate_Persen: Number(overall.winRate.toFixed(2)),
      Total_Net_PnL_USD: Number(overall.totalNetPnl.toFixed(2)),
      Profit_Factor: Number(overall.profitFactor.toFixed(2)),
      Avg_RR: Number(overall.avgRR.toFixed(2)),
    },
    ...perAsset.map((a) => ({
      Kategori: a.label,
      Total_Trade: a.totalTrades,
      Win: a.wins,
      Loss: a.losses,
      Win_Rate_Persen: Number(a.winRate.toFixed(2)),
      Total_Net_PnL_USD: Number(a.totalNetPnl.toFixed(2)),
      Profit_Factor: Number(a.profitFactor.toFixed(2)),
      Avg_RR: Number(a.avgRR.toFixed(2)),
    })),
  ];

  const wsAsset = XLSX.utils.json_to_sheet(assetRows);
  wsAsset['!cols'] = [
    { wch: 16 },
    { wch: 12 },
    { wch: 8 },
    { wch: 8 },
    { wch: 16 },
    { wch: 18 },
    { wch: 14 },
    { wch: 10 },
  ];

  // Sheet 3: Evaluasi_Strategi (Gabungan Setup + Psikologi)
  const strategies = computeStrategyBreakdown(trades).map((s) => ({
    Dimensi: 'Setup Strategi',
    Nama: s.label,
    Total_Trade: s.totalTrades,
    Win: s.wins,
    Loss: s.losses,
    Win_Rate_Persen: Number(s.winRate.toFixed(2)),
    Total_Net_PnL_USD: Number(s.totalNetPnl.toFixed(2)),
    Avg_RR: Number(s.avgRR.toFixed(2)),
  }));

  const psychologies = computePsychologyBreakdown(trades).map((p) => ({
    Dimensi: 'Kondisi Psikologi',
    Nama: p.label,
    Total_Trade: p.totalTrades,
    Win: p.wins,
    Loss: p.losses,
    Win_Rate_Persen: Number(p.winRate.toFixed(2)),
    Total_Net_PnL_USD: Number(p.totalNetPnl.toFixed(2)),
    Avg_RR: Number(p.avgRR.toFixed(2)),
  }));

  const evalRows = [...strategies, ...psychologies];
  const wsEval = XLSX.utils.json_to_sheet(
    evalRows.length > 0 ? evalRows : [{ Info: 'Belum ada evaluasi strategi.' }]
  );
  wsEval['!cols'] = [
    { wch: 20 },
    { wch: 22 },
    { wch: 12 },
    { wch: 8 },
    { wch: 8 },
    { wch: 16 },
    { wch: 18 },
    { wch: 10 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsJurnal, 'Jurnal_Trading');
  XLSX.utils.book_append_sheet(wb, wsAsset, 'Analitik_Per_Aset');
  XLSX.utils.book_append_sheet(wb, wsEval, 'Evaluasi_Strategi');

  // Deteksi lingkungan Capacitor Native atau mobile share secara aman tanpa crash jika plugin belum terpasang
  const win = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : null;
  const cap = win?.Capacitor as { isNativePlatform?: () => boolean } | undefined;
  const isCapacitorNative = Boolean(cap?.isNativePlatform?.());

  if (isCapacitorNative) {
    try {
      const base64Data = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
      const byteChars = atob(base64Data);
      const byteNums = new Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) {
        byteNums[i] = byteChars.charCodeAt(i);
      }
      const blob = new Blob([new Uint8Array(byteNums)], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });

      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        const file = new File([blob], filename, {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: filename,
            text: 'Ekspor Jurnal Trading Lvara,Journal',
          });
          return {
            ok: true,
            filename,
            method: 'native-share',
            message: `File ${filename} siap dibagikan/disimpan di perangkat.`,
          };
        }
      }

      triggerBlobDownload(blob, filename);
      return {
        ok: true,
        filename,
        method: 'blob-fallback',
        message: `File ${filename} diekspor melalui fallback penyimpanan perangkat.`,
      };
    } catch {
      // Fallback aman ke array buffer download bila Web Share dibatalkan atau tidak tersedia
    }
  }

  try {
    XLSX.writeFile(wb, filename);
    return {
      ok: true,
      filename,
      method: 'web-download',
      message: `Berhasil mengunduh ${filename} (3 sheet).`,
    };
  } catch {
    const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([out], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    triggerBlobDownload(blob, filename);
    return {
      ok: true,
      filename,
      method: 'blob-fallback',
      message: `Berhasil mengekspor ${filename} melalui unduhan fallback.`,
    };
  }
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1000);
}
