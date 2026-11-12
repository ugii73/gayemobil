export type SaleRecord = {
  id: string;
  occurredAt: string;
  totalAmount: number;
  items: readonly {
    quantity: number;
    unitPurchaseCost: number;
  }[];
};

// The sale confirmation screen does not persist records yet.
// Keep the dashboard source separate from the sample inventory.
export const sales: readonly SaleRecord[] = [];
