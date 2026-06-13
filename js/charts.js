/**
 * EcoTrack Charts Module
 * Lightweight, dependency-free canvas charts for dashboard visualizations.
 * @module charts
 */

'use strict';

const Charts = (() => {
  const instances = {};
  const resizeHandlers = {};

  function getCSSVar(varName, fallback) {
    const value = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
    return value || fallback;
  }

  function getTheme() {
    return {
      text: getCSSVar('--text-secondary', '#64748b'),
      heading: getCSSVar('--text-primary', '#0f172a'),
      grid: getCSSVar('--border-secondary', '#e2e8f0'),
      card: getCSSVar('--bg-card', '#ffffff'),
      colors: {
        transport: getCSSVar('--chart-transport', '#10b981'),
        energy: getCSSVar('--chart-energy', '#0ea5e9'),
        diet: getCSSVar('--chart-diet', '#f59e0b'),
        lifestyle: getCSSVar('--chart-lifestyle', '#8b5cf6'),
      },
    };
  }

  function prepareCanvas(canvas, height) {
    const parentWidth = canvas.parentElement ? canvas.parentElement.clientWidth : canvas.clientWidth;
    const width = Math.max(280, parentWidth || 320);
    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = '100%';
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.font = '12px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    return { ctx, width, height };
  }

  function drawText(ctx, text, x, y, options = {}) {
    ctx.save();
    ctx.fillStyle = options.color || getTheme().text;
    ctx.font = `${options.weight || 500} ${options.size || 12}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.textAlign = options.align || 'left';
    ctx.textBaseline = options.baseline || 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawLegend(ctx, items, x, y, maxWidth) {
    let offsetX = x;
    let offsetY = y;

    items.forEach((item) => {
      const labelWidth = ctx.measureText(item.label).width + 28;
      if (offsetX + labelWidth > x + maxWidth) {
        offsetX = x;
        offsetY += 22;
      }

      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.arc(offsetX + 6, offsetY, 5, 0, Math.PI * 2);
      ctx.fill();
      drawText(ctx, item.label, offsetX + 18, offsetY, { color: getTheme().text });
      offsetX += labelWidth;
    });
  }

  function registerChart(canvasId, draw) {
    destroyChart(canvasId);
    instances[canvasId] = { draw };

    const resize = Utils.debounce(() => {
      if (instances[canvasId]) {
        instances[canvasId].draw();
      }
    }, 150);

    resizeHandlers[canvasId] = resize;
    window.addEventListener('resize', resize);
    draw();
  }

  function destroyChart(chartId) {
    if (resizeHandlers[chartId]) {
      window.removeEventListener('resize', resizeHandlers[chartId]);
      delete resizeHandlers[chartId];
    }
    delete instances[chartId];
  }

  function renderBreakdownChart(canvasId, breakdown) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const categories = ['transport', 'energy', 'diet', 'lifestyle'];
    const labels = ['Transport', 'Home Energy', 'Diet', 'Lifestyle'];
    const values = categories.map((category) => breakdown[category]?.total || 0);
    const total = values.reduce((sum, value) => sum + value, 0);

    registerChart(canvasId, () => {
      const { ctx, width, height } = prepareCanvas(canvas, 300);
      const theme = getTheme();
      const colors = categories.map((category) => theme.colors[category]);
      const radius = Math.min(width, height - 58) / 3.1;
      const centerX = width / 2;
      const centerY = 118;
      let start = -Math.PI / 2;

      if (total <= 0) {
        ctx.strokeStyle = theme.grid;
        ctx.lineWidth = 24;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        values.forEach((value, index) => {
          const angle = (value / total) * Math.PI * 2;
          ctx.strokeStyle = colors[index];
          ctx.lineWidth = 24;
          ctx.beginPath();
          ctx.arc(centerX, centerY, radius, start, start + angle);
          ctx.stroke();
          start += angle;
        });
      }

      drawText(ctx, Utils.formatCO2(total), centerX, centerY - 6, {
        color: theme.heading,
        size: 18,
        weight: 800,
        align: 'center',
      });
      drawText(ctx, 'per year', centerX, centerY + 18, {
        color: theme.text,
        size: 12,
        align: 'center',
      });

      drawLegend(ctx, labels.map((label, index) => ({ label, color: colors[index] })), 16, height - 38, width - 32);
      canvas.setAttribute('aria-label', `Carbon footprint breakdown. Total ${Utils.formatCO2(total)} per year.`);
    });
  }

  function renderTrendChart(canvasId, trendData) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    registerChart(canvasId, () => {
      const { ctx, width, height } = prepareCanvas(canvas, 300);
      const theme = getTheme();
      const padding = { top: 26, right: 18, bottom: 42, left: 54 };
      const plotWidth = width - padding.left - padding.right;
      const plotHeight = height - padding.top - padding.bottom;
      const values = trendData.map((item) => item.total || 0);
      const maxValue = Math.max(1000, ...values) * 1.12;
      const stepX = values.length > 1 ? plotWidth / (values.length - 1) : plotWidth;

      ctx.strokeStyle = theme.grid;
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = padding.top + (plotHeight / 4) * i;
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();

        const labelValue = Math.round(maxValue - (maxValue / 4) * i);
        drawText(ctx, labelValue >= 1000 ? `${(labelValue / 1000).toFixed(1)}t` : `${labelValue}kg`, padding.left - 10, y, {
          color: theme.text,
          size: 11,
          align: 'right',
        });
      }

      const points = values.map((value, index) => ({
        x: padding.left + stepX * index,
        y: padding.top + plotHeight - (value / maxValue) * plotHeight,
        value,
      }));

      if (points.length > 0) {
        const gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + plotHeight);
        gradient.addColorStop(0, 'rgba(16, 185, 129, 0.22)');
        gradient.addColorStop(1, 'rgba(16, 185, 129, 0.02)');

        ctx.beginPath();
        ctx.moveTo(points[0].x, padding.top + plotHeight);
        points.forEach((point) => ctx.lineTo(point.x, point.y));
        ctx.lineTo(points[points.length - 1].x, padding.top + plotHeight);
        ctx.closePath();
        ctx.fillStyle = gradient;
        ctx.fill();

        ctx.strokeStyle = theme.colors.transport;
        ctx.lineWidth = 3;
        ctx.beginPath();
        points.forEach((point, index) => {
          if (index === 0) ctx.moveTo(point.x, point.y);
          else ctx.lineTo(point.x, point.y);
        });
        ctx.stroke();

        points.forEach((point) => {
          ctx.fillStyle = theme.card;
          ctx.strokeStyle = theme.colors.transport;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      }

      trendData.forEach((item, index) => {
        drawText(ctx, item.month, padding.left + stepX * index, height - 18, {
          color: theme.text,
          size: 11,
          align: 'center',
        });
      });

      canvas.setAttribute('aria-label', `Monthly emissions trend. Latest value ${Utils.formatCO2(values[values.length - 1] || 0)}.`);
    });
  }

  function renderComparisonChart(canvasId, comparison) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    registerChart(canvasId, () => {
      const { ctx, width, height } = prepareCanvas(canvas, 220);
      const theme = getTheme();
      const rows = [
        { label: 'You', value: comparison.user, color: theme.colors.transport },
        { label: `${comparison.nationalLabel} Avg`, value: comparison.national, color: theme.colors.energy },
        { label: 'Global Avg', value: comparison.global, color: theme.colors.diet },
      ];
      const padding = { top: 28, right: 24, bottom: 24, left: 104 };
      const plotWidth = width - padding.left - padding.right;
      const maxValue = Math.max(...rows.map((row) => row.value), 1);
      const rowGap = 50;

      ctx.strokeStyle = theme.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padding.left, padding.top - 14);
      ctx.lineTo(padding.left, height - padding.bottom);
      ctx.stroke();

      rows.forEach((row, index) => {
        const y = padding.top + index * rowGap;
        const barWidth = Math.max(4, (row.value / maxValue) * plotWidth);

        drawText(ctx, row.label, padding.left - 14, y + 13, {
          color: theme.heading,
          size: 12,
          weight: 700,
          align: 'right',
        });

        ctx.fillStyle = row.color;
        roundedRect(ctx, padding.left, y, barWidth, 26, 8);
        ctx.fill();

        drawText(ctx, Utils.formatCO2(row.value), padding.left + barWidth + 10, y + 13, {
          color: theme.text,
          size: 12,
          weight: 600,
        });
      });

      canvas.setAttribute('aria-label', `Comparison chart. You: ${Utils.formatCO2(comparison.user)}, ${comparison.nationalLabel} average: ${Utils.formatCO2(comparison.national)}, global average: ${Utils.formatCO2(comparison.global)}.`);
    });
  }

  function roundedRect(ctx, x, y, width, height, radius) {
    const safeRadius = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.moveTo(x + safeRadius, y);
    ctx.lineTo(x + width - safeRadius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + safeRadius);
    ctx.lineTo(x + width, y + height - safeRadius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - safeRadius, y + height);
    ctx.lineTo(x + safeRadius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - safeRadius);
    ctx.lineTo(x, y + safeRadius);
    ctx.quadraticCurveTo(x, y, x + safeRadius, y);
    ctx.closePath();
  }

  function updateTheme() {
    Object.values(instances).forEach((chart) => chart.draw());
  }

  function destroyAll() {
    Object.keys(instances).forEach(destroyChart);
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
