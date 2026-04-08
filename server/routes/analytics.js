import { Router } from 'express';
import db from '../db.js';
import { adminAuth } from '../middleware/auth.js';

const router = Router();

// All analytics routes require admin auth
router.use(adminAuth);

// GET /api/analytics/overview — Key metrics
router.get('/overview', (req, res) => {
  try {
    const totalRevenue = db.prepare('SELECT COALESCE(SUM(total), 0) as value FROM orders').get();
    const totalOrders = db.prepare('SELECT COUNT(*) as value FROM orders').get();
    const totalViews = db.prepare('SELECT COUNT(*) as value FROM page_views').get();
    const uniqueCustomers = db.prepare('SELECT COUNT(DISTINCT customer_email) as value FROM orders').get();

    const conversionRate = totalViews.value > 0
      ? ((totalOrders.value / totalViews.value) * 100).toFixed(1)
      : 0;

    res.json({
      revenue: totalRevenue.value,
      orders: totalOrders.value,
      pageViews: totalViews.value,
      customers: uniqueCustomers.value,
      conversionRate: Number(conversionRate),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch analytics overview' });
  }
});

// GET /api/analytics/sales — Sales over time
router.get('/sales', (req, res) => {
  try {
    const period = req.query.period || 'daily';

    let dateFormat;
    switch (period) {
      case 'monthly':
        dateFormat = '%Y-%m';
        break;
      case 'weekly':
        dateFormat = '%Y-W%W';
        break;
      default:
        dateFormat = '%Y-%m-%d';
    }

    const sales = db.prepare(`
      SELECT
        strftime('${dateFormat}', created_at) as date,
        COUNT(*) as orders,
        SUM(total) as revenue
      FROM orders
      GROUP BY date
      ORDER BY date ASC
      LIMIT 30
    `).all();

    res.json(sales);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch sales data' });
  }
});

// GET /api/analytics/top-products — Best sellers
router.get('/top-products', (req, res) => {
  try {
    const products = db.prepare(`
      SELECT
        p.id,
        p.name,
        p.price,
        p.image_url,
        COALESCE(SUM(oi.quantity), 0) as total_sold,
        COALESCE(SUM(oi.quantity * oi.price), 0) as total_revenue
      FROM products p
      LEFT JOIN order_items oi ON p.id = oi.product_id
      GROUP BY p.id
      ORDER BY total_sold DESC
    `).all();

    res.json(products);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch top products' });
  }
});

// GET /api/analytics/recent-orders — Latest orders
router.get('/recent-orders', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    const orders = db.prepare(`
      SELECT o.*, json_group_array(json_object(
        'product_name', p.name,
        'quantity', oi.quantity,
        'price', oi.price
      )) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN products p ON oi.product_id = p.id
      GROUP BY o.id
      ORDER BY o.created_at DESC
      LIMIT ?
    `).all(limit);

    orders.forEach(o => { o.items = JSON.parse(o.items); });

    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch recent orders' });
  }
});

// GET /api/analytics/views — Page views over time
router.get('/views', (req, res) => {
  try {
    const views = db.prepare(`
      SELECT
        strftime('%Y-%m-%d', timestamp) as date,
        COUNT(*) as views
      FROM page_views
      GROUP BY date
      ORDER BY date ASC
      LIMIT 30
    `).all();

    res.json(views);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch view data' });
  }
});

export default router;
