/* ═══════════════════════════════════════════════════════════════
   NOIR ESSENCE — Cart Management
   ═══════════════════════════════════════════════════════════════ */

import { api, getSessionId } from './api.js';

class Cart {
  constructor() {
    this.items = [];
    this.total = 0;
    this.count = 0;
    this.sessionId = getSessionId();
    this.isOpen = false;
    this.onUpdate = null; // callback
  }

  async init() {
    try {
      const data = await api.getCart(this.sessionId);
      this.items = data.items;
      this.total = data.total;
      this.count = data.count;
      this.updateUI();
    } catch (err) {
      console.log('Cart init — starting fresh');
    }
  }

  async addItem(productId) {
    try {
      const data = await api.addToCart(this.sessionId, productId);
      this.items = data.items;
      this.total = data.total;
      this.count = data.count;
      this.updateUI();
      this.showToast('Added to cart');
      return true;
    } catch (err) {
      this.showToast('Failed to add item', 'error');
      return false;
    }
  }

  async updateQuantity(productId, quantity) {
    try {
      const data = await api.updateCartItem(this.sessionId, productId, quantity);
      this.items = data.items;
      this.total = data.total;
      this.count = data.count;
      this.updateUI();
    } catch (err) {
      this.showToast('Failed to update', 'error');
    }
  }

  async removeItem(productId) {
    try {
      const data = await api.removeFromCart(this.sessionId, productId);
      this.items = data.items;
      this.total = data.total;
      this.count = data.count;
      this.updateUI();
      this.showToast('Removed from cart');
    } catch (err) {
      this.showToast('Failed to remove', 'error');
    }
  }

  async checkout(formData) {
    try {
      const orderData = {
        customer_name: formData.name,
        customer_email: formData.email,
        address: formData.address,
        session_id: this.sessionId,
        items: this.items.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
        })),
      };

      const order = await api.createOrder(orderData);

      // Clear local state
      this.items = [];
      this.total = 0;
      this.count = 0;
      this.updateUI();

      return order;
    } catch (err) {
      throw err;
    }
  }

  // ── UI Methods ─────────────────────────────────────────────────

  toggle() {
    this.isOpen = !this.isOpen;
    const drawer = document.querySelector('.cart-drawer');
    const overlay = document.querySelector('.cart-overlay');

    if (this.isOpen) {
      drawer?.classList.add('active');
      overlay?.classList.add('active');
      document.body.style.overflow = 'hidden';
    } else {
      drawer?.classList.remove('active');
      overlay?.classList.remove('active');
      document.body.style.overflow = '';
    }
  }

  close() {
    if (this.isOpen) {
      this.isOpen = false;
      document.querySelector('.cart-drawer')?.classList.remove('active');
      document.querySelector('.cart-overlay')?.classList.remove('active');
      document.body.style.overflow = '';
    }
  }

  updateUI() {
    // Update cart count badge
    const countEl = document.querySelector('.cart-count');
    if (countEl) {
      const totalQty = this.items.reduce((sum, item) => sum + item.quantity, 0);
      countEl.textContent = totalQty;
      countEl.classList.toggle('visible', totalQty > 0);
    }

    // Update cart items list
    const cartItemsEl = document.querySelector('.cart-items');
    if (cartItemsEl) {
      if (this.items.length === 0) {
        cartItemsEl.innerHTML = `
          <div class="cart-empty">
            <div class="cart-empty-icon">✦</div>
            <p>Your cart is empty</p>
          </div>
        `;
      } else {
        cartItemsEl.innerHTML = this.items
          .map(
            (item, i) => `
          <div class="cart-item" style="animation-delay: ${i * 80}ms">
            <div class="cart-item-image">
              <img src="${item.image_url}" alt="${item.name}">
            </div>
            <div class="cart-item-details">
              <div class="cart-item-name">${item.name}</div>
              <div class="cart-item-price">$${item.price.toFixed(2)}</div>
              <div class="cart-item-controls">
                <button class="qty-btn" data-action="decrease" data-product="${item.product_id}">−</button>
                <span class="cart-item-qty">${item.quantity}</span>
                <button class="qty-btn" data-action="increase" data-product="${item.product_id}">+</button>
              </div>
            </div>
            <button class="cart-item-remove" data-action="remove" data-product="${item.product_id}">Remove</button>
          </div>
        `
          )
          .join('');

        // Attach event listeners
        cartItemsEl.querySelectorAll('[data-action]').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            const productId = Number(btn.dataset.product);
            const action = btn.dataset.action;
            const item = this.items.find((i) => i.product_id === productId);

            if (action === 'increase') {
              this.updateQuantity(productId, item.quantity + 1);
            } else if (action === 'decrease') {
              if (item.quantity > 1) {
                this.updateQuantity(productId, item.quantity - 1);
              } else {
                this.removeItem(productId);
              }
            } else if (action === 'remove') {
              this.removeItem(productId);
            }
          });
        });
      }
    }

    // Update totals
    const totalEl = document.querySelector('.cart-total-value');
    if (totalEl) {
      totalEl.textContent = `$${this.total.toFixed(2)}`;
    }

    // Update checkout button state
    const checkoutBtn = document.querySelector('.checkout-btn');
    if (checkoutBtn) {
      checkoutBtn.disabled = this.items.length === 0;
      checkoutBtn.style.opacity = this.items.length === 0 ? '0.5' : '1';
    }

    // Fire callback
    if (this.onUpdate) this.onUpdate();
  }

  showToast(message, type = 'success') {
    const container = document.querySelector('.toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span class="toast-message">${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('exiting');
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }
}

export const cart = new Cart();
