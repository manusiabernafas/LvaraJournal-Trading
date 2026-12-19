import { NextRequest, NextResponse } from 'next/server';
import { getDatabaseStats, importTradesBulk, listTrades } from '@/lib/db';
import { validateTradePayload } from '@/lib/tradeValidation';
import type { TradeRecord } from '@/types/trade';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_IMPORT_ITEMS = 5000;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawList = Array.isArray(body?.trades) ? body.trades : null;
    const mode = body?.mode === 'replace' ? 'replace' : 'merge';

    if (!rawList || rawList.length === 0) {
      return NextResponse.json(
        { error: 'Daftar transaksi impor kosong atau tidak valid.' },
        { status: 400 }
      );
    }

    if (rawList.length > MAX_IMPORT_ITEMS) {
      return NextResponse.json(
        { error: `Maksimal ${MAX_IMPORT_ITEMS} transaksi per impor.` },
        { status: 400 }
      );
    }

    const validTrades: TradeRecord[] = [];
    for (const item of rawList) {
      const checked = validateTradePayload(item);
      if (checked.ok) {
        validTrades.push(checked.data);
      }
    }

    if (validTrades.length === 0) {
      return NextResponse.json(
        { error: 'Tidak ada data transaksi valid dalam file impor.' },
        { status: 400 }
      );
    }

    const result = importTradesBulk(validTrades, mode);
    const trades = listTrades();
    const meta = getDatabaseStats();
    return NextResponse.json({ ...result, trades, meta });
  } catch (err) {
    console.error('SQLite POST /api/trades/import error:', err);
    return NextResponse.json(
      { error: 'Gagal mengimpor data ke SQLite.' },
      { status: 500 }
    );
  }
}
