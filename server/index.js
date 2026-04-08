import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

import productsRouter from './routes/products.js';
import ordersRouter from './routes/orders.js';
import cartRouter from './routes/cart.js';
import analyticsRouter from './routes/analytics.js';
import db from './db.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

// ─── Middleware ──────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json());

// ─── Track Page Views ───────────────────────────────────────────
app.use('/api/track', (req, res) => {
  try {
    const { page } = req.body;
    if (page) {
      db.prepare('INSERT INTO page_views (page, user_agent) VALUES (?, ?)')
        .run(page, req.headers['user-agent'] || '');
    }
    res.json({ ok: true });
  } catch (err) {
    res.json({ ok: false });
  }
});

// ─── API Routes ─────────────────────────────────────────────────
app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/cart', cartRouter);
app.use('/api/analytics', analyticsRouter);

// ─── Serve static assets in production ──────────────────────────
const distPath = join(__dirname, '..', 'dist');
if (existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(join(distPath, 'index.html'));
  });
}

// ─── Start Server ───────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════╗
  ║                                      ║
  ║   🖤  NOIR ESSENCE — Server          ║
  ║       Running on port ${PORT}           ║
  ║                                      ║
  ╚══════════════════════════════════════╝
  `);
});
