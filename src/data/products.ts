import { sampleProducts } from './mock-products';

export { sampleProducts } from './mock-products';

export type Product = {
  id: string;
  name: string;
  barcode: string;
  salePrice: number;
  purchasePrice: number;
  stockQuantity: number;
  criticalStock: number;
};

export type StockFilter = 'all' | 'inStock' | 'low' | 'outOfStock';

export function getProductById(id: string): Product | undefined {
  return sampleProducts.find((product) => product.id === id);
}

export function getProductByBarcode(barcode: string): Product | undefined {
  const normalized = barcode.trim();
  return sampleProducts.find((product) =>
    product.barcode === normalized ||
    (normalized.length === 12 && product.barcode === `0${normalized}`) ||
    (normalized.length === 13 && normalized.startsWith('0') && product.barcode === normalized.slice(1))
  );
}

export function getStockStatistics(products: readonly Product[]) {
  return {
    productTypes: products.length,
    lowStock: products.filter((product) => product.stockQuantity > 0 && product.stockQuantity <= product.criticalStock).length,
    outOfStock: products.filter((product) => product.stockQuantity === 0).length,
  };
}

export function filterProducts(products: readonly Product[], query: string, filter: StockFilter): Product[] {
  const normalizedQuery = query.trim().toLocaleLowerCase('tr-TR');

  return products.filter((product) => {
    const matchesQuery = !normalizedQuery ||
      product.name.toLocaleLowerCase('tr-TR').includes(normalizedQuery) ||
      product.barcode.includes(normalizedQuery);
    const matchesFilter = filter === 'all' ||
      (filter === 'inStock' && product.stockQuantity > 0) ||
      (filter === 'low' && product.stockQuantity > 0 && product.stockQuantity <= product.criticalStock) ||
      (filter === 'outOfStock' && product.stockQuantity === 0);

    return matchesQuery && matchesFilter;
  });
}
