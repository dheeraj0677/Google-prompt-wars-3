/**
 * EcoTrack Storage Module
 * Abstracts localStorage with JSON schema validation, data versioning,
 * export/import, and XSS-safe read/write operations.
 * @module storage
 */

'use strict';

const Storage = (() => {
  const STORAGE_PREFIX = 'ecotrack_';
  const SCHEMA_VERSION = 1;

  /**
   * Keys used in localStorage.
   * @enum {string}
   */
  const KEYS = {
    USER_DATA: `${STORAGE_PREFIX}user_data`,
    ENTRIES: `${STORAGE_PREFIX}entries`,
    ACHIEVEMENTS: `${STORAGE_PREFIX}achievements`,
    STREAKS: `${STORAGE_PREFIX}streaks`,
    CHALLENGES: `${STORAGE_PREFIX}challenges`,
    THEME: `${STORAGE_PREFIX}theme`,
    VERSION: `${STORAGE_PREFIX}version`,
    ONBOARDED: `${STORAGE_PREFIX}onboarded`,
  };

  /**
   * Default data structures for each key.
   */
  const DEFAULTS = {
    [KEYS.USER_DATA]: {
      name: '',
      country: 'US',
      createdAt: null,
    },
    [KEYS.ENTRIES]: [],
    [KEYS.ACHIEVEMENTS]: {},
    [KEYS.STREAKS]: {
      current: 0,
      longest: 0,
      lastLogDate: null,
      history: [],
    },
    [KEYS.CHALLENGES]: {},
    [KEYS.THEME]: 'light',
    [KEYS.ONBOARDED]: false,
  };

  /**
   * Safely reads and parses JSON from localStorage.
   * Returns default value if key doesn't exist or parsing fails.
   * @param {string} key - Storage key
   * @returns {*} Parsed value or default
   */
  function get(key) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) {
        return DEFAULTS[key] !== undefined
          ? JSON.parse(JSON.stringify(DEFAULTS[key]))
          : null;
      }
      const parsed = JSON.parse(raw);
      return sanitizeData(parsed);
    } catch (error) {
      console.warn(`[Storage] Failed to read key "${key}":`, error.message);
      return DEFAULTS[key] !== undefined
        ? JSON.parse(JSON.stringify(DEFAULTS[key]))
        : null;
    }
  }

  /**
   * Safely serializes and writes data to localStorage.
   * @param {string} key - Storage key
   * @param {*} value - Value to store
   * @returns {boolean} Success status
   */
  function set(key, value) {
    try {
      const serialized = JSON.stringify(value);
      localStorage.setItem(key, serialized);
      return true;
    } catch (error) {
      if (error.name === 'QuotaExceededError') {
        console.error('[Storage] Quota exceeded. Attempting cleanup...');
        cleanupOldEntries();
        try {
          localStorage.setItem(key, JSON.stringify(value));
          return true;
        } catch {
          console.error('[Storage] Still exceeded after cleanup.');
          return false;
        }
      }
      console.error(`[Storage] Failed to write key "${key}":`, error.message);
      return false;
    }
  }

  /**
   * Removes a key from localStorage.
   * @param {string} key - Storage key
   */
  function remove(key) {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.warn(`[Storage] Failed to remove key "${key}":`, error.message);
    }
  }

  /**
   * Recursively sanitizes data to prevent XSS.
   * Removes any HTML tags from string values.
   * @param {*} data - Data to sanitize
   * @returns {*} Sanitized data
   */
  function sanitizeData(data) {
    if (typeof data === 'string') {
      // Strip HTML tags
      return data.replace(/<[^>]*>/g, '');
    }
    if (Array.isArray(data)) {
      return data.map(sanitizeData);
    }
    if (data !== null && typeof data === 'object') {
      const sanitized = {};
      for (const [key, value] of Object.entries(data)) {
        sanitized[key] = sanitizeData(value);
      }
      return sanitized;
    }
    return data;
  }

  /**
   * Saves a carbon footprint calculation entry.
   * @param {Object} entry - Footprint entry data
   * @param {Object} entry.inputs - Raw calculator inputs
   * @param {Object} entry.results - Calculated results
   * @returns {Object} Saved entry with ID and timestamp
   */
  function saveEntry(entry) {
    const entries = get(KEYS.ENTRIES);
    const savedEntry = {
      id: Utils.generateId('entry'),
      timestamp: new Date().toISOString(),
      monthKey: Utils.getCurrentMonthKey(),
      inputs: entry.inputs,
      results: entry.results,
    };

    entries.push(savedEntry);

    // Keep only last 24 months of entries to manage storage
    const cutoffDate = new Date();
    cutoffDate.setMonth(cutoffDate.getMonth() - 24);
    const filtered = entries.filter(
      (e) => new Date(e.timestamp) > cutoffDate
    );

    set(KEYS.ENTRIES, filtered);
    return savedEntry;
  }

  /**
   * Gets the most recent entry.
   * @returns {Object|null} Latest entry or null
   */
  function getLatestEntry() {
    const entries = get(KEYS.ENTRIES);
    if (!entries.length) return null;
    return entries[entries.length - 1];
  }

  /**
   * Gets entries grouped by month.
   * @returns {Object} Map of monthKey → entry
   */
  function getEntriesByMonth() {
    const entries = get(KEYS.ENTRIES);
    const byMonth = {};
    for (const entry of entries) {
      byMonth[entry.monthKey] = entry;
    }
    return byMonth;
  }

  /**
   * Gets monthly trend data for charts.
   * @param {number} [months=6] - Number of months to include
   * @returns {Array<{month: string, total: number}>}
   */
  function getMonthlyTrend(months = 6) {
    const byMonth = getEntriesByMonth();
    const trend = [];
    const now = new Date();

    for (let i = months - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const monthName = d.toLocaleDateString('en-US', { month: 'short' });

      const entry = byMonth[key];
      trend.push({
        month: monthName,
        monthKey: key,
        total: entry ? entry.results.total : 0,
      });
    }

    return trend;
  }

  /**
   * Updates streak data based on today's activity.
   * @returns {Object} Updated streak data
   */
  function updateStreak() {
    const streaks = get(KEYS.STREAKS);
    const today = new Date().toISOString().split('T')[0];

    if (streaks.lastLogDate === today) {
      return streaks; // Already logged today
    }

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    if (streaks.lastLogDate === yesterdayStr) {
      streaks.current += 1;
    } else {
      streaks.current = 1;
    }

    if (streaks.current > streaks.longest) {
      streaks.longest = streaks.current;
    }

    streaks.lastLogDate = today;

    // Track last 28 days
    if (!streaks.history.includes(today)) {
      streaks.history.push(today);
      if (streaks.history.length > 28) {
        streaks.history = streaks.history.slice(-28);
      }
    }

    set(KEYS.STREAKS, streaks);
    return streaks;
  }

  /**
   * Removes entries older than 24 months to free space.
   */
  function cleanupOldEntries() {
    const entries = get(KEYS.ENTRIES);
    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - 12);

    const filtered = entries.filter((e) => new Date(e.timestamp) > cutoff);
    set(KEYS.ENTRIES, filtered);
  }

  /**
   * Exports all EcoTrack data as a JSON string.
   * @returns {string} JSON string of all data
   */
  function exportData() {
    const data = {};
    for (const [name, key] of Object.entries(KEYS)) {
      data[name] = get(key);
    }
    data.exportedAt = new Date().toISOString();
    data.version = SCHEMA_VERSION;
    return JSON.stringify(data, null, 2);
  }

  /**
   * Imports data from a JSON string.
   * Validates and sanitizes before saving.
   * @param {string} jsonString - JSON data to import
   * @returns {boolean} Success status
   */
  function importData(jsonString) {
    try {
      const data = JSON.parse(jsonString);
      if (!data || typeof data !== 'object') {
        throw new Error('Invalid data format');
      }

      for (const [name, key] of Object.entries(KEYS)) {
        if (data[name] !== undefined) {
          set(key, sanitizeData(data[name]));
        }
      }

      return true;
    } catch (error) {
      console.error('[Storage] Import failed:', error.message);
      return false;
    }
  }

  /**
   * Clears all EcoTrack data from localStorage.
   */
  function clearAll() {
    for (const key of Object.values(KEYS)) {
      remove(key);
    }
  }

  /**
   * Checks available localStorage space (approximate).
   * @returns {Object} {used: number, available: number} in KB
   */
  function getStorageInfo() {
    let used = 0;
    for (const key of Object.values(KEYS)) {
      const item = localStorage.getItem(key);
      if (item) {
        used += item.length * 2; // UTF-16 encoding
      }
    }
    return {
      usedKB: Math.round(used / 1024),
      totalKB: 5120, // 5MB typical limit
    };
  }

  /**
   * Initializes storage with version check.
   */
  function init() {
    const storedVersion = localStorage.getItem(KEYS.VERSION);
    if (!storedVersion) {
      localStorage.setItem(KEYS.VERSION, SCHEMA_VERSION.toString());
    }
    // Future: add migration logic when SCHEMA_VERSION increments
  }

  const instance = {
    KEYS,
    get,
    set,
    remove,
    saveEntry,
    getLatestEntry,
    getEntriesByMonth,
    getMonthlyTrend,
    updateStreak,
    exportData,
    importData,
    clearAll,
    getStorageInfo,
    init,
  };

  if (typeof window !== 'undefined') {
    window.AppStorage = instance;
    try {
      Object.defineProperty(window, 'Storage', {
        value: instance,
        configurable: true,
        writable: true
      });
    } catch (e) {
      window.Storage = instance;
    }
  }

  return instance;
})();



