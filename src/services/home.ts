import { LOW_STOCK_THRESHOLD } from '@/data/stock-products';
import { supabase } from '@/lib/supabase';

const TIME_ZONE = 'Europe/Istanbul';
const PAGE_SIZE = 1000;

type SaleRow = {
  id: string | number;
  sold_at: string;
  status: string;
  total_amount: number | string | null;
};

type SaleItemRow = {
  sale_id: string | number;
  product_id: string | number | null;
  quantity: number | string;
  unit_price: number | string | null;
};

type ProductNameRow = { id: string | number; name: string | null; display_name: string | null };

export type RecentSaleItem = { name: string; quantity: number; unitPrice: number | null };
export type RecentSale = { id: string; soldAt: string; totalAmount: number; items: RecentSaleItem[] };
export type HomeData = { today: Date; revenue: number; saleCount: number; criticalStockCount: number; recentSales: RecentSale[] };

const dateParts = (date: Date) => new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
}).formatToParts(date);

function zonedMidnightUtc(year: number, month: number, day: number): Date {
  const guess = Date.UTC(year, month - 1, day);
  const parts = dateParts(new Date(guess));
  const part = (type: string) => Number(parts.find((item) => item.type === type)?.value);
  const localAtGuess = Date.UTC(part('year'), part('month') - 1, part('day'), part('hour'), part('minute'), part('second'));
  return new Date(guess - (localAtGuess - guess));
}

export function istanbulDayRange(now = new Date()): { start: string; end: string } {
  const parts = dateParts(now);
  const part = (type: string) => Number(parts.find((item) => item.type === type)?.value);
  const year = part('year');
  const month = part('month');
  const day = part('day');
  const nextDay = new Date(Date.UTC(year, month - 1, day + 1));
  return {
    start: zonedMidnightUtc(year, month, day).toISOString(),
    end: zonedMidnightUtc(nextDay.getUTCFullYear(), nextDay.getUTCMonth() + 1, nextDay.getUTCDate()).toISOString(),
  };
}

const numeric = (value: number | string | null | undefined) => Number(value ?? 0);

async function getTodaySales(start: string, end: string) {
  let revenue = 0;
  let saleCount = 0;
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await supabase.from('sales')
      .select('id,sold_at,status,total_amount')
      .eq('status', 'completed')
      .gte('sold_at', start)
      .lt('sold_at', end)
      .order('sold_at', { ascending: true })
      .order('id', { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1)
      .overrideTypes<SaleRow[], { merge: false }>();
    if (error) throw error;
    const rows = data ?? [];
    saleCount += rows.length;
    revenue += rows.reduce((sum, sale) => sum + numeric(sale.total_amount), 0);
    if (rows.length < PAGE_SIZE) return { revenue, saleCount };
  }
}

async function getRecentSales(): Promise<RecentSale[]> {
  const { data, error } = await supabase.from('sales')
    .select('id,sold_at,status,total_amount')
    .eq('status', 'completed')
    .order('sold_at', { ascending: false })
    .limit(5)
    .overrideTypes<SaleRow[], { merge: false }>();
  if (error) throw error;
  const sales = data ?? [];
  if (sales.length === 0) return [];

  const { data: itemData, error: itemError } = await supabase.from('sale_items')
    .select('sale_id,product_id,quantity,unit_price')
    .in('sale_id', sales.map((sale) => sale.id))
    .overrideTypes<SaleItemRow[], { merge: false }>();
  if (itemError) throw itemError;
  const items = itemData ?? [];
  if (sales.some((sale) => !items.some((item) => String(item.sale_id) === String(sale.id))))
    throw new Error('Satış kalemleri okunamadı. SELECT erişimini kontrol edin.');

  const productIds = [...new Set(items.map((item) => item.product_id).filter((id): id is string | number => id !== null))];
  let names = new Map<string, string>();
  if (productIds.length > 0) {
    const { data: products, error: productError } = await supabase.from('products')
      .select('id,name,display_name')
      .in('id', productIds)
      .overrideTypes<ProductNameRow[], { merge: false }>();
    if (productError) throw productError;
    names = new Map((products ?? []).map((product) => [String(product.id), product.display_name?.trim() || product.name?.trim() || 'Ürün']));
  }

  return sales.map((sale) => ({
    id: String(sale.id),
    soldAt: sale.sold_at,
    totalAmount: numeric(sale.total_amount),
    items: items.filter((item) => String(item.sale_id) === String(sale.id)).map((item) => {
      const quantity = numeric(item.quantity);
      return {
        name: names.get(String(item.product_id)) || 'Ürün',
        quantity,
        unitPrice: item.unit_price === null ? null : numeric(item.unit_price),
      };
    }),
  }));
}

export async function getHomeData(now = new Date()): Promise<HomeData> {
  const { start, end } = istanbulDayRange(now);
  const [daily, criticalStockResult, recentSales] = await Promise.all([
    getTodaySales(start, end),
    supabase
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('is_active', true)
      .lte('stock_quantity', LOW_STOCK_THRESHOLD),
    getRecentSales(),
  ]);
  if (criticalStockResult.error) throw criticalStockResult.error;
  if (criticalStockResult.count === null) throw new Error('Kritik stok sayısı okunamadı.');
  return { today: now, ...daily, criticalStockCount: criticalStockResult.count, recentSales };
}
