<h1 align="center">
  <br>
  🌿 EcoTrack
  <br>
  <br>
</h1>

<h4 align="center">A smart, dynamic single-page web application to understand, track, and reduce your carbon footprint.</h4>

<p align="center">
  <a href="#-challenge-vertical">Challenge Vertical</a> •
  <a href="#-features">Features</a> •
  <a href="#-live-demo--getting-started">Getting Started</a> •
  <a href="#-technology-stack--architecture">Tech Stack</a> •
  <a href="#-methodology--emission-factors">Methodology</a> •
  <a href="#-accessibility">Accessibility</a> •
  <a href="#-running-tests">Tests</a>
</p>

---

## 🌍 Challenge Vertical
**Environmental Sustainability** (Personal Carbon Footprint Reduction)

EcoTrack empowers users to make sustainable lifestyle adjustments by providing personalized insights, interactive calculations, and gamified challenges. 

## ✨ Features
- **📊 Real-time Dashboard:** Track your carbon footprint across various categories.
- **💡 Personalized Insights:** Rule-based engine offers dynamic tips based on your specific lifestyle.
- **🏆 Gamification & Achievements:** Earn badges, streaks, and maintain a high Eco Score.
- **🌓 Dark Mode Support:** Seamless transition based on your system preferences.
- **🔐 Privacy First:** Everything is stored safely on your device. No backend, no trackers.

---

## 🚀 Live Demo & Getting Started

Since EcoTrack is built as a pure client-side application (Vanilla HTML/CSS/JS) with **zero dependencies**, there is no server installation required.

### How to Run Locally:
1. **Clone the repository:**
   ```bash
   git clone https://github.com/dheeraj0677/Google-prompt-wars-3.git
   ```
2. **Open the project folder.**
3. **Double-click** or open `index.html` in any modern web browser.
4. 🎉 *That's it!* No build steps, no `npm install`, and no server-side setup required.

---

## 🛠️ Technology Stack & Architecture

To satisfy strict performance guidelines and keep the repository light and portable (under 10 MB), the app is hand-built using:

* **HTML5**: Semantically structured (`<header>`, `<main>`, `<section>`, `<nav>`) for maximum search indexing and screen reader navigation.
* **CSS3 (Vanilla)**: A custom design token system in `variables.css` supporting typography, layout grids, animations, and system-wide **Dark Mode**.
* **JavaScript (ES6 Module Pattern)**: Enclosed modules for clear separation of concerns:
  * `app.js`: SPA router, onboarding orchestrator, and step-form validator.
  * `calculator.js`: Emission formulas, conversion math, and averages.
  * `storage.js`: Abstraction of `localStorage` with safety checks and XSS sanitization.
  * `dashboard.js` & `charts.js`: Interface layout binders and Chart.js wrappers.
  * `insights.js`: Rule-based advice prioritization engine and "what-if" models.
  * `achievements.js`: Eco Score metrics, badges, streaking calendars, and challenges.
  * `accessibility.js`: ARIA live announcer, keyboard hooks, and modal focus traps.
  * `utils.js`: Helpers for toasts, formatters, escapers, and animation frames.

---

## 📊 Methodology & Emission Factors

EcoTrack calculates carbon footprint metrics using annual CO₂ equivalent (CO₂e) values based on peer-reviewed guidelines from the **US Environmental Protection Agency (EPA)**, the **UK Department for Environment, Food & Rural Affairs (DEFRA)**, and the **GHG Protocol**.

<details>
<summary><b>View Emission Factors Breakdown</b></summary>

- **Transportation**:
  - Petrol Car: `0.192 kg CO₂e / km`
  - Electric Vehicle: `0.053 kg CO₂e / km` (based on grid average charging)
  - Public Transit: Local Bus (`0.089 kg/km`), Train (`0.041 kg/km`)
  - Aviation: Domestic flights (`255 kg / trip`), Long-Haul (`1800 kg / trip`)
- **Home Utilities**:
  - Grid Electricity: `0.417 kg CO₂e / kWh` (adjusted -60% if using Solar panels)
  - Natural Gas: `0.203 kg CO₂e / kWh`
- **Diet & Nutrition**:
  - Diets range from Heavy Meat (`3300 kg CO₂e/year`) to Vegan (`1100 kg CO₂e/year`).
  - Adjusted for Local purchasing (-200 kg) and Organic choices (-150 kg).
- **Lifestyle & Purchases**:
  - Shopping ranges from Minimalist (`200 kg`) to Excessive (`2500 kg`).

</details>

---

## ♿ Accessibility

Designed to achieve full **WCAG 2.1 AA** compliance:
- **Semantic DOM Navigation**: Clean tab indexes throughout interactive cards.
- **Keyboard Navigation**: Press `Alt + 1` (Dashboard), `Alt + 2` (Calculator), `Alt + 3` (Insights), or `Alt + 4` (Achievements) to jump sections.
- **Screen Reader Announcements**: Using ARIA Live Region alerts when sections shift, goals are marked, or challenges start.
- **Modal Focus Traps**: Tabbing loops inside the onboarding popup to avoid key leaks.
- **High-Contrast Safe**: Detects system-level forced contrast schemas and switches styling automatically.
- **Prefers-Reduced-Motion**: Respects device settings to disable visual confetti and animations.

---

## 🧪 Running Tests

Unit and integration tests are written natively and can be ran directly in the browser without any headless frameworks.

**How to Run Tests**: Open any of the test files in the `tests/` directory within your web browser. 
- `tests/calculator.test.html`
- `tests/storage.test.html`
- `tests/insights.test.html`
- `tests/integration.test.html`

Results will display in a beautiful dark dashboard indicating passing and failing specs.

---

<p align="center">
  <i>Built with ❤️ for Google Prompt Wars 3.</i>
</p>
