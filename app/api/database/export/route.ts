import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { getDb, getSQLiteDbPath } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const db = getDb();
    // Flush WAL changes so the downloaded .sqlite file is self-contained and complete
    try {
      db.exec('PRAGMA wal_checkpoint(FULL);');
    } catch {
      // Ignore if WAL not active
    }

    const dataDir = path.resolve(process.cwd(), 'data');
    const dbPath = path.resolve(getSQLiteDbPath());
    if (!dbPath.startsWith(dataDir + path.sep)) {
      return NextResponse.json(
        { error: 'Akses file database ditolak.' },
        { status: 403 }
      );
    }

    const fileBuffer = fs.readFileSync(dbPath);
    const filename = path.basename(dbPath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.sqlite3',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('SQLite export error:', err);
    return NextResponse.json(
      { error: 'Gagal mengunduh file database SQLite.' },
      { status: 500 }
    );
  }
}
