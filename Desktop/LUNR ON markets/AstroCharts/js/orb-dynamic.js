/* ══════════════════════════════════════════════════════════
   js/orb-dynamic.js  —  Dynamic Orb System
   Calculates variable orbs based on planetary velocity
   and signal relevance over time. Replaces fixed orb approach.
   ══════════════════════════════════════════════════════════ */

const OrbDynamic = (() => {

  // Configuration
  const CONFIG = {
    minOrbDegrees: 0.3,          // Minimum orb (for fast planets)
    maxOrbDegrees: 2.0,          // Maximum orb (for slow planets)
    baseOrbDegrees: 1.0,         // Reference orb
    velocityFactor: 0.5,         // How much velocity affects orb
    relevanceFactor: 0.8,        // How much signal strength affects orb
    timeDecayFactor: 0.05,       // How quickly orb expires over days
    orbitPeriodDays: {
      Sun:     null,   // No daily motion for analysis
      Moon:    29.53,  // Synodic month
      Mercury: 87.97,  // Mercury orbital period
      Venus:   224.7,
      Mars:    687,
      Jupiter: 4331,
      Saturn:  10747,
      Uranus:  30667,
      Neptune: 60190,
      Pluto:   90553
    }
  };

  // Cached orbs per planet
  let orbCache = {};
  let velocityCache = {};

  /**
   * Calculate daily motion (degrees/day) for each planet
   * Based on synodic period for heliocentric (Sun-relative) speeds
   * Faster planets (Moon, Mercury) have higher daily motion
   * @param {string} planetName - Name of planet
   * @returns {number} Daily motion in degrees
   */
  function calculateDailyMotion(planetName) {
    const period = CONFIG.orbitPeriodDays[planetName];
    if (!period) return 0;

    // Daily motion = 360 degrees / orbital period
    return 360 / period;
  }

  /**
   * Get planetary velocity relative to observer (Earth)
   * @param {Object} planet - Planet data { name, longitude, ... }
   * @param {Object} prevPlanet - Previous planet state (24h earlier)
   * @returns {number} Velocity in degrees/day
   */
  function getPlanetVelocity(planet, prevPlanet = null) {
    if (!prevPlanet) {
      // Use theoretical daily motion as fallback
      return calculateDailyMotion(planet.name);
    }

    // Actual velocity from observed position change
    let delta = planet.longitude - prevPlanet.longitude;

    // Normalize to -180 to +180
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;

    return Math.abs(delta);
  }

  /**
   * Calculate relative velocity factor (0-1)
   * Faster planets → smaller orbs, slower planets → larger orbs
   * Moon (fast, ~13°/day) → small orb
   * Saturn (slow, ~0.03°/day) → large orb
   */
  function getVelocityFactor(velocity) {
    const minVelocity = 0.01;  // Slowest (Pluto)
    const maxVelocity = 15;    // Fastest (Moon)

    const normalized = Math.max(minVelocity, Math.min(maxVelocity, velocity));
    // Inverse: high velocity → low factor (smaller orb)
    const factor = 1 - (Math.log(normalized) / Math.log(maxVelocity));

    return Math.max(0, Math.min(1, factor));
  }

  /**
   * Calculate dynamic orb for planet pair
   * @param {Object} planet1 - First planet
   * @param {Object} planet2 - Second planet
   * @param {string} aspectType - 'conjunction', 'opposition', 'square', 'trine', 'sextile'
   * @param {number} signalStrength - 0-1, how strong is the signal
   * @param {number} daysFromPeak - How many days from exact aspect (for time decay)
   * @returns {Object} { minOrb, baseOrb, maxOrb, current, velocity, relevance, decay }
   */
  function calculateDynamicOrb(planet1, planet2, aspectType = 'conjunction', signalStrength = 0.7, daysFromPeak = 0) {
    
    // Get velocities
    const v1 = getPlanetVelocity(planet1);
    const v2 = getPlanetVelocity(planet2);
    const relativeVelocity = (v1 + v2) / 2;

    // Velocity factor: faster planets → smaller orb
    const velocityFactor = getVelocityFactor(relativeVelocity);

    // Aspect-specific base orbs
    const aspectOrbFactors = {
      conjunction: 1.0,
      opposition: 1.0,
      square: 0.85,
      trine: 0.85,
      sextile: 0.65,
      quincunx: 0.5,
      semisextile: 0.4
    };

    const aspectFactor = aspectOrbFactors[aspectType] || 1.0;

    // Time decay: aspect gets tighter as it approaches exactness
    // Peak strength at daysFromPeak = 0, decays on either side
    const timeDecay = Math.exp(-CONFIG.timeDecayFactor * Math.abs(daysFromPeak));

    // Signal relevance factor: strong signals get wider orbs
    const relevanceFactor = Math.max(0.3, signalStrength);

    // Calculate orb
    const baseOrb = CONFIG.baseOrbDegrees * aspectFactor;
    
    // Velocity component: faster → narrower orb
    const velocityAdjustment = baseOrb * (velocityFactor - 0.5) * CONFIG.velocityFactor;
    
    // Relevance component: stronger signals → wider orb to catch moves
    const relevanceAdjustment = baseOrb * (relevanceFactor - 0.5) * CONFIG.relevanceFactor;

    let currentOrb = baseOrb - velocityAdjustment + relevanceAdjustment;
    currentOrb *= timeDecay;

    // Clamp to min/max
    currentOrb = Math.max(CONFIG.minOrbDegrees, Math.min(CONFIG.maxOrbDegrees, currentOrb));

    return {
      minOrb: CONFIG.minOrbDegrees,
      maxOrb: CONFIG.maxOrbDegrees,
      baseOrb: baseOrb.toFixed(3),
      currentOrb: currentOrb.toFixed(3),
      velocity: relativeVelocity.toFixed(2),
      velocityFactor: velocityFactor.toFixed(2),
      signalStrength: (signalStrength * 100).toFixed(0),
      relevanceFactor: relevanceFactor.toFixed(2),
      timeDecay: timeDecay.toFixed(3),
      daysFromPeak,
      aspectType,
      adjustments: {
        velocity: velocityAdjustment.toFixed(3),
        relevance: relevanceAdjustment.toFixed(3)
      }
    };
  }

  /**
   * Check if two planets are in aspect using dynamic orb
   * @param {Object} planet1 - First planet { longitude, ... }
   * @param {Object} planet2 - Second planet { longitude, ... }
   * @param {Array} applicableAspects - Aspects to check e.g., [0, 90, 180] (conjunction, square, opposition)
   * @param {Object} options - { signalStrength, daysFromPeak, velocityData }
   * @returns {Array} Matched aspects with dynamic orbs
   */
  function findAspectsWithDynamicOrb(planet1, planet2, applicableAspects = [0, 90, 180], options = {}) {
    const {
      signalStrength = 0.7,
      daysFromPeak = 0,
      velocityData = {}
    } = options;

    const matches = [];
    const delta = Math.abs(planet1.longitude - planet2.longitude);

    // Normalize to 0-180
    let normalizedDelta = delta > 180 ? 360 - delta : delta;

    // Check each aspect type
    applicableAspects.forEach(aspectDegree => {
      const aspectName = {
        0: 'conjunction',
        30: 'semisextile',
        60: 'sextile',
        90: 'square',
        120: 'trine',
        150: 'quincunx',
        180: 'opposition'
      }[aspectDegree] || `custom_${aspectDegree}`;

      const orbData = calculateDynamicOrb(planet1, planet2, aspectName, signalStrength, daysFromPeak);
      const currentOrb = parseFloat(orbData.currentOrb);

      // Check if within orb
      let orbDiff = Math.abs(normalizedDelta - aspectDegree);
      if (orbDiff > 180) orbDiff = 360 - orbDiff;

      if (orbDiff <= currentOrb) {
        matches.push({
          planet1: planet1.name,
          planet2: planet2.name,
          aspect: aspectName,
          aspectDegree,
          orb: orbDiff.toFixed(3),
          orbData,
          isApplying: normalizedDelta < aspectDegree,  // Approaching
          isSeparating: normalizedDelta > aspectDegree  // Leaving
        });
      }
    });

    return matches;
  }

  /**
   * Get all aspects between planet array with dynamic orbs
   * @param {Array} planets - Array of planet objects
   * @param {Object} options - Configuration options
   * @returns {Array} All matched aspects
   */
  function getAllAspectsDynamic(planets, options = {}) {
    const {
      applicableAspects = [0, 60, 90, 120, 180],
      signalStrength = 0.7,
      daysFromPeak = 0
    } = options;

    const allAspects = [];

    for (let i = 0; i < planets.length; i++) {
      for (let j = i + 1; j < planets.length; j++) {
        const aspects = findAspectsWithDynamicOrb(
          planets[i],
          planets[j],
          applicableAspects,
          { signalStrength, daysFromPeak }
        );
        allAspects.push(...aspects);
      }
    }

    return allAspects;
  }

  /**
   * Get orb statistics for rendering/debugging
   * @param {Array} aspects - Aspects array from getAllAspectsDynamic
   * @returns {Object} Statistics
   */
  function getOrbStatistics(aspects) {
    if (aspects.length === 0) {
      return { avgOrb: 0, minOrb: 0, maxOrb: 0, count: 0, applying: 0, separating: 0 };
    }

    const orbs = aspects.map(a => parseFloat(a.orbData.currentOrb));
    const avgOrb = orbs.reduce((a, b) => a + b) / orbs.length;

    return {
      count: aspects.length,
      avgOrb: avgOrb.toFixed(3),
      minOrb: Math.min(...orbs).toFixed(3),
      maxOrb: Math.max(...orbs).toFixed(3),
      applying: aspects.filter(a => a.isApplying).length,
      separating: aspects.filter(a => a.isSeparating).length
    };
  }

  /**
   * Export orb configuration and cache
   */
  function exportConfig() {
    return {
      config: CONFIG,
      velocityCache,
      orbCache,
      timestamp: new Date().toISOString()
    };
  }

  // ── Public API ─────────────────────────────────────────
  return {
    calculateDynamicOrb,
    findAspectsWithDynamicOrb,
    getAllAspectsDynamic,
    getOrbStatistics,
    getPlanetVelocity,
    calculateDailyMotion,
    getVelocityFactor,
    exportConfig,
    config: CONFIG,
    get cache() { return orbCache; }
  };

})();
