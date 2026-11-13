export type RevenuePeriod = 'daily' | 'weekly' | 'monthly';
export type RevenuePoint = { label: string; amount: number };

export function getRevenuePointLabel(period: RevenuePeriod, start: Date, index: number): string {
  if (period === 'daily') return `${String(index).padStart(2, '0')}:00`;
  return new Intl.DateTimeFormat('tr-TR', {
    timeZone: 'Europe/Istanbul',
    day: 'numeric',
    month: 'short',
    ...(period === 'weekly' ? { weekday: 'short' } : {}),
  }).format(new Date(start.getTime() + index * 86400000));
}
export type RevenueSale = {
  id: string;
  occurredAt: string;
  totalAmount: number;
  items: readonly { quantity: number; unitPurchaseCost: number | null }[];
};
export type RevenueSummary = {
  start: Date;
  end: Date;
  revenue: number;
  expense: number | null;
  profit: number | null;
  transactionCount: number;
  itemCount: number;
  averageTransaction: number;
  points: RevenuePoint[];
};

const TIME_ZONE = 'Europe/Istanbul';
type DateParts = { year: number; month: number; day: number; hour: number };

function istanbulParts(date: Date): DateParts {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { year: value('year'), month: value('month'), day: value('day'), hour: value('hour') };
}

function istanbulMidnight(year: number, month: number, day: number): Date {
  const guess = Date.UTC(year, month - 1, day);
  const local = istanbulParts(new Date(guess));
  const localAtGuess = Date.UTC(local.year, local.month - 1, local.day, local.hour);
  return new Date(guess - (localAtGuess - guess));
}

export function getRevenueRange(period: RevenuePeriod, now = new Date()): { start: Date; end: Date } {
  const { year, month, day } = istanbulParts(now);
  const civilDay = Date.UTC(year, month - 1, day);
  let startDay = civilDay;
  let endDay = civilDay + 86400000;
  if (period === 'weekly') {
    const daysFromMonday = (new Date(civilDay).getUTCDay() + 6) % 7;
    startDay = civilDay - daysFromMonday * 86400000;
    endDay = startDay + 7 * 86400000;
  } else if (period === 'monthly') {
    startDay = Date.UTC(year, month - 1, 1);
    endDay = Date.UTC(year, month, 1);
  }
  const start = new Date(startDay);
  const end = new Date(endDay);
  return {
    start: istanbulMidnight(start.getUTCFullYear(), start.getUTCMonth() + 1, start.getUTCDate()),
    end: istanbulMidnight(end.getUTCFullYear(), end.getUTCMonth() + 1, end.getUTCDate()),
  };
}

export function getRevenueSummary(records: readonly RevenueSale[], period: RevenuePeriod, now = new Date()): RevenueSummary {
  const { start, end } = getRevenueRange(period, now);
  const startParts = istanbulParts(start);
  const endParts = istanbulParts(end);
  const dayCount = Math.round((Date.UTC(endParts.year, endParts.month - 1, endParts.day)
    - Date.UTC(startParts.year, startParts.month - 1, startParts.day)) / 86400000);
  const labels = period === 'daily'
    ? Array.from({ length: 24 }, (_, index) => String(index).padStart(2, '0'))
    : period === 'weekly'
      ? ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']
      : Array.from({ length: dayCount }, (_, index) => String(index + 1));
  const points = labels.map((label) => ({ label, amount: 0 }));
  let revenue = 0;
  let expense = 0;
  let hasUnknownCost = false;
  let transactionCount = 0;
  let itemCount = 0;

  for (const sale of records) {
    const date = new Date(sale.occurredAt);
    if (!Number.isFinite(date.getTime()) || date < start || date >= end) continue;
    const local = istanbulParts(date);
    const dayIndex = Math.round((Date.UTC(local.year, local.month - 1, local.day)
      - Date.UTC(startParts.year, startParts.month - 1, startParts.day)) / 86400000);
    const bucket = period === 'daily' ? local.hour : dayIndex;
    if (!points[bucket]) continue;

    revenue += sale.totalAmount;
    transactionCount += 1;
    points[bucket].amount += sale.totalAmount;
    for (const item of sale.items) {
      itemCount += item.quantity;
      if (item.unitPurchaseCost === null) hasUnknownCost = true;
      else expense += item.quantity * item.unitPurchaseCost;
    }
  }

  return {
    start, end, revenue,
    expense: hasUnknownCost ? null : expense,
    profit: hasUnknownCost ? null : revenue - expense,
    transactionCount, itemCount,
    averageTransaction: transactionCount === 0 ? 0 : revenue / transactionCount,
    points,
  };
}

export function getChartMaximum(points: readonly RevenuePoint[]): number {
  const highest = Math.max(0, ...points.map((point) => point.amount));
  if (highest === 0) return 0;
  const magnitude = 10 ** Math.floor(Math.log10(highest));
  const normalized = highest / magnitude;
  const rounded = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return rounded * magnitude;
}
