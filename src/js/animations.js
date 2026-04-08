/* ═══════════════════════════════════════════════════════════════
   NOIR ESSENCE — Animations
   ═══════════════════════════════════════════════════════════════ */

// ─── Scroll Reveal Observer ──────────────────────────────────────
export function initScrollReveals() {
  const reveals = document.querySelectorAll('.reveal');

  if (!reveals.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.15,
      rootMargin: '0px 0px -50px 0px',
    }
  );

  reveals.forEach((el) => observer.observe(el));
}

// ─── Header Scroll Effect ───────────────────────────────────────
export function initHeaderScroll() {
  const header = document.querySelector('.header');
  if (!header) return;

  let lastScroll = 0;

  window.addEventListener('scroll', () => {
    const currentScroll = window.scrollY;

    if (currentScroll > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }

    lastScroll = currentScroll;
  }, { passive: true });
}

// ─── Hero Parallax ──────────────────────────────────────────────
export function initHeroParallax() {
  const heroBg = document.querySelector('.hero-bg');
  const heroContent = document.querySelector('.hero-content');

  if (!heroBg || !heroContent) return;

  window.addEventListener('scroll', () => {
    const scrolled = window.scrollY;
    const rate = scrolled * 0.3;

    if (scrolled < window.innerHeight) {
      heroBg.style.transform = `translateY(${rate}px)`;
      heroContent.style.transform = `translateY(${rate * 0.5}px)`;
      heroContent.style.opacity = 1 - (scrolled / (window.innerHeight * 0.8));
    }
  }, { passive: true });
}

// ─── Floating Particles ─────────────────────────────────────────
export function initParticles() {
  const container = document.querySelector('.hero-particles');
  if (!container) return;

  const particleCount = 30;

  for (let i = 0; i < particleCount; i++) {
    const particle = document.createElement('div');
    particle.className = 'particle';

    const x = Math.random() * 100;
    const duration = 8 + Math.random() * 12;
    const delay = Math.random() * duration;
    const size = 1 + Math.random() * 2;

    particle.style.cssText = `
      left: ${x}%;
      width: ${size}px;
      height: ${size}px;
      animation-duration: ${duration}s;
      animation-delay: -${delay}s;
      opacity: 0;
    `;

    container.appendChild(particle);
  }
}

// ─── Product Card Glow Effect ────────────────────────────────────
export function initCardGlow() {
  const cards = document.querySelectorAll('.product-card');

  cards.forEach((card) => {
    const glow = card.querySelector('.product-card-glow');
    if (!glow) return;

    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      glow.style.background = `radial-gradient(
        400px circle at ${x}px ${y}px,
        rgba(201, 169, 110, 0.08) 0%,
        transparent 70%
      )`;
    });
  });
}

// ─── Counter Animation ──────────────────────────────────────────
export function animateCounter(element, target, duration = 1500) {
  const start = 0;
  const startTime = performance.now();
  const isDecimal = target % 1 !== 0;
  const prefix = element.dataset.prefix || '';
  const suffix = element.dataset.suffix || '';

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);

    // Ease out cubic
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = start + (target - start) * eased;

    element.textContent = prefix + (isDecimal ? current.toFixed(1) : Math.floor(current).toLocaleString()) + suffix;

    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }

  requestAnimationFrame(update);
}

// ─── Smooth Image Load ──────────────────────────────────────────
export function initImageLoading() {
  const images = document.querySelectorAll('img[data-src]');

  const imageObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.src = img.dataset.src;
          img.removeAttribute('data-src');
          img.addEventListener('load', () => {
            img.style.opacity = '1';
          });
          imageObserver.unobserve(img);
        }
      });
    },
    { rootMargin: '200px' }
  );

  images.forEach((img) => {
    img.style.opacity = '0';
    img.style.transition = 'opacity 0.6s ease';
    imageObserver.observe(img);
  });
}

// ─── Initialize All Animations ───────────────────────────────────
export function initAnimations() {
  initScrollReveals();
  initHeaderScroll();
  initHeroParallax();
  initParticles();
  initCardGlow();
  initImageLoading();
}
