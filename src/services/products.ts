import { supabase } from '@/lib/supabase';

export type ActiveProductRow = {
  id: string | number;
  name: string | null;
  display_name: string | null;
  stock_code: string | null;
  barcode: string | null;
  sale_price: number | null;
  purchase_price: number | null;
  stock_quantity: number | null;
  data_status: string | null;
};

const PRODUCT_COLUMNS = 'id,name,display_name,stock_code,barcode,sale_price,purchase_price,stock_quantity,data_status';
const PAGE_SIZE = 1000;

export async function getActiveProducts(): Promise<ActiveProductRow[]> {
  const products: ActiveProductRow[] = [];
  for (let start = 0; ; start += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('products')
      .select(PRODUCT_COLUMNS)
      .eq('is_active', true)
      .order('id')
      .range(start, start + PAGE_SIZE - 1)
      .overrideTypes<ActiveProductRow[], { merge: false }>();

    if (error) throw error;
    products.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return products;
  }
}

export async function getActiveProductById(id: string): Promise<ActiveProductRow | null> {
  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_COLUMNS)
    .eq('is_active', true)
    .eq('id', id)
    .maybeSingle()
    .overrideTypes<ActiveProductRow, { merge: false }>();

  if (error) throw error;
  return data;
}

export async function getActiveProductByBarcode(barcode: string): Promise<ActiveProductRow | null> {
  const normalized = barcode.trim();
  if (!normalized) return null;
  const variants = [normalized];
  if (normalized.length === 12) variants.push(`0${normalized}`);
  if (normalized.length === 13 && normalized.startsWith('0')) variants.push(normalized.slice(1));

  const { data, error } = await supabase
    .from('products')
    .select(PRODUCT_COLUMNS)
    .eq('is_active', true)
    .in('barcode', variants)
    .limit(1)
    .maybeSingle()
    .overrideTypes<ActiveProductRow, { merge: false }>();

  if (error) throw error;
  return data;
}
