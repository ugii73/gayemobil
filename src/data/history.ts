export type HistoryDateFilter = 'today' | 'sevenDays' | 'thirtyDays' | 'allTime';
export type HistoryTypeFilter = 'all' | 'sale' | 'stock';
export type HistorySale = {
  id: string;
  saleId: string;
  occurredAt: string;
  status: 'completed' | 'voided';
  productName: string;
  barcode: string;
  quantity: number;
  unitPrice: number | null;
  lineTotal: number | null;
};
export type HistorySection = { title: string; dateKey: string; data: HistorySale[] };

const TIME_ZONE = 'Europe/Istanbul';
const dayKey = (date: Date) => {
  const parts = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
};

export function filterHistory(records: readonly HistorySale[], query: string, type: HistoryTypeFilter): HistorySale[] {
  if (type === 'stock') return [];
  const search = query.trim().toLocaleLowerCase('tr-TR');
  if (!search) return [...records];
  return records.filter((record) => record.productName.toLocaleLowerCase('tr-TR').includes(search) || record.barcode.includes(search));
}

export function groupHistory(records: readonly HistorySale[], now = new Date()): HistorySection[] {
  const today = dayKey(now);
  const yesterday = dayKey(new Date(now.getTime() - 86400000));
  const sections: HistorySection[] = [];

  for (const record of records) {
    const date = new Date(record.occurredAt);
    if (!Number.isFinite(date.getTime())) continue;
    const dateKey = dayKey(date);
    const last = sections[sections.length - 1];
    if (last?.dateKey === dateKey) {
      last.data.push(record);
    } else {
      const formatted = new Intl.DateTimeFormat('tr-TR', { timeZone: TIME_ZONE, day: 'numeric', month: 'long', year: 'numeric' }).format(date);
      const title = dateKey === today ? 'Bugün' : dateKey === yesterday ? 'Dün' : formatted.charAt(0).toLocaleUpperCase('tr-TR') + formatted.slice(1);
      sections.push({ title, dateKey, data: [record] });
    }
  }
  return sections;
}
