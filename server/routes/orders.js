import { Router } from 'express';
import db from '../db.js';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// POST /api/orders — Create a new order
router.post('/', (req, res) => {
  try {
    const { customer_name, customer_email, address, items } = req.body;

    if (!customer_name || !customer_email || !items || !items.length) {
      return res.status(400).json({ error: 'Missing required fields: customer_name, customer_email, items' });
    }

    const orderId = `ORD-${uuidv4().slice(0, 8).toUpperCase()}`;

    // Calculate total from actual product prices
    let total = 0;
    const productPrices = [];

    for (const item of items) {
      const product = db.prepare('SELECT * FROM products WHERE id = ?').get(item.product_id);
      if (!product) {
        return res.status(400).json({ error: `Product ${item.product_id} not found` });
      }
      const lineTotal = product.price * (item.quantity || 1);
      total += lineTotal;
      productPrices.push({ ...item, price: product.price, quantity: item.quantity || 1 });
    }

    const createOrder = db.transaction(() => {
      db.prepare(`
        INSERT INTO orders (id, customer_name, customer_email, address, total, status)
        VALUES (?, ?, ?, ?, ?, 'confirmed')
      `).run(orderId, customer_name, customer_email, address || '', total);

      const insertItem = db.prepare(`
        INSERT INTO order_items (order_id, product_id, quantity, price)
        VALUES (?, ?, ?, ?)
      `);

      for (const item of productPrices) {
        insertItem.run(orderId, item.product_id, item.quantity, item.price);
      }
    });

    createOrder();

    // Clear cart if session_id provided
    if (req.body.session_id) {
      db.prepare('DELETE FROM cart_items WHERE session_id = ?').run(req.body.session_id);
    }

    const order = db.prepare(`
      SELECT o.*, json_group_array(json_object(
        'product_id', oi.product_id,
        'quantity', oi.quantity,
        'price', oi.price
      )) as items
      FROM orders o
      JOIN order_items oi ON o.id = oi.order_id
      WHERE o.id = ?
      GROUP BY o.id
    `).get(orderId);

    order.items = JSON.parse(order.items);

    res.status(201).json(order);
  } catch (err) {
    console.error('Order creation error:', err);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

// GET /api/orders — List all orders (admin)
router.get('/', (req, res) => {
  try {
    const orders = db.prepare(`
      SELECT o.*, json_group_array(json_object(
        'product_id', oi.product_id,
        'quantity', oi.quantity,
        'price', oi.price
      )) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      GROUP BY o.id
      ORDER BY o.created_at DESC
    `).all();

    orders.forEach(o => { o.items = JSON.parse(o.items); });

    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

// GET /api/orders/:id — Single order detail
router.get('/:id', (req, res) => {
  try {
    const order = db.prepare(`
      SELECT o.*, json_group_array(json_object(
        'product_id', oi.product_id,
        'product_name', p.name,
        'quantity', oi.quantity,
        'price', oi.price
      )) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE o.id = ?
      GROUP BY o.id
    `).get(req.params.id);

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    order.items = JSON.parse(order.items);
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch order' });
  }
});

export default router;
