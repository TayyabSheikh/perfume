import { Router } from 'express';
import db from '../db.js';

const router = Router();

// GET /api/products — List all products
router.get('/', (req, res) => {
  try {
    const products = db.prepare('SELECT * FROM products ORDER BY id ASC').all();
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// GET /api/products/:idOrSlug — Get single product by ID or slug
router.get('/:idOrSlug', (req, res) => {
  try {
    const { idOrSlug } = req.params;
    const isNumeric = /^\d+$/.test(idOrSlug);

    const product = isNumeric
      ? db.prepare('SELECT * FROM products WHERE id = ?').get(Number(idOrSlug))
      : db.prepare('SELECT * FROM products WHERE slug = ?').get(idOrSlug);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.json(product);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

export default router;
