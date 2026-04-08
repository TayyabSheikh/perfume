import Database from 'better-sqlite3';
import { mkdirSync, existsSync } from 'fs';
import { dirname } from 'path';

const DB_PATH = process.env.DB_PATH || './data/store.db';

// Ensure data directory exists
const dir = dirname(DB_PATH);
if (!existsSync(dir)) {
  mkdirSync(dir, { recursive: true });
}

const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ─── Create Tables ───────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    tagline TEXT NOT NULL,
    description TEXT NOT NULL,
    notes TEXT NOT NULL,
    price REAL NOT NULL,
    image_url TEXT,
    accent_color TEXT DEFAULT '#c9a96e',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    address TEXT,
    total REAL NOT NULL,
    status TEXT DEFAULT 'confirmed',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id TEXT NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    price REAL NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS page_views (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    page TEXT NOT NULL,
    user_agent TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS cart_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    UNIQUE(session_id, product_id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );
`);

// ─── Seed Products ───────────────────────────────────────────────
const existingProducts = db.prepare('SELECT COUNT(*) as count FROM products').get();

if (existingProducts.count === 0) {
  const insert = db.prepare(`
    INSERT INTO products (name, slug, tagline, description, notes, price, image_url, accent_color)
    VALUES (@name, @slug, @tagline, @description, @notes, @price, @image_url, @accent_color)
  `);

  const seedProducts = [
    {
      name: 'Midnight Oud',
      slug: 'midnight-oud',
      tagline: 'Where darkness meets desire',
      description: 'A captivating journey into the depths of Arabian nights. Midnight Oud weaves precious oud wood with rich amber and black pepper, creating an intoxicating trail that lingers like a whispered secret. Each drop tells a story of ancient opulence, refined for the modern connoisseur.',
      notes: 'Top: Black Pepper, Saffron · Heart: Oud Wood, Rose Absolute · Base: Amber, Sandalwood, Musk',
      price: 285.00,
      image_url: '/assets/midnight-oud.png',
      accent_color: '#b8860b',
    },
    {
      name: 'Rose Éternelle',
      slug: 'rose-eternelle',
      tagline: 'Timeless elegance, eternally yours',
      description: 'A tribute to the immortal beauty of the Damascus rose, captured at the peak of bloom. Rose Éternelle blends thousands of hand-picked petals with delicate peony and a whisper of vanilla, creating a fragrance that transcends seasons and trends. This is not just a scent — it is an heirloom.',
      notes: 'Top: Bergamot, Pink Pepper · Heart: Damascus Rose, Peony · Base: Vanilla, White Musk, Cashmeran',
      price: 245.00,
      image_url: '/assets/rose-eternelle.png',
      accent_color: '#c48b9f',
    },
    {
      name: 'Ciel Blanc',
      slug: 'ciel-blanc',
      tagline: 'The scent of a clear horizon',
      description: 'Inspired by the first light of dawn breaking over still waters. Ciel Blanc captures the essence of pristine mornings — crisp white tea, luminous bergamot, and whispers of cedar drifting through clean mountain air. A fragrance for those who find luxury in simplicity.',
      notes: 'Top: Bergamot, White Tea · Heart: Lily of the Valley, Cedar · Base: Clean Musk, Ambrette Seed',
      price: 225.00,
      image_url: '/assets/ciel-blanc.png',
      accent_color: '#a8b5c7',
    },
  ];

  const insertMany = db.transaction((products) => {
    for (const product of products) {
      insert.run(product);
    }
  });

  insertMany(seedProducts);
  console.log('✨ Seeded 3 signature perfumes');
}

// ─── Seed some demo analytics data ──────────────────────────────
const existingViews = db.prepare('SELECT COUNT(*) as count FROM page_views').get();

if (existingViews.count === 0) {
  const insertView = db.prepare(`
    INSERT INTO page_views (page, timestamp)
    VALUES (@page, @timestamp)
  `);

  const pages = ['/', '/product/midnight-oud', '/product/rose-eternelle', '/product/ciel-blanc', '/checkout'];
  const now = Date.now();

  const insertViews = db.transaction(() => {
    for (let i = 0; i < 150; i++) {
      const daysAgo = Math.floor(Math.random() * 30);
      const hoursAgo = Math.floor(Math.random() * 24);
      const timestamp = new Date(now - (daysAgo * 86400000) - (hoursAgo * 3600000)).toISOString();
      const page = pages[Math.floor(Math.random() * pages.length)];
      insertView.run({ page, timestamp });
    }
  });

  insertViews();

  // Seed some demo orders
  const insertOrder = db.prepare(`
    INSERT INTO orders (id, customer_name, customer_email, total, status, created_at)
    VALUES (@id, @customer_name, @customer_email, @total, @status, @created_at)
  `);
  const insertOrderItem = db.prepare(`
    INSERT INTO order_items (order_id, product_id, quantity, price)
    VALUES (@order_id, @product_id, @quantity, @price)
  `);

  const demoOrders = db.transaction(() => {
    const names = ['Sophia Laurent', 'James Aldridge', 'Amara Chen', 'Olivier Dubois', 'Lila Rani'];
    const statuses = ['confirmed', 'shipped', 'delivered', 'confirmed', 'delivered'];

    for (let i = 0; i < 5; i++) {
      const daysAgo = Math.floor(Math.random() * 25) + 1;
      const orderId = `ORD-${String(1000 + i)}`;
      const productId = (i % 3) + 1;
      const prices = [285, 245, 225];
      const qty = Math.floor(Math.random() * 2) + 1;
      const total = prices[productId - 1] * qty;

      insertOrder.run({
        id: orderId,
        customer_name: names[i],
        customer_email: `${names[i].toLowerCase().replace(' ', '.')}@email.com`,
        total,
        status: statuses[i],
        created_at: new Date(Date.now() - daysAgo * 86400000).toISOString(),
      });

      insertOrderItem.run({
        order_id: orderId,
        product_id: productId,
        quantity: qty,
        price: prices[productId - 1],
      });
    }
  });

  demoOrders();
  console.log('📊 Seeded demo analytics data');
}

export default db;
