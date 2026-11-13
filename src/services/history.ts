import type { HistoryDateFilter, HistorySale } from '@/data/history';
import { supabase } from '@/lib/supabase';
import { istanbulDayRange } from '@/services/home';

const PAGE_SIZE = 20;
const ITEM_PAGE_SIZE = 1000;

type SaleRow = { id: string | number; sold_at: string; status: 'completed' | 'voided' };
type SaleItemRow = {
  id: string | number;
  sale_id: string | number;
  quantity: number | string;
  unit_price: number | string | null;
  line_total: number | string | null;
  product_name_snapshot: string | null;
  display_name_snapshot: string | null;
  barcode_snapshot: string | null;
};

export function matchSaleItems(sales: readonly SaleRow[], items: readonly SaleItemRow[]): HistorySale[] {
  const bySale = new Map<string, SaleItemRow[]>();
  for (const item of items) {
    const key = String(item.sale_id);
    const group = bySale.get(key) ?? [];
    group.push(item);
    bySale.set(key, group);
  }
  return sales.flatMap((sale) => (bySale.get(String(sale.id)) ?? []).map((item) => ({
    id: `${sale.id}-${item.id}`,
    saleId: String(sale.id),
    occurredAt: sale.sold_at,
    status: sale.status,
    productName: item.display_name_snapshot?.trim() || item.product_name_snapshot?.trim() || 'Ürün',
    barcode: item.barcode_snapshot ?? '',
    quantity: Number(item.quantity),
    unitPrice: item.unit_price === null ? null : Number(item.unit_price),
    lineTotal: item.line_total === null ? null : Number(item.line_total),
  })));
}

async function getSaleItems(saleIds: (string | number)[]): Promise<SaleItemRow[]> {
  const items: SaleItemRow[] = [];
  for (let offset = 0; ; offset += ITEM_PAGE_SIZE) {
    const { data, error } = await supabase.from('sale_items')
      .select('id,sale_id,quantity,unit_price,line_total,product_name_snapshot,display_name_snapshot,barcode_snapshot')
      .in('sale_id', saleIds)
      .order('id', { ascending: true })
      .range(offset, offset + ITEM_PAGE_SIZE - 1)
      .overrideTypes<SaleItemRow[], { merge: false }>();
    if (error) throw error;
    items.push(...(data ?? []));
    if (!data || data.length < ITEM_PAGE_SIZE) return items;
  }
}

export async function getHistoryPage(period: HistoryDateFilter, page: number, now = new Date()) {
  let query = supabase.from('sales')
    .select('id,sold_at,status')
    .in('status', ['completed', 'voided'])
    .order('sold_at', { ascending: false })
    .order('id', { ascending: false })
    .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);
  if (period !== 'allTime') {
    const daysAgo = period === 'today' ? 0 : period === 'sevenDays' ? 6 : 29;
    query = query.gte('sold_at', istanbulDayRange(new Date(now.getTime() - daysAgo * 86400000)).start)
      .lt('sold_at', istanbulDayRange(now).end);
  }
  const { data, error } = await query.overrideTypes<SaleRow[], { merge: false }>();
  if (error) throw error;
  const sales = data ?? [];
  if (sales.length === 0) return { records: [] as HistorySale[], hasMore: false };
  const items = await getSaleItems(sales.map((sale) => sale.id));
  if (sales.some((sale) => !items.some((item) => String(item.sale_id) === String(sale.id))))
    throw new Error('Satış kalemleri okunamadı. SELECT yetkisini kontrol edin.');
  return { records: matchSaleItems(sales, items), hasMore: sales.length === PAGE_SIZE };
}
