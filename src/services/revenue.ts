import { supabase } from '@/lib/supabase';
import { getRevenueRange, getRevenueSummary, type RevenuePeriod, type RevenueSale } from '@/utils/revenue';

const PAGE_SIZE = 1000;
const ID_BATCH_SIZE = 200;
type SaleRow = { id: string | number; sold_at: string; total_amount: number | string | null };
type SaleItemRow = { id: string | number; sale_id: string | number; product_id: string | number | null; quantity: number | string };
type ProductRow = { id: string | number; purchase_price: number | string | null };

async function getSales(start: string, end: string): Promise<SaleRow[]> {
  const sales: SaleRow[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await supabase.from('sales')
      .select('id,sold_at,total_amount')
      .eq('status', 'completed')
      .gte('sold_at', start)
      .lt('sold_at', end)
      .order('sold_at', { ascending: true })
      .order('id', { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1)
      .overrideTypes<SaleRow[], { merge: false }>();
    if (error) throw error;
    const page = data ?? [];
    sales.push(...page);
    if (page.length < PAGE_SIZE) return sales;
  }
}

async function getItems(ids: (string | number)[]): Promise<SaleItemRow[]> {
  const items: SaleItemRow[] = [];
  for (let batch = 0; batch < ids.length; batch += ID_BATCH_SIZE) {
    const saleIds = ids.slice(batch, batch + ID_BATCH_SIZE);
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const { data, error } = await supabase.from('sale_items')
        .select('id,sale_id,product_id,quantity')
        .in('sale_id', saleIds)
        .order('sale_id', { ascending: true })
        .order('id', { ascending: true })
        .range(offset, offset + PAGE_SIZE - 1)
        .overrideTypes<SaleItemRow[], { merge: false }>();
      if (error) throw error;
      const page = data ?? [];
      items.push(...page);
      if (page.length < PAGE_SIZE) break;
    }
  }
  return items;
}

async function getPurchasePrices(ids: (string | number)[]): Promise<Map<string, number | null>> {
  const prices = new Map<string, number | null>();
  for (let batch = 0; batch < ids.length; batch += ID_BATCH_SIZE) {
    const { data, error } = await supabase.from('products')
      .select('id,purchase_price')
      .in('id', ids.slice(batch, batch + ID_BATCH_SIZE))
      .overrideTypes<ProductRow[], { merge: false }>();
    if (error) throw error;
    for (const product of data ?? []) {
      prices.set(String(product.id), product.purchase_price === null ? null : Number(product.purchase_price));
    }
  }
  return prices;
}

export async function getRevenueData(period: RevenuePeriod, now = new Date()) {
  const { start, end } = getRevenueRange(period, now);
  const sales = await getSales(start.toISOString(), end.toISOString());
  if (sales.length === 0) return getRevenueSummary([], period, now);

  const items = await getItems(sales.map((sale) => sale.id));
  const bySale = new Map<string, SaleItemRow[]>();
  for (const item of items) {
    const key = String(item.sale_id);
    const group = bySale.get(key) ?? [];
    group.push(item);
    bySale.set(key, group);
  }
  if (sales.some((sale) => !bySale.has(String(sale.id)))) {
    throw new Error('Satış kalemleri okunamadı. SELECT yetkisini kontrol edin.');
  }
  const productIds = [...new Set(items.map((item) => item.product_id).filter((id): id is string | number => id !== null))];
  const prices = await getPurchasePrices(productIds);
  const records: RevenueSale[] = sales.map((sale) => ({
    id: String(sale.id),
    occurredAt: sale.sold_at,
    totalAmount: Number(sale.total_amount),
    items: (bySale.get(String(sale.id)) ?? []).map((item) => ({
      quantity: Number(item.quantity),
      unitPurchaseCost: item.product_id === null ? null : prices.get(String(item.product_id)) ?? null,
    })),
  }));
  return getRevenueSummary(records, period, now);
}
