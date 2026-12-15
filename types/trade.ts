export type AssetClass = 'Saham' | 'Crypto' | 'Forex';
export type AssetFilter = 'Semua' | AssetClass;
export type TradeDirection = 'BUY' | 'SELL';
export type PsychologyState = 'Disiplin' | 'Tenang' | 'FOMO' | 'Revenge';
export type CryptoMarketType = 'Spot' | 'Futures';
export type ForexSession = 'Asia' | 'London' | 'New York' | 'Overlap';
export type PlatformRuntime = 'WEB' | 'PWA' | 'MOBILE' | 'DESKTOP';

export interface TradeRecord {
  id: string;
  date: string; // YYYY-MM-DDTHH:mm
  assetClass: AssetClass;
  symbol: string;
  direction: TradeDirection;
  entryPrice: number;
  exitPrice: number;
  netPnl: number;
  rrRatio: number;
  strategy: string;
  psychology: PsychologyState;
  notes: string;

  // Dynamic fields: Saham
  stockLots?: number;
  stockShares?: number;
  broker?: string;

  // Dynamic fields: Crypto
  cryptoMode?: CryptoMarketType;
  leverage?: number;

  // Dynamic fields: Forex
  forexLots?: number;
  pips?: number;
  forexSession?: ForexSession;
}

export interface PortfolioMetrics {
  totalTrades: number;
  wins: number;
  losses: number;
  breakeven: number;
  totalNetPnl: number;
  grossProfit: number;
  grossLoss: number;
  winRate: number;
  profitFactor: number;
  avgRR: number;
}

export interface EquityPoint {
  index: number;
  id: string;
  date: string;
  symbol: string;
  assetClass: AssetClass;
  netPnl: number;
  cumulativeEquity: number;
  psychology: PsychologyState;
}

export interface GroupBreakdown {
  label: string;
  totalTrades: number;
  wins: number;
  losses: number;
  winRate: number;
  totalNetPnl: number;
  avgRR: number;
  profitFactor: number;
}
