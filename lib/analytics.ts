import type {
  AssetClass,
  EquityPoint,
  GroupBreakdown,
  PortfolioMetrics,
  PsychologyState,
  TradeRecord,
} from '@/types/trade';

export function computeMetrics(trades: TradeRecord[]): PortfolioMetrics {
  const totalTrades = trades.length;
  if (totalTrades === 0) {
    return {
      totalTrades: 0,
      wins: 0,
      losses: 0,
      breakeven: 0,
      totalNetPnl: 0,
      grossProfit: 0,
      grossLoss: 0,
      winRate: 0,
      profitFactor: 0,
      avgRR: 0,
    };
  }

  let wins = 0;
  let losses = 0;
  let breakeven = 0;
  let totalNetPnl = 0;
  let grossProfit = 0;
  let grossLoss = 0;
  let totalRR = 0;

  for (const t of trades) {
    totalNetPnl += t.netPnl;
    totalRR += t.rrRatio;
    if (t.netPnl > 0) {
      wins += 1;
      grossProfit += t.netPnl;
    } else if (t.netPnl < 0) {
      losses += 1;
      grossLoss += Math.abs(t.netPnl);
    } else {
      breakeven += 1;
    }
  }

  const winRate = (wins / totalTrades) * 100;
  const profitFactor =
    grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 99.9 : 0;
  const avgRR = totalRR / totalTrades;

  return {
    totalTrades,
    wins,
    losses,
    breakeven,
    totalNetPnl,
    grossProfit,
    grossLoss,
    winRate,
    profitFactor,
    avgRR,
  };
}

export function computeEquityCurve(trades: TradeRecord[]): EquityPoint[] {
  const sorted = [...trades].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  let cumulative = 0;
  return sorted.map((t, index) => {
    cumulative += t.netPnl;
    return {
      index: index + 1,
      id: t.id,
      date: t.date,
      symbol: t.symbol,
      assetClass: t.assetClass,
      netPnl: t.netPnl,
      cumulativeEquity: Number(cumulative.toFixed(2)),
      psychology: t.psychology,
    };
  });
}

function buildBreakdown(label: string, subset: TradeRecord[]): GroupBreakdown {
  const m = computeMetrics(subset);
  return {
    label,
    totalTrades: m.totalTrades,
    wins: m.wins,
    losses: m.losses,
    winRate: m.winRate,
    totalNetPnl: m.totalNetPnl,
    avgRR: m.avgRR,
    profitFactor: m.profitFactor,
  };
}

export function computeAssetComparison(trades: TradeRecord[]): GroupBreakdown[] {
  const classes: AssetClass[] = ['Saham', 'Crypto', 'Forex'];
  return classes.map((cls) =>
    buildBreakdown(
      cls,
      trades.filter((t) => t.assetClass === cls)
    )
  );
}

export function computePsychologyBreakdown(trades: TradeRecord[]): GroupBreakdown[] {
  const states: PsychologyState[] = ['Disiplin', 'Tenang', 'FOMO', 'Revenge'];
  return states.map((state) =>
    buildBreakdown(
      state,
      trades.filter((t) => t.psychology === state)
    )
  );
}

export function computeStrategyBreakdown(trades: TradeRecord[]): GroupBreakdown[] {
  const map = new Map<string, TradeRecord[]>();
  for (const t of trades) {
    const key = t.strategy.trim() || 'Lainnya';
    const arr = map.get(key) ?? [];
    arr.push(t);
    map.set(key, arr);
  }
  return Array.from(map.entries())
    .map(([label, subset]) => buildBreakdown(label, subset))
    .sort((a, b) => b.totalNetPnl - a.totalNetPnl);
}

export function formatCurrency(value: number, showPlus = true): string {
  const abs = Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (value < 0) return `-$${abs}`;
  if (value > 0 && showPlus) return `+$${abs}`;
  return `$${abs}`;
}

export function formatDateShort(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTimeShort(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}
