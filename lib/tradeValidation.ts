import type {
  AssetClass,
  CryptoMarketType,
  ForexSession,
  PsychologyState,
  TradeDirection,
  TradeRecord,
} from '@/types/trade';

const VALID_ASSETS = new Set<AssetClass>(['Saham', 'Crypto', 'Forex']);
const VALID_DIRECTIONS = new Set<TradeDirection>(['BUY', 'SELL']);
const VALID_PSYCHOLOGIES = new Set<PsychologyState>([
  'Disiplin',
  'Tenang',
  'FOMO',
  'Revenge',
]);
const VALID_CRYPTO_MODES = new Set<CryptoMarketType>(['Spot', 'Futures']);
const VALID_FOREX_SESSIONS = new Set<ForexSession>([
  'Asia',
  'London',
  'New York',
  'Overlap',
]);

function toFiniteNumber(val: unknown): number | null {
  const num = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(num) ? num : null;
}

function cleanString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

export function isValidTradeId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{1,80}$/.test(id);
}

export function validateTradePayload(
  input: unknown,
  forcedId?: string
): { ok: true; data: TradeRecord } | { ok: false; error: string } {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'Payload transaksi harus berupa objek JSON.' };
  }

  const raw = input as Record<string, unknown>;
  const rawId = forcedId ?? (typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `trd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);

  if (!isValidTradeId(rawId)) {
    return { ok: false, error: 'Format ID transaksi tidak valid.' };
  }

  const assetClass = raw.assetClass as AssetClass;
  if (!VALID_ASSETS.has(assetClass)) {
    return { ok: false, error: 'Kelas aset harus Saham, Crypto, atau Forex.' };
  }

  const direction = raw.direction as TradeDirection;
  if (!VALID_DIRECTIONS.has(direction)) {
    return { ok: false, error: 'Arah posisi harus BUY atau SELL.' };
  }

  const psychology = raw.psychology as PsychologyState;
  if (!VALID_PSYCHOLOGIES.has(psychology)) {
    return { ok: false, error: 'Psikologi harus Disiplin, Tenang, FOMO, atau Revenge.' };
  }

  const symbol = cleanString(raw.symbol, 32).toUpperCase();
  if (!symbol) {
    return { ok: false, error: 'Simbol / Pair wajib diisi.' };
  }

  const date = cleanString(raw.date, 32);
  if (!date || Number.isNaN(new Date(date).getTime())) {
    return { ok: false, error: 'Format tanggal transaksi tidak valid.' };
  }

  const entryPrice = toFiniteNumber(raw.entryPrice);
  const exitPrice = toFiniteNumber(raw.exitPrice);
  const netPnl = toFiniteNumber(raw.netPnl);
  const rrRatio = toFiniteNumber(raw.rrRatio ?? 0);

  if (entryPrice === null || entryPrice <= 0) {
    return { ok: false, error: 'Harga Entry harus angka lebih dari 0.' };
  }
  if (exitPrice === null || exitPrice <= 0) {
    return { ok: false, error: 'Harga Exit harus angka lebih dari 0.' };
  }
  if (netPnl === null) {
    return { ok: false, error: 'Net PnL harus berupa angka valid.' };
  }

  const strategy = cleanString(raw.strategy, 80) || 'Manual Setup';
  const notes = cleanString(raw.notes, 1000);

  const record: TradeRecord = {
    id: rawId,
    date,
    assetClass,
    symbol,
    direction,
    entryPrice,
    exitPrice,
    netPnl,
    rrRatio: rrRatio ?? 0,
    strategy,
    psychology,
    notes,
  };

  if (assetClass === 'Saham') {
    const lots = toFiniteNumber(raw.stockLots);
    const shares = toFiniteNumber(raw.stockShares);
    record.stockLots = lots !== null && lots >= 0 ? lots : 0;
    record.stockShares =
      shares !== null && shares >= 0 ? shares : record.stockLots * 100;
    record.broker = cleanString(raw.broker, 64) || 'Sekuritas';
  } else if (assetClass === 'Crypto') {
    const mode = raw.cryptoMode as CryptoMarketType;
    record.cryptoMode = VALID_CRYPTO_MODES.has(mode) ? mode : 'Spot';
    const lev = toFiniteNumber(raw.leverage);
    record.leverage =
      record.cryptoMode === 'Spot'
        ? 1
        : lev !== null && lev >= 1 && lev <= 200
        ? lev
        : 1;
  } else {
    const lots = toFiniteNumber(raw.forexLots);
    const pips = toFiniteNumber(raw.pips);
    const session = raw.forexSession as ForexSession;
    record.forexLots = lots !== null && lots > 0 ? lots : 0.01;
    record.pips = pips ?? 0;
    record.forexSession = VALID_FOREX_SESSIONS.has(session) ? session : 'London';
  }

  return { ok: true, data: record };
}
