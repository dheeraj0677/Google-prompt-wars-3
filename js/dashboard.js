/**
 * EcoTrack Dashboard Module
 * Renders the main dashboard with summary stats, charts,
 * comparisons, and equivalency cards.
 * @module dashboard
 */

'use strict';

const Dashboard = (() => {
  /**
   * Renders the complete dashboard.
   * Reads latest entry from storage and populates all widgets.
   */
  function render() {
    const entry = AppStorage.getLatestEntry();

    if (!entry) {
      renderEmptyState();
      return;
    }

    const { results } = entry;
    renderHeroStat(results);
    renderCategoryCards(results.breakdown);
    renderCharts(results);
    renderEquivalencies(results.total);
  }

  /**
   * Renders the empty state when no data exists.
   */
  function renderEmptyState() {
    const container = document.getElementById('dashboard-content');
    if (!container) return;

    container.textContent = '';
    const emptyState = Utils.createElement('div', { className: 'empty-state animate-fade-in-up' },
      Utils.createElement('div', { className: 'empty-state-icon', 'aria-hidden': 'true' }, '🌍'),
      Utils.createElement('h3', { className: 'empty-state-title' }, 'Start Your Green Journey'),
      Utils.createElement('p', { className: 'empty-state-text' },
        'Calculate your carbon footprint to see personalized insights and track your progress toward a more sustainable lifestyle.'
      ),
      Utils.createElement('button', {
        className: 'btn btn-primary btn-lg',
        id: 'btn-start-calculator',
        onClick: () => App.navigateTo('calculator'),
      }, '🧮  Calculate My Footprint')
    );
    container.appendChild(emptyState);
  }

  /**
   * Renders the hero stat card with total footprint.
   * @param {Object} results - Calculation results
   */
  function renderHeroStat(results) {
    const container = document.getElementById('dashboard-content');
    if (!container) return;

    container.textContent = '';

    const userData = AppStorage.get(AppStorage.KEYS.USER_DATA);
    const comparison = Calculator.compareToAverages(results.total, userData.country);
    const vsGlobalText = comparison.vsGlobal > 0
      ? `${comparison.vsGlobal}% above global average`
      : `${Math.abs(comparison.vsGlobal)}% below global average`;

    const vsGlobalIcon = comparison.vsGlobal > 0 ? '📈' : '📉';

    // Build hero card
    const heroCard = Utils.createElement('div', { className: 'hero-stat animate-fade-in' },
      Utils.createElement('div', { className: 'hero-stat-content' },
        Utils.createElement('div', { className: 'hero-stat-left' },
          Utils.createElement('div', { className: 'hero-stat-label' }, 'Your Annual Carbon Footprint'),
          Utils.createElement('div', { className: 'hero-stat-value', id: 'hero-total' },
            Utils.createElement('span', { id: 'hero-total-number' }, '0'),
            Utils.createElement('span', { className: 'hero-stat-unit' }, ` kg CO₂e`)
          ),
          Utils.createElement('div', { className: 'hero-stat-comparison' },
            Utils.createElement('span', {}, vsGlobalIcon),
            Utils.createElement('span', {}, vsGlobalText)
          )
        ),
        Utils.createElement('div', { className: 'hero-stat-right' },
          createMiniStat('🚗', results.breakdown.transport.total, 'Transport'),
          createMiniStat('⚡', results.breakdown.energy.total, 'Energy'),
          createMiniStat('🍽️', results.breakdown.diet.total, 'Diet'),
          createMiniStat('🛍️', results.breakdown.lifestyle.total, 'Lifestyle')
        )
      )
    );

    container.appendChild(heroCard);

    // Animate the counter
    const counterEl = document.getElementById('hero-total-number');
    if (counterEl) {
      Utils.animateCounter(counterEl, results.total, 1500);
    }

    // Add chart and equivalency sections
    const chartsSection = Utils.createElement('div', { className: 'dashboard-charts', id: 'dashboard-charts' },
      Utils.createElement('div', { className: 'chart-card animate-fade-in-up' },
        Utils.createElement('div', { className: 'chart-header' },
          Utils.createElement('h3', { className: 'chart-title' }, '📊 Footprint Breakdown')
        ),
        Utils.createElement('div', { className: 'chart-container' },
          Utils.createElement('canvas', { id: 'breakdown-chart', 'aria-label': 'Carbon footprint breakdown by category', role: 'img' })
        )
      ),
      Utils.createElement('div', { className: 'chart-card animate-fade-in-up' },
        Utils.createElement('div', { className: 'chart-header' },
          Utils.createElement('h3', { className: 'chart-title' }, '📈 Monthly Trend')
        ),
        Utils.createElement('div', { className: 'chart-container' },
          Utils.createElement('canvas', { id: 'trend-chart', 'aria-label': 'Monthly emissions trend over time', role: 'img' })
        )
      )
    );
    container.appendChild(chartsSection);

    // Comparison chart
    const comparisonCard = Utils.createElement('div', { className: 'chart-card animate-fade-in-up', style: { marginBottom: 'var(--space-8)' } },
      Utils.createElement('div', { className: 'chart-header' },
        Utils.createElement('h3', { className: 'chart-title' }, '🌍 How You Compare')
      ),
      Utils.createElement('div', { className: 'chart-container', style: { maxHeight: '200px' } },
        Utils.createElement('canvas', { id: 'comparison-chart', 'aria-label': 'Your footprint compared to national and global averages', role: 'img' })
      )
    );
    container.appendChild(comparisonCard);

    // Equivalencies
    const equivSection = Utils.createElement('div', { id: 'equivalency-section', className: 'animate-fade-in-up' });
    container.appendChild(equivSection);
  }

  /**
   * Creates a mini stat card for the hero section.
   * @param {string} icon - Emoji icon
   * @param {number} value - Value in kg
   * @param {string} label - Category label
   * @returns {HTMLElement}
   */
  function createMiniStat(icon, value, label) {
    return Utils.createElement('div', { className: 'hero-mini-stat' },
      Utils.createElement('div', { className: 'hero-mini-stat-icon', 'aria-hidden': 'true' }, icon),
      Utils.createElement('div', { className: 'hero-mini-stat-value' }, Utils.formatCO2(value)),
      Utils.createElement('div', { className: 'hero-mini-stat-label' }, label)
    );
  }

  /**
   * Renders category breakdown stat cards.
   * (Integrated into hero card mini stats)
   * @param {Object} breakdown - Category breakdown
   */
  function renderCategoryCards() {
    // Category cards are rendered as mini stats inside hero card
  }

  /**
   * Renders all dashboard charts.
   * @param {Object} results - Calculation results
   */
  function renderCharts(results) {
    // Small delay to ensure canvas is in DOM
    requestAnimationFrame(() => {
      // Breakdown donut chart
      Charts.renderBreakdownChart('breakdown-chart', results.breakdown);

      // Monthly trend
      const trend = AppStorage.getMonthlyTrend(6);
      Charts.renderTrendChart('trend-chart', trend);

      const userData = AppStorage.get(AppStorage.KEYS.USER_DATA);
      const comparison = Calculator.compareToAverages(results.total, userData.country);
      Charts.renderComparisonChart('comparison-chart', comparison);
    });
  }

  /**
   * Renders real-world equivalency cards.
   * @param {number} total - Total kg CO₂e per year
   */
  function renderEquivalencies(total) {
    const container = document.getElementById('equivalency-section');
    if (!container) return;

    const equivalents = Calculator.calculateEquivalents(total);

    const equivData = [
      { icon: '🌳', value: Utils.formatNumber(equivalents.treesNeeded), label: 'Trees needed to offset' },
      { icon: '✈️', value: equivalents.flights.toString(), label: 'London–NYC flights equivalent' },
      { icon: '📱', value: Utils.formatNumber(equivalents.phoneCharges), label: 'Smartphone charges' },
      { icon: '📺', value: Utils.formatNumber(equivalents.streamingHours), label: 'Hours of video streaming' },
    ];

    const title = Utils.createElement('h3', {
      className: 'section-title',
      style: { marginBottom: 'var(--space-4)', fontSize: 'var(--fs-lg)' },
    }, '🔄 Your Footprint In Perspective');

    const grid = Utils.createElement('div', { className: 'equivalency-grid stagger-children' });

    for (const equiv of equivData) {
      const card = Utils.createElement('div', { className: 'equivalency-card' },
        Utils.createElement('div', { className: 'equivalency-icon', 'aria-hidden': 'true' }, equiv.icon),
        Utils.createElement('div', { className: 'equivalency-value' }, equiv.value),
        Utils.createElement('div', { className: 'equivalency-label' }, equiv.label)
      );
      grid.appendChild(card);
    }

    container.appendChild(title);
    container.appendChild(grid);
  }

  const instance = {
    render,
  };

  if (typeof window !== 'undefined') {
    window.Dashboard = instance;
  }

  return instance;
})();

