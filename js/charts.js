/**
 * EcoTrack Charts Module
 * Chart.js wrapper for rendering donut, line, and bar charts
 * with responsive sizing and accessible colors.
 * @module charts
 */

'use strict';

const Charts = (() => {
  /** @type {Object<string, Chart>} Active chart instances */
  const instances = {};

  /**
   * Gets computed CSS variable value.
   * @param {string} varName - CSS variable name (e.g., '--text-primary')
   * @returns {string}
   */
  function getCSSVar(varName) {
    return getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  }

  /**
   * Returns common Chart.js options based on current theme.
   * @returns {Object}
   */
  function getBaseOptions() {
    const textColor = getCSSVar('--text-secondary') || '#64748b';
    const gridColor = getCSSVar('--border-secondary') || '#e2e8f0';

    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: textColor,
            font: {
              family: "'Inter', sans-serif",
              size: 12,
              weight: 500,
            },
            padding: 16,
            usePointStyle: true,
            pointStyleWidth: 10,
          },
        },
        tooltip: {
          backgroundColor: getCSSVar('--bg-card') || '#ffffff',
          titleColor: getCSSVar('--text-primary') || '#0f172a',
          bodyColor: getCSSVar('--text-secondary') || '#64748b',
          borderColor: getCSSVar('--border-primary') || '#e2e8f0',
          borderWidth: 1,
          padding: 12,
          cornerRadius: 8,
          titleFont: {
            family: "'Inter', sans-serif",
            size: 13,
            weight: 600,
          },
          bodyFont: {
            family: "'Inter', sans-serif",
            size: 12,
          },
          displayColors: true,
          boxPadding: 4,
        },
      },
      scales: {
        x: {
          ticks: { color: textColor, font: { size: 11 } },
          grid: { color: gridColor, drawBorder: false },
        },
        y: {
          ticks: { color: textColor, font: { size: 11 } },
          grid: { color: gridColor, drawBorder: false },
        },
      },
    };
  }

  /**
   * Destroys an existing chart instance before re-creating.
   * @param {string} chartId - Chart canvas element ID
   */
  function destroyChart(chartId) {
    if (instances[chartId]) {
      instances[chartId].destroy();
      delete instances[chartId];
    }
  }

  /**
   * Renders a donut chart showing footprint category breakdown.
   * @param {string} canvasId - Canvas element ID
   * @param {Object} breakdown - Category breakdown from calculator
   */
  function renderBreakdownChart(canvasId, breakdown) {
    destroyChart(canvasId);

    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const categories = ['transport', 'energy', 'diet', 'lifestyle'];
    const labels = ['Transport', 'Home Energy', 'Diet', 'Lifestyle'];
    const data = categories.map((cat) => breakdown[cat]?.total || 0);
    const colors = ['#10b981', '#0ea5e9', '#f59e0b', '#8b5cf6'];
    const hoverColors = ['#059669', '#0284c7', '#d97706', '#7c3aed'];

    const baseOpts = getBaseOptions();

    instances[canvasId] = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data,
            backgroundColor: colors,
            hoverBackgroundColor: hoverColors,
            borderWidth: 0,
            hoverBorderWidth: 0,
            borderRadius: 4,
            spacing: 2,
          },
        ],
      },
      options: {
        ...baseOpts,
        cutout: '68%',
        scales: {}, // Remove scales for donut
        plugins: {
          ...baseOpts.plugins,
          legend: {
            ...baseOpts.plugins.legend,
            position: 'bottom',
          },
          tooltip: {
            ...baseOpts.plugins.tooltip,
            callbacks: {
              label: (context) => {
                const value = context.parsed;
                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                const pct = total > 0 ? Math.round((value / total) * 100) : 0;
                return ` ${Utils.formatCO2(value)} (${pct}%)`;
              },
            },
          },
        },
        animation: {
          animateRotate: true,
          animateScale: true,
          duration: 1200,
          easing: 'easeOutQuart',
        },
      },
    });
  }

  /**
   * Renders a line chart showing monthly emission trends.
   * @param {string} canvasId - Canvas element ID
   * @param {Array<{month: string, total: number}>} trendData - Monthly trend data
   */
  function renderTrendChart(canvasId, trendData) {
    destroyChart(canvasId);

    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const labels = trendData.map((d) => d.month);
    const data = trendData.map((d) => d.total);

    // Create gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, 280);
    gradient.addColorStop(0, 'rgba(16, 185, 129, 0.2)');
    gradient.addColorStop(1, 'rgba(16, 185, 129, 0.01)');

    const baseOpts = getBaseOptions();

    instances[canvasId] = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Monthly Emissions',
            data,
            borderColor: '#10b981',
            backgroundColor: gradient,
            fill: true,
            tension: 0.4,
            borderWidth: 2.5,
            pointBackgroundColor: '#10b981',
            pointBorderColor: '#ffffff',
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
          },
        ],
      },
      options: {
        ...baseOpts,
        plugins: {
          ...baseOpts.plugins,
          legend: { display: false },
          tooltip: {
            ...baseOpts.plugins.tooltip,
            callbacks: {
              label: (context) => ` ${Utils.formatCO2(context.parsed.y)}`,
            },
          },
        },
        scales: {
          ...baseOpts.scales,
          y: {
            ...baseOpts.scales.y,
            beginAtZero: true,
            ticks: {
              ...baseOpts.scales.y.ticks,
              callback: (value) => value >= 1000 ? `${(value / 1000).toFixed(1)}t` : `${value}kg`,
            },
          },
        },
        animation: {
          duration: 1500,
          easing: 'easeOutQuart',
        },
      },
    });
  }

  /**
   * Renders a horizontal bar chart comparing user vs averages.
   * @param {string} canvasId - Canvas element ID
   * @param {Object} comparison - Comparison data from calculator
   */
  function renderComparisonChart(canvasId, comparison) {
    destroyChart(canvasId);

    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const ctx = canvas.getContext('2d');

    const baseOpts = getBaseOptions();

    instances[canvasId] = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['You', `${comparison.nationalLabel} Avg`, 'Global Avg'],
        datasets: [
          {
            data: [comparison.user, comparison.national, comparison.global],
            backgroundColor: ['#10b981', '#0ea5e9', '#f59e0b'],
            hoverBackgroundColor: ['#059669', '#0284c7', '#d97706'],
            borderRadius: 8,
            borderSkipped: false,
            maxBarThickness: 50,
          },
        ],
      },
      options: {
        ...baseOpts,
        indexAxis: 'y',
        plugins: {
          ...baseOpts.plugins,
          legend: { display: false },
          tooltip: {
            ...baseOpts.plugins.tooltip,
            callbacks: {
              label: (context) => ` ${Utils.formatCO2(context.parsed.x)}/year`,
            },
          },
        },
        scales: {
          x: {
            ...baseOpts.scales.x,
            beginAtZero: true,
            ticks: {
              ...baseOpts.scales.x.ticks,
              callback: (v) => v >= 1000 ? `${(v / 1000).toFixed(1)}t` : `${v}kg`,
            },
          },
          y: {
            ...baseOpts.scales.y,
            grid: { display: false },
            ticks: {
              ...baseOpts.scales.y.ticks,
              font: { size: 13, weight: 600 },
            },
          },
        },
        animation: {
          duration: 1200,
          easing: 'easeOutQuart',
        },
      },
    });
  }

  /**
   * Updates all charts to reflect current theme.
   * Called when theme toggles between light/dark.
   */
  function updateTheme() {
    for (const [id, chart] of Object.entries(instances)) {
      if (chart && !chart._destroyed) {
        const baseOpts = getBaseOptions();
        if (chart.options.plugins) {
          chart.options.plugins.legend = {
            ...chart.options.plugins.legend,
            labels: baseOpts.plugins.legend.labels,
          };
          chart.options.plugins.tooltip = {
            ...chart.options.plugins.tooltip,
            ...baseOpts.plugins.tooltip,
          };
        }
        if (chart.options.scales?.x) {
          chart.options.scales.x.ticks.color = baseOpts.scales.x.ticks.color;
          chart.options.scales.x.grid.color = baseOpts.scales.x.grid.color;
        }
        if (chart.options.scales?.y) {
          chart.options.scales.y.ticks.color = baseOpts.scales.y.ticks.color;
          chart.options.scales.y.grid.color = baseOpts.scales.y.grid.color;
        }
        chart.update('none');
      }
    }
  }

  /**
   * Destroys all chart instances. Used during cleanup.
   */
  function destroyAll() {
    for (const chartId of Object.keys(instances)) {
      destroyChart(chartId);
    }
  }

  const instance = {
    renderBreakdownChart,
    renderTrendChart,
    renderComparisonChart,
    updateTheme,
    destroyAll,
    destroyChart,
  };

  if (typeof window !== 'undefined') {
    window.Charts = instance;
  }

  return instance;
})();

