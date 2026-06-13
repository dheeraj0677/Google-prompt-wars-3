/**
 * EcoTrack Utility Functions
 * Shared helper functions for formatting, sanitization, dates, and DOM manipulation.
 * @module utils
 */

'use strict';

const Utils = (() => {
  /**
   * Sanitizes a string to prevent XSS attacks.
   * Escapes HTML special characters in user input.
   * @param {string} str - The string to sanitize
   * @returns {string} Sanitized string safe for DOM insertion
   */
  function sanitizeHTML(str) {
    if (typeof str !== 'string') return '';
    return str.replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[char]));
  }

  /**
   * Creates a DOM element with attributes and children safely.
   * @param {string} tag - HTML tag name
   * @param {Object} attrs - Attributes to set
   * @param {...(string|HTMLElement)} children - Child elements or text
   * @returns {HTMLElement}
   */
  function createElement(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (key === 'className') {
        el.className = value;
      } else if (key === 'dataset') {
        for (const [dataKey, dataValue] of Object.entries(value)) {
          el.dataset[dataKey] = dataValue;
        }
      } else if (key.startsWith('on') && typeof value === 'function') {
        el.addEventListener(key.slice(2).toLowerCase(), value);
      } else if (key === 'style' && typeof value === 'object') {
        Object.assign(el.style, value);
      } else {
        el.setAttribute(key, value);
      }
    }
    for (const child of children) {
      if (typeof child === 'string') {
        el.appendChild(document.createTextNode(child));
      } else if (child instanceof HTMLElement) {
        el.appendChild(child);
      }
    }
    return el;
  }

  /**
   * Formats a number with locale-appropriate separators.
   * @param {number} num - Number to format
   * @param {number} [decimals=0] - Decimal places
   * @returns {string}
   */
  function formatNumber(num, decimals = 0) {
    if (typeof num !== 'number' || isNaN(num)) return '0';
    return num.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }

  /**
   * Formats kg of CO2 into a human-readable string.
   * Converts to tonnes if >= 1000 kg.
   * @param {number} kg - Kilograms of CO2
   * @returns {string}
   */
  function formatCO2(kg) {
    if (typeof kg !== 'number' || isNaN(kg)) return '0 kg';
    if (kg >= 1000) {
      return `${formatNumber(kg / 1000, 1)} tonnes`;
    }
    return `${formatNumber(kg, 0)} kg`;
  }

  /**
   * Returns a formatted date string.
   * @param {Date|string|number} date - Date to format
   * @param {string} [format='short'] - 'short', 'long', or 'relative'
   * @returns {string}
   */
  function formatDate(date, format = 'short') {
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';

    if (format === 'relative') {
      const now = new Date();
      const diff = now - d;
      const seconds = Math.floor(diff / 1000);
      const minutes = Math.floor(seconds / 60);
      const hours = Math.floor(minutes / 60);
      const days = Math.floor(hours / 24);

      if (seconds < 60) return 'just now';
      if (minutes < 60) return `${minutes}m ago`;
      if (hours < 24) return `${hours}h ago`;
      if (days < 7) return `${days}d ago`;
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }

    if (format === 'long') {
      return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    }

    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  /**
   * Debounce function to limit execution frequency.
   * @param {Function} fn - Function to debounce
   * @param {number} delay - Delay in milliseconds
   * @returns {Function}
   */
  function debounce(fn, delay = 300) {
    let timeoutId;
    return function (...args) {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  /**
   * Generates a unique ID.
   * @param {string} [prefix=''] - Optional prefix
   * @returns {string}
   */
  function generateId(prefix = '') {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    return prefix ? `${prefix}-${id}` : id;
  }

  /**
   * Clamps a number between min and max.
   * @param {number} value - Value to clamp
   * @param {number} min - Minimum
   * @param {number} max - Maximum
   * @returns {number}
   */
  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  /**
   * Calculates percentage safely.
   * @param {number} value - Current value
   * @param {number} total - Total value
   * @returns {number} Percentage (0-100)
   */
  function percentage(value, total) {
    if (!total || total === 0) return 0;
    return clamp((value / total) * 100, 0, 100);
  }

  /**
   * Gets the current month/year key for data storage.
   * @returns {string} e.g., "2025-01"
   */
  function getCurrentMonthKey() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  }

  /**
   * Validates that a value is a positive number.
   * @param {*} value - Value to validate
   * @returns {number} Validated positive number or 0
   */
  function toPositiveNumber(value) {
    const num = parseFloat(value);
    if (isNaN(num) || num < 0) return 0;
    return num;
  }

  /**
   * Deep clones a simple object (no functions, dates, etc.).
   * @param {Object} obj - Object to clone
   * @returns {Object}
   */
  function deepClone(obj) {
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch {
      return {};
    }
  }

  /**
   * Animates a number counting up from 0 to target.
   * @param {HTMLElement} element - Element to update
   * @param {number} target - Target number
   * @param {number} [duration=1000] - Animation duration in ms
   * @param {number} [decimals=0] - Decimal places
   */
  function animateCounter(element, target, duration = 1000, decimals = 0) {
    const start = 0;
    const startTime = performance.now();

    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = start + (target - start) * eased;

      element.textContent = formatNumber(current, decimals);

      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }

    requestAnimationFrame(update);
  }

  /**
   * Shows a toast notification.
   * @param {string} title - Toast title
   * @param {string} message - Toast message
   * @param {string} [icon='🌱'] - Toast icon emoji
   * @param {number} [duration=4000] - Auto-dismiss duration
   */
  function showToast(title, message, icon = '🌱', duration = 4000) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = createElement('div', { className: 'toast', role: 'alert', 'aria-live': 'polite' },
      createElement('span', { className: 'toast-icon', 'aria-hidden': 'true' }, icon),
      createElement('div', { className: 'toast-content' },
        createElement('div', { className: 'toast-title' }, sanitizeHTML(title)),
        createElement('div', { className: 'toast-message' }, sanitizeHTML(message))
      ),
      createElement('button', {
        className: 'toast-close',
        'aria-label': 'Close notification',
        onClick: () => dismissToast(toast),
      }, '×')
    );

    container.appendChild(toast);

    setTimeout(() => dismissToast(toast), duration);
  }

  /**
   * Dismisses a toast notification with animation.
   * @param {HTMLElement} toast - Toast element to dismiss
   */
  function dismissToast(toast) {
    if (!toast || !toast.parentNode) return;
    toast.classList.add('removing');
    setTimeout(() => {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 250);
  }

  /**
   * Creates confetti particles for celebration effects.
   * @param {number} [count=50] - Number of confetti particles
   */
  function showConfetti(count = 50) {
    const container = createElement('div', { className: 'confetti-container', 'aria-hidden': 'true' });
    const colors = ['#10b981', '#0ea5e9', '#f59e0b', '#8b5cf6', '#f43f5e', '#06b6d4'];

    for (let i = 0; i < count; i++) {
      const piece = createElement('div', {
        className: 'confetti-piece',
        style: {
          left: `${Math.random() * 100}%`,
          backgroundColor: colors[Math.floor(Math.random() * colors.length)],
          animationDelay: `${Math.random() * 2}s`,
          animationDuration: `${2 + Math.random() * 2}s`,
          transform: `rotate(${Math.random() * 360}deg)`,
        },
      });
      container.appendChild(piece);
    }

    document.body.appendChild(container);
    setTimeout(() => container.remove(), 5000);
  }

  const instance = {
    sanitizeHTML,
    createElement,
    formatNumber,
    formatCO2,
    formatDate,
    debounce,
    generateId,
    clamp,
    percentage,
    getCurrentMonthKey,
    toPositiveNumber,
    deepClone,
    animateCounter,
    showToast,
    dismissToast,
    showConfetti,
  };

  if (typeof window !== 'undefined') {
    window.Utils = instance;
  }

  return instance;
})();
