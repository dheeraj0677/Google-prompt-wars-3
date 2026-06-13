/**
 * EcoTrack Achievements Module
 * Gamification system: Eco Score, levels, streaks, badges,
 * and time-bound challenges.
 * @module achievements
 */

'use strict';

const Achievements = (() => {
  /**
   * Level definitions with thresholds.
   * Score ranges from 0-100 based on footprint and actions.
   */
  const LEVELS = [
    { name: 'Seedling', emoji: '🌱', minScore: 0, maxScore: 20, color: '#94a3b8' },
    { name: 'Sprout', emoji: '🌿', minScore: 21, maxScore: 40, color: '#34d399' },
    { name: 'Sapling', emoji: '🌲', minScore: 41, maxScore: 60, color: '#10b981' },
    { name: 'Tree', emoji: '🌳', minScore: 61, maxScore: 80, color: '#059669' },
    { name: 'Forest Guardian', emoji: '🏔️', minScore: 81, maxScore: 100, color: '#047857' },
  ];

  /**
   * Achievement definitions.
   */
  const ACHIEVEMENT_DEFS = [
    {
      id: 'first-calc',
      name: 'First Steps',
      description: 'Complete your first carbon footprint calculation',
      icon: '🎯',
      condition: () => {
        const entries = AppStorage.get(AppStorage.KEYS.ENTRIES);
        return entries.length >= 1;
      },
    },
    {
      id: 'three-calcs',
      name: 'Committed Tracker',
      description: 'Calculate your footprint 3 times',
      icon: '📊',
      condition: () => {
        const entries = AppStorage.get(AppStorage.KEYS.ENTRIES);
        return entries.length >= 3;
      },
    },
    {
      id: 'below-average',
      name: 'Below Average',
      description: 'Achieve a footprint below the global average (4.7 tonnes)',
      icon: '🌍',
      condition: () => {
        const entry = AppStorage.getLatestEntry();
        return entry && entry.results.total < 4700;
      },
    },
    {
      id: 'eco-warrior',
      name: 'Eco Warrior',
      description: 'Achieve a footprint below 3 tonnes CO₂e/year',
      icon: '⚔️',
      condition: () => {
        const entry = AppStorage.getLatestEntry();
        return entry && entry.results.total < 3000;
      },
    },
    {
      id: 'streak-3',
      name: 'Getting Started',
      description: 'Maintain a 3-day activity streak',
      icon: '🔥',
      condition: () => {
        const streaks = AppStorage.get(AppStorage.KEYS.STREAKS);
        return streaks.longest >= 3;
      },
    },
    {
      id: 'streak-7',
      name: 'Week Warrior',
      description: 'Maintain a 7-day activity streak',
      icon: '🗓️',
      condition: () => {
        const streaks = AppStorage.get(AppStorage.KEYS.STREAKS);
        return streaks.longest >= 7;
      },
    },
    {
      id: 'streak-30',
      name: 'Monthly Master',
      description: 'Maintain a 30-day activity streak',
      icon: '🏆',
      condition: () => {
        const streaks = AppStorage.get(AppStorage.KEYS.STREAKS);
        return streaks.longest >= 30;
      },
    },
    {
      id: 'five-tips',
      name: 'Action Taker',
      description: 'Complete 5 recommended actions',
      icon: '✅',
      condition: () => {
        const data = AppStorage.get(AppStorage.KEYS.ACHIEVEMENTS);
        return (data.completedTips || []).length >= 5;
      },
    },
    {
      id: 'ten-tips',
      name: 'Green Champion',
      description: 'Complete 10 recommended actions',
      icon: '🏅',
      condition: () => {
        const data = AppStorage.get(AppStorage.KEYS.ACHIEVEMENTS);
        return (data.completedTips || []).length >= 10;
      },
    },
    {
      id: 'dark-mode',
      name: 'Power Saver',
      description: 'Enable dark mode to reduce screen energy',
      icon: '🌙',
      condition: () => {
        return AppStorage.get(AppStorage.KEYS.THEME) === 'dark';
      },
    },
    {
      id: 'data-export',
      name: 'Data Guardian',
      description: 'Export your data for safekeeping',
      icon: '💾',
      condition: () => {
        const data = AppStorage.get(AppStorage.KEYS.ACHIEVEMENTS);
        return data.hasExported === true;
      },
    },
    {
      id: 'low-transport',
      name: 'Green Commuter',
      description: 'Achieve transport emissions under 500 kg CO₂e/year',
      icon: '🚴',
      condition: () => {
        const entry = AppStorage.getLatestEntry();
        return entry && entry.results.breakdown.transport.total < 500;
      },
    },
    {
      id: 'low-energy',
      name: 'Energy Efficient',
      description: 'Achieve energy emissions under 1,000 kg CO₂e/year',
      icon: '💡',
      condition: () => {
        const entry = AppStorage.getLatestEntry();
        return entry && entry.results.breakdown.energy.total < 1000;
      },
    },
    {
      id: 'plant-diet',
      name: 'Plant Powered',
      description: 'Switch to a vegetarian or vegan diet',
      icon: '🥬',
      condition: () => {
        const entry = AppStorage.getLatestEntry();
        return entry && (entry.results.inputs.dietType === 'vegetarian' || entry.results.inputs.dietType === 'vegan');
      },
    },
    {
      id: 'recycler',
      name: 'Zero Waste Hero',
      description: 'Achieve maximum recycling level',
      icon: '♻️',
      condition: () => {
        const entry = AppStorage.getLatestEntry();
        return entry && entry.results.inputs.recyclingHabit === 'all';
      },
    },
  ];

  /**
   * Challenge definitions.
   */
  const CHALLENGE_DEFS = [
    {
      id: 'meatless-week',
      title: 'Meatless Week',
      description: 'Go without meat for 7 consecutive days. Great for reducing diet emissions.',
      emoji: '🥗',
      duration: '7 days',
      durationDays: 7,
      reward: '+5 Eco Score points',
      category: 'diet',
    },
    {
      id: 'no-car-week',
      title: 'Car-Free Week',
      description: 'Use only public transit, cycling, or walking for an entire week.',
      emoji: '🚶',
      duration: '7 days',
      durationDays: 7,
      reward: '+5 Eco Score points',
      category: 'transport',
    },
    {
      id: 'energy-audit',
      title: 'Home Energy Audit',
      description: 'Spend a week identifying and fixing energy waste in your home.',
      emoji: '🔍',
      duration: '7 days',
      durationDays: 7,
      reward: '+3 Eco Score points',
      category: 'energy',
    },
    {
      id: 'zero-waste-day',
      title: 'Zero Waste Day',
      description: 'Produce zero non-recyclable waste for one full day.',
      emoji: '♻️',
      duration: '1 day',
      durationDays: 1,
      reward: '+2 Eco Score points',
      category: 'lifestyle',
    },
    {
      id: 'local-food-month',
      title: 'Local Food Month',
      description: 'Buy only locally sourced food for 30 days.',
      emoji: '🌽',
      duration: '30 days',
      durationDays: 30,
      reward: '+10 Eco Score points',
      category: 'diet',
    },
  ];

  /**
   * Calculates the Eco Score (0-100).
   * Based on: footprint relative to average (60%), actions taken (25%), streaks (15%).
   * @returns {number} Eco Score
   */
  function calculateEcoScore() {
    let score = 0;

    // Footprint component (0-60 points)
    const entry = AppStorage.getLatestEntry();
    if (entry) {
      const total = entry.results.total;
      const globalAvg = Calculator.AVERAGES.global;

      if (total <= 1000) {
        score += 60;
      } else if (total <= globalAvg) {
        score += Math.round(30 + (1 - total / globalAvg) * 30);
      } else if (total <= globalAvg * 2) {
        score += Math.round(15 + (1 - (total - globalAvg) / globalAvg) * 15);
      } else {
        score += Math.round(Math.max(0, 15 - (total / globalAvg - 2) * 5));
      }
    }

    // Actions component (0-25 points)
    const achievements = AppStorage.get(AppStorage.KEYS.ACHIEVEMENTS);
    const completedTips = (achievements.completedTips || []).length;
    score += Math.min(25, completedTips * 2.5);

    // Streak component (0-15 points)
    const streaks = AppStorage.get(AppStorage.KEYS.STREAKS);
    score += Math.min(15, streaks.current * 1.5);

    // Bonus for challenges
    const challenges = AppStorage.get(AppStorage.KEYS.CHALLENGES);
    const completedChallenges = Object.values(challenges).filter((c) => c.completed).length;
    score += completedChallenges * 2;

    return Utils.clamp(Math.round(score), 0, 100);
  }

  /**
   * Gets the current level based on eco score.
   * @param {number} score - Eco Score (0-100)
   * @returns {Object} Level definition
   */
  function getLevel(score) {
    for (let i = LEVELS.length - 1; i >= 0; i--) {
      if (score >= LEVELS[i].minScore) {
        return { ...LEVELS[i], index: i };
      }
    }
    return { ...LEVELS[0], index: 0 };
  }

  /**
   * Checks all achievements and returns newly unlocked ones.
   * @returns {Array<Object>} Newly unlocked achievements
   */
  function checkForNewAchievements() {
    const data = AppStorage.get(AppStorage.KEYS.ACHIEVEMENTS);
    if (!data.unlocked) data.unlocked = {};

    const newlyUnlocked = [];

    for (const achievement of ACHIEVEMENT_DEFS) {
      if (!data.unlocked[achievement.id]) {
        try {
          if (achievement.condition()) {
            data.unlocked[achievement.id] = {
              unlockedAt: new Date().toISOString(),
            };
            newlyUnlocked.push(achievement);
          }
        } catch {
          // Skip if condition fails
        }
      }
    }

    if (newlyUnlocked.length > 0) {
      AppStorage.set(AppStorage.KEYS.ACHIEVEMENTS, data);

      // Show celebration for each new achievement
      newlyUnlocked.forEach((a, i) => {
        setTimeout(() => {
          Utils.showToast('🏆 Achievement Unlocked!', `${a.icon} ${a.name}: ${a.description}`, '🎉', 5000);
        }, i * 1500);
      });

      if (newlyUnlocked.length > 0) {
        Utils.showConfetti(40);
      }
    }

    return newlyUnlocked;
  }

  /**
   * Starts a challenge.
   * @param {string} challengeId - Challenge ID
   */
  function startChallenge(challengeId) {
    const challenges = AppStorage.get(AppStorage.KEYS.CHALLENGES);
    challenges[challengeId] = {
      startedAt: new Date().toISOString(),
      completed: false,
      progress: 0,
    };
    AppStorage.set(AppStorage.KEYS.CHALLENGES, challenges);
  }

  /**
   * Completes a challenge.
   * @param {string} challengeId - Challenge ID
   */
  function completeChallenge(challengeId) {
    const challenges = AppStorage.get(AppStorage.KEYS.CHALLENGES);
    if (challenges[challengeId]) {
      challenges[challengeId].completed = true;
      challenges[challengeId].completedAt = new Date().toISOString();
      AppStorage.set(AppStorage.KEYS.CHALLENGES, challenges);
      Utils.showToast('🎉 Challenge Completed!', 'You earned bonus Eco Score points!', '🏆');
      Utils.showConfetti(30);
    }
  }

  /**
   * Renders the achievements section.
   */
  function render() {
    const container = document.getElementById('achievements-content');
    if (!container) return;
    container.textContent = '';

    const ecoScore = calculateEcoScore();
    const level = getLevel(ecoScore);
    const streaks = AppStorage.get(AppStorage.KEYS.STREAKS);

    // Layout
    const layout = Utils.createElement('div', { className: 'achievements-layout stagger-children' });

    // ── Eco Score Card ─────────────────────────────────
    const scoreCard = Utils.createElement('div', { className: 'eco-score-card' });

    // SVG Ring
    const ringSize = 180;
    const radius = 75;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (ecoScore / 100) * circumference;

    const ringHTML = `
      <div class="eco-score-ring">
        <svg viewBox="0 0 ${ringSize} ${ringSize}">
          <circle class="eco-score-ring-bg" cx="${ringSize/2}" cy="${ringSize/2}" r="${radius}"></circle>
          <circle class="eco-score-ring-fill" cx="${ringSize/2}" cy="${ringSize/2}" r="${radius}"
            stroke-dasharray="${circumference}"
            stroke-dashoffset="${circumference}"
            style="transition: stroke-dashoffset 1.5s ease-out;"
            data-target-offset="${offset}">
          </circle>
        </svg>
        <div class="eco-score-value">
          <div class="eco-score-number" id="eco-score-display">0</div>
          <div class="eco-score-max">/ 100</div>
        </div>
      </div>
    `;

    scoreCard.innerHTML = ringHTML;

    // Level info
    const levelDiv = Utils.createElement('div', { className: 'eco-level' },
      Utils.createElement('div', { className: 'eco-level-name' }, `${level.emoji} ${level.name}`),
      Utils.createElement('div', { className: 'eco-level-progress' },
        level.index < LEVELS.length - 1
          ? `${LEVELS[level.index + 1].maxScore - ecoScore} points to ${LEVELS[level.index + 1].name}`
          : 'Maximum level reached! 🎉'
      )
    );

    if (level.index < LEVELS.length - 1) {
      const nextLevel = LEVELS[level.index + 1];
      const progressPct = Utils.percentage(
        ecoScore - level.minScore,
        nextLevel.minScore - level.minScore
      );
      const progressBar = Utils.createElement('div', { className: 'eco-level-bar' },
        Utils.createElement('div', { className: 'progress' },
          Utils.createElement('div', { className: 'progress-fill', style: { width: `${progressPct}%` } })
        )
      );
      levelDiv.appendChild(progressBar);
    }

    scoreCard.appendChild(levelDiv);
    layout.appendChild(scoreCard);

    // Animate score ring after small delay
    requestAnimationFrame(() => {
      setTimeout(() => {
        const ring = document.querySelector('.eco-score-ring-fill');
        if (ring) {
          ring.style.strokeDashoffset = ring.dataset.targetOffset;
        }
        const scoreDisplay = document.getElementById('eco-score-display');
        if (scoreDisplay) {
          Utils.animateCounter(scoreDisplay, ecoScore, 1500);
        }
      }, 200);
    });

    // ── Streak Card ───────────────────────────────────
    const streakCard = Utils.createElement('div', { className: 'streak-card' });

    const streakDisplay = Utils.createElement('div', { className: 'streak-display' },
      Utils.createElement('span', { className: 'streak-flame', 'aria-hidden': 'true' }, streaks.current > 0 ? '🔥' : '❄️'),
      Utils.createElement('div', { className: 'streak-info' },
        Utils.createElement('div', { className: 'streak-count' }, `${streaks.current} day${streaks.current !== 1 ? 's' : ''}`),
        Utils.createElement('div', { className: 'streak-label' }, `Current streak • Best: ${streaks.longest} days`)
      )
    );
    streakCard.appendChild(streakDisplay);

    // Streak calendar (last 14 days)
    const calendar = Utils.createElement('div', { className: 'streak-calendar' });
    const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    dayLabels.forEach((d) => {
      calendar.appendChild(Utils.createElement('div', {
        style: { textAlign: 'center', fontSize: 'var(--fs-xs)', color: 'var(--text-tertiary)', fontWeight: '600', padding: 'var(--space-1)' },
      }, d));
    });

    const today = new Date();
    for (let i = 13; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const isActive = streaks.history && streaks.history.includes(dateStr);
      const isToday = i === 0;

      const dayEl = Utils.createElement('div', {
        className: `streak-day ${isToday ? 'today' : isActive ? 'active' : 'inactive'}`,
        'aria-label': `${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${isActive ? 'active' : 'inactive'}`,
      }, date.getDate().toString());
      calendar.appendChild(dayEl);
    }
    streakCard.appendChild(calendar);
    layout.appendChild(streakCard);

    // ── Achievements Grid ─────────────────────────────
    const achievementsSection = Utils.createElement('div', { className: 'achievements-section' });
    achievementsSection.appendChild(
      Utils.createElement('h3', {
        className: 'section-title',
        style: { marginBottom: 'var(--space-5)', fontSize: 'var(--fs-xl)' },
      }, '🏆 Achievements')
    );

    const unlockedData = AppStorage.get(AppStorage.KEYS.ACHIEVEMENTS).unlocked || {};
    const unlockedCount = Object.keys(unlockedData).length;

    achievementsSection.appendChild(
      Utils.createElement('p', {
        style: { color: 'var(--text-secondary)', marginBottom: 'var(--space-5)', fontSize: 'var(--fs-sm)' },
      }, `${unlockedCount} of ${ACHIEVEMENT_DEFS.length} unlocked`)
    );

    const achieveGrid = Utils.createElement('div', { className: 'achievements-grid stagger-children' });

    ACHIEVEMENT_DEFS.forEach((achievement) => {
      const isUnlocked = !!unlockedData[achievement.id];
      const card = Utils.createElement('div', {
        className: `achievement-card ${isUnlocked ? 'unlocked' : 'locked'}`,
        role: 'listitem',
        'aria-label': `${achievement.name} - ${isUnlocked ? 'Unlocked' : 'Locked'}`,
      },
        Utils.createElement('div', { className: 'achievement-icon', 'aria-hidden': 'true' },
          isUnlocked ? achievement.icon : '🔒'
        ),
        Utils.createElement('div', { className: 'achievement-info' },
          Utils.createElement('div', { className: 'achievement-name' }, achievement.name),
          Utils.createElement('div', { className: 'achievement-desc' }, achievement.description),
          isUnlocked
            ? Utils.createElement('div', { className: 'achievement-date' },
                `Unlocked ${Utils.formatDate(unlockedData[achievement.id].unlockedAt, 'relative')}`)
            : null
        )
      );
      achieveGrid.appendChild(card);
    });

    achievementsSection.appendChild(achieveGrid);
    layout.appendChild(achievementsSection);

    // ── Challenges Section ────────────────────────────
    const challengeSection = Utils.createElement('div', { className: 'challenges-section' });
    challengeSection.appendChild(
      Utils.createElement('h3', {
        className: 'section-title',
        style: { marginBottom: 'var(--space-5)', fontSize: 'var(--fs-xl)' },
      }, '🎮 Challenges')
    );

    const challengeList = Utils.createElement('div', { className: 'challenge-list stagger-children' });
    const userChallenges = AppStorage.get(AppStorage.KEYS.CHALLENGES);

    CHALLENGE_DEFS.forEach((challenge) => {
      const userChallenge = userChallenges[challenge.id];
      const isActive = userChallenge && !userChallenge.completed;
      const isCompleted = userChallenge && userChallenge.completed;

      let progressPct = 0;
      if (isActive && userChallenge.startedAt) {
        const started = new Date(userChallenge.startedAt);
        const now = new Date();
        const daysPassed = Math.floor((now - started) / (1000 * 60 * 60 * 24));
        progressPct = Math.min(100, Math.round((daysPassed / challenge.durationDays) * 100));
      }

      const card = Utils.createElement('div', {
        className: `challenge-card ${isActive ? 'active-challenge' : ''} ${isCompleted ? 'completed' : ''}`,
      },
        Utils.createElement('div', { className: 'challenge-header' },
          Utils.createElement('span', { className: 'challenge-emoji', 'aria-hidden': 'true' }, challenge.emoji),
          Utils.createElement('div', {},
            Utils.createElement('div', { className: 'challenge-title' }, challenge.title),
            Utils.createElement('div', { className: 'challenge-duration' }, `Duration: ${challenge.duration}`)
          )
        ),
        Utils.createElement('p', { className: 'challenge-description' }, challenge.description),
        isActive
          ? Utils.createElement('div', { className: 'challenge-progress' },
              Utils.createElement('div', { className: 'challenge-progress-header' },
                Utils.createElement('span', {}, `Day ${Math.ceil(progressPct / 100 * challenge.durationDays)} of ${challenge.durationDays}`),
                Utils.createElement('span', {}, `${progressPct}%`)
              ),
              Utils.createElement('div', { className: 'progress' },
                Utils.createElement('div', { className: 'progress-fill', style: { width: `${progressPct}%` } })
              )
            )
          : null,
        Utils.createElement('div', { style: { marginTop: 'var(--space-3)' } },
          isCompleted
            ? Utils.createElement('span', { className: 'badge badge-primary' }, '✅ Completed')
            : isActive
            ? Utils.createElement('button', {
                className: 'btn btn-primary btn-sm',
                onClick: () => { completeChallenge(challenge.id); render(); },
              }, '✅ Mark Complete')
            : Utils.createElement('button', {
                className: 'btn btn-secondary btn-sm',
                onClick: () => { startChallenge(challenge.id); render(); Accessibility.announce(`Started ${challenge.title} challenge`); },
              }, '🚀 Start Challenge')
        ),
        Utils.createElement('div', { className: 'challenge-reward' },
          Utils.createElement('span', {}, '🎁'),
          Utils.createElement('span', {}, challenge.reward)
        )
      );
      challengeList.appendChild(card);
    });

    challengeSection.appendChild(challengeList);
    layout.appendChild(challengeSection);

    container.appendChild(layout);
  }

  const instance = {
    LEVELS,
    ACHIEVEMENT_DEFS,
    CHALLENGE_DEFS,
    calculateEcoScore,
    getLevel,
    checkForNewAchievements,
    startChallenge,
    completeChallenge,
    render,
  };

  if (typeof window !== 'undefined') {
    window.Achievements = instance;
  }

  return instance;
})();

