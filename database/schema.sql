-- Skema Database SQLite untuk Lvara,Journal
-- Digunakan oleh Node.js (`node:sqlite`), DB Browser for SQLite, DBeaver, atau Tauri SQLite Plugin.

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

  -- Field dinamis Saham
  stock_lots REAL,
  stock_shares REAL,
  broker TEXT,

  -- Field dinamis Crypto
  crypto_mode TEXT CHECK (crypto_mode IS NULL OR crypto_mode IN ('Spot', 'Futures')),
  leverage REAL,

  -- Field dinamis Forex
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
