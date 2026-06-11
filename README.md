# EcoTrack — Carbon Footprint Tracker

EcoTrack is a smart, dynamic single-page web application designed to help individuals understand, track, and reduce their carbon footprint. By providing personalized insights, interactive calculations, and gamified challenges, EcoTrack empowers users to make sustainable lifestyle adjustments.

**Challenge Vertical**: Environmental Sustainability (Personal Carbon Footprint Reduction)

---

## 🚀 Live Demo & Getting Started

Since EcoTrack is built as a pure client-side application (Vanilla HTML/CSS/JS) with **zero dependencies**, there is no server installation required.

### How to Run Locally:
1. Open the project root folder.
2. Double-click or open [index.html](file:///c:/Users/Dheer/Desktop/Google%20Prompt%20Wars3/index.html) in any modern web browser.
3. No build steps, no `npm install`, and no server-side setup required.

---

## 🛠️ Technology Stack & Architecture

To satisfy strict performance guidelines and keep the repository light and portable (under 10 MB), the app is hand-built using:

- **HTML5**: Structured semantically (`<header>`, `<main>`, `<section>`, `<nav>`) for maximum search indexing and screen reader navigation.
- **CSS3 (Vanilla)**: A custom design token system in [variables.css](file:///c:/Users/Dheer/Desktop/Google%20Prompt%20Wars3/css/variables.css) with support for typography, grids, layout grids, animations, and system-wide **Dark Mode**.
- **JavaScript (ES6 Module Pattern)**: Enclosed modules (using Immediately Invoked Function Expressions) for separation of concerns:
  - [app.js](file:///c:/Users/Dheer/Desktop/Google%20Prompt%20Wars3/js/app.js): SPA router, onboarding orchestrator, and step-form validator.
  - [calculator.js](file:///c:/Users/Dheer/Desktop/Google%20Prompt%20Wars3/js/calculator.js): Emission formulas, conversion math, and averages.
  - [storage.js](file:///c:/Users/Dheer/Desktop/Google%20Prompt%20Wars3/js/storage.js): Abstraction of `localStorage` with safety checks, history pruning, and XSS sanitization.
  - [dashboard.js](file:///c:/Users/Dheer/Desktop/Google%20Prompt%20Wars3/js/dashboard.js) & [charts.js](file:///c:/Users/Dheer/Desktop/Google%20Prompt%20Wars3/js/charts.js): Interface layout binders and Chart.js wrapper configurations.
  - [insights.js](file:///c:/Users/Dheer/Desktop/Google%20Prompt%20Wars3/js/insights.js): Rule-based advice prioritization engine and "what-if" math models.
  - [achievements.js](file:///c:/Users/Dheer/Desktop/Google%20Prompt%20Wars3/js/achievements.js): Eco Score metrics, badges, streaking calendars, and challenge progress.
  - [accessibility.js](file:///c:/Users/Dheer/Desktop/Google%20Prompt%20Wars3/js/accessibility.js): ARIA live announcer, keyboard hooks, and modal focus traps.
  - [utils.js](file:///c:/Users/Dheer/Desktop/Google%20Prompt%20Wars3/js/utils.js): Toast notifications, confetti controllers, date formatters, and tag escapers.

---

## 📊 Methodology & Emission Factors

EcoTrack calculates carbon footprint metrics using annual CO₂ equivalent (CO₂e) values based on peer-reviewed guidelines from the **US Environmental Protection Agency (EPA)**, the **UK Department for Environment, Food & Rural Affairs (DEFRA)**, and the **GHG Protocol**.

### Key Factors Used:
- **Transportation**:
  - Petrol Car: `0.192 kg CO₂e / km`
  - Diesel Car: `0.171 kg CO₂e / km`
  - Hybrid Car: `0.110 kg CO₂e / km`
  - Electric Vehicle: `0.053 kg CO₂e / km` (based on grid average charging)
  - Transit: Local Bus (`0.089 kg/km`), Train (`0.041 kg/km`), Subway (`0.033 kg/km`)
  - Aviation: Domestic flights (`255 kg / trip`), Short-Haul (`600 kg / trip`), Long-Haul (`1800 kg / trip`)
- **Home Utilities**:
  - Grid Electricity: `0.417 kg CO₂e / kWh` (adjusted -60% if using Solar panels)
  - Natural Gas: `0.203 kg CO₂e / kWh`
  - Heating Fuel Multipliers: Gas (1.0), Electric Resistance (0.8), Heat Pump (0.35), Heating Oil (1.3), Wood/Biomass (0.1)
- **Diet & Nutrition**:
  - Base diets range from Heavy Meat (`3300 kg CO₂e/year`) to Vegan (`1100 kg CO₂e/year`).
  - Adjusted for Local purchasing (-200 kg) and Organic choices (-150 kg).
- **Lifestyle & Purchases**:
  - Shopping ranges from Minimalist (`200 kg`) to Excessive (`2500 kg`).
  - Recycling adjustments range from Zero Recycling (`+300 kg`) to Zero Waste (`-200 kg`).

---

## ♿ Accessibility & WCAG Compliance

Designed to achieve full **WCAG 2.1 AA** compliance:
1. **Semantic DOM Navigation**: Clean tab indexes throughout interactive cards.
2. **Keyboard Navigation**: Press `Alt + 1` (Dashboard), `Alt + 2` (Calculator), `Alt + 3` (Insights), or `Alt + 4` (Achievements) to jump sections.
3. **Screen Reader Announcements**: Using ARIA Live Region alerts when sections shift, goals are marked, or challenges start.
4. **Modal Focus Traps**: Tabbing loops inside the onboarding popup to avoid key leaks.
5. **High-Contrast Safe**: Detects system-level forced contrast schemas and switches styling automatically.
6. **Prefers-Reduced-Motion**: Respects device settings to disable visual confetti and animations.

---

## 🧪 Running Unit Tests

Unit tests are written natively and can be ran directly in the browser without any headless frameworks:
- [tests/calculator.test.html](file:///c:/Users/Dheer/Desktop/Google%20Prompt%20Wars3/tests/calculator.test.html) — Verifies calculations, emission bounds, and equivalents.
- [tests/storage.test.html](file:///c:/Users/Dheer/Desktop/Google%20Prompt%20Wars3/tests/storage.test.html) — Tests storage, backup JSON export/imports, and script injections.
- [tests/insights.test.html](file:///c:/Users/Dheer/Desktop/Google%20Prompt%20Wars3/tests/insights.test.html) — Tests advice ordering, criteria validation, and scenario offsets.

**How to Run Tests**: Open any of the test `.html` files in your web browser. Results will display in a beautiful dark dashboard indicating passing and failing specs.
