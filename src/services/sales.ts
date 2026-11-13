import { supabase } from '@/lib/supabase';

export async function recordSale(productId: string | number, quantity: number): Promise<void> {
  const { error } = await supabase.rpc('record_sale', {
    p_items: [{ product_id: productId, quantity }],
  });
  if (error) throw error;
}

export function saleErrorMessage(error: unknown): string {
  const value = error as { code?: string; message?: string; details?: string } | null;
  const code = value?.code ?? '';
  const description = `${value?.message ?? ''} ${value?.details ?? ''}`.toLocaleLowerCase('tr-TR');
  if (code === '42501' || /permission|forbidden|yetki|izin|rls/.test(description))
    return 'Satış yapma yetkiniz yok. Yöneticinizle görüşün.';
  if (code === 'PGRST301' || /jwt|session|oturum|unauthorized|authentication/.test(description))
    return 'Oturumunuz sona erdi. Yeniden giriş yapın.';
  if (/stock|stok|insufficient|yetersiz|quantity|miktar/.test(description))
    return 'Yeterli stok yok. Güncel stok miktarını kontrol edin.';
  if (/price|fiyat|sale_price/.test(description))
    return 'Ürünün satış fiyatı eksik. Satış yapılamadı.';
  return 'Satış kaydedilemedi. Bağlantınızı kontrol edip tekrar deneyin.';
}
