/* ═══════════════════════════════════════════════════════════════
   NOIR ESSENCE — API Client
   ═══════════════════════════════════════════════════════════════ */

const BASE_URL = '/api';

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;

  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body);
  }

  try {
    const response = await fetch(url, config);

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return await response.json();
  } catch (err) {
    console.error(`API Error [${endpoint}]:`, err);
    throw err;
  }
}

export const api = {
  // Products
  getProducts: () => request('/products'),
  getProduct: (idOrSlug) => request(`/products/${idOrSlug}`),

  // Cart
  getCart: (sessionId) => request(`/cart/${sessionId}`),
  addToCart: (sessionId, productId, quantity = 1) =>
    request('/cart', {
      method: 'POST',
      body: { session_id: sessionId, product_id: productId, quantity },
    }),
  updateCartItem: (sessionId, productId, quantity) =>
    request('/cart', {
      method: 'PUT',
      body: { session_id: sessionId, product_id: productId, quantity },
    }),
  removeFromCart: (sessionId, productId) =>
    request(`/cart/${sessionId}/${productId}`, { method: 'DELETE' }),

  // Orders
  createOrder: (data) =>
    request('/orders', { method: 'POST', body: data }),

  // Tracking
  trackPageView: (page) =>
    request('/track', { method: 'POST', body: { page } }).catch(() => {}),
};

// Generate or retrieve session ID
export function getSessionId() {
  let sessionId = localStorage.getItem('noir_session_id');
  if (!sessionId) {
    sessionId = 'sess_' + Math.random().toString(36).substring(2, 15);
    localStorage.setItem('noir_session_id', sessionId);
  }
  return sessionId;
}
