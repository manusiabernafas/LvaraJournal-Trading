import { NextResponse } from 'next/server';
import { getDatabaseStats, resetTradesToSample } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const trades = resetTradesToSample();
    const meta = getDatabaseStats();
    return NextResponse.json({ trades, meta });
  } catch (err) {
    console.error('SQLite POST /api/trades/reset error:', err);
    return NextResponse.json(
      { error: 'Gagal mereset database SQLite.' },
      { status: 500 }
    );
  }
}
