import type { SaleRecord } from '@/data/sales';

export type RevenuePeriod = 'daily' | 'weekly' | 'monthly';

export type RevenuePoint = { label: string; amount: number };

export type RevenueSummary = {
  start: Date;
  end: Date;
  revenue: number;
  expense: number;
  profit: number;
  transactionCount: number;
  itemCount: number;
  averageTransaction: number;
  points: RevenuePoint[];
};

const atMidnight = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export function getRevenueSummary(records: readonly SaleRecord[], period: RevenuePeriod, today: Date): RevenueSummary {
  const day = atMidnight(today);
  let start = day;
  let end = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
  let labels: string[];

  if (period === 'daily') {
    labels = Array.from({ length: 8 }, (_, index) => String(index * 3).padStart(2, '0'));
  } else if (period === 'weekly') {
    start = new Date(day.getFullYear(), day.getMonth(), day.getDate() - ((day.getDay() + 6) % 7));
    end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
    labels = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  } else {
    start = new Date(day.getFullYear(), day.getMonth(), 1);
    end = new Date(day.getFullYear(), day.getMonth() + 1, 1);
    labels = Array.from({ length: new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate() }, (_, index) => String(index + 1));
  }

  const points = labels.map((label) => ({ label, amount: 0 }));
  let revenue = 0;
  let expense = 0;
  let transactionCount = 0;
  let itemCount = 0;

  for (const sale of records) {
    const date = new Date(sale.occurredAt);
    if (!Number.isFinite(date.getTime()) || date < start || date >= end) continue;

    const soldCount = sale.items.reduce((sum, item) => sum + item.quantity, 0);
    const cost = sale.items.reduce((sum, item) => sum + item.quantity * item.unitPurchaseCost, 0);
    const bucket = period === 'daily'
      ? Math.floor(date.getHours() / 3)
      : period === 'weekly'
        ? Math.round((atMidnight(date).getTime() - start.getTime()) / 86400000)
        : date.getDate() - 1;

    revenue += sale.totalAmount;
    expense += cost;
    transactionCount += 1;
    itemCount += soldCount;
    points[bucket].amount += sale.totalAmount;
  }

  return {
    start,
    end,
    revenue,
    expense,
    profit: revenue - expense,
    transactionCount,
    itemCount,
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
