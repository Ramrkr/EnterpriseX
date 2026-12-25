import express from 'express';
import cors from 'cors';
import { initDatabase, query, transaction } from './db.js';
import { randomUUID } from 'node:crypto';
import { RuleError, checkStatus, checkPayment, prepareOrder } from './orderLogic.js';

const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, message: 'TradeHub backend is healthy' });
});

function generateId(prefix) {
  return `${prefix}-${randomUUID()}`;
}

function orderError(res, error) {
  return res.status(error instanceof RuleError ? error.status : 500).json({ error: error.message });
}


function normalizeUsers(user)
{
    return {
        id: user.id,
        username:user.username,
        password:user.password
    };
}

function normalizeProduct(product) {
  return {
    id: product.id,
    traderId: product.trader_id,
    company: product.company,
    name: product.name,
    sku: product.sku,
    category: product.category,
    description: product.description,
    metric: product.metric,
    unitsPerBox: product.units_per_box ?? undefined,
    landingPrice: Number(product.landing_price),
    mrp: Number(product.mrp),
    stock: Number(product.stock),
  };
}

function validProduct(p) {
  return p && [p.name, p.sku, p.company, p.category].every(v => typeof v === 'string' && v.trim()) &&
    ['piece','box','kg','litre','packet'].includes(p.metric) &&
    [p.landingPrice, p.mrp].every(v => v !== null && v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= 99999999.99) &&
    (p.metric !== 'box' || (Number.isSafeInteger(Number(p.unitsPerBox)) && Number(p.unitsPerBox) > 0));
}

function normalizeCustomer(customer) {
  return {
    id: customer.id,
    shopName: customer.shop_name,
    customerName: customer.customer_name,
    gst: customer.gst,
    address: customer.address,
    mobile: customer.mobile,
  };
}

function normalizeOrder(order) {
  return {
    id: order.id,
    mode: order.mode,
    traderId: order.trader_id,
    customerId: order.customer_id,
    customerName: order.customer_name,
    shopName: order.shop_name,
    status: order.status,
    items: order.items || [],
    total: Number(order.total),
    date: order.order_date,
  };
}

function normalizePayment(payment) {
  return {
    status: payment.status,
    paymentMethod: payment.payment_method ?? undefined,
    amountPaid: Number(payment.amount_paid),
    isCredit: payment.is_credit ?? false,
  };
}


// Register

app.post('/api/register/new-user' , async (req,res) => {

    try{
        const id = generateId('u');
        const { username,password } = req.body;
        
        const existing = await query('SELECT * from users where user_name = $1',[username]);
        if(existing.rows.length>0)
        {
          res.status(409).json({success:false,message:"User already exists"});
          return;
        }
        const result = await query(`INSERT into users(id,user_name,password)
        values( $1, $2 ,$3) returning *`,[id,username,password]);
        //res.status(201).json(normalizeUsers(result.rows[0]));
        res.status(201).json({success:true,message:'User registered Successfully'});
        }
    catch(error)
    {
        res.status(500).json({error:error.message});
    }

});

// Log in

app.post('/api/log-in',async (req,res)=>
{
    const {username,password}= req.body;
    try
    {
        const result = await query(`select * from users where user_name = $1`,[username]);
        if(result.rows.length>0)
        {
            if(result.rows[0].password == password)
            {
                res.status(200).json({success:true,message:"LogIn Successful!"});
            }
            else
            {
                res.status(401).json({success:false,message:"Invalid credentials.password mismatch"});
            }
        }
        else
        {
            res.status(401).json({success:false,message:"username does not exist.please SignUp"})
        }
    }
    catch(error)
    {
        res.status(500).json({error:error.message});
    }
});


app.post('/api/traders', async (req, res) => {
  const { name, company } = req.body || {};
  if (typeof name !== 'string' || !name.trim() || typeof company !== 'string' || !company.trim()) {
    return res.status(400).json({ error: 'Trader name and company are required' });
  }
  try {
    const result = await query('INSERT INTO traders (id, name, company) VALUES ($1, $2, $3) RETURNING *',
      [generateId('t'), name.trim(), company.trim()]);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/traders', async (_req, res) => {
  try {
    const { rows } = await query('SELECT * FROM traders ORDER BY name ASC');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/traders/:id', async (req, res) => {
  const { name, company } = req.body || {};
  if (typeof name !== 'string' || !name.trim() || typeof company !== 'string' || !company.trim())
    return res.status(400).json({ error: 'Trader name and company are required' });
  try {
    const result = await query('UPDATE traders SET name=$1,company=$2 WHERE id=$3 RETURNING *',
      [name.trim(), company.trim(), req.params.id]);
    if (!result.rows[0]) throw new RuleError(404, 'Trader not found');
    res.json(result.rows[0]);
  } catch (error) { orderError(res, error); }
});

app.delete('/api/traders/:id', async (req, res) => {
  try {
    await transaction(async client => {
      const trader = (await client.query('SELECT id FROM traders WHERE id=$1 FOR UPDATE', [req.params.id])).rows[0];
      if (!trader) throw new RuleError(404, 'Trader not found');
      const refs = await client.query('SELECT id FROM products WHERE trader_id=$1 UNION ALL SELECT id FROM orders WHERE trader_id=$1 LIMIT 1', [req.params.id]);
      if (refs.rows.length) throw new RuleError(409, 'Trader has products or orders');
      await client.query('DELETE FROM traders WHERE id=$1', [req.params.id]);
    });
    res.status(204).send();
  } catch (error) { orderError(res, error); }
});

app.get('/api/products', async (_req, res) => {
  try {
    const { rows } = await query('SELECT * FROM products ORDER BY name ASC');
    res.json(rows.map(normalizeProduct));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/products', async (req, res) => {
  try {
    const product = req.body;
    if (!validProduct(product) || !Number.isSafeInteger(Number(product.stock)) || Number(product.stock) < 0)
      return res.status(400).json({ error: 'Invalid product details or stock' });
    const id = product.id || generateId('p');
    const result = await query(
      `INSERT INTO products (id, trader_id, company, name, sku, category, description, metric, units_per_box, landing_price, mrp, stock)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *`,
      [
        id,
        product.traderId ?? null,
        product.company,
        product.name,
        product.sku,
        product.category,
        product.description || '',
        product.metric,
        product.unitsPerBox ?? null,
        Number(product.landingPrice),
        Number(product.mrp),
        Number(product.stock || 0),
      ]
    );
    res.status(201).json(normalizeProduct(result.rows[0]));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/products/:id/restock', async (req, res) => {
  try {
    const { qty } = req.body;
    if (!Number.isSafeInteger(Number(qty)) || Number(qty) <= 0)
      return res.status(400).json({ error: 'Restock quantity must be a positive integer' });
    const { rows } = await query('SELECT * FROM products WHERE id = $1', [req.params.id]);
    if (!rows[0]) {
      return res.status(404).json({ error: 'Product not found' });
    }
    const updated = await query(
      'UPDATE products SET stock = stock + $1 WHERE id = $2 RETURNING *',
      [Number(qty || 0), req.params.id]
    );
    res.json(normalizeProduct(updated.rows[0]));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/products/:id', async (req, res) => {
  const p = req.body || {};
  if (!validProduct(p))
    return res.status(400).json({ error: 'Invalid product details' });
  try {
    const result = await query(`UPDATE products SET trader_id=$1,company=$2,name=$3,sku=$4,category=$5,
      description=$6,metric=$7,units_per_box=$8,landing_price=$9,mrp=$10 WHERE id=$11 RETURNING *`,
      [p.traderId ?? null,p.company,p.name,p.sku,p.category,p.description || '',p.metric,
       p.unitsPerBox ?? null,Number(p.landingPrice),Number(p.mrp),req.params.id]);
    if (!result.rows[0]) throw new RuleError(404, 'Product not found');
    res.json(normalizeProduct(result.rows[0]));
  } catch (error) { orderError(res, error); }
});

app.delete('/api/products/:id', async (req, res) => {
  try {
    await transaction(async client => {
      const product = (await client.query('SELECT id FROM products WHERE id=$1 FOR UPDATE', [req.params.id])).rows[0];
      if (!product) throw new RuleError(404, 'Product not found');
      const refs = await client.query("SELECT id FROM orders WHERE EXISTS (SELECT 1 FROM jsonb_array_elements(items) i WHERE i->'product'->>'id'=$1) LIMIT 1", [req.params.id]);
      if (refs.rows.length) throw new RuleError(409, 'Product is used in an order');
      await client.query('DELETE FROM products WHERE id=$1', [req.params.id]);
    });
    res.status(204).send();
  } catch (error) { orderError(res, error); }
});

app.get('/api/customers', async (_req, res) => {
  try {
    const { rows } = await query('SELECT * FROM customers ORDER BY customer_name ASC');
    res.json(rows.map(normalizeCustomer));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/customers', async (req, res) => {
  try {
    const customer = req.body;
    const id = customer.id || generateId('c');
    const result = await query(
      'INSERT INTO customers (id, shop_name, customer_name, gst, address, mobile) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [id, customer.shopName, customer.customerName, customer.gst, customer.address, customer.mobile]
    );
    res.status(201).json(normalizeCustomer(result.rows[0]));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/customers/:id', async (req, res) => {
  try {
    const customer = req.body;
    const result = await query(
      'UPDATE customers SET shop_name = $1, customer_name = $2, gst = $3, address = $4, mobile = $5 WHERE id = $6 RETURNING *',
      [customer.shopName, customer.customerName, customer.gst, customer.address, customer.mobile, req.params.id]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    res.json(normalizeCustomer(result.rows[0]));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/customers/:id', async (req, res) => {
  try {
    await transaction(async client => {
      const customer = (await client.query('SELECT id FROM customers WHERE id=$1 FOR UPDATE', [req.params.id])).rows[0];
      if (!customer) throw new RuleError(404, 'Customer not found');
      const orders = await client.query('SELECT id FROM orders WHERE customer_id=$1 LIMIT 1', [req.params.id]);
      if (orders.rows.length) throw new RuleError(409, 'Customer has existing orders');
      await client.query('DELETE FROM customers WHERE id=$1', [req.params.id]);
    });
    res.status(204).send();
  } catch (error) {
    orderError(res, error);
  }
});
app.get('/api/orders', async (_req, res) => {
  try {
    const { rows } = await query(`
      SELECT 
        o.id, o.mode, o.trader_id, o.customer_id, o.customer_name, 
        o.shop_name, o.status AS order_status, o.items, o.total, o.order_date,
        p.status AS payment_status, p.payment_method, p.amount_paid, p.is_credit
      FROM orders o
      LEFT JOIN payments p ON o.id = p.order_id
      ORDER BY o.order_date DESC, o.id DESC
    `);

    res.json(rows.map(row => ({
      ...normalizeOrder({
        ...row,
        status: row.order_status // pass the aliased order status
      }),
      payment: normalizePayment({
        status: row.payment_status || 'unpaid',
        payment_method: row.payment_method,
        amount_paid: row.amount_paid,
        is_credit: row.is_credit
      })
    })));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});



app.post('/api/orders', async (req, res) => {
  try {
    const saved = await transaction(async client => {
      const order = await prepareOrder(client, req.body);
      const payment = checkPayment(req.body.payment || { status: 'unpaid', amountPaid: 0 }, order.total);
      const id = `ORD-${randomUUID()}`;
      const result = await client.query(
        'INSERT INTO orders (id, mode, trader_id, customer_id, customer_name, shop_name, status, items, total, order_date, stock_applied) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,true) RETURNING *',
        [id, order.mode, order.traderId, order.customerId, order.customerName, order.shopName, order.status, JSON.stringify(order.items), order.total, order.date]);
      await client.query('INSERT INTO payments (order_id,status,payment_method,amount_paid,is_credit) VALUES ($1,$2,$3,$4,$5)',
        [id, payment.status, payment.paymentMethod, payment.amountPaid, payment.isCredit]);
      return { ...normalizeOrder(result.rows[0]), payment };
    });
    res.status(201).json(saved);
  } catch (error) {
    orderError(res, error);
  }
});

app.put('/api/orders/:id', async (req, res) => {
  try {
    const saved = await transaction(async client => {
      const old = (await client.query('SELECT * FROM orders WHERE id=$1 FOR UPDATE', [req.params.id])).rows[0];
      if (!old) throw new RuleError(404, 'Order not found');
      const order = await prepareOrder(client, req.body, old.items, old.stock_applied);
      const payment = (await client.query('SELECT * FROM payments WHERE order_id=$1', [old.id])).rows[0];
      if (payment) checkPayment(normalizePayment(payment), order.total);
      const result = await client.query(
        'UPDATE orders SET mode=$1,trader_id=$2,customer_id=$3,customer_name=$4,shop_name=$5,status=$6,items=$7,total=$8,order_date=$9 WHERE id=$10 RETURNING *',
        [order.mode, order.traderId, order.customerId, order.customerName, order.shopName, order.status, JSON.stringify(order.items), order.total, order.date, old.id]);
      return { ...normalizeOrder(result.rows[0]), payment: payment ? normalizePayment(payment) : { status: 'unpaid', amountPaid: 0 } };
    });
    res.json(saved);
  } catch (error) {
    orderError(res, error);
  }
});

app.delete('/api/orders/:id', async (req, res) => {
  try {
    await transaction(async client => {
      const old = (await client.query('SELECT * FROM orders WHERE id=$1 FOR UPDATE', [req.params.id])).rows[0];
      if (!old) throw new RuleError(404, 'Order not found');
      if (old.status === 'delivered') throw new RuleError(409, 'Delivered orders cannot be deleted');
      const payment = (await client.query('SELECT amount_paid FROM payments WHERE order_id=$1', [old.id])).rows[0];
      if (Number(payment?.amount_paid || 0) > 0) throw new RuleError(409, 'Orders with payments cannot be deleted');
      if (old.stock_applied) {
        const items = [...old.items].sort((a, b) => String(a.product.id).localeCompare(String(b.product.id)));
        for (const item of items) {
          await client.query('UPDATE products SET stock=stock+$1 WHERE id=$2', [item.quantity, item.product.id]);
        }
      }
      await client.query('DELETE FROM orders WHERE id=$1', [old.id]);
    });
    res.status(204).send();
  } catch (error) {
    orderError(res, error);
  }
});

app.patch('/api/orders/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    checkStatus(status);
    const result = await query('UPDATE orders SET status = $1 WHERE id = $2 RETURNING *', [status, req.params.id]);
    if (!result.rows[0]) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json(normalizeOrder(result.rows[0]));
  } catch (error) {
    orderError(res, error);
  }
});

app.get('/api/payments', async (_req, res) => {
  try {
    const { rows } = await query('SELECT * FROM payments ORDER BY order_id ASC');
    const payload = {};
    rows.forEach((payment) => {
      payload[payment.order_id] = normalizePayment(payment);
    });
    res.json(payload);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/payments/:orderId', async (req, res) => {
  try {
    const saved = await transaction(async client => {
      const order = (await client.query('SELECT total FROM orders WHERE id=$1 FOR UPDATE', [req.params.orderId])).rows[0];
      if (!order) throw new RuleError(404, 'Order not found');
      const payment = checkPayment(req.body, Number(order.total));
      const previous = (await client.query('SELECT amount_paid FROM payments WHERE order_id=$1', [req.params.orderId])).rows[0];
      if (previous && payment.amountPaid < Number(previous.amount_paid))
        throw new RuleError(409, 'Total amount paid cannot be reduced');
      const result = await client.query(
        'INSERT INTO payments (order_id,status,payment_method,amount_paid,is_credit) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (order_id) DO UPDATE SET status=EXCLUDED.status,payment_method=EXCLUDED.payment_method,amount_paid=EXCLUDED.amount_paid,is_credit=EXCLUDED.is_credit RETURNING *',
        [req.params.orderId, payment.status, payment.paymentMethod, payment.amountPaid, payment.isCredit]);
      return normalizePayment(result.rows[0]);
    });
    res.json(saved);
  } catch (error) {
    orderError(res, error);
  }
});

try {
  await initDatabase();
  app.listen(port, '0.0.0.0', () => console.log(`TradeHub backend listening on port ${port}`));
} catch (error) {
  console.error('Failed to initialize database', error);
  process.exit(1);
}
