export function clampSaleQuantity(quantity: number, stockQuantity: number): number {
  if (stockQuantity <= 0) return 0;
  return Math.min(stockQuantity, Math.max(1, quantity));
}

export function getSaleTotal(price: number, quantity: number): number {
  return price * quantity;
}

export function formatTurkishMoney(amount: number): string {
  return `${new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)} TL`;
}
