import type { ActiveProductRow } from '@/services/products';

export const LOW_STOCK_THRESHOLD = 5;

export type StockProduct = {
  id: string;
  name: string;
  stockCode: string | null;
  barcode: string | null;
  salePrice: number | null;
  purchasePrice: number | null;
  stockQuantity: number | null;
  dataStatus: string | null;
};

export type StockFilter = 'all' | 'inStock' | 'low' | 'outOfStock';

export function toStockProduct(row: ActiveProductRow): StockProduct {
  return {
    id: String(row.id),
    name: row.display_name?.trim() || row.name?.trim() || 'Adsız ürün',
    stockCode: row.stock_code,
    barcode: row.barcode,
    salePrice: row.sale_price,
    purchasePrice: row.purchase_price,
    stockQuantity: row.stock_quantity,
    dataStatus: row.data_status,
  };
}

export function formatPrice(value: number | null): string {
  return value === null ? 'Fiyat girilmemiş' : new Intl.NumberFormat('tr-TR', {
    style: 'currency', currency: 'TRY',
  }).format(value);
}

export function formatStock(value: number | null): string {
  return value === null ? 'Bilinmiyor' : `${value} adet`;
}

export function getStockStatistics(products: readonly StockProduct[]) {
  return {
    productTypes: products.length,
    lowStock: products.filter((product) => product.stockQuantity !== null && product.stockQuantity > 0 && product.stockQuantity <= LOW_STOCK_THRESHOLD).length,
    outOfStock: products.filter((product) => product.stockQuantity === 0).length,
  };
}

export function filterStockProducts(products: readonly StockProduct[], query: string, filter: StockFilter): StockProduct[] {
  const normalizedQuery = query.trim().toLocaleLowerCase('tr-TR');

  return products.filter((product) => {
    const matchesQuery = !normalizedQuery || [product.name, product.stockCode, product.barcode]
      .some((value) => value?.toLocaleLowerCase('tr-TR').includes(normalizedQuery));
    const quantity = product.stockQuantity;
    const matchesFilter = filter === 'all' ||
      (filter === 'inStock' && quantity !== null && quantity > 0 && product.dataStatus !== 'rejected') ||
      (filter === 'low' && quantity !== null && quantity > 0 && quantity <= LOW_STOCK_THRESHOLD) ||
      (filter === 'outOfStock' && quantity === 0);

    return matchesQuery && matchesFilter;
  });
}
