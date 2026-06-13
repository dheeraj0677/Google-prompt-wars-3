/**
 * EcoTrack Application Controller
 * Manages routing, theme toggling, onboarding modal, and calculator multi-step form.
 * @module app
 */

'use strict';

const App = (() => {
  let currentSection = 'dashboard';
  let calculatorStep = 1;
  const totalSteps = 4; // 4 input steps, step 5 is the results display

  /**
   * Initializes the application.
   */
  function init() {
    AppStorage.init();
    initTheme();
    setupRouting();
    setupEventListeners();
    Accessibility.init();
    populateCountryDropdowns();

    // Check onboarding
    const isOnboarded = AppStorage.get(AppStorage.KEYS.ONBOARDED);
    if (!isOnboarded) {
      showOnboardingModal();
    } else {
      // Update streak on visit
      AppStorage.updateStreak();
      Achievements.checkForNewAchievements();
      
      // Load initial route
      handleRoute();
    }
  }

  /**
   * Initializes the UI theme (dark/light) based on storage or system preference.
   */
  function initTheme() {
    let theme = AppStorage.get(AppStorage.KEYS.THEME);
    if (!theme) {
      theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    setTheme(theme);
  }

  /**
   * Sets the theme globally.
   * @param {string} theme - 'light' or 'dark'
   */
  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    AppStorage.set(AppStorage.KEYS.THEME, theme);
    
    // Update theme toggle icons (handled by CSS, but accessibility state updated here)
    const toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`);
    }

    // Update charts if they exist
    Charts.updateTheme();
  }

  /**
   * Toggles between dark and light themes.
   */
  function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    
    // Check if theme badge unlocked
    Achievements.checkForNewAchievements();
    
    Utils.showToast('Theme Changed', `Switched to ${newTheme} mode.`, newTheme === 'dark' ? '🌙' : '☀️');
  }

  /**
   * Shows the onboarding modal.
   */
  function showOnboardingModal() {
    const modal = document.getElementById('onboarding-modal');
    if (modal) {
      modal.classList.add('show');
      modal.setAttribute('aria-hidden', 'false');
      
      populateCountryDropdowns();

      // Trap focus in onboarding modal
      const cleanupFocus = Accessibility.trapFocus(modal);
      modal.dataset.focusCleanup = cleanupFocus;
    }
  }

  /**
   * Hides the onboarding modal.
   */
  function hideOnboardingModal() {
    const modal = document.getElementById('onboarding-modal');
    if (modal) {
      modal.classList.remove('show');
      modal.setAttribute('aria-hidden', 'true');
      
      // Cleanup focus trap
      if (modal.dataset.focusCleanup) {
        const cleanup = window[modal.dataset.focusCleanup] || modal.dataset.focusCleanup;
        if (typeof cleanup === 'function') cleanup();
        delete modal.dataset.focusCleanup;
      }
    }
  }

  /**
   * Sets up client-side hash routing.
   */
  function setupRouting() {
    window.addEventListener('hashchange', handleRoute);
  }

  /**
   * Handles hash changes and switches active sections.
   */
  function handleRoute() {
    const hash = window.location.hash.slice(1) || 'dashboard';
    
    // Ensure user is onboarded, otherwise block other routes
    const isOnboarded = AppStorage.get(AppStorage.KEYS.ONBOARDED);
    if (!isOnboarded) {
      window.location.hash = '#dashboard';
      showOnboardingModal();
      return;
    }

    const sections = ['dashboard', 'calculator', 'insights', 'achievements'];
    if (!sections.includes(hash)) {
      window.location.hash = '#dashboard';
      return;
    }

    currentSection = hash;

    // Update active nav links
    document.querySelectorAll('.nav-link').forEach((link) => {
      const isMatch = link.getAttribute('href') === `#${hash}`;
      link.classList.toggle('active', isMatch);
      link.setAttribute('aria-current', isMatch ? 'page' : 'false');
    });

    // Toggle active sections in DOM
    document.querySelectorAll('.section').forEach((section) => {
      const isMatch = section.id === `${hash}-section`;
      section.classList.toggle('active', isMatch);
      section.setAttribute('aria-hidden', isMatch ? 'false' : 'true');
    });

    // Close mobile menu if open
    const navLinks = document.querySelector('.nav-links');
    if (navLinks) navLinks.classList.remove('open');

    // Trigger rendering logic for each module
    renderActiveSection();
    
    // Focus management
    Accessibility.focusSection(`${hash}-section`);
  }

  /**
   * Navigates to a specific section programmatically.
   * @param {string} sectionId - Section target (e.g. 'calculator')
   */
  function navigateTo(sectionId) {
    window.location.hash = `#${sectionId}`;
  }

  /**
   * Calls render methods of respective modules when they become active.
   */
  function renderActiveSection() {
    switch (currentSection) {
      case 'dashboard':
        Dashboard.render();
        break;
      case 'insights':
        Insights.render();
        break;
      case 'achievements':
        Achievements.render();
        break;
      case 'calculator':
        renderCalculatorFlow();
        break;
    }
  }

  /**
   * Sets up all global event listeners.
   */
  function setupEventListeners() {
    // Mobile menu toggle
    const mobileToggle = document.getElementById('mobile-menu-toggle');
    if (mobileToggle) {
      mobileToggle.addEventListener('click', () => {
        const navLinks = document.querySelector('.nav-links');
        if (navLinks) {
          const isOpen = navLinks.classList.toggle('open');
          mobileToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        }
      });
    }

    // Theme toggle button
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', toggleTheme);
    }

    // Onboarding form submission
    const onboardForm = document.getElementById('onboarding-form');
    if (onboardForm) {
      onboardForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const nameInput = document.getElementById('onboard-name');
        const countrySelect = document.getElementById('onboard-country');
        
        const name = nameInput ? nameInput.value.trim() : '';
        const country = countrySelect ? countrySelect.value : 'US';

        if (!name) {
          Utils.showToast('Validation Error', 'Please enter your name.', '❌');
          return;
        }

        // Save data
        AppStorage.set(AppStorage.KEYS.USER_DATA, {
          name,
          country,
          createdAt: new Date().toISOString()
        });
        AppStorage.set(AppStorage.KEYS.ONBOARDED, true);
        
        // Sync footer country select dropdown
        const footerSelect = document.getElementById('footer-country-select');
        if (footerSelect) footerSelect.value = country;
        
        hideOnboardingModal();
        AppStorage.updateStreak();
        Achievements.checkForNewAchievements();
        
        Utils.showToast('Welcome!', `Hi ${name}! Let's start tracking your footprint.`, '🌱');
        
        // Take user to the calculator
        navigateTo('calculator');
      });
    }

    // Range input value bubble helpers
    document.addEventListener('input', (e) => {
      if (e.target && e.target.classList.contains('form-range')) {
        const output = document.getElementById(`${e.target.id}-value`);
        if (output) {
          let suffix = '';
          if (e.target.id.includes('Km')) suffix = ' km/week';
          else if (e.target.id.includes('Flights')) suffix = ' flights/yr';
          else if (e.target.id.includes('Kwh') || e.target.id.includes('kwh')) suffix = ' kWh/mo';
          output.textContent = `${e.target.value}${suffix}`;
        }
      }
    });

    // Custom Radio option cards
    document.addEventListener('click', (e) => {
      const optionCard = e.target.closest('.option-card');
      if (optionCard) {
        const input = optionCard.querySelector('input[type="radio"]');
        if (input) {
          input.checked = true;
          // Trigger change event manually
          const event = new Event('change', { bubbles: true });
          input.dispatchEvent(event);

          // Update sibling styling
          const group = optionCard.closest('.option-group');
          if (group) {
            group.querySelectorAll('.option-card').forEach((card) => {
              card.classList.toggle('selected', card === optionCard);
            });
          }
        }
      }
    });

    // Calculator step buttons
    document.addEventListener('click', (e) => {
      if (e.target.closest('.calc-btn-next')) {
        nextCalculatorStep();
      } else if (e.target.closest('.calc-btn-prev')) {
        prevCalculatorStep();
      } else if (e.target.closest('#calc-btn-submit')) {
        submitCalculatorForm();
      } else if (e.target.closest('#calc-btn-restart')) {
        restartCalculatorFlow();
      }
    });

    // Data Export
    document.addEventListener('click', (e) => {
      if (e.target.closest('#btn-export-data')) {
        exportUserData();
      }
    });

    // Data Import
    const importFileInput = document.getElementById('import-file-input');
    if (importFileInput) {
      importFileInput.addEventListener('change', importUserData);
    }

    // Footer Country Select change event
    const footerCountrySelect = document.getElementById('footer-country-select');
    if (footerCountrySelect) {
      footerCountrySelect.addEventListener('change', (e) => {
        const newCountry = e.target.value;
        const userData = AppStorage.get(AppStorage.KEYS.USER_DATA);
        AppStorage.set(AppStorage.KEYS.USER_DATA, {
          ...userData,
          country: newCountry
        });
        
        // Update onboarding select too
        const onboardSelect = document.getElementById('onboard-country');
        if (onboardSelect) onboardSelect.value = newCountry;
        
        Utils.showToast('Country Updated', `Baseline comparison set to ${newCountry}.`, '🌍');
        
        // Re-render current section to update average comparisons
        renderActiveSection();
      });
    }
  }

  /**
   * Renders the calculator form flow state.
   */
  function renderCalculatorFlow() {
    const latestEntry = AppStorage.getLatestEntry();
    
    // If they have completed at least one calculation and are just opening the section,
    // show the results/summary step directly. Otherwise, show step 1.
    if (latestEntry && calculatorStep === 1) {
      calculatorStep = 5; // Show summary results screen
    }

    showCalculatorStep(calculatorStep);
  }

  /**
   * Transitions form fields to requested step.
   * @param {number} step - Step index (1-5)
   */
  function showCalculatorStep(step) {
    calculatorStep = step;
    
    // Hide all step containers
    document.querySelectorAll('.calc-step').forEach((el) => {
      el.classList.remove('active');
    });

    // Show selected step container
    const activeEl = document.getElementById(`calc-step-${step}`);
    if (activeEl) {
      activeEl.classList.add('active');
    }

    // Update step dots
    document.querySelectorAll('.step-indicator .step').forEach((el, index) => {
      const stepNum = index + 1;
      el.classList.toggle('active', stepNum === step);
      el.classList.toggle('completed', stepNum < step || step === 5);
    });

    const stepIndicator = document.querySelector('.step-indicator');
    if (stepIndicator) {
      stepIndicator.setAttribute('aria-valuenow', String(Math.min(step, totalSteps)));
      stepIndicator.setAttribute('aria-valuetext', step === 5 ? 'Results' : `Step ${step} of ${totalSteps}`);
    }

    // Populate inputs if going back to edit or initializing form
    if (step <= 4) {
      const entry = AppStorage.getLatestEntry();
      const currentValues = entry ? entry.results.inputs : Calculator.DEFAULT_INPUTS;
      populateCalculatorInputs(currentValues);
    }

    if (step === 5) {
      renderCalculatorResults();
    }
  }

  /**
   * Populates form fields with standard or stored inputs.
   * @param {Object} inputs - Values to set
   */
  function populateCalculatorInputs(inputs) {
    // Step 1: Transport
    setRadioValue('carType', inputs.carType);
    setRangeValue('carKmPerWeek', inputs.carKmPerWeek, ' km/week');
    setSelectValue('publicTransitType', inputs.publicTransitType);
    setRangeValue('publicTransitKmPerWeek', inputs.publicTransitKmPerWeek, ' km/week');
    setRangeValue('domesticFlightsPerYear', inputs.domesticFlightsPerYear, ' flights/yr');
    setRangeValue('shortHaulFlightsPerYear', inputs.shortHaulFlightsPerYear, ' flights/yr');
    setRangeValue('longHaulFlightsPerYear', inputs.longHaulFlightsPerYear, ' flights/yr');

    // Step 2: Energy
    setRangeValue('electricityKwhPerMonth', inputs.electricityKwhPerMonth, ' kWh/mo');
    setRangeValue('gasKwhPerMonth', inputs.gasKwhPerMonth, ' kWh/mo');
    setRadioValue('heatingType', inputs.heatingType);
    setToggleValue('hasSolarPanels', inputs.hasSolarPanels);

    // Step 3: Diet
    setRadioValue('dietType', inputs.dietType);
    setToggleValue('buyLocal', inputs.buyLocal);
    setToggleValue('buyOrganic', inputs.buyOrganic);
    setRadioValue('foodWaste', inputs.foodWaste);

    // Step 4: Lifestyle
    setRadioValue('shoppingHabit', inputs.shoppingHabit);
    setRadioValue('recyclingHabit', inputs.recyclingHabit);
    setRadioValue('digitalUsage', inputs.digitalUsage);
  }

  // Helpers to set form fields safely
  function setRadioValue(name, value) {
    const radio = document.querySelector(`input[name="${name}"][value="${value}"]`);
    if (radio) {
      radio.checked = true;
      const card = radio.closest('.option-card');
      if (card) {
        card.classList.add('selected');
        // Un-select sibling cards
        const group = card.closest('.option-group');
        if (group) {
          group.querySelectorAll('.option-card').forEach((c) => {
            if (c !== card) c.classList.remove('selected');
          });
        }
      }
    }
  }

  function setRangeValue(id, value, suffix = '') {
    const el = document.getElementById(id);
    if (el) {
      el.value = value;
      const display = document.getElementById(`${id}-value`);
      if (display) display.textContent = `${value}${suffix}`;
    }
  }

  function setSelectValue(id, value) {
    const el = document.getElementById(id);
    if (el) el.value = value;
  }

  function setToggleValue(id, checked) {
    const el = document.getElementById(id);
    if (el) el.checked = !!checked;
  }

  /**
   * Logic to proceed to the next multi-step page.
   */
  function nextCalculatorStep() {
    if (calculatorStep < totalSteps) {
      showCalculatorStep(calculatorStep + 1);
      Accessibility.announce(`Proceeded to step ${calculatorStep} of the calculator`);
    }
  }

  /**
   * Logic to go back a step.
   */
  function prevCalculatorStep() {
    if (calculatorStep > 1) {
      showCalculatorStep(calculatorStep - 1);
      Accessibility.announce(`Returned to step ${calculatorStep} of the calculator`);
    }
  }

  /**
   * Resets calculator state and displays step 1.
   */
  function restartCalculatorFlow() {
    calculatorStep = 1;
    showCalculatorStep(1);
    Accessibility.announce(`Restarted the carbon footprint calculator form`);
  }

  /**
   * Extracts input values from DOM form.
   * @returns {Object} Key-value pairs matching input models
   */
  function getFormValues() {
    return {
      // Step 1: Transport
      carType: getRadioValue('carType', 'petrol'),
      carKmPerWeek: getRangeValue('carKmPerWeek'),
      publicTransitType: getSelectValue('publicTransitType', 'bus'),
      publicTransitKmPerWeek: getRangeValue('publicTransitKmPerWeek'),
      domesticFlightsPerYear: getRangeValue('domesticFlightsPerYear'),
      shortHaulFlightsPerYear: getRangeValue('shortHaulFlightsPerYear'),
      longHaulFlightsPerYear: getRangeValue('longHaulFlightsPerYear'),

      // Step 2: Energy
      electricityKwhPerMonth: getRangeValue('electricityKwhPerMonth'),
      gasKwhPerMonth: getRangeValue('gasKwhPerMonth'),
      heatingType: getRadioValue('heatingType', 'gas'),
      hasSolarPanels: getToggleValue('hasSolarPanels'),

      // Step 3: Diet
      dietType: getRadioValue('dietType', 'mediumMeat'),
      buyLocal: getToggleValue('buyLocal'),
      buyOrganic: getToggleValue('buyOrganic'),
      foodWaste: getRadioValue('foodWaste', 'average'),

      // Step 4: Lifestyle
      shoppingHabit: getRadioValue('shoppingHabit', 'average'),
      recyclingHabit: getRadioValue('recyclingHabit', 'some'),
      digitalUsage: getRadioValue('digitalUsage', 'average'),
    };
  }

  // Helpers to get input values safely
  function getRadioValue(name, defaultValue) {
    const radio = document.querySelector(`input[name="${name}"]:checked`);
    return radio ? radio.value : defaultValue;
  }

  function getRangeValue(id) {
    const el = document.getElementById(id);
    return el ? parseFloat(el.value) : 0;
  }

  function getSelectValue(id, defaultValue) {
    const el = document.getElementById(id);
    return el ? el.value : defaultValue;
  }

  function getToggleValue(id) {
    const el = document.getElementById(id);
    return el ? el.checked : false;
  }

  /**
   * Gathers form data, runs carbon footprint logic, saves and shows results page.
   */
  function submitCalculatorForm() {
    const inputs = getFormValues();
    const results = Calculator.calculateFootprint(inputs);

    // Save calculation
    AppStorage.saveEntry({ inputs, results });
    AppStorage.updateStreak();

    // Show celebration confetti
    Utils.showConfetti(45);
    Utils.showToast('Calculation Complete!', 'Your carbon footprint has been updated successfully.', '🎉');

    // Trigger unlocked achievements checks
    Achievements.checkForNewAchievements();

    // Advance to results step
    showCalculatorStep(5);
  }

  /**
   * Renders the Results Screen (Step 5) with values, comparisons and action triggers.
   */
  function renderCalculatorResults() {
    const entry = AppStorage.getLatestEntry();
    if (!entry) return;

    const { results } = entry;
    
    // Update counter
    const totalEl = document.getElementById('results-total-number');
    if (totalEl) {
      Utils.animateCounter(totalEl, results.total, 1500);
    }

    // Mini stats display
    const transitVal = document.getElementById('res-val-transport');
    if (transitVal) transitVal.textContent = Utils.formatCO2(results.breakdown.transport.total);

    const energyVal = document.getElementById('res-val-energy');
    if (energyVal) energyVal.textContent = Utils.formatCO2(results.breakdown.energy.total);

    const dietVal = document.getElementById('res-val-diet');
    if (dietVal) dietVal.textContent = Utils.formatCO2(results.breakdown.diet.total);

    const lifeVal = document.getElementById('res-val-lifestyle');
    if (lifeVal) lifeVal.textContent = Utils.formatCO2(results.breakdown.lifestyle.total);

    // Context explanation text
    const contextEl = document.getElementById('results-context-text');
    if (contextEl) {
      const userData = AppStorage.get(AppStorage.KEYS.USER_DATA);
      const comparison = Calculator.compareToAverages(results.total, userData.country);
      
      // Clear content safely
      contextEl.textContent = '';
      
      if (comparison.vsGlobal > 0) {
        contextEl.appendChild(document.createTextNode('Your carbon footprint is '));
        contextEl.appendChild(Utils.createElement('strong', {}, `${comparison.vsGlobal}% higher`));
        contextEl.appendChild(document.createTextNode(" than the global average. Let's look at recommendations to help you reduce it!"));
      } else {
        contextEl.appendChild(document.createTextNode('Outstanding! Your carbon footprint is '));
        contextEl.appendChild(Utils.createElement('strong', {}, `${Math.abs(comparison.vsGlobal)}% lower`));
        contextEl.appendChild(document.createTextNode(' than the global average. Keep up the green work!'));
      }
    }
  }

  /**
   * Exports all EcoTrack data to a local file download.
   */
  function exportUserData() {
    try {
      const rawData = AppStorage.exportData();
      const blob = new Blob([rawData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const link = Utils.createElement('a', {
        href: url,
        download: `ecotrack-export-${new Date().toISOString().split('T')[0]}.json`
      });

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      // Save unlock export achievement state
      const ach = AppStorage.get(AppStorage.KEYS.ACHIEVEMENTS);
      ach.hasExported = true;
      AppStorage.set(AppStorage.KEYS.ACHIEVEMENTS, ach);
      Achievements.checkForNewAchievements();

      Utils.showToast('Data Exported', 'Your carbon profile has been downloaded.', '💾');
    } catch (err) {
      Utils.showToast('Export Failed', err.message, '❌');
    }
  }

  /**
   * Imports EcoTrack data from a local JSON file.
   * @param {Event} e - File upload change event
   */
  function importUserData(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(event) {
      const contents = event.target.result;
      const success = AppStorage.importData(contents);
      
      if (success) {
        Utils.showToast('Import Successful', 'Your profile has been restored.', '🔄');
        populateCountryDropdowns();
        AppStorage.updateStreak();
        Achievements.checkForNewAchievements();
        renderActiveSection();
      } else {
        Utils.showToast('Import Failed', 'Invalid profile template format.', '❌');
      }
    };
    reader.readAsText(file);
    
    // Clear input
    e.target.value = '';
  }

  /**
   * Populates country dropdown elements dynamically from Calculator averages.
   */
  function populateCountryDropdowns() {
    const onboardSelect = document.getElementById('onboard-country');
    const footerSelect = document.getElementById('footer-country-select');
    const userData = AppStorage.get(AppStorage.KEYS.USER_DATA);
    const userCountry = userData ? userData.country || 'US' : 'US';

    const dropdowns = [onboardSelect, footerSelect].filter(Boolean);
    dropdowns.forEach((select) => {
      while (select.firstChild) {
        select.removeChild(select.firstChild);
      }
      Object.entries(Calculator.AVERAGES).forEach(([code, value]) => {
        if (code !== 'global') {
          const opt = Utils.createElement('option', { value: code }, `${code} (${Utils.formatCO2(value)} avg)`);
          select.appendChild(opt);
        }
      });
      select.value = userCountry;
    });
  }

  const instance = {
    init,
    navigateTo,
    currentSection: () => currentSection,
    showOnboardingModal,
    hideOnboardingModal
  };

  if (typeof window !== 'undefined') {
    window.App = instance;
  }

  return instance;
})();

// Auto-boot application on DOM load
document.addEventListener('DOMContentLoaded', App.init);
