/**
 * EcoTrack Carbon Calculator Engine
 * Calculates personal carbon footprint using scientifically-backed emission factors.
 * Sources: EPA (US), DEFRA (UK), GHG Protocol, IPCC AR6.
 * @module calculator
 */

'use strict';

const Calculator = (() => {
  /**
   * Emission factors database (kg CO₂e per unit).
   * All factors are annual unless noted otherwise.
   *
   * Sources:
   * - EPA GHG Equivalencies: https://www.epa.gov/energy/greenhouse-gas-equivalencies-calculator
   * - DEFRA 2024 conversion factors: https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2024
   * - IPCC AR6 WG3 Chapter 5 (Transport), Chapter 9 (Buildings)
   */
  const EMISSION_FACTORS = {
    transport: {
      /** kg CO₂e per km driven */
      car: {
        petrol: 0.192,       // Average petrol car (DEFRA 2024)
        diesel: 0.171,       // Average diesel car
        hybrid: 0.110,       // Plug-in hybrid
        electric: 0.053,     // BEV (grid average)
        none: 0,
      },
      /** kg CO₂e per km */
      publicTransit: {
        bus: 0.089,          // Average local bus (DEFRA)
        train: 0.041,        // National rail average
        subway: 0.033,       // Metro/subway average
      },
      /** kg CO₂e per flight */
      flights: {
        domestic: 255,       // ~500 km average domestic flight
        shortHaul: 600,      // ~1500 km
        longHaul: 1800,      // ~6000 km+ (economy)
      },
    },
    energy: {
      /** kg CO₂e per kWh */
      electricity: 0.417,    // US grid average (EPA eGRID 2023)
      /** kg CO₂e per kWh */
      naturalGas: 0.203,     // Natural gas (DEFRA)
      /** Multiplier for heating type */
      heatingMultiplier: {
        gas: 1.0,
        electric: 0.8,
        heatPump: 0.35,
        oil: 1.3,
        wood: 0.1,
        none: 0,
      },
      /** Solar panel offset percentage */
      solarOffset: 0.6,     // Average solar generation offset
    },
    diet: {
      /** kg CO₂e per year by diet type */
      type: {
        heavyMeat: 3300,     // Daily meat eater
        mediumMeat: 2500,    // Meat 3-5x per week
        lightMeat: 1900,     // Meat 1-2x per week
        pescatarian: 1700,   // Fish, no meat
        vegetarian: 1400,    // No meat or fish
        vegan: 1100,         // No animal products
      },
      /** Additional factors */
      localFood: -200,      // Annual reduction for buying local (kg CO₂e)
      organicFood: -150,    // Annual reduction for organic preference
      foodWaste: {
        low: 0,             // Minimal waste
        average: 200,       // Average food waste
        high: 500,          // High food waste
      },
    },
    lifestyle: {
      /** kg CO₂e per year */
      shopping: {
        minimal: 200,       // Very low consumer
        average: 800,       // Average consumer
        frequent: 1500,     // Frequent shopper
        excessive: 2500,    // Fast fashion / excessive
      },
      /** Annual reduction for recycling (kg CO₂e) */
      recycling: {
        none: 300,          // No recycling (adds waste emissions)
        some: 100,          // Recycles sometimes
        most: 0,            // Recycles most items
        all: -200,          // Full recycling + composting
      },
      /** kg CO₂e per year for digital */
      digital: {
        low: 100,           // Light internet user
        average: 300,       // Average streaming/gaming
        heavy: 600,         // Heavy streamer/gamer
      },
    },
  };

  /**
   * National and global average footprints for comparison.
   * Source: Global Carbon Atlas, World Bank (2023 data)
   */
  const AVERAGES = {
    global: 4700,          // kg CO₂e per person per year (world average)
    US: 15200,
    UK: 5500,
    EU: 6800,
    India: 1900,
    China: 7600,
    Japan: 8500,
    Australia: 15000,
    Canada: 14200,
    Brazil: 2200,
  };

  /**
   * Default calculator inputs.
   */
  const DEFAULT_INPUTS = {
    // Transport
    carType: 'petrol',
    carKmPerWeek: 150,
    publicTransitKmPerWeek: 20,
    publicTransitType: 'bus',
    domesticFlightsPerYear: 2,
    shortHaulFlightsPerYear: 1,
    longHaulFlightsPerYear: 0,

    // Energy
    electricityKwhPerMonth: 900,
    gasKwhPerMonth: 500,
    heatingType: 'gas',
    hasSolarPanels: false,

    // Diet
    dietType: 'mediumMeat',
    buyLocal: false,
    buyOrganic: false,
    foodWaste: 'average',

    // Lifestyle
    shoppingHabit: 'average',
    recyclingHabit: 'some',
    digitalUsage: 'average',
  };

  /**
   * Validates and sanitizes calculator inputs.
   * @param {Object} rawInputs - User-provided inputs
   * @returns {Object} Validated inputs with defaults for missing values
   */
  function validateInputs(rawInputs) {
    const inputs = { ...DEFAULT_INPUTS };

    if (!rawInputs || typeof rawInputs !== 'object') {
      return inputs;
    }

    // Transport validation
    if (rawInputs.carType && EMISSION_FACTORS.transport.car[rawInputs.carType] !== undefined) {
      inputs.carType = rawInputs.carType;
    }
    inputs.carKmPerWeek = Utils.clamp(Utils.toPositiveNumber(rawInputs.carKmPerWeek), 0, 2000);

    if (rawInputs.publicTransitType && EMISSION_FACTORS.transport.publicTransit[rawInputs.publicTransitType]) {
      inputs.publicTransitType = rawInputs.publicTransitType;
    }
    inputs.publicTransitKmPerWeek = Utils.clamp(Utils.toPositiveNumber(rawInputs.publicTransitKmPerWeek), 0, 1000);

    inputs.domesticFlightsPerYear = Utils.clamp(Utils.toPositiveNumber(rawInputs.domesticFlightsPerYear), 0, 100);
    inputs.shortHaulFlightsPerYear = Utils.clamp(Utils.toPositiveNumber(rawInputs.shortHaulFlightsPerYear), 0, 50);
    inputs.longHaulFlightsPerYear = Utils.clamp(Utils.toPositiveNumber(rawInputs.longHaulFlightsPerYear), 0, 30);

    // Energy validation
    inputs.electricityKwhPerMonth = Utils.clamp(Utils.toPositiveNumber(rawInputs.electricityKwhPerMonth), 0, 5000);
    inputs.gasKwhPerMonth = Utils.clamp(Utils.toPositiveNumber(rawInputs.gasKwhPerMonth), 0, 5000);

    if (rawInputs.heatingType && EMISSION_FACTORS.energy.heatingMultiplier[rawInputs.heatingType] !== undefined) {
      inputs.heatingType = rawInputs.heatingType;
    }
    inputs.hasSolarPanels = Boolean(rawInputs.hasSolarPanels);

    // Diet validation
    if (rawInputs.dietType && EMISSION_FACTORS.diet.type[rawInputs.dietType] !== undefined) {
      inputs.dietType = rawInputs.dietType;
    }
    inputs.buyLocal = Boolean(rawInputs.buyLocal);
    inputs.buyOrganic = Boolean(rawInputs.buyOrganic);

    if (rawInputs.foodWaste && EMISSION_FACTORS.diet.foodWaste[rawInputs.foodWaste] !== undefined) {
      inputs.foodWaste = rawInputs.foodWaste;
    }

    // Lifestyle validation
    if (rawInputs.shoppingHabit && EMISSION_FACTORS.lifestyle.shopping[rawInputs.shoppingHabit] !== undefined) {
      inputs.shoppingHabit = rawInputs.shoppingHabit;
    }
    if (rawInputs.recyclingHabit && EMISSION_FACTORS.lifestyle.recycling[rawInputs.recyclingHabit] !== undefined) {
      inputs.recyclingHabit = rawInputs.recyclingHabit;
    }
    if (rawInputs.digitalUsage && EMISSION_FACTORS.lifestyle.digital[rawInputs.digitalUsage] !== undefined) {
      inputs.digitalUsage = rawInputs.digitalUsage;
    }

    return inputs;
  }

  /**
   * Calculates carbon footprint from validated inputs.
   * @param {Object} rawInputs - Calculator form inputs
   * @returns {Object} Detailed breakdown by category and total
   */
  function calculateFootprint(rawInputs) {
    const inputs = validateInputs(rawInputs);
    const breakdown = {};

    // ── Transport ──────────────────────────────────────────
    const carAnnualKm = inputs.carKmPerWeek * 52;
    const carEmissions = carAnnualKm * EMISSION_FACTORS.transport.car[inputs.carType];

    const transitAnnualKm = inputs.publicTransitKmPerWeek * 52;
    const transitEmissions = transitAnnualKm * EMISSION_FACTORS.transport.publicTransit[inputs.publicTransitType];

    const flightEmissions =
      inputs.domesticFlightsPerYear * EMISSION_FACTORS.transport.flights.domestic +
      inputs.shortHaulFlightsPerYear * EMISSION_FACTORS.transport.flights.shortHaul +
      inputs.longHaulFlightsPerYear * EMISSION_FACTORS.transport.flights.longHaul;

    breakdown.transport = {
      car: Math.round(carEmissions),
      publicTransit: Math.round(transitEmissions),
      flights: Math.round(flightEmissions),
      total: Math.round(carEmissions + transitEmissions + flightEmissions),
    };

    // ── Home Energy ────────────────────────────────────────
    let electricityEmissions = inputs.electricityKwhPerMonth * 12 * EMISSION_FACTORS.energy.electricity;
    if (inputs.hasSolarPanels) {
      electricityEmissions *= (1 - EMISSION_FACTORS.energy.solarOffset);
    }

    const gasEmissions = inputs.gasKwhPerMonth * 12 * EMISSION_FACTORS.energy.naturalGas;
    const heatingMultiplier = EMISSION_FACTORS.energy.heatingMultiplier[inputs.heatingType];

    breakdown.energy = {
      electricity: Math.round(electricityEmissions),
      gas: Math.round(gasEmissions * heatingMultiplier),
      total: Math.round(electricityEmissions + gasEmissions * heatingMultiplier),
    };

    // ── Diet ───────────────────────────────────────────────
    let dietEmissions = EMISSION_FACTORS.diet.type[inputs.dietType];
    if (inputs.buyLocal) dietEmissions += EMISSION_FACTORS.diet.localFood;
    if (inputs.buyOrganic) dietEmissions += EMISSION_FACTORS.diet.organicFood;
    dietEmissions += EMISSION_FACTORS.diet.foodWaste[inputs.foodWaste];

    breakdown.diet = {
      food: Math.round(Math.max(dietEmissions, 0)),
      total: Math.round(Math.max(dietEmissions, 0)),
    };

    // ── Lifestyle ──────────────────────────────────────────
    const shoppingEmissions = EMISSION_FACTORS.lifestyle.shopping[inputs.shoppingHabit];
    const recyclingEmissions = EMISSION_FACTORS.lifestyle.recycling[inputs.recyclingHabit];
    const digitalEmissions = EMISSION_FACTORS.lifestyle.digital[inputs.digitalUsage];

    breakdown.lifestyle = {
      shopping: Math.round(shoppingEmissions),
      recycling: Math.round(recyclingEmissions),
      digital: Math.round(digitalEmissions),
      total: Math.round(shoppingEmissions + recyclingEmissions + digitalEmissions),
    };

    // ── Total ──────────────────────────────────────────────
    const total = breakdown.transport.total + breakdown.energy.total +
                  breakdown.diet.total + breakdown.lifestyle.total;

    return {
      breakdown,
      total: Math.round(total),
      inputs,
      calculatedAt: new Date().toISOString(),
    };
  }

  /**
   * Calculates real-world equivalencies for a given CO₂ amount.
   * @param {number} totalKg - Total kg CO₂e per year
   * @returns {Object} Equivalency values
   */
  function calculateEquivalents(totalKg) {
    return {
      /** Number of mature trees needed to offset annually */
      treesNeeded: Math.round(totalKg / 22),          // ~22 kg CO₂ per tree per year (EPA)
      /** Equivalent driving distance in km */
      drivingKm: Math.round(totalKg / 0.192),         // Petrol car average
      /** Equivalent smartphone charges */
      phoneCharges: Math.round(totalKg / 0.008),      // ~8g CO₂ per charge
      /** Equivalent hours of streaming */
      streamingHours: Math.round(totalKg / 0.036),    // ~36g CO₂ per hour (IEA)
      /** Equivalent economy flights London-NYC */
      flights: Math.round((totalKg / 1800) * 10) / 10, // Round to 1 decimal
      /** Equivalent LED bulbs running for a year */
      ledBulbYears: Math.round(totalKg / 7.5),        // ~7.5 kg per 10W LED for a year
    };
  }

  /**
   * Compares user footprint against averages.
   * @param {number} userTotal - User's total footprint (kg CO₂e/year)
   * @param {string} [country='US'] - Country code for comparison
   * @returns {Object} Comparison data
   */
  function compareToAverages(userTotal, country = 'US') {
    const nationalAvg = AVERAGES[country] || AVERAGES.global;

    return {
      user: userTotal,
      national: nationalAvg,
      global: AVERAGES.global,
      vsNational: Math.round(((userTotal - nationalAvg) / nationalAvg) * 100),
      vsGlobal: Math.round(((userTotal - AVERAGES.global) / AVERAGES.global) * 100),
      nationalLabel: country,
    };
  }

  /**
   * Gets the category color for charts.
   * @param {string} category - Category name
   * @returns {string} CSS color variable reference
   */
  function getCategoryColor(category) {
    const colors = {
      transport: '#10b981',
      energy: '#0ea5e9',
      diet: '#f59e0b',
      lifestyle: '#8b5cf6',
    };
    return colors[category] || '#64748b';
  }

  /**
   * Gets category icon emoji.
   * @param {string} category - Category name
   * @returns {string} Emoji
   */
  function getCategoryIcon(category) {
    const icons = {
      transport: '🚗',
      energy: '⚡',
      diet: '🍽️',
      lifestyle: '🛍️',
    };
    return icons[category] || '📊';
  }

  const instance = {
    EMISSION_FACTORS,
    AVERAGES,
    DEFAULT_INPUTS,
    validateInputs,
    calculateFootprint,
    calculateEquivalents,
    compareToAverages,
    getCategoryColor,
    getCategoryIcon,
  };

  if (typeof window !== 'undefined') {
    window.Calculator = instance;
  }

  return instance;
})();

