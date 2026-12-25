export const LOW_STOCK_THRESHOLD = 100;
export function stockLabel(stock: number) {
  return stock <= 0 ? "Out of stock" : stock < LOW_STOCK_THRESHOLD ? "Low stock" : "In stock";
}
