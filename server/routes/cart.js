import { Router } from 'express';
import db from '../db.js';

const router = Router();

// GET /api/cart/:sessionId — Get cart contents
router.get('/:sessionId', (req, res) => {
  try {
    const items = db.prepare(`
      SELECT ci.*, p.name, p.price, p.image_url, p.slug
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      WHERE ci.session_id = ?
    `).all(req.params.sessionId);

    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    res.json({ items, total, count: items.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch cart' });
  }
});

// POST /api/cart — Add item to cart
router.post('/', (req, res) => {
  try {
    const { session_id, product_id, quantity = 1 } = req.body;

    if (!session_id || !product_id) {
      return res.status(400).json({ error: 'session_id and product_id required' });
    }

    // Check product exists
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(product_id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Upsert: add to quantity if exists, else insert
    const existing = db.prepare(
      'SELECT * FROM cart_items WHERE session_id = ? AND product_id = ?'
    ).get(session_id, product_id);

    if (existing) {
      db.prepare(
        'UPDATE cart_items SET quantity = quantity + ? WHERE session_id = ? AND product_id = ?'
      ).run(quantity, session_id, product_id);
    } else {
      db.prepare(
        'INSERT INTO cart_items (session_id, product_id, quantity) VALUES (?, ?, ?)'
      ).run(session_id, product_id, quantity);
    }

    // Return updated cart
    const items = db.prepare(`
      SELECT ci.*, p.name, p.price, p.image_url, p.slug
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      WHERE ci.session_id = ?
    `).all(session_id);

    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    res.json({ items, total, count: items.length });
  } catch (err) {
    console.error('Cart add error:', err);
    res.status(500).json({ error: 'Failed to add to cart' });
  }
});

// PUT /api/cart — Update item quantity
router.put('/', (req, res) => {
  try {
    const { session_id, product_id, quantity } = req.body;

    if (!session_id || !product_id || quantity === undefined) {
      return res.status(400).json({ error: 'session_id, product_id, and quantity required' });
    }

    if (quantity <= 0) {
      db.prepare('DELETE FROM cart_items WHERE session_id = ? AND product_id = ?')
        .run(session_id, product_id);
    } else {
      db.prepare('UPDATE cart_items SET quantity = ? WHERE session_id = ? AND product_id = ?')
        .run(quantity, session_id, product_id);
    }

    const items = db.prepare(`
      SELECT ci.*, p.name, p.price, p.image_url, p.slug
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      WHERE ci.session_id = ?
    `).all(session_id);

    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    res.json({ items, total, count: items.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update cart' });
  }
});

// DELETE /api/cart/:sessionId/:productId — Remove item from cart
router.delete('/:sessionId/:productId', (req, res) => {
  try {
    db.prepare('DELETE FROM cart_items WHERE session_id = ? AND product_id = ?')
      .run(req.params.sessionId, Number(req.params.productId));

    const items = db.prepare(`
      SELECT ci.*, p.name, p.price, p.image_url, p.slug
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      WHERE ci.session_id = ?
    `).all(req.params.sessionId);

    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    res.json({ items, total, count: items.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove from cart' });
  }
});

export default router;
