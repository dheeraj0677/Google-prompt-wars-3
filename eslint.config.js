const js = require("@eslint/js");
module.exports = [
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "script",
      globals: {
        window: "readonly",
        document: "readonly",
        console: "readonly",
        setTimeout: "readonly",
        clearTimeout: "readonly",
        performance: "readonly",
        requestAnimationFrame: "readonly",
        localStorage: "readonly",
        fetch: "readonly",
        Utils: "readonly",
        AppStorage: "readonly",
        Accessibility: "readonly",
        Calculator: "readonly",
        Charts: "readonly",
        Dashboard: "readonly",
        Insights: "readonly",
        Achievements: "readonly",
        App: "readonly"
      }
    },
    rules: {
      "no-unused-vars": "warn",
      "no-undef": "warn"
    }
  }
];
