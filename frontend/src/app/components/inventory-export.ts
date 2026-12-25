import { Product, Trader } from "./models";

export function exportInventory(products: Product[], traders: Trader[]) {
  const names = new Map(traders.map(t => [t.id, t.name]));
  const rows = [
    ["Trader", "Company", "Product", "SKU", "Category", "Description", "Unit", "Units per box", "Landing price (INR)", "MRP (INR)", "Stock", "Stock cost (INR)"],
    ...products.map(p => [
      p.traderId ? names.get(p.traderId) || p.traderId : "Retail",
      p.company, p.name, p.sku, p.category, p.description, p.metric,
      p.unitsPerBox ?? "", p.landingPrice, p.mrp, p.stock,
      (p.landingPrice * p.stock).toFixed(2)
    ])
  ];
  const csv = rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `inventory-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
