import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SAMPLE_TRADES } from '@/lib/sampleTrades';
import type {
  AssetClass,
  CryptoMarketType,
  ForexSession,
  PsychologyState,
  TradeDirection,
  TradeRecord,
} from '@/types/trade';

const DATA_DIR = path.resolve(process.cwd(), 'data');

export function getSQLiteDbPath(): string {
  const configured = process.env.SQLITE_DB_PATH?.trim();
  if (!configured) {
    return path.resolve(DATA_DIR, 'lvara-journal.sqlite');
  }
  const baseName = path.basename(configured);
  const safeName = baseName.endsWith('.sqlite') || baseName.endsWith('.db')
    ? baseName
    : 'lvara-journal.sqlite';
  const resolved = path.resolve(DATA_DIR, safeName);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Lokasi file SQLite tidak diizinkan.');
  }
  return resolved;
}

const SCHEMA_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS trades (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  asset_class TEXT NOT NULL CHECK (asset_class IN ('Saham', 'Crypto', 'Forex')),
  symbol TEXT NOT NULL,
  direction TEXT NOT NULL CHECK (direction IN ('BUY', 'SELL')),
  entry_price REAL NOT NULL CHECK (entry_price > 0),
  exit_price REAL NOT NULL CHECK (exit_price > 0),
  net_pnl REAL NOT NULL,
  rr_ratio REAL NOT NULL DEFAULT 0,
  strategy TEXT NOT NULL DEFAULT 'Manual Setup',
  psychology TEXT NOT NULL CHECK (psychology IN ('Disiplin', 'Tenang', 'FOMO', 'Revenge')),
  notes TEXT NOT NULL DEFAULT '',
  stock_lots REAL,
  stock_shares REAL,
  broker TEXT,
  crypto_mode TEXT CHECK (crypto_mode IS NULL OR crypto_mode IN ('Spot', 'Futures')),
  leverage REAL,
  forex_lots REAL,
  pips REAL,
  forex_session TEXT CHECK (forex_session IS NULL OR forex_session IN ('Asia', 'London', 'New York', 'Overlap')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_trades_date ON trades (date DESC);
CREATE INDEX IF NOT EXISTS idx_trades_asset_class ON trades (asset_class);
CREATE INDEX IF NOT EXISTS idx_trades_psychology ON trades (psychology);

CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

declare global {
  var __lvaraSqliteDb: DatabaseSync | undefined;
}

function rowToTrade(row: Record<string, unknown>): TradeRecord {
  const trade: TradeRecord = {
    id: String(row.id),
    date: String(row.date),
    assetClass: String(row.asset_class) as AssetClass,
    symbol: String(row.symbol),
    direction: String(row.direction) as TradeDirection,
    entryPrice: Number(row.entry_price),
    exitPrice: Number(row.exit_price),
    netPnl: Number(row.net_pnl),
    rrRatio: Number(row.rr_ratio ?? 0),
    strategy: String(row.strategy ?? 'Manual Setup'),
    psychology: String(row.psychology) as PsychologyState,
    notes: String(row.notes ?? ''),
  };

  if (row.stock_lots !== null && row.stock_lots !== undefined) {
    trade.stockLots = Number(row.stock_lots);
  }
  if (row.stock_shares !== null && row.stock_shares !== undefined) {
    trade.stockShares = Number(row.stock_shares);
  }
  if (row.broker !== null && row.broker !== undefined) {
    trade.broker = String(row.broker);
  }
  if (row.crypto_mode !== null && row.crypto_mode !== undefined) {
    trade.cryptoMode = String(row.crypto_mode) as CryptoMarketType;
  }
  if (row.leverage !== null && row.leverage !== undefined) {
    trade.leverage = Number(row.leverage);
  }
  if (row.forex_lots !== null && row.forex_lots !== undefined) {
    trade.forexLots = Number(row.forex_lots);
  }
  if (row.pips !== null && row.pips !== undefined) {
    trade.pips = Number(row.pips);
  }
  if (row.forex_session !== null && row.forex_session !== undefined) {
    trade.forexSession = String(row.forex_session) as ForexSession;
  }

  return trade;
}

function insertTradeStmt(db: DatabaseSync) {
  return db.prepare(`
    INSERT INTO trades (
      id, date, asset_class, symbol, direction,
      entry_price, exit_price, net_pnl, rr_ratio,
      strategy, psychology, notes,
      stock_lots, stock_shares, broker,
      crypto_mode, leverage,
      forex_lots, pips, forex_session,
      updated_at
    ) VALUES (
      ?, ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?,
      ?, ?,
      ?, ?, ?,
      datetime('now')
    )
    ON CONFLICT(id) DO UPDATE SET
      date = excluded.date,
      asset_class = excluded.asset_class,
      symbol = excluded.symbol,
      direction = excluded.direction,
      entry_price = excluded.entry_price,
      exit_price = excluded.exit_price,
      net_pnl = excluded.net_pnl,
      rr_ratio = excluded.rr_ratio,
      strategy = excluded.strategy,
      psychology = excluded.psychology,
      notes = excluded.notes,
      stock_lots = excluded.stock_lots,
      stock_shares = excluded.stock_shares,
      broker = excluded.broker,
      crypto_mode = excluded.crypto_mode,
      leverage = excluded.leverage,
      forex_lots = excluded.forex_lots,
      pips = excluded.pips,
      forex_session = excluded.forex_session,
      updated_at = datetime('now')
  `);
}

function bindTradeParams(t: TradeRecord): unknown[] {
  return [
    t.id,
    t.date,
    t.assetClass,
    t.symbol,
    t.direction,
    t.entryPrice,
    t.exitPrice,
    t.netPnl,
    t.rrRatio,
    t.strategy,
    t.psychology,
    t.notes,
    t.assetClass === 'Saham' ? (t.stockLots ?? 0) : null,
    t.assetClass === 'Saham' ? (t.stockShares ?? 0) : null,
    t.assetClass === 'Saham' ? (t.broker ?? '') : null,
    t.assetClass === 'Crypto' ? (t.cryptoMode ?? 'Spot') : null,
    t.assetClass === 'Crypto' ? (t.leverage ?? 1) : null,
    t.assetClass === 'Forex' ? (t.forexLots ?? 0.01) : null,
    t.assetClass === 'Forex' ? (t.pips ?? 0) : null,
    t.assetClass === 'Forex' ? (t.forexSession ?? 'London') : null,
  ];
}

export function getDb(): DatabaseSync {
  if (globalThis.__lvaraSqliteDb) {
    return globalThis.__lvaraSqliteDb;
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  const dbPath = getSQLiteDbPath();
  const db = new DatabaseSync(dbPath);
  db.exec(SCHEMA_SQL);

  // Seed sample trades only on brand-new database initialization
  const initialized = db
    .prepare(`SELECT value FROM app_meta WHERE key = ?`)
    .get('seeded');

  if (!initialized) {
    db.exec('BEGIN TRANSACTION');
    try {
      const insert = insertTradeStmt(db);
      for (const t of SAMPLE_TRADES) {
        insert.run(...bindTradeParams(t));
      }
      db.prepare(
        `INSERT INTO app_meta (key, value, updated_at) VALUES (?, ?, datetime('now'))
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
      ).run('seeded', 'true');
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  globalThis.__lvaraSqliteDb = db;
  return db;
}

export function listTrades(assetClass?: AssetClass): TradeRecord[] {
  const db = getDb();
  const rows = assetClass
    ? db
        .prepare(`SELECT * FROM trades WHERE asset_class = ? ORDER BY date DESC, created_at DESC`)
        .all(assetClass)
    : db
        .prepare(`SELECT * FROM trades ORDER BY date DESC, created_at DESC`)
        .all();
  return rows.map(rowToTrade);
}

export function upsertTrade(trade: TradeRecord): TradeRecord {
  const db = getDb();
  insertTradeStmt(db).run(...bindTradeParams(trade));
  const row = db.prepare(`SELECT * FROM trades WHERE id = ?`).get(trade.id);
  return row ? rowToTrade(row) : trade;
}

export function deleteTradeById(id: string): boolean {
  const db = getDb();
  const res = db.prepare(`DELETE FROM trades WHERE id = ?`).run(id);
  return Number(res.changes) > 0;
}

export function importTradesBulk(
  trades: TradeRecord[],
  mode: 'merge' | 'replace'
): { count: number; total: number } {
  const db = getDb();
  db.exec('BEGIN TRANSACTION');
  try {
    if (mode === 'replace') {
      db.exec('DELETE FROM trades');
    }
    const stmt =
      mode === 'merge'
        ? db.prepare(`
            INSERT OR IGNORE INTO trades (
              id, date, asset_class, symbol, direction,
              entry_price, exit_price, net_pnl, rr_ratio,
              strategy, psychology, notes,
              stock_lots, stock_shares, broker,
              crypto_mode, leverage,
              forex_lots, pips, forex_session,
              updated_at
            ) VALUES (
              ?, ?, ?, ?, ?,
              ?, ?, ?, ?,
              ?, ?, ?,
              ?, ?, ?,
              ?, ?,
              ?, ?, ?,
              datetime('now')
            )
          `)
        : insertTradeStmt(db);

    let affected = 0;
    for (const t of trades) {
      const res = stmt.run(...bindTradeParams(t));
      affected += Number(res.changes);
    }

    db.exec('COMMIT');
    const countRow = db.prepare(`SELECT COUNT(*) AS cnt FROM trades`).get();
    return {
      count: affected,
      total: Number(countRow?.cnt ?? 0),
    };
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function resetTradesToSample(): TradeRecord[] {
  importTradesBulk(SAMPLE_TRADES, 'replace');
  return listTrades();
}

export function getDatabaseStats() {
  const db = getDb();
  const countRow = db.prepare(`SELECT COUNT(*) AS cnt FROM trades`).get();
  const dbPath = getSQLiteDbPath();
  let sizeBytes = 0;
  try {
    sizeBytes = fs.statSync(dbPath).size;
  } catch {
    sizeBytes = 0;
  }
  return {
    engine: 'SQLite (node:sqlite)',
    fileName: path.basename(dbPath),
    relativePath: `./data/${path.basename(dbPath)}`,
    tradeCount: Number(countRow?.cnt ?? 0),
    sizeBytes,
  };
}
