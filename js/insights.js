/**
 * EcoTrack Insights Engine
 * Generates personalized carbon reduction recommendations
 * ranked by impact × feasibility, plus "what-if" scenarios.
 * @module insights
 */

'use strict';

const Insights = (() => {
  /**
   * Complete database of reduction tips.
   * Each tip includes impact scoring and CO₂ savings estimate.
   */
  const TIPS_DATABASE = [
    // ── Transport Tips ────────────────────────────────────
    {
      id: 'switch-ev',
      title: 'Switch to an Electric Vehicle',
      description: 'Electric vehicles produce 50-70% fewer emissions than petrol cars over their lifetime, even accounting for electricity generation.',
      category: 'transport',
      impactScore: 9,
      feasibilityScore: 4,
      savingsKg: 2500,
      icon: '🔌',
      condition: (inputs) => inputs.carType === 'petrol' || inputs.carType === 'diesel',
    },
    {
      id: 'switch-hybrid',
      title: 'Consider a Hybrid Vehicle',
      description: 'Hybrid cars use 30-40% less fuel than conventional vehicles, making them a practical stepping stone to full electric.',
      category: 'transport',
      impactScore: 6,
      feasibilityScore: 6,
      savingsKg: 1200,
      icon: '🚗',
      condition: (inputs) => inputs.carType === 'petrol' || inputs.carType === 'diesel',
    },
    {
      id: 'reduce-driving',
      title: 'Reduce Weekly Driving by 30%',
      description: 'Combine errands, carpool, or work from home a few days a week. Even small reductions in driving make a significant impact.',
      category: 'transport',
      impactScore: 7,
      feasibilityScore: 7,
      savingsKg: 800,
      icon: '📉',
      condition: (inputs) => inputs.carKmPerWeek > 100,
    },
    {
      id: 'public-transit',
      title: 'Use Public Transit More Often',
      description: 'Buses and trains produce 45-80% fewer emissions per passenger-km than solo car trips.',
      category: 'transport',
      impactScore: 7,
      feasibilityScore: 6,
      savingsKg: 1000,
      icon: '🚌',
      condition: (inputs) => inputs.carKmPerWeek > 50 && inputs.publicTransitKmPerWeek < 50,
    },
    {
      id: 'reduce-flights',
      title: 'Take Fewer Flights',
      description: 'A single long-haul flight can produce more CO₂ than many people emit in a whole year. Consider train alternatives for short distances.',
      category: 'transport',
      impactScore: 10,
      feasibilityScore: 5,
      savingsKg: 1800,
      icon: '✈️',
      condition: (inputs) => inputs.longHaulFlightsPerYear > 0 || inputs.shortHaulFlightsPerYear > 2,
    },
    {
      id: 'cycle-walk',
      title: 'Cycle or Walk for Short Trips',
      description: 'For journeys under 5 km, cycling or walking produces zero emissions and improves your health.',
      category: 'transport',
      impactScore: 5,
      feasibilityScore: 8,
      savingsKg: 400,
      icon: '🚴',
      condition: (inputs) => inputs.carKmPerWeek > 30,
    },

    // ── Energy Tips ───────────────────────────────────────
    {
      id: 'solar-panels',
      title: 'Install Solar Panels',
      description: 'Solar panels can reduce your electricity emissions by 60% or more, and many areas offer rebates and tax incentives.',
      category: 'energy',
      impactScore: 9,
      feasibilityScore: 4,
      savingsKg: 2700,
      icon: '☀️',
      condition: (inputs) => !inputs.hasSolarPanels && inputs.electricityKwhPerMonth > 500,
    },
    {
      id: 'heat-pump',
      title: 'Switch to a Heat Pump',
      description: 'Heat pumps are 3-4x more efficient than gas boilers. They can dramatically reduce your heating emissions.',
      category: 'energy',
      impactScore: 8,
      feasibilityScore: 3,
      savingsKg: 1500,
      icon: '🏠',
      condition: (inputs) => inputs.heatingType === 'gas' || inputs.heatingType === 'oil',
    },
    {
      id: 'reduce-electricity',
      title: 'Reduce Electricity Usage by 20%',
      description: 'Switch to LED bulbs, unplug standby devices, and use energy-efficient appliances. Small changes add up significantly.',
      category: 'energy',
      impactScore: 6,
      feasibilityScore: 8,
      savingsKg: 900,
      icon: '💡',
      condition: (inputs) => inputs.electricityKwhPerMonth > 600,
    },
    {
      id: 'lower-thermostat',
      title: 'Lower Your Thermostat by 2°C',
      description: 'Reducing your heating by just 2°C can cut heating bills and emissions by up to 10% — and you can always wear a sweater!',
      category: 'energy',
      impactScore: 5,
      feasibilityScore: 9,
      savingsKg: 300,
      icon: '🌡️',
      condition: (inputs) => inputs.heatingType !== 'none',
    },
    {
      id: 'green-energy',
      title: 'Switch to a Green Energy Tariff',
      description: 'Many providers offer 100% renewable electricity tariffs. This can eliminate your electricity emissions entirely.',
      category: 'energy',
      impactScore: 8,
      feasibilityScore: 7,
      savingsKg: 2000,
      icon: '🌬️',
      condition: (inputs) => !inputs.hasSolarPanels,
    },

    // ── Diet Tips ─────────────────────────────────────────
    {
      id: 'reduce-meat',
      title: 'Reduce Meat Consumption',
      description: 'Cutting meat to 1-2 times per week can save up to 1,400 kg CO₂e per year. Start with "Meatless Mondays".',
      category: 'diet',
      impactScore: 8,
      feasibilityScore: 7,
      savingsKg: 1400,
      icon: '🥬',
      condition: (inputs) => inputs.dietType === 'heavyMeat' || inputs.dietType === 'mediumMeat',
    },
    {
      id: 'go-vegetarian',
      title: 'Try a Vegetarian Diet',
      description: 'A vegetarian diet produces about 60% fewer food-related emissions than a heavy meat diet.',
      category: 'diet',
      impactScore: 9,
      feasibilityScore: 5,
      savingsKg: 1900,
      icon: '🥗',
      condition: (inputs) => inputs.dietType === 'heavyMeat' || inputs.dietType === 'mediumMeat',
    },
    {
      id: 'buy-local',
      title: 'Buy Local and Seasonal Food',
      description: 'Locally sourced food travels fewer miles and supports regional farms. Seasonal eating also reduces greenhouse emissions.',
      category: 'diet',
      impactScore: 4,
      feasibilityScore: 8,
      savingsKg: 200,
      icon: '🌽',
      condition: (inputs) => !inputs.buyLocal,
    },
    {
      id: 'reduce-food-waste',
      title: 'Reduce Food Waste',
      description: 'Plan meals, use leftovers, and compost. About 8-10% of global emissions come from food that is never eaten.',
      category: 'diet',
      impactScore: 6,
      feasibilityScore: 8,
      savingsKg: 500,
      icon: '🗑️',
      condition: (inputs) => inputs.foodWaste === 'average' || inputs.foodWaste === 'high',
    },
    {
      id: 'reduce-dairy',
      title: 'Reduce Dairy Consumption',
      description: 'Try plant-based alternatives for milk, cheese, and yogurt. Dairy farming contributes significantly to methane emissions.',
      category: 'diet',
      impactScore: 5,
      feasibilityScore: 7,
      savingsKg: 400,
      icon: '🥛',
      condition: (inputs) => inputs.dietType !== 'vegan',
    },

    // ── Lifestyle Tips ────────────────────────────────────
    {
      id: 'reduce-shopping',
      title: 'Buy Less, Choose Better',
      description: 'Fast fashion and frequent shopping create enormous waste. Invest in quality items that last and consider second-hand shopping.',
      category: 'lifestyle',
      impactScore: 7,
      feasibilityScore: 7,
      savingsKg: 700,
      icon: '👗',
      condition: (inputs) => inputs.shoppingHabit === 'frequent' || inputs.shoppingHabit === 'excessive',
    },
    {
      id: 'recycle-more',
      title: 'Improve Your Recycling',
      description: 'Proper recycling and composting can prevent hundreds of kilograms of waste from entering landfills each year.',
      category: 'lifestyle',
      impactScore: 5,
      feasibilityScore: 9,
      savingsKg: 300,
      icon: '♻️',
      condition: (inputs) => inputs.recyclingHabit === 'none' || inputs.recyclingHabit === 'some',
    },
    {
      id: 'reduce-streaming',
      title: 'Optimize Digital Habits',
      description: 'Reduce video quality when not needed, turn off auto-play, and clean up cloud storage. Data centers use massive energy.',
      category: 'lifestyle',
      impactScore: 3,
      feasibilityScore: 8,
      savingsKg: 200,
      icon: '📱',
      condition: (inputs) => inputs.digitalUsage === 'heavy',
    },
    {
      id: 'second-hand',
      title: 'Buy Second-Hand Electronics',
      description: 'Manufacturing new electronics is carbon-intensive. Refurbished devices work great and save significant emissions.',
      category: 'lifestyle',
      impactScore: 5,
      feasibilityScore: 7,
      savingsKg: 300,
      icon: '💻',
      condition: () => true,
    },
    {
      id: 'eco-search',
      title: 'Use an Eco-Friendly Search Engine',
      description: 'Some search engines like Ecosia use ad revenue to plant trees. Small digital choices can have a collective impact.',
      category: 'lifestyle',
      impactScore: 2,
      feasibilityScore: 10,
      savingsKg: 50,
      icon: '🔍',
      condition: () => true,
    },
  ];

  /**
   * Generates personalized recommendations based on user inputs.
   * Filters by applicability and ranks by impact × feasibility.
   * @param {Object} inputs - Calculator inputs
   * @returns {Array<Object>} Sorted list of applicable recommendations
   */
  function getRecommendations(inputs) {
    if (!inputs) return [];

    const completedIds = getCompletedTipIds();

    const applicable = TIPS_DATABASE
      .filter((tip) => {
        try {
          return tip.condition(inputs);
        } catch {
          return false;
        }
      })
      .map((tip) => ({
        ...tip,
        completed: completedIds.includes(tip.id),
        score: tip.impactScore * tip.feasibilityScore,
        impactLevel: tip.impactScore >= 7 ? 'high' : tip.impactScore >= 4 ? 'medium' : 'low',
      }))
      .sort((a, b) => {
        // Uncompleted first, then by score
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return b.score - a.score;
      });

    return applicable;
  }

  /**
   * Gets completed tip IDs from storage.
   * @returns {string[]}
   */
  function getCompletedTipIds() {
    const data = AppStorage.get(AppStorage.KEYS.ACHIEVEMENTS);
    return data.completedTips || [];
  }

  /**
   * Marks a tip as completed.
   * @param {string} tipId - Tip ID to mark complete
   */
  function completeTip(tipId) {
    const data = AppStorage.get(AppStorage.KEYS.ACHIEVEMENTS);
    if (!data.completedTips) data.completedTips = [];
    if (!data.completedTips.includes(tipId)) {
      data.completedTips.push(tipId);
      AppStorage.set(AppStorage.KEYS.ACHIEVEMENTS, data);
    }
  }

  /**
   * Un-marks a tip as completed.
   * @param {string} tipId - Tip ID to unmark
   */
  function uncompleteTip(tipId) {
    const data = AppStorage.get(AppStorage.KEYS.ACHIEVEMENTS);
    if (data.completedTips) {
      data.completedTips = data.completedTips.filter((id) => id !== tipId);
      AppStorage.set(AppStorage.KEYS.ACHIEVEMENTS, data);
    }
  }

  /**
   * Generates "what-if" scenarios based on current inputs.
   * Shows potential savings from specific behavior changes.
   * @param {Object} currentInputs - Current calculator inputs
   * @param {number} currentTotal - Current total footprint
   * @returns {Array<Object>} What-if scenarios with savings
   */
  function getWhatIfScenarios(currentInputs, currentTotal) {
    if (!currentInputs || !currentTotal) return [];

    const scenarios = [];

    // Switch car type
    if (currentInputs.carType === 'petrol' || currentInputs.carType === 'diesel') {
      const evInputs = { ...currentInputs, carType: 'electric' };
      const evResults = Calculator.calculateFootprint(evInputs);
      const savings = currentTotal - evResults.total;
      if (savings > 0) {
        scenarios.push({
          icon: '🔌',
          action: 'Switch to an electric vehicle',
          result: `Save ${Utils.formatCO2(savings)} per year`,
          savings,
        });
      }
    }

    // Go vegetarian
    if (currentInputs.dietType === 'heavyMeat' || currentInputs.dietType === 'mediumMeat') {
      const vegInputs = { ...currentInputs, dietType: 'vegetarian' };
      const vegResults = Calculator.calculateFootprint(vegInputs);
      const savings = currentTotal - vegResults.total;
      if (savings > 0) {
        scenarios.push({
          icon: '🥗',
          action: 'Switch to a vegetarian diet',
          result: `Save ${Utils.formatCO2(savings)} per year`,
          savings,
        });
      }
    }

    // Install solar
    if (!currentInputs.hasSolarPanels && currentInputs.electricityKwhPerMonth > 300) {
      const solarInputs = { ...currentInputs, hasSolarPanels: true };
      const solarResults = Calculator.calculateFootprint(solarInputs);
      const savings = currentTotal - solarResults.total;
      if (savings > 0) {
        scenarios.push({
          icon: '☀️',
          action: 'Install solar panels',
          result: `Save ${Utils.formatCO2(savings)} per year`,
          savings,
        });
      }
    }

    // Use public transit
    if (currentInputs.carKmPerWeek > 100) {
      const transitInputs = { ...currentInputs, carKmPerWeek: currentInputs.carKmPerWeek * 0.5, publicTransitKmPerWeek: currentInputs.publicTransitKmPerWeek + 40 };
      const transitResults = Calculator.calculateFootprint(transitInputs);
      const savings = currentTotal - transitResults.total;
      if (savings > 0) {
        scenarios.push({
          icon: '🚌',
          action: 'Replace 50% of car trips with transit',
          result: `Save ${Utils.formatCO2(savings)} per year`,
          savings,
        });
      }
    }

    // Eliminate long-haul flights
    if (currentInputs.longHaulFlightsPerYear > 0) {
      const noLongHaul = { ...currentInputs, longHaulFlightsPerYear: 0 };
      const noLongHaulResults = Calculator.calculateFootprint(noLongHaul);
      const savings = currentTotal - noLongHaulResults.total;
      if (savings > 0) {
        scenarios.push({
          icon: '✈️',
          action: 'Skip long-haul flights this year',
          result: `Save ${Utils.formatCO2(savings)} per year`,
          savings,
        });
      }
    }

    // Reduce electricity
    if (currentInputs.electricityKwhPerMonth > 500) {
      const reducedElec = { ...currentInputs, electricityKwhPerMonth: currentInputs.electricityKwhPerMonth * 0.8 };
      const reducedResults = Calculator.calculateFootprint(reducedElec);
      const savings = currentTotal - reducedResults.total;
      if (savings > 0) {
        scenarios.push({
          icon: '💡',
          action: 'Reduce electricity usage by 20%',
          result: `Save ${Utils.formatCO2(savings)} per year`,
          savings,
        });
      }
    }

    return scenarios.sort((a, b) => b.savings - a.savings);
  }

  /**
   * Calculates the total potential savings from all applicable tips.
   * @param {Object} inputs - Calculator inputs
   * @returns {number} Total potential savings in kg CO₂e
   */
  function getTotalPotentialSavings(inputs) {
    const recommendations = getRecommendations(inputs);
    return recommendations
      .filter((r) => !r.completed)
      .reduce((sum, r) => sum + r.savingsKg, 0);
  }

  /**
   * Renders the insights section.
   */
  function render() {
    const container = document.getElementById('insights-content');
    if (!container) return;
    container.textContent = '';

    const entry = AppStorage.getLatestEntry();
    if (!entry) {
      renderEmptyInsights(container);
      return;
    }

    const { inputs, results } = entry.results ? { inputs: entry.results.inputs, results: entry.results } : { inputs: entry.inputs, results: entry.results };

    // Filter tags
    const filterSection = Utils.createElement('div', { className: 'filter-tags', role: 'group', 'aria-label': 'Filter recommendations by category' });
    const categories = [
      { id: 'all', label: 'All' },
      { id: 'transport', label: '🚗 Transport' },
      { id: 'energy', label: '⚡ Energy' },
      { id: 'diet', label: '🍽️ Diet' },
      { id: 'lifestyle', label: '🛍️ Lifestyle' },
    ];

    let activeFilter = 'all';

    categories.forEach((cat) => {
      const tag = Utils.createElement('button', {
        className: `filter-tag ${cat.id === 'all' ? 'active' : ''}`,
        dataset: { category: cat.id },
        'aria-pressed': cat.id === 'all' ? 'true' : 'false',
        onClick: (e) => {
          activeFilter = cat.id;
          filterSection.querySelectorAll('.filter-tag').forEach((t) => {
            t.classList.remove('active');
            t.setAttribute('aria-pressed', 'false');
          });
          e.target.classList.add('active');
          e.target.setAttribute('aria-pressed', 'true');
          renderRecommendationList(recListEl, inputs, activeFilter);
          Accessibility.announce(`Showing ${cat.label} recommendations`);
        },
      }, cat.label);
      filterSection.appendChild(tag);
    });

    container.appendChild(filterSection);

    // Two-column layout
    const layout = Utils.createElement('div', { className: 'insights-layout' });

    // Left: recommendations
    const leftCol = Utils.createElement('div', {});
    const recTitle = Utils.createElement('h3', { style: { marginBottom: 'var(--space-4)', fontSize: 'var(--fs-lg)', fontWeight: '600' } }, '💡 Personalized Recommendations');
    leftCol.appendChild(recTitle);

    const recListEl = Utils.createElement('div', { className: 'recommendation-list', id: 'recommendation-list' });
    renderRecommendationList(recListEl, inputs, 'all');
    leftCol.appendChild(recListEl);

    // Right: what-if scenarios
    const rightCol = Utils.createElement('div', {});

    const whatifSection = Utils.createElement('div', { className: 'whatif-section' });
    whatifSection.appendChild(
      Utils.createElement('h3', { className: 'whatif-title' }, '🔮 What If Scenarios')
    );
    whatifSection.appendChild(
      Utils.createElement('p', { className: 'whatif-description' }, 'See how specific changes could reduce your footprint.')
    );

    const whatifList = Utils.createElement('div', { className: 'whatif-list' });
    const scenarios = getWhatIfScenarios(inputs, results.total);

    if (scenarios.length === 0) {
      whatifList.appendChild(
        Utils.createElement('p', { style: { color: 'var(--text-tertiary)', fontSize: 'var(--fs-sm)' } }, 'Great job! Your footprint is already low.')
      );
    } else {
      scenarios.forEach((scenario) => {
        const item = Utils.createElement('div', { className: 'whatif-item' },
          Utils.createElement('span', { className: 'whatif-icon', 'aria-hidden': 'true' }, scenario.icon),
          Utils.createElement('div', { className: 'whatif-content' },
            Utils.createElement('div', { className: 'whatif-action' }, scenario.action),
            Utils.createElement('div', { className: 'whatif-result' }, scenario.result)
          ),
          Utils.createElement('div', { className: 'whatif-savings' }, `-${Utils.formatCO2(scenario.savings)}`)
        );
        whatifList.appendChild(item);
      });
    }

    whatifSection.appendChild(whatifList);
    rightCol.appendChild(whatifSection);

    // Reduction goal card
    const totalSavings = getTotalPotentialSavings(inputs);
    const goalPct = Math.round(Utils.percentage(totalSavings, results.total));

    const goalCard = Utils.createElement('div', { className: 'goal-card' },
      Utils.createElement('div', { className: 'goal-header' },
        Utils.createElement('h3', { className: 'goal-title' }, '🎯 Reduction Potential'),
        Utils.createElement('span', { className: 'goal-percentage' }, `Up to ${goalPct}%`)
      ),
      Utils.createElement('div', { className: 'progress progress-lg' },
        Utils.createElement('div', { className: 'progress-fill', style: { width: `${Math.min(goalPct, 100)}%` } })
      ),
      Utils.createElement('div', { className: 'goal-details' },
        Utils.createElement('span', {}, `Potential: -${Utils.formatCO2(totalSavings)}/year`),
        Utils.createElement('span', {}, `Current: ${Utils.formatCO2(results.total)}/year`)
      )
    );
    rightCol.appendChild(goalCard);

    layout.appendChild(leftCol);
    layout.appendChild(rightCol);
    container.appendChild(layout);
  }

  /**
   * Renders the filtered recommendation list.
   * @param {HTMLElement} container - List container
   * @param {Object} inputs - Calculator inputs
   * @param {string} filter - Category filter
   */
  function renderRecommendationList(container, inputs, filter) {
    container.textContent = '';

    let recommendations = getRecommendations(inputs);
    if (filter !== 'all') {
      recommendations = recommendations.filter((r) => r.category === filter);
    }

    if (recommendations.length === 0) {
      container.appendChild(
        Utils.createElement('p', {
          className: 'empty-state-text',
          style: { textAlign: 'center', padding: 'var(--space-8)' },
        }, 'No recommendations for this category. Great job!')
      );
      return;
    }

    recommendations.forEach((rec) => {
      const card = Utils.createElement('div', {
        className: `recommendation-card ${rec.completed ? 'completed' : ''} animate-fade-in-up`,
      },
        Utils.createElement('div', {
          className: `recommendation-icon ${rec.impactLevel}-impact`,
          'aria-hidden': 'true',
        }, rec.icon),
        Utils.createElement('div', { className: 'recommendation-content' },
          Utils.createElement('div', { className: 'recommendation-header' },
            Utils.createElement('h4', { className: 'recommendation-title' }, rec.title),
            Utils.createElement('span', {
              className: `recommendation-impact ${rec.impactLevel}`,
            }, `${rec.impactLevel === 'high' ? '🔥' : rec.impactLevel === 'medium' ? '⚡' : '💧'} ${rec.impactLevel} impact`)
          ),
          Utils.createElement('p', { className: 'recommendation-description' }, rec.description),
          Utils.createElement('div', { className: 'recommendation-savings' },
            Utils.createElement('span', {}, '🌱'),
            Utils.createElement('span', {}, `Save ~${Utils.formatCO2(rec.savingsKg)}/year`)
          ),
          Utils.createElement('div', { className: 'recommendation-actions' },
            Utils.createElement('button', {
              className: `btn btn-sm ${rec.completed ? 'btn-ghost' : 'btn-primary'}`,
              onClick: () => {
                if (rec.completed) {
                  uncompleteTip(rec.id);
                  Utils.showToast('Tip Unmarked', `"${rec.title}" is back on your list.`, '↩️');
                } else {
                  completeTip(rec.id);
                  Utils.showToast('Great Job!', `You completed "${rec.title}"!`, '🎉');
                  Achievements.checkForNewAchievements();
                }
                render(); // Re-render
              },
            }, rec.completed ? '↩️ Undo' : '✅ Mark Done')
          )
        )
      );
      container.appendChild(card);
    });
  }

  /**
   * Renders the empty state for insights.
   * @param {HTMLElement} container - Container element
   */
  function renderEmptyInsights(container) {
    container.appendChild(
      Utils.createElement('div', { className: 'empty-state animate-fade-in-up' },
        Utils.createElement('div', { className: 'empty-state-icon', 'aria-hidden': 'true' }, '💡'),
        Utils.createElement('h3', { className: 'empty-state-title' }, 'Get Personalized Insights'),
        Utils.createElement('p', { className: 'empty-state-text' },
          'Complete the carbon calculator first, and we\'ll generate tailored recommendations to help you reduce your footprint.'
        ),
        Utils.createElement('button', {
          className: 'btn btn-primary btn-lg',
          onClick: () => App.navigateTo('calculator'),
        }, '🧮  Calculate My Footprint')
      )
    );
  }

  const instance = {
    TIPS_DATABASE,
    getRecommendations,
    getWhatIfScenarios,
    getTotalPotentialSavings,
    completeTip,
    uncompleteTip,
    render,
  };

  if (typeof window !== 'undefined') {
    window.Insights = instance;
  }

  return instance;
})();

