export class RuleError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const fail = message => { throw new RuleError(400, message); };
const statuses = ['pending', 'packed', 'delivered'];
const methods = ['cash', 'gpay', 'check'];
const cents = value => Math.round(Number(value) * 100);

export function checkStatus(status) {
  if (!statuses.includes(status)) fail('Invalid order status');
}

export function checkPayment(payment, total) {
  const amount = Number(payment?.amountPaid);
  if (!payment || !['paid', 'unpaid', 'partial'].includes(payment.status) ||
      !Number.isFinite(amount) || amount < 0 || cents(amount) > cents(total)) {
    fail('Invalid payment amount or status');
  }
  if ((payment.status === 'paid' && cents(amount) !== cents(total)) ||
      (payment.status === 'unpaid' && cents(amount) !== 0) ||
      (payment.status === 'partial' && (cents(amount) <= 0 || cents(amount) >= cents(total)))) {
    fail('Payment status does not match the amount');
  }
  if (payment.paymentMethod && !methods.includes(payment.paymentMethod)) fail('Invalid payment method');
  return { status: payment.status, paymentMethod: payment.paymentMethod || null,
    amountPaid: cents(amount) / 100, isCredit: Boolean(payment.isCredit) };
}

function quantities(items) {
  const result = new Map();
  for (const item of items || []) {
    const id = item.product?.id;
    if (id) result.set(id, (result.get(id) || 0) + Number(item.quantity));
  }
  return result;
}

export async function prepareOrder(client, order, previousItems = [], applyStock = true) {
  if (!order || !['wholesale', 'retail'].includes(order.mode)) fail('Invalid business mode');
  checkStatus(order.status);
  if (!Array.isArray(order.items) || !order.items.length) fail('Add at least one product');
  const customer = (await client.query('SELECT * FROM customers WHERE id = $1 FOR SHARE', [order.customerId])).rows[0];
  if (!customer) fail('Customer not found');
  if (order.mode === 'wholesale') {
    const trader = (await client.query('SELECT id FROM traders WHERE id = $1', [order.traderId])).rows[0];
    if (!trader) fail('Trader not found');
  }
  const requested = new Map();
  for (const item of order.items) {
    const id = item?.product?.id;
    const quantity = Number(item?.quantity);
    const price = Number(item?.price);
    if (!id || !Number.isSafeInteger(quantity) || quantity <= 0 ||
        !Number.isFinite(price) || price < 0 || price > 99999999.99) fail('Invalid order item');
    if (requested.has(id)) fail('Duplicate product in order');
    requested.set(id, { quantity, price: cents(price) / 100 });
  }
  const old = quantities(previousItems);
  const ids = [...new Set([...requested.keys(), ...old.keys()])].sort();
  const products = (await client.query(
    'SELECT * FROM products WHERE id = ANY($1::text[]) ORDER BY id FOR UPDATE', [ids])).rows;
  const byId = new Map(products.map(p => [p.id, p]));
  const items = [];
  let totalCents = 0;
  for (const id of ids) {
    const product = byId.get(id);
    const next = requested.get(id);
    if (!product && next) fail('Product not found');
    if (next && order.mode === 'wholesale' && product.trader_id !== order.traderId) {
      fail('Product does not belong to the selected trader');
    }
    const delta = (next?.quantity || 0) - (old.get(id) || 0);
    if (applyStock && delta && product) {
      if (Number(product.stock) < delta) fail('Insufficient stock for ' + product.name);
      await client.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [delta, id]);
    }
    if (next) {
      const snapshot = { id, traderId: product.trader_id, company: product.company,
        name: product.name, sku: product.sku, category: product.category,
        description: product.description, metric: product.metric,
        unitsPerBox: product.units_per_box ?? undefined, landingPrice: Number(product.landing_price),
        mrp: Number(product.mrp), stock: Number(product.stock) };
      items.push({ product: snapshot, quantity: next.quantity, price: next.price });
      totalCents += cents(next.price) * next.quantity;
    }
  }
  if (!Number.isSafeInteger(totalCents) || totalCents > 9999999999) fail('Order total is too large');
  return { mode: order.mode, traderId: order.mode === 'wholesale' ? order.traderId : null,
    customerId: customer.id, customerName: customer.customer_name, shopName: customer.shop_name,
    status: order.status, items, total: totalCents / 100,
    date: order.date || new Date().toISOString().slice(0, 10) };
}
