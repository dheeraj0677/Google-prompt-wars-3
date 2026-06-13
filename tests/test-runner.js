/**
 * EcoTrack Lightweight Test Runner
 * Provides describe, it, expect assertions and outputs results beautifully to the DOM.
 */

'use strict';

const TestRunner = (() => {
  const suites = [];
  let currentSuite = null;

  function describe(name, fn) {
    const suite = { name, tests: [] };
    suites.push(suite);
    currentSuite = suite;
    fn();
    currentSuite = null;
  }

  function it(name, fn) {
    if (!currentSuite) {
      throw new Error('it() must be called inside a describe() block');
    }
    currentSuite.tests.push({ name, fn });
  }

  function expect(actual) {
    return {
      toBe(expected) {
        if (actual !== expected) {
          throw new Error(`Expected [${actual}] to be [${expected}]`);
        }
      },
      toEqual(expected) {
        const actualStr = JSON.stringify(actual);
        const expectedStr = JSON.stringify(expected);
        if (actualStr !== expectedStr) {
          throw new Error(`Expected [${actualStr}] to equal [${expectedStr}]`);
        }
      },
      toBeCloseTo(expected, precision = 2) {
        const diff = Math.abs(actual - expected);
        const threshold = Math.pow(10, -precision) / 2;
        if (diff > threshold) {
          throw new Error(`Expected [${actual}] to be close to [${expected}] (diff: ${diff}, threshold: ${threshold})`);
        }
      },
      toBeTruthy() {
        if (!actual) {
          throw new Error(`Expected [${actual}] to be truthy`);
        }
      },
      toBeFalsy() {
        if (actual) {
          throw new Error(`Expected [${actual}] to be falsy`);
        }
      },
      toThrow() {
        let threw = false;
        try {
          actual();
        } catch {
          threw = true;
        }
        if (!threw) {
          throw new Error(`Expected function to throw an error`);
        }
      }
    };
  }

  async function run() {
    let testCount = 0;
    let passCount = 0;
    let failCount = 0;

    const container = document.getElementById('test-results') || document.body;
    container.innerHTML = '';

    // Style setup
    const style = document.createElement('style');
    style.textContent = `
      body { font-family: 'Inter', sans-serif; background: #0f172a; color: #cbd5e1; padding: 2.5rem; margin: 0; line-height: 1.6; }
      h1 { color: #f8fafc; font-size: 1.85rem; font-weight: 800; margin-bottom: 0.5rem; display: flex; align-items: center; gap: var(--space-3); }
      .summary-bar { display: flex; gap: 2rem; background: #1e293b; padding: 1.25rem 2rem; border-radius: 12px; margin-bottom: 2rem; font-weight: 700; font-size: 1rem; border: 1px solid #334155; }
      .pass-count { color: #10b981; }
      .fail-count { color: #f43f5e; }
      .suite-card { background: #1e293b; border-radius: 12px; padding: 1.5rem; margin-bottom: 1.5rem; border-left: 5px solid #64748b; border: 1px solid #334155; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }
      .suite-card.suite-pass { border-left: 5px solid #10b981; }
      .suite-card.suite-fail { border-left: 5px solid #f43f5e; }
      .suite-title { color: #f8fafc; font-size: 1.25rem; font-weight: 700; margin-bottom: 1rem; border-bottom: 1px solid #334155; padding-bottom: 0.5rem; }
      .test-item { display: flex; align-items: flex-start; gap: 1rem; padding: 0.5rem 0; font-size: 0.95rem; }
      .test-text-pass { color: #a7f3d0; }
      .test-text-fail { color: #fecdd3; }
      .badge-status { font-weight: 700; padding: 0.15rem 0.5rem; border-radius: 6px; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; }
      .badge-pass { background: rgba(16, 185, 129, 0.15); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.3); }
      .badge-fail { background: rgba(244, 63, 94, 0.15); color: #f43f5e; border: 1px solid rgba(244, 63, 94, 0.3); }
      .test-fail-details { flex: 1; }
      .error-box { font-family: 'JetBrains Mono', monospace; background: #0b0f19; color: #fecdd3; padding: 0.75rem 1rem; border-radius: 6px; margin-top: 0.5rem; font-size: 0.825rem; border: 1px solid rgba(244, 63, 94, 0.25); white-space: pre-wrap; word-break: break-all; }
      .back-nav { margin-bottom: 1.5rem; display: inline-flex; align-items: center; color: #38bdf8; text-decoration: none; font-weight: 600; font-size: 0.9rem; }
      .back-nav:hover { text-decoration: underline; }
    `;
    document.head.appendChild(style);

    // Title & back link
    const backLink = document.createElement('a');
    backLink.className = 'back-nav';
    backLink.href = '../index.html';
    backLink.textContent = '⬅️ Back to EcoTrack App';
    container.appendChild(backLink);

    const title = document.createElement('h1');
    title.appendChild(document.createTextNode('🔬 EcoTrack Unit Tests: '));
    const titleText = document.createElement('span');
    titleText.textContent = document.title || 'Testing Suite';
    title.appendChild(titleText);
    container.appendChild(title);

    const summaryEl = document.createElement('div');
    summaryEl.className = 'summary-bar';
    container.appendChild(summaryEl);

    for (const suite of suites) {
      const suiteEl = document.createElement('div');
      suiteEl.className = 'suite-card';
      
      const suiteTitle = document.createElement('div');
      suiteTitle.className = 'suite-title';
      suiteTitle.textContent = suite.name;
      suiteEl.appendChild(suiteTitle);
      
      let suiteFailed = false;

      for (const test of suite.tests) {
        testCount++;
        const testEl = document.createElement('div');
        testEl.className = 'test-item';

        try {
          await test.fn();
          passCount++;
          const badge = document.createElement('span');
          badge.className = 'badge-status badge-pass';
          badge.textContent = 'Pass';
          const text = document.createElement('span');
          text.className = 'test-text-pass';
          text.textContent = test.name;
          testEl.appendChild(badge);
          testEl.appendChild(text);
        } catch (error) {
          failCount++;
          suiteFailed = true;
          const badge = document.createElement('span');
          badge.className = 'badge-status badge-fail';
          badge.textContent = 'Fail';
          const details = document.createElement('div');
          details.className = 'test-fail-details';
          const text = document.createElement('span');
          text.className = 'test-text-fail';
          text.textContent = test.name;
          const errorBox = document.createElement('div');
          errorBox.className = 'error-box';
          errorBox.textContent = error.stack || error.message || String(error);
          details.appendChild(text);
          details.appendChild(errorBox);
          testEl.appendChild(badge);
          testEl.appendChild(details);
        }
        suiteEl.appendChild(testEl);
      }

      suiteEl.classList.add(suiteFailed ? 'suite-fail' : 'suite-pass');
      container.appendChild(suiteEl);
    }

    const totalEl = document.createElement('span');
    totalEl.textContent = `Total Run: ${testCount}`;
    const passedEl = document.createElement('span');
    passedEl.className = 'pass-count';
    passedEl.textContent = `Passed: ${passCount}`;
    const failedEl = document.createElement('span');
    failedEl.className = 'fail-count';
    failedEl.textContent = `Failed: ${failCount}`;
    summaryEl.appendChild(totalEl);
    summaryEl.appendChild(passedEl);
    summaryEl.appendChild(failedEl);
  }

  return {
    describe,
    it,
    expect,
    run
  };
})();

// Make functions available globally
window.describe = TestRunner.describe;
window.it = TestRunner.it;
window.expect = TestRunner.expect;
window.runTests = TestRunner.run;
