import { NextRequest, NextResponse } from 'next/server';
import { deleteTradeById, getDatabaseStats, upsertTrade } from '@/lib/db';
import { isValidTradeId, validateTradePayload } from '@/lib/tradeValidation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!isValidTradeId(id)) {
      return NextResponse.json({ error: 'ID transaksi tidak valid.' }, { status: 400 });
    }

    const body = await req.json();
    const validation = validateTradePayload(body, id);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const updated = upsertTrade(validation.data);
    const meta = getDatabaseStats();
    return NextResponse.json({ trade: updated, meta });
  } catch (err) {
    console.error('SQLite PUT /api/trades/[id] error:', err);
    return NextResponse.json(
      { error: 'Gagal memperbarui transaksi di SQLite.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!isValidTradeId(id)) {
      return NextResponse.json({ error: 'ID transaksi tidak valid.' }, { status: 400 });
    }

    const deleted = deleteTradeById(id);
    if (!deleted) {
      return NextResponse.json({ error: 'Transaksi tidak ditemukan.' }, { status: 404 });
    }
    const meta = getDatabaseStats();
    return NextResponse.json({ ok: true, id, meta });
  } catch (err) {
    console.error('SQLite DELETE /api/trades/[id] error:', err);
    return NextResponse.json(
      { error: 'Gagal menghapus transaksi dari SQLite.' },
      { status: 500 }
    );
  }
}
