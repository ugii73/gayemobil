import type { Product } from './products';
import type { SaleRecord } from './sales';

type HistoryProduct = Pick<Product, 'id' | 'name' | 'barcode'>;

export type HistorySale = Pick<SaleRecord, 'id' | 'occurredAt' | 'totalAmount'> & {
  type: 'sale';
  product: HistoryProduct;
  quantity: number;
};

export type HistoryStockMovement = {
  type: 'stock';
  id: string;
  occurredAt: string;
  product: HistoryProduct;
  /** Positive values add stock; negative values remove it. */
  quantityChange: number;
};

export type HistoryRecord = HistorySale | HistoryStockMovement;
export type HistoryTypeFilter = 'all' | HistoryRecord['type'];
export type HistoryDateFilter = 'today' | 'sevenDays' | 'thirtyDays' | 'allTime';
export type HistorySection = { title: string; dateKey: string; data: HistoryRecord[] };

// No sales or stock movements are persisted yet. A future data provider can
// replace this source without changing the screen's filter and grouping logic.
export const historyRecords: readonly HistoryRecord[] = [];

function localDayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function filterHistory(
  records: readonly HistoryRecord[],
  query: string,
  type: HistoryTypeFilter,
  period: HistoryDateFilter,
  now: Date = new Date(),
): HistoryRecord[] {
  const search = query.trim().toLocaleLowerCase('tr-TR');
  const days = period === 'today' ? 1 : period === 'sevenDays' ? 7 : period === 'thirtyDays' ? 30 : null;
  const from = days === null ? null : new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1).getTime();

  return records.filter((record) => {
    const time = new Date(record.occurredAt).getTime();
    return Number.isFinite(time) && time <= now.getTime() && (from === null || time >= from) &&
      (type === 'all' || record.type === type) &&
      (!search || record.product.name.toLocaleLowerCase('tr-TR').includes(search) || record.product.barcode.includes(search));
  }).sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());
}

export function groupHistory(records: readonly HistoryRecord[], now: Date = new Date()): HistorySection[] {
  const today = localDayKey(now);
  const yesterday = localDayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const sections: HistorySection[] = [];

  for (const record of [...records].sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime())) {
    const date = new Date(record.occurredAt);
    if (!Number.isFinite(date.getTime())) continue;
    const dateKey = localDayKey(date);
    const last = sections[sections.length - 1];
    if (last?.dateKey === dateKey) {
      last.data.push(record);
    } else {
      const formatted = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
      const title = dateKey === today ? 'Bugün' : dateKey === yesterday ? 'Dün' : formatted.charAt(0).toLocaleUpperCase('tr-TR') + formatted.slice(1);
      sections.push({ title, dateKey, data: [record] });
    }
  }
  return sections;
}
