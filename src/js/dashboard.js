/* ═══════════════════════════════════════════════════════════════
   NOIR ESSENCE — Dashboard Logic
   ═══════════════════════════════════════════════════════════════ */

const BASE_URL = '/api';
let authToken = '';

// ─── Initialize ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Check for stored auth
  const stored = sessionStorage.getItem('noir_admin_token');
  if (stored) {
    authToken = stored;
    showDashboard();
  }

  setupLoginForm();
  setupLogout();
  setupRefresh();
});

// ─── Auth ────────────────────────────────────────────────────────
function setupLoginForm() {
  const form = document.getElementById('login-form');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const password = document.getElementById('login-password').value;
    authToken = password;
    sessionStorage.setItem('noir_admin_token', password);

    // Test auth with an API call
    fetchWithAuth('/api/analytics/overview')
      .then(() => showDashboard())
      .catch(() => {
        document.getElementById('login-error').textContent = 'Invalid credentials';
        sessionStorage.removeItem('noir_admin_token');
        authToken = '';
      });
  });
}

function setupLogout() {
  document.getElementById('logout-btn')?.addEventListener('click', () => {
    authToken = '';
    sessionStorage.removeItem('noir_admin_token');
    document.querySelector('.login-screen').style.display = 'flex';
    document.querySelector('.dashboard').classList.remove('active');
  });
}

function showDashboard() {
  document.querySelector('.login-screen').style.display = 'none';
  document.querySelector('.dashboard').classList.add('active');
  loadDashboardData();
}

// ─── Fetch with Auth ─────────────────────────────────────────────
async function fetchWithAuth(url) {
  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${authToken}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

// ─── Load Dashboard Data ─────────────────────────────────────────
async function loadDashboardData() {
  try {
    const [overview, sales, topProducts, recentOrders, views] = await Promise.all([
      fetchWithAuth('/api/analytics/overview'),
      fetchWithAuth('/api/analytics/sales?period=daily'),
      fetchWithAuth('/api/analytics/top-products'),
      fetchWithAuth('/api/analytics/recent-orders'),
      fetchWithAuth('/api/analytics/views'),
    ]);

    renderOverview(overview);
    renderSalesChart(sales);
    renderTopProducts(topProducts);
    renderRecentOrders(recentOrders);
    renderViewsChart(views, topProducts);
  } catch (err) {
    console.error('Dashboard load error:', err);
  }
}

// ─── Refresh ─────────────────────────────────────────────────────
function setupRefresh() {
  document.getElementById('refresh-btn')?.addEventListener('click', () => {
    loadDashboardData();
    const btn = document.getElementById('refresh-btn');
    btn.querySelector('svg').style.transform = 'rotate(360deg)';
    btn.querySelector('svg').style.transition = 'transform 0.5s ease';
    setTimeout(() => {
      btn.querySelector('svg').style.transform = '';
      btn.querySelector('svg').style.transition = '';
    }, 500);
  });

  // Auto refresh every 30 seconds
  setInterval(() => {
    if (authToken) loadDashboardData();
  }, 30000);
}

// ─── Render Overview Stats ───────────────────────────────────────
function renderOverview(data) {
  animateValue('stat-revenue', data.revenue, '$', '');
  animateValue('stat-orders', data.orders, '', '');
  animateValue('stat-views', data.pageViews, '', '');
  animateValue('stat-conversion', data.conversionRate, '', '%');
}

function animateValue(elementId, target, prefix = '', suffix = '') {
  const el = document.getElementById(elementId);
  if (!el) return;

  const duration = 1200;
  const startTime = performance.now();
  const isDecimal = String(target).includes('.') || suffix === '%';
  const startVal = 0;

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = startVal + (target - startVal) * eased;

    if (prefix === '$') {
      el.textContent = '$' + current.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    } else if (isDecimal) {
      el.textContent = prefix + current.toFixed(1) + suffix;
    } else {
      el.textContent = prefix + Math.floor(current).toLocaleString() + suffix;
    }

    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }

  requestAnimationFrame(update);
}

// ─── Render Sales Chart (Canvas) ─────────────────────────────────
function renderSalesChart(sales) {
  const canvas = document.getElementById('sales-chart');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.parentElement.getBoundingClientRect();

  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);

  const width = rect.width;
  const height = rect.height;
  const padding = { top: 20, right: 20, bottom: 40, left: 60 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  // Clear
  ctx.clearRect(0, 0, width, height);

  if (sales.length === 0) {
    ctx.fillStyle = '#5a5549';
    ctx.font = '14px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No sales data yet', width / 2, height / 2);
    return;
  }

  const revenues = sales.map((s) => s.revenue);
  const maxRevenue = Math.max(...revenues, 1);

  // Grid lines
  const gridLines = 5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1;

  for (let i = 0; i <= gridLines; i++) {
    const y = padding.top + (chartHeight / gridLines) * i;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(width - padding.right, y);
    ctx.stroke();

    // Y-axis labels
    const value = maxRevenue - (maxRevenue / gridLines) * i;
    ctx.fillStyle = '#5a5549';
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('$' + Math.round(value), padding.left - 10, y + 3);
  }

  // Draw area gradient
  const gradient = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
  gradient.addColorStop(0, 'rgba(201, 169, 110, 0.2)');
  gradient.addColorStop(1, 'rgba(201, 169, 110, 0)');

  ctx.beginPath();
  ctx.moveTo(padding.left, height - padding.bottom);

  sales.forEach((point, i) => {
    const x = padding.left + (chartWidth / (sales.length - 1 || 1)) * i;
    const y = padding.top + chartHeight - (point.revenue / maxRevenue) * chartHeight;
    if (i === 0) ctx.lineTo(x, y);
    else ctx.lineTo(x, y);
  });

  ctx.lineTo(padding.left + chartWidth, height - padding.bottom);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();

  // Draw line
  ctx.beginPath();
  ctx.strokeStyle = '#c9a96e';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';

  sales.forEach((point, i) => {
    const x = padding.left + (chartWidth / (sales.length - 1 || 1)) * i;
    const y = padding.top + chartHeight - (point.revenue / maxRevenue) * chartHeight;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });

  ctx.stroke();

  // Draw dots
  sales.forEach((point, i) => {
    const x = padding.left + (chartWidth / (sales.length - 1 || 1)) * i;
    const y = padding.top + chartHeight - (point.revenue / maxRevenue) * chartHeight;

    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#c9a96e';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(201, 169, 110, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
  });

  // X-axis labels
  sales.forEach((point, i) => {
    if (sales.length <= 10 || i % Math.ceil(sales.length / 8) === 0) {
      const x = padding.left + (chartWidth / (sales.length - 1 || 1)) * i;
      ctx.fillStyle = '#5a5549';
      ctx.font = '9px Inter, sans-serif';
      ctx.textAlign = 'center';
      const dateLabel = point.date.slice(5); // MM-DD
      ctx.fillText(dateLabel, x, height - padding.bottom + 20);
    }
  });
}

// ─── Render Views/Products Donut Chart ───────────────────────────
function renderViewsChart(views, products) {
  const canvas = document.getElementById('products-chart');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.parentElement.getBoundingClientRect();

  canvas.width = rect.width * dpr;
  canvas.height = 200 * dpr;
  ctx.scale(dpr, dpr);

  const width = rect.width;
  const height = 200;
  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) / 2 - 20;
  const innerRadius = radius * 0.6;

  const colors = ['#c9a96e', '#c48b9f', '#a8b5c7'];
  const totalSold = products.reduce((sum, p) => sum + p.total_sold, 0) || 1;

  let startAngle = -Math.PI / 2;

  products.forEach((product, i) => {
    const sliceAngle = (product.total_sold / totalSold) * Math.PI * 2;
    const endAngle = startAngle + sliceAngle;

    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, startAngle, endAngle);
    ctx.arc(centerX, centerY, innerRadius, endAngle, startAngle, true);
    ctx.closePath();
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();

    startAngle = endAngle;
  });

  // Center text
  ctx.fillStyle = '#f5f0e8';
  ctx.font = '300 24px Cormorant Garamond, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(totalSold, centerX, centerY - 5);

  ctx.fillStyle = '#5a5549';
  ctx.font = '10px Inter, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText('sold', centerX, centerY + 12);

  // Legend
  const legendEl = document.getElementById('products-legend');
  if (legendEl) {
    legendEl.innerHTML = products
      .map(
        (p, i) => `
      <div class="donut-legend-item">
        <div class="donut-legend-dot" style="background: ${colors[i]}"></div>
        <span>${p.name} — ${p.total_sold} sold ($${p.total_revenue.toFixed(0)})</span>
      </div>
    `
      )
      .join('');
  }
}

// ─── Render Top Products ─────────────────────────────────────────
function renderTopProducts(products) {
  const container = document.getElementById('top-products');
  if (!container) return;

  container.innerHTML = products
    .map(
      (p, i) => `
    <div class="top-product-item">
      <div class="top-product-rank">${i + 1}</div>
      <div class="top-product-info">
        <div class="top-product-name">${p.name}</div>
        <div class="top-product-meta">${p.total_sold} units sold · $${p.price.toFixed(0)} each</div>
      </div>
      <div class="top-product-revenue">$${p.total_revenue.toFixed(0)}</div>
    </div>
  `
    )
    .join('');
}

// ─── Render Recent Orders ────────────────────────────────────────
function renderRecentOrders(orders) {
  const tbody = document.getElementById('orders-tbody');
  if (!tbody) return;

  if (orders.length === 0) {
    tbody.innerHTML = `
      <tr><td colspan="5" style="text-align: center; padding: 2rem; color: var(--color-text-muted);">
        No orders yet
      </td></tr>
    `;
    return;
  }

  tbody.innerHTML = orders
    .map(
      (order) => {
        const itemNames = order.items
          .map((item) => item.product_name)
          .filter(Boolean)
          .join(', ');
        const date = new Date(order.created_at).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });

        return `
      <tr>
        <td style="color: var(--color-accent); font-family: var(--font-body); font-size: 0.8rem;">${order.id}</td>
        <td>${order.customer_name}</td>
        <td style="color: var(--color-text-muted);">${itemNames || '—'}</td>
        <td style="font-family: var(--font-display); font-size: 1rem;">$${order.total.toFixed(2)}</td>
        <td>
          <span class="order-status ${order.status}">
            <span class="order-status-dot"></span>
            ${order.status}
          </span>
        </td>
        <td style="color: var(--color-text-muted); font-size: 0.8rem;">${date}</td>
      </tr>
    `;
      }
    )
    .join('');
}
