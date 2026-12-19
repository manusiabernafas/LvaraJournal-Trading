import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { TradeRecord } from '@/types/trade';
import {
  computeAssetComparison,
  computeMetrics,
  computePsychologyBreakdown,
  computeStrategyBreakdown,
  formatCurrency,
} from '@/lib/analytics';

export interface PdfExportResult {
  ok: boolean;
  filename: string;
  method: 'web-download' | 'native-share' | 'blob-fallback';
  message: string;
}

function getLocalDateStamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDetailSpesifik(t: TradeRecord): string {
  if (t.assetClass === 'Saham') {
    const lot = t.stockLots ?? 0;
    const shares = t.stockShares ?? lot * 100;
    return `${lot} Lot (${shares} lbr) · ${t.broker || '-'}`;
  }
  if (t.assetClass === 'Crypto') {
    const mode = t.cryptoMode || 'Spot';
    const lev = mode === 'Futures' ? `${t.leverage ?? 1}x` : '1x';
    return `${mode} · ${lev}`;
  }
  const pips = t.pips ?? 0;
  return `${t.forexLots ?? 0} Lot · ${pips >= 0 ? `+${pips}` : pips} pips · ${t.forexSession || '-'}`;
}

async function loadLogoDataUrl(): Promise<{ dataUrl: string; aspect: number } | null> {
  if (typeof window === 'undefined') return null;
  try {
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('logo load failed'));
      img.src = '/assets/lvara-lab-logo.png';
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);
    return {
      dataUrl: canvas.toDataURL('image/png'),
      aspect: img.naturalWidth / Math.max(1, img.naturalHeight),
    };
  } catch {
    return null;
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

export async function exportTradesToPdf(trades: TradeRecord[]): Promise<PdfExportResult> {
  const dateStamp = getLocalDateStamp();
  const filename = `Lvara-Lab-${dateStamp}.pdf`;

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth();
  const margin = 32;

  // Neo-Brutalist Acid Lime Header Banner
  doc.setFillColor(17, 17, 17); // #111111 shadow
  doc.roundedRect(margin + 3, 25, pageW - margin * 2, 66, 10, 10, 'F');
  doc.setFillColor(214, 248, 41); // #D6F829 Acid Lime
  doc.setDrawColor(17, 17, 17);
  doc.setLineWidth(2);
  doc.roundedRect(margin, 22, pageW - margin * 2, 66, 10, 10, 'FD');

  const logo = await loadLogoDataUrl();
  let textStartX = margin + 16;
  if (logo) {
    const logoH = 44;
    const logoW = Math.min(92, logoH * logo.aspect);
    doc.addImage(logo.dataUrl, 'PNG', margin + 14, 33, logoW, logoH);
    textStartX = margin + 24 + logoW;
  }

  doc.setTextColor(17, 17, 17);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Lvara.Lab — Laporan Trading Journal', textStartX, 49);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `Saham · Crypto · Forex  |  Diekspor: ${dateStamp}  |  Total: ${trades.length} Transaksi`,
    textStartX,
    68
  );

  // KPI Summary Strip
  const m = computeMetrics(trades);
  const kpis = [
    { label: 'Total Net PnL', value: formatCurrency(m.totalNetPnl), sub: `${m.wins} Win · ${m.losses} Loss` },
    { label: 'Win Rate', value: `${m.winRate.toFixed(1)}%`, sub: `${m.wins} dari ${m.totalTrades} trade` },
    { label: 'Profit Factor', value: m.profitFactor >= 99 ? '∞' : m.profitFactor.toFixed(2), sub: `Gross +${formatCurrency(m.grossProfit, false)} / -${formatCurrency(m.grossLoss, false)}` },
    { label: 'Avg R:R', value: m.avgRR >= 0 ? `1 : ${m.avgRR.toFixed(2)}` : `${m.avgRR.toFixed(2)}R`, sub: 'Rata-rata imbal hasil' },
  ];

  const kpiGap = 10;
  const kpiW = (pageW - margin * 2 - kpiGap * 3) / 4;
  let cursorY = 104;

  kpis.forEach((k, idx) => {
    const kx = margin + idx * (kpiW + kpiGap);
    doc.setFillColor(250, 250, 250);
    doc.setDrawColor(17, 17, 17);
    doc.setLineWidth(1.4);
    doc.roundedRect(kx, cursorY, kpiW, 56, 8, 8, 'FD');

    doc.setTextColor(82, 82, 82);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(k.label, kx + 10, cursorY + 16);

    doc.setTextColor(k.label === 'Total Net PnL' && m.totalNetPnl < 0 ? 244 : 17, k.label === 'Total Net PnL' && m.totalNetPnl < 0 ? 63 : 17, k.label === 'Total Net PnL' && m.totalNetPnl < 0 ? 94 : 17);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text(k.value, kx + 10, cursorY + 35);

    doc.setTextColor(82, 82, 82);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(k.sub, kx + 10, cursorY + 48);
  });

  cursorY += 72;

  // Table 1: Analitik Per Aset
  const assetRows = computeAssetComparison(trades).map((a) => [
    a.label,
    String(a.totalTrades),
    `${a.wins} / ${a.losses}`,
    `${a.winRate.toFixed(1)}%`,
    formatCurrency(a.totalNetPnl),
    a.profitFactor >= 99 ? '∞' : a.profitFactor.toFixed(2),
    `${a.avgRR.toFixed(2)}R`,
  ]);

  const halfW = (pageW - margin * 2 - 14) / 2;

  doc.setTextColor(17, 17, 17);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Analitik Per Aset', margin, cursorY);
  doc.text('Evaluasi Kondisi Psikologi', margin + halfW + 14, cursorY);

  autoTable(doc, {
    startY: cursorY + 6,
    margin: { left: margin, right: pageW - margin - halfW },
    head: [['Aset', 'Trade', 'W/L', 'WR', 'Net PnL', 'PF', 'Avg R:R']],
    body: assetRows,
    theme: 'grid',
    styles: {
      fontSize: 8,
      textColor: [17, 17, 17],
      lineColor: [17, 17, 17],
      lineWidth: 0.7,
      cellPadding: 4.5,
    },
    headStyles: {
      fillColor: [186, 230, 253], // #BAE6FD
      textColor: [17, 17, 17],
      fontStyle: 'bold',
    },
    columnStyles: {
      4: { halign: 'right', fontStyle: 'bold' },
      1: { halign: 'center' },
      2: { halign: 'center' },
      3: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
    },
  });

  const leftAfterY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? cursorY + 90;

  const psyRows = computePsychologyBreakdown(trades).map((p) => [
    p.label,
    String(p.totalTrades),
    `${p.winRate.toFixed(0)}%`,
    formatCurrency(p.totalNetPnl),
    `${p.avgRR.toFixed(2)}R`,
  ]);

  autoTable(doc, {
    startY: cursorY + 6,
    margin: { left: margin + halfW + 14, right: margin },
    head: [['Psikologi', 'Trade', 'WR', 'Net PnL', 'Avg R:R']],
    body: psyRows,
    theme: 'grid',
    styles: {
      fontSize: 8,
      textColor: [17, 17, 17],
      lineColor: [17, 17, 17],
      lineWidth: 0.7,
      cellPadding: 4.5,
    },
    headStyles: {
      fillColor: [251, 207, 232], // #FBCFE8
      textColor: [17, 17, 17],
      fontStyle: 'bold',
    },
    columnStyles: {
      1: { halign: 'center' },
      2: { halign: 'right' },
      3: { halign: 'right', fontStyle: 'bold' },
      4: { halign: 'right' },
    },
  });

  const rightAfterY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? cursorY + 90;
  cursorY = Math.max(leftAfterY, rightAfterY) + 18;

  // Table 2: Performa Setup Strategi
  const stratRows = computeStrategyBreakdown(trades).map((s) => [
    s.label,
    String(s.totalTrades),
    `${s.wins} / ${s.losses}`,
    `${s.winRate.toFixed(1)}%`,
    formatCurrency(s.totalNetPnl),
    `${s.avgRR.toFixed(2)}R`,
  ]);

  doc.setTextColor(17, 17, 17);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Performa Setup Strategi', margin, cursorY);

  autoTable(doc, {
    startY: cursorY + 6,
    margin: { left: margin, right: margin },
    head: [['Setup Strategi', 'Total Trade', 'Win / Loss', 'Win Rate', 'Net PnL', 'Avg R:R']],
    body: stratRows.length > 0 ? stratRows : [['Belum ada data strategi', '-', '-', '-', '-', '-']],
    theme: 'grid',
    styles: {
      fontSize: 8,
      textColor: [17, 17, 17],
      lineColor: [17, 17, 17],
      lineWidth: 0.7,
      cellPadding: 4.5,
    },
    headStyles: {
      fillColor: [187, 247, 208], // #BBF7D0
      textColor: [17, 17, 17],
      fontStyle: 'bold',
    },
    columnStyles: {
      1: { halign: 'center' },
      2: { halign: 'center' },
      3: { halign: 'right' },
      4: { halign: 'right', fontStyle: 'bold' },
      5: { halign: 'right' },
    },
  });

  cursorY = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? cursorY + 80) + 18;

  // Table 3: Full Trade Journal
  doc.setTextColor(17, 17, 17);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Riwayat Jurnal Trading Lengkap', margin, cursorY);

  const sortedTrades = [...trades].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );

  const journalRows = sortedTrades.map((t, idx) => [
    String(idx + 1),
    t.date.replace('T', ' '),
    t.assetClass,
    `${t.symbol} (${t.direction})`,
    `${t.entryPrice.toLocaleString('en-US')} / ${t.exitPrice.toLocaleString('en-US')}`,
    formatCurrency(t.netPnl),
    `${t.rrRatio >= 0 ? '+' : ''}${t.rrRatio.toFixed(1)}R`,
    `${t.strategy} · ${t.psychology}`,
    formatDetailSpesifik(t),
    t.notes || '-',
  ]);

  autoTable(doc, {
    startY: cursorY + 6,
    margin: { left: margin, right: margin },
    head: [['#', 'Tanggal', 'Aset', 'Simbol', 'Entry / Exit', 'Net PnL', 'R:R', 'Setup & Psikologi', 'Detail', 'Catatan']],
    body: journalRows.length > 0 ? journalRows : [['-', '-', '-', 'Belum ada transaksi', '-', '-', '-', '-', '-', '-']],
    theme: 'grid',
    styles: {
      fontSize: 7.2,
      textColor: [17, 17, 17],
      lineColor: [17, 17, 17],
      lineWidth: 0.6,
      cellPadding: 3.5,
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [17, 17, 17],
      textColor: [214, 248, 41],
      fontStyle: 'bold',
    },
    didParseCell(hookData) {
      if (hookData.section === 'body' && hookData.column.index === 5) {
        const text = String(hookData.cell.raw ?? '');
        if (text.startsWith('-')) {
          hookData.cell.styles.textColor = [244, 63, 94];
          hookData.cell.styles.fontStyle = 'bold';
        } else if (text.startsWith('+')) {
          hookData.cell.styles.textColor = [17, 17, 17];
          hookData.cell.styles.fontStyle = 'bold';
        }
      }
    },
    columnStyles: {
      0: { cellWidth: 22, halign: 'center' },
      1: { cellWidth: 74 },
      2: { cellWidth: 42 },
      3: { cellWidth: 76, fontStyle: 'bold' },
      4: { cellWidth: 76, halign: 'right' },
      5: { cellWidth: 56, halign: 'right' },
      6: { cellWidth: 36, halign: 'right' },
      7: { cellWidth: 96 },
      8: { cellWidth: 100 },
    },
  });

  // Page footer numbering
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text(
      `Lvara.Lab Trading Journal · Halaman ${i} dari ${pageCount}`,
      pageW - margin,
      doc.internal.pageSize.getHeight() - 14,
      { align: 'right' }
    );
  }

  // Native mobile share fallback for Capacitor
  const win = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : null;
  const cap = win?.Capacitor as { isNativePlatform?: () => boolean } | undefined;
  if (cap?.isNativePlatform?.()) {
    try {
      const pdfBlob = doc.output('blob');
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        const file = new File([pdfBlob], filename, { type: 'application/pdf' });
        if (!navigator.canShare || navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: filename,
            text: 'Laporan PDF Trading Journal Lvara.Lab',
          });
          return {
            ok: true,
            filename,
            method: 'native-share',
            message: `File ${filename} siap dibagikan/disimpan.`,
          };
        }
      }
      triggerBlobDownload(pdfBlob, filename);
      return {
        ok: true,
        filename,
        method: 'blob-fallback',
        message: `Berhasil mengekspor ${filename}.`,
      };
    } catch {
      // Fall through safely to standard save
    }
  }

  try {
    doc.save(filename);
    return {
      ok: true,
      filename,
      method: 'web-download',
      message: `Berhasil mengunduh ${filename}.`,
    };
  } catch {
    const pdfBlob = doc.output('blob');
    triggerBlobDownload(pdfBlob, filename);
    return {
      ok: true,
      filename,
      method: 'blob-fallback',
      message: `Berhasil mengekspor ${filename} melalui fallback.`,
    };
  }
}
