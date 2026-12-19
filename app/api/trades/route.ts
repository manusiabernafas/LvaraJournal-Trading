import { NextRequest, NextResponse } from 'next/server';
import { getDatabaseStats, listTrades, upsertTrade } from '@/lib/db';
import { validateTradePayload } from '@/lib/tradeValidation';
import type { AssetClass } from '@/types/trade';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ALLOWED_ASSETS = new Set<AssetClass>(['Saham', 'Crypto', 'Forex']);

export async function GET(req: NextRequest) {
  try {
    const assetParam = req.nextUrl.searchParams.get('assetClass') as AssetClass | null;
    const filter = assetParam && ALLOWED_ASSETS.has(assetParam) ? assetParam : undefined;
    const trades = listTrades(filter);
    const meta = getDatabaseStats();
    return NextResponse.json({ trades, meta });
  } catch (err) {
    console.error('SQLite GET /api/trades error:', err);
    return NextResponse.json(
      { error: 'Gagal membaca database SQLite.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validation = validateTradePayload(body);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }
    const saved = upsertTrade(validation.data);
    const meta = getDatabaseStats();
    return NextResponse.json({ trade: saved, meta }, { status: 201 });
  } catch (err) {
    console.error('SQLite POST /api/trades error:', err);
    return NextResponse.json(
      { error: 'Gagal menyimpan transaksi ke SQLite.' },
      { status: 500 }
    );
  }
}
