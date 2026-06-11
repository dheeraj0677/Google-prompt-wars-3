/**
 * EcoTrack Accessibility Module
 * WCAG 2.1 AA utilities: live region announcements, focus management,
 * keyboard navigation, and high-contrast detection.
 * @module accessibility
 */

'use strict';

const Accessibility = (() => {
  let liveRegion = null;

  /**
   * Initializes accessibility features.
   */
  function init() {
    setupLiveRegion();
    setupSkipLink();
    setupKeyboardNavigation();
    detectHighContrast();
  }

  /**
   * Creates an ARIA live region for dynamic announcements.
   */
  function setupLiveRegion() {
    liveRegion = document.getElementById('live-region');
    if (!liveRegion) {
      liveRegion = Utils.createElement('div', {
        id: 'live-region',
        className: 'live-region',
        'aria-live': 'polite',
        'aria-atomic': 'true',
        role: 'status',
      });
      document.body.appendChild(liveRegion);
    }
  }

  /**
   * Announces a message to screen readers via the live region.
   * @param {string} message - Message to announce
   * @param {string} [priority='polite'] - 'polite' or 'assertive'
   */
  function announce(message, priority = 'polite') {
    if (!liveRegion) setupLiveRegion();

    liveRegion.setAttribute('aria-live', priority);

    // Clear then set to ensure announcement triggers
    liveRegion.textContent = '';
    requestAnimationFrame(() => {
      liveRegion.textContent = message;
    });
  }

  /**
   * Sets up the skip-to-content link.
   */
  function setupSkipLink() {
    const skipLink = document.querySelector('.skip-link');
    if (skipLink) {
      skipLink.addEventListener('click', (e) => {
        e.preventDefault();
        const target = document.getElementById('main-content');
        if (target) {
          target.setAttribute('tabindex', '-1');
          target.focus();
          target.removeAttribute('tabindex');
        }
      });
    }
  }

  /**
   * Sets up global keyboard navigation.
   */
  function setupKeyboardNavigation() {
    document.addEventListener('keydown', (e) => {
      // Alt + number keys for section navigation
      if (e.altKey && e.key >= '1' && e.key <= '4') {
        e.preventDefault();
        const sectionIndex = parseInt(e.key) - 1;
        const navLinks = document.querySelectorAll('.nav-link[data-section]');
        if (navLinks[sectionIndex]) {
          navLinks[sectionIndex].click();
          announce(`Navigated to ${navLinks[sectionIndex].textContent.trim()}`);
        }
      }

      // Escape to close mobile menu
      if (e.key === 'Escape') {
        const mobileMenu = document.querySelector('.nav-links.open');
        if (mobileMenu) {
          mobileMenu.classList.remove('open');
          const toggle = document.getElementById('mobile-menu-toggle');
          if (toggle) toggle.focus();
        }
      }
    });
  }

  /**
   * Manages focus when navigating between sections.
   * @param {string} sectionId - ID of the section to focus
   */
  function focusSection(sectionId) {
    const section = document.getElementById(sectionId);
    if (section) {
      const heading = section.querySelector('h2, h3, [tabindex]');
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        heading.focus();
        // Remove tabindex after blur to keep natural tab order
        heading.addEventListener(
          'blur',
          () => heading.removeAttribute('tabindex'),
          { once: true }
        );
      }
    }
  }

  /**
   * Creates a focus trap within a container (for modals).
   * @param {HTMLElement} container - Container to trap focus in
   * @returns {Function} Cleanup function to remove trap
   */
  function trapFocus(container) {
    const focusable = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstFocusable = focusable[0];
    const lastFocusable = focusable[focusable.length - 1];

    function handleKeyDown(e) {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        if (document.activeElement === firstFocusable) {
          e.preventDefault();
          lastFocusable.focus();
        }
      } else {
        if (document.activeElement === lastFocusable) {
          e.preventDefault();
          firstFocusable.focus();
        }
      }
    }

    container.addEventListener('keydown', handleKeyDown);
    firstFocusable?.focus();

    return () => container.removeEventListener('keydown', handleKeyDown);
  }

  /**
   * Detects high contrast mode and adds appropriate class.
   */
  function detectHighContrast() {
    if (window.matchMedia) {
      const highContrast = window.matchMedia('(forced-colors: active)');
      if (highContrast.matches) {
        document.documentElement.classList.add('high-contrast');
      }
      highContrast.addEventListener('change', (e) => {
        document.documentElement.classList.toggle('high-contrast', e.matches);
      });
    }
  }

  /**
   * Updates ARIA attributes on dynamic elements.
   * @param {HTMLElement} element - Element to update
   * @param {Object} attrs - ARIA attributes to set
   */
  function setAriaAttrs(element, attrs) {
    if (!element) return;
    for (const [key, value] of Object.entries(attrs)) {
      element.setAttribute(`aria-${key}`, value);
    }
  }

  const instance = {
    init,
    announce,
    focusSection,
    trapFocus,
    setAriaAttrs,
  };

  if (typeof window !== 'undefined') {
    window.Accessibility = instance;
  }

  return instance;
})();

