/* ═══════════════════════════════════════════════════════════════
   NOIR ESSENCE — Main Storefront App
   ═══════════════════════════════════════════════════════════════ */

import { api } from './api.js';
import { cart } from './cart.js';
import { initAnimations, initCardGlow } from './animations.js';

// ─── State ───────────────────────────────────────────────────────
let products = [];

// ─── Initialize ──────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  // Track page view
  api.trackPageView(window.location.pathname);

  // Load products
  await loadProducts();

  // Initialize cart
  await cart.init();

  // Setup event listeners
  setupEventListeners();

  // Initialize animations
  initAnimations();
});

// ─── Load Products ───────────────────────────────────────────────
async function loadProducts() {
  try {
    products = await api.getProducts();
    renderProducts();
  } catch (err) {
    console.error('Failed to load products:', err);
    renderProductsError();
  }
}

// ─── Render Products ─────────────────────────────────────────────
function renderProducts() {
  const grid = document.getElementById('products-grid');
  if (!grid) return;

  grid.innerHTML = products
    .map(
      (product, i) => `
    <div class="product-card reveal reveal-delay-${i + 1}" data-product-id="${product.id}">
      <div class="product-card-image">
        <img src="${product.image_url}" alt="${product.name}" loading="lazy">
        <div class="product-card-glow"></div>
      </div>
      <div class="product-card-info">
        <h3 class="product-card-name">${product.name}</h3>
        <p class="product-card-tagline">${product.tagline}</p>
        <div class="product-card-footer">
          <span class="product-card-price">$${product.price.toFixed(2)}</span>
          <button class="product-card-action add-to-cart-btn" data-product-id="${product.id}" title="Add to cart">
            <svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </button>
        </div>
      </div>
    </div>
  `
    )
    .join('');

  // Re-init scroll reveals and card glow for new elements
  setTimeout(() => {
    initCardGlow();

    // Observe new reveal elements
    const reveals = grid.querySelectorAll('.reveal');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -50px 0px' }
    );
    reveals.forEach((el) => observer.observe(el));
  }, 100);
}

function renderProductsError() {
  const grid = document.getElementById('products-grid');
  if (!grid) return;

  grid.innerHTML = `
    <div style="grid-column: 1 / -1; text-align: center; padding: 4rem 0;">
      <p class="body-lg">Unable to load products. Please try again later.</p>
    </div>
  `;
}

// ─── Product Detail Modal ────────────────────────────────────────
function openProductModal(productId) {
  const product = products.find((p) => p.id === productId);
  if (!product) return;

  const overlay = document.getElementById('product-modal');
  if (!overlay) return;

  overlay.querySelector('.product-modal-image img').src = product.image_url;
  overlay.querySelector('.product-modal-image img').alt = product.name;
  overlay.querySelector('.product-modal-name').textContent = product.name;
  overlay.querySelector('.product-modal-tagline').textContent = product.tagline;
  overlay.querySelector('.product-modal-description').textContent = product.description;
  overlay.querySelector('.product-modal-notes p').textContent = product.notes;
  overlay.querySelector('.product-modal-price').textContent = `$${product.price.toFixed(2)}`;
  overlay.querySelector('.modal-add-to-cart').dataset.productId = product.id;

  overlay.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeProductModal() {
  const overlay = document.getElementById('product-modal');
  overlay?.classList.remove('active');
  if (!cart.isOpen) {
    document.body.style.overflow = '';
  }
}

// ─── Checkout Modal ──────────────────────────────────────────────
function openCheckout() {
  if (cart.items.length === 0) return;

  cart.close();

  const overlay = document.getElementById('checkout-modal');
  if (!overlay) return;

  // Populate summary
  const summaryEl = overlay.querySelector('.checkout-summary');
  summaryEl.innerHTML =
    cart.items
      .map(
        (item) => `
    <div class="checkout-summary-row">
      <span>${item.name} × ${item.quantity}</span>
      <span>$${(item.price * item.quantity).toFixed(2)}</span>
    </div>
  `
      )
      .join('') +
    `
    <div class="checkout-summary-total">
      <span>Total</span>
      <span>$${cart.total.toFixed(2)}</span>
    </div>
  `;

  overlay.classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeCheckout() {
  const overlay = document.getElementById('checkout-modal');
  overlay?.classList.remove('active');
  document.body.style.overflow = '';
}

// ─── Handle Checkout Submit ──────────────────────────────────────
async function handleCheckout(e) {
  e.preventDefault();

  const form = e.target;
  const submitBtn = form.querySelector('button[type="submit"]');
  const originalText = submitBtn.textContent;

  // Validate
  const name = form.querySelector('#checkout-name').value.trim();
  const email = form.querySelector('#checkout-email').value.trim();
  const address = form.querySelector('#checkout-address').value.trim();

  if (!name || !email) {
    cart.showToast('Please fill in all required fields', 'error');
    return;
  }

  // Show loading
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<div class="spinner"></div>';

  try {
    // Simulate payment delay
    await new Promise((resolve) => setTimeout(resolve, 1500));

    const order = await cart.checkout({ name, email, address });

    // Show success
    const modal = document.getElementById('checkout-modal');
    const content = modal.querySelector('.checkout-modal');

    content.innerHTML = `
      <div class="order-success">
        <div class="order-success-icon">
          <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <h2>Order Confirmed</h2>
        <p>Thank you for your purchase, ${name}. A confirmation has been sent to ${email}.</p>
        <div class="order-id">${order.id}</div>
        <br><br>
        <button class="btn btn-outline" onclick="document.getElementById('checkout-modal').classList.remove('active'); document.body.style.overflow=''; location.reload();">
          Continue Browsing
        </button>
      </div>
    `;
  } catch (err) {
    submitBtn.disabled = false;
    submitBtn.textContent = originalText;
    cart.showToast('Checkout failed. Please try again.', 'error');
  }
}

// ─── Event Listeners ─────────────────────────────────────────────
function setupEventListeners() {
  // Cart toggle
  document.querySelector('.cart-btn')?.addEventListener('click', () => cart.toggle());
  document.querySelector('.cart-overlay')?.addEventListener('click', () => cart.close());
  document.querySelector('.cart-drawer-close')?.addEventListener('click', () => cart.close());

  // Product card clicks (delegation)
  document.getElementById('products-grid')?.addEventListener('click', (e) => {
    // Add to cart button
    const addBtn = e.target.closest('.add-to-cart-btn');
    if (addBtn) {
      e.stopPropagation();
      const productId = Number(addBtn.dataset.productId);
      cart.addItem(productId);
      return;
    }

    // Open product modal
    const card = e.target.closest('.product-card');
    if (card) {
      const productId = Number(card.dataset.productId);
      openProductModal(productId);
    }
  });

  // Close product modal
  document.querySelector('.product-modal-close')?.addEventListener('click', closeProductModal);
  document.getElementById('product-modal')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeProductModal();
  });

  // Modal add to cart
  document.querySelector('.modal-add-to-cart')?.addEventListener('click', (e) => {
    const productId = Number(e.currentTarget.dataset.productId);
    cart.addItem(productId);
    closeProductModal();
  });

  // Checkout
  document.querySelector('.checkout-btn')?.addEventListener('click', openCheckout);
  document.getElementById('checkout-modal')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeCheckout();
  });
  document.querySelector('.checkout-close')?.addEventListener('click', closeCheckout);
  document.getElementById('checkout-form')?.addEventListener('submit', handleCheckout);

  // Smooth scroll for nav links
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.querySelector(link.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // Mobile menu
  const mobileBtn = document.querySelector('.mobile-menu-btn');
  const headerNav = document.querySelector('.header-nav');
  mobileBtn?.addEventListener('click', () => {
    headerNav?.classList.toggle('active');
  });

  // Close mobile menu on link clicks
  headerNav?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      headerNav.classList.remove('active');
    });
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeProductModal();
      closeCheckout();
      cart.close();
    }
  });

  // Dashboard link
  document.querySelector('.dashboard-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    window.location.href = '/dashboard.html';
  });
}
