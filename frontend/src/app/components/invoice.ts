import { Order } from "./models";
import { fmt } from "./utility";
import { notify } from "./feedback";

export function downloadInvoice(order: Order) {
  const lines = [
    "TRADEHUB INVOICE", `Order: ${order.id}`, `Date: ${order.date}`,
    `Customer: ${order.customerName}`, `Shop: ${order.shopName}`, "",
    ...order.items.map(item =>
      `${item.product.name} | ${item.quantity} ${item.product.metric} x ${fmt(item.price)} = ${fmt(item.quantity * item.price)}`),
    "", `Total: ${fmt(order.total)}`,
    `Payment: ${order.payment?.status || "unpaid"}`,
    `Amount paid: ${fmt(order.payment?.amountPaid || 0)}`,
    `Balance: ${fmt(order.total - (order.payment?.amountPaid || 0))}`
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `invoice-${order.id}.txt`;
  link.click();
  notify("Invoice download started.", "success");
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
