/* ══════════════════════════════════════════════════════════
   js/declination-oscillator.js  —  Planetary Declination Analysis
   La Terza Dimensione: Monitora declinazione Nord/Sud dei pianeti
   
   CONCEPT:
   - La declinazione è la "latitudine" celeste (non la longitudine zodiacale)
   - Varia da -23.44° (Sud massimo) a +23.44° (Nord massimo)
   - I punti di inversione (max/min) spesso coincidono con top/bottom nel prezzo
   - Luna e Marte sono i più significativi per il trading intraday
   ══════════════════════════════════════════════════════════ */

const DeclinationOscillator = (() => {

  // ── Constants ──────────────────────────────────────────
  
  // Obliquità dell'eclittica (inclinazione asse Terra)
  const EPSILON = 23.4392911; // gradi
  const RAD = Math.PI / 180;
  const DEG = 180 / Math.PI;

  // Pianeti principali per il trading (veloci e significativi)
  const FAST_PLANETS = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars'];
  
  // Cache per le declinazioni storiche
  let declinationCache = {
    lastUpdate: 0,
    data: {}
  };

  const CACHE_TTL_MS = 60000; // 1 minuto

  // ── Calcolo della Declinazione ────────────────────────

  /**
   * Calcola la declinazione di un pianeta data la sua longitudine eclittica
   * Formula: δ = arcsin(sin(ε) × sin(λ))
   * 
   * @param {number} eclipticLongitude - longitudine eclittica in gradi
   * @returns {number} declinazione in gradi (-23.44 a +23.44)
   */
  function calculateDeclination(eclipticLongitude) {
    const lon = (eclipticLongitude * RAD);
    const epsilon = EPSILON * RAD;
    
    // δ = arcsin(sin(ε) × sin(λ))
    const decl = Math.asin(Math.sin(epsilon) * Math.sin(lon)) * DEG;
    
    return parseFloat(decl.toFixed(2));
  }

  /**
   * Determina se un pianeta è a massima declinazione Nord (>22°)
   */
  function isMaxNorth(declination) {
    return declination > 22;
  }

  /**
   * Determina se un pianeta è a massima declinazione Sud (<-22°)
   */
  function isMaxSouth(declination) {
    return declination < -22;
  }

  /**
   * Calcola il trend della declinazione confrontando due istanti
   * @returns {string} 'up', 'down', o 'turning'
   */
  function getTrend(declNow, declPrev) {
    const diff = declNow - declPrev;
    if (Math.abs(diff) < 0.1) return 'turning';
    if (diff > 0) return 'up';
    return 'down';
  }

  /**
   * Calcola la velocità di cambio della declinazione (°/ora)
   */
  function getVelocity(declNow, declPrev, minutesApart = 1) {
    return ((declNow - declPrev) / minutesApart) * 60; // °/ora
  }

  // ── Public API ─────────────────────────────────────────

  /**
   * Ottiene i dati di declinazione per un insieme di pianeti a una certa data
   * @param {Array} planets - array di pianeti da Ephemeris.getPlanets()
   * @param {Date} date - data/ora
   * @returns {Array} array di oggetti declinazione
   */
  function getPlanetDeclinotions(planets, date) {
    if (!planets || planets.length === 0) return [];

    // Calcola declinazioni precedenti (1 minuto prima) per trend
    const prevDate = new Date(date.getTime() - 60000);
    const prevPlanets = Ephemeris?.getPlanets?.(prevDate) || [];

    const declinationData = planets
      .filter(p => FAST_PLANETS.includes(p.name))
      .map(p => {
        const decl = calculateDeclination(p.lon);
        
        // Trova il pianeta precedente per calcolare il trend
        const prevP = prevPlanets.find(pp => pp.name === p.name);
        const prevDecl = prevP ? calculateDeclination(prevP.lon) : decl;
        
        const trend = getTrend(decl, prevDecl);
        const velocity = getVelocity(decl, prevDecl, 1); // 1 minuto dopo

        return {
          name: p.name,
          icon: p.icon,
          color: p.color,
          declination: decl,
          prevDeclination: prevDecl,
          trend,              // 'up', 'down', 'turning'
          velocity,           // °/ora
          isMaxNorth: isMaxNorth(decl),
          isMaxSouth: isMaxSouth(decl),
          isTurning: Math.abs(velocity) < 0.05,
          timestamp: date.getTime()
        };
      });

    return declinationData;
  }

  /**
   * Ottiene il "composito" - declinazione media dei pianeti veloci
   * Utile per vedere il trend complessivo del sistema
   */
  function getCompositeOscillator(planets, date) {
    const declines = getPlanetDeclinotions(planets, date);
    
    if (declines.length === 0) {
      return {
        value: 0,
        trend: 'neutral',
        components: []
      };
    }

    // Media ponderata: Moon (40%), Mercury (20%), Venus (15%), Mars (15%), Sun (10%)
    const weights = {
      'Moon': 0.40,
      'Mercury': 0.20,
      'Venus': 0.15,
      'Mars': 0.15,
      'Sun': 0.10
    };

    let weighted = 0;
    let totalWeight = 0;

    declines.forEach(d => {
      const w = weights[d.name] || 0.1;
      weighted += d.declination * w;
      totalWeight += w;
    });

    const composite = totalWeight > 0 ? weighted / totalWeight : 0;

    return {
      value: parseFloat(composite.toFixed(2)),
      trend: getTrend(composite, 0),
      components: declines,
      timestamp: date.getTime()
    };
  }

  /**
   * Analizza inversioni (turning points) nei dati di declinazione
   * Utile per identificare potential reversals
   */
  function detectTurningPoints(declinationHistory) {
    if (declinationHistory.length < 3) return [];

    const turningPoints = [];

    for (let i = 1; i < declinationHistory.length - 1; i++) {
      const prev = declinationHistory[i - 1];
      const curr = declinationHistory[i];
      const next = declinationHistory[i + 1];

      // Detect local maximum (prev < curr > next)
      if (prev.value < curr.value && curr.value > next.value) {
        turningPoints.push({
          type: 'maximum',
          index: i,
          value: curr.value,
          time: new Date(curr.timestamp),
          severity: Math.abs(curr.value) // più estremo = più importante
        });
      }

      // Detect local minimum (prev > curr < next)
      if (prev.value > curr.value && curr.value < next.value) {
        turningPoints.push({
          type: 'minimum',
          index: i,
          value: curr.value,
          time: new Date(curr.timestamp),
          severity: Math.abs(curr.value)
        });
      }
    }

    return turningPoints;
  }

  /**
   * Genera un segnale di trading basato sulla declinazione
   * @returns {Object} { signal: 'BULLISH'|'BEARISH'|'NEUTRAL', confidence: 0-100, reason: string }
   */
  function generateSignal(planets, date) {
    const composite = getCompositeOscillator(planets, date);
    const components = composite.components;

    // Conteggio di pianeti in movimento verso Nord
    const northMoving = components.filter(c => c.trend === 'up').length;
    const southMoving = components.filter(c => c.trend === 'down').length;

    // Pianeti agli estremi
    const atMaxNorth = components.filter(c => c.isMaxNorth).length;
    const atMaxSouth = components.filter(c => c.isMaxSouth).length;

    let signal = 'NEUTRAL';
    let confidence = 50;
    let reason = '';

    // Logica segnali
    if (northMoving > southMoving && composite.value > 10) {
      signal = 'BULLISH';
      confidence = 60 + northMoving * 5;
      reason = `Declination rising (${northMoving} planets moving North). Composite at +${composite.value.toFixed(1)}°`;
    } else if (southMoving > northMoving && composite.value < -10) {
      signal = 'BEARISH';
      confidence = 60 + southMoving * 5;
      reason = `Declination falling (${southMoving} planets moving South). Composite at ${composite.value.toFixed(1)}°`;
    } else if (atMaxNorth >= 2) {
      signal = 'NEUTRAL'; // Estremità - spesso precede inversione
      confidence = 70;
      reason = `Multiple planets at max North declination. Potential reversal point.`;
    } else if (atMaxSouth >= 2) {
      signal = 'NEUTRAL';
      confidence = 70;
      reason = `Multiple planets at max South declination. Potential reversal point.`;
    } else {
      reason = `Declinatio in equilibrium. Composite at ${composite.value.toFixed(1)}°`;
    }

    // Cap confidence
    confidence = Math.min(99, Math.max(1, Math.round(confidence)));

    return {
      signal,
      confidence,
      reason,
      composite: composite.value,
      northMoving,
      southMoving,
      timestamp: date.getTime()
    };
  }

  /**
   * Ritorna il testo per la visualizzazione trend
   */
  function getTrendText(trend) {
    switch (trend) {
      case 'up': return 'ASC';
      case 'down': return 'DESC';
      case 'turning': return 'TURN';
      default: return 'FLAT';
    }
  }

  /**
   * Ritorna il colore per la visualizzazione
   */
  function getTrendColor(declination) {
    if (declination > 15) return '#26a69a'; // Green for North
    if (declination < -15) return '#ef5350'; // Red for South
    if (declination > 5) return '#a5d6a7'; // Light green
    if (declination < -5) return '#ef9a9a'; // Light red
    return '#b0bec5'; // Gray for neutral
  }

  return {
    getPlanetDeclinotions,
    getCompositeOscillator,
    detectTurningPoints,
    generateSignal,
    getTrendText,
    getTrendColor,
    calculateDeclination,
    isMaxNorth,
    isMaxSouth,
    FAST_PLANETS,
    EPSILON
  };

})();

// Make globally accessible
window.DeclinationOscillator = DeclinationOscillator;
console.log('[DeclinationOscillator] Module loaded');
