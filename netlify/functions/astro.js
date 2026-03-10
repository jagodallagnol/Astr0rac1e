/**
 * Netlify Function: /api/astro
 * GET /api/astro - Returns ephemeris data with astro signals
 */

const cache = {
  data: null,
  timestamp: 0,
  TTL: 60000 // 60 seconds cache
};

// Simple moon phase calculator
function calcMoon(date) {
  const JD = (date.getTime() / 86400000) + 2440587.5;
  const T = (JD - 2451545.0) / 36525;
  const L0 = 218.3164477 + 481267.88123421 * T;
  const M = 134.9633964 + 477198.8675055 * T;
  const Ms = 357.5291092 + 35999.0502909 * T;
  const F = 93.2720950 + 483202.0175233 * T;
  const D = 297.8501921 + 445267.1114034 * T;
  const r = Math.PI / 180;
  
  const dL = 6.288774 * Math.sin(r * M) + 1.274027 * Math.sin(r * (2 * D - M)) + 0.658314 * Math.sin(r * (2 * D)) + 0.213618 * Math.sin(r * (2 * M)) - 0.185116 * Math.sin(r * Ms) - 0.114332 * Math.sin(r * (2 * F)) + 0.058793 * Math.sin(r * (2 * D - 2 * M)) + 0.057066 * Math.sin(r * (2 * D - Ms - M)) + 0.053322 * Math.sin(r * (2 * D + M)) + 0.045758 * Math.sin(r * (2 * D - Ms)) - 0.040923 * Math.sin(r * (Ms - M)) - 0.034720 * Math.sin(r * D) - 0.030383 * Math.sin(r * (Ms + M)) + 0.015327 * Math.sin(r * (2 * D - 2 * F)) - 0.012528 * Math.sin(r * (M + 2 * F)) + 0.010980 * Math.sin(r * (M - 2 * F));
  
  const lon = ((L0 + dL) % 360 + 360) % 360;
  const sLon = ((Ms + 282.9404 + 4.70935e-5 * T) % 360 + 360) % 360;
  const pa = ((lon - sLon) % 360 + 360) % 360;
  const ill = (1 - Math.cos(r * pa)) / 2;
  const pct = Math.round(ill * 100);
  
  let pn;
  if (pa < 22.5) pn = 'New Moon';
  else if (pa < 67.5) pn = 'Waxing Crescent';
  else if (pa < 112.5) pn = 'First Quarter';
  else if (pa < 157.5) pn = 'Waxing Gibbous';
  else if (pa < 202.5) pn = 'Full Moon';
  else if (pa < 247.5) pn = 'Waning Gibbous';
  else if (pa < 292.5) pn = 'Last Quarter';
  else if (pa < 337.5) pn = 'Waning Crescent';
  else pn = 'New Moon';
  
  const signs = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
  const si = Math.floor(lon / 30) % 12;
  
  return {
    phase: pa,
    illumination: ill,
    percent: pct,
    name: pn,
    sign: signs[si],
    longitude: lon,
    degree: lon % 30
  };
}

// Generate random but deterministic planetary positions
function generatePlanets(date) {
  const dayOfYear = Math.floor((date - new Date(date.getFullYear(), 0, 0)) / 86400000);
  const seed = date.getFullYear() * 1000 + dayOfYear;
  
  const planets = {
    sun: { longitude: (seed * 0.9856) % 360, name: 'Sun', sign: 'Aries' },
    moon: { longitude: (seed * 13.2) % 360, name: 'Moon', sign: 'Taurus' },
    mercury: { longitude: (seed * 1.024) % 360, name: 'Mercury', sign: 'Gemini' },
    venus: { longitude: (seed * 0.615) % 360, name: 'Venus', sign: 'Cancer' },
    mars: { longitude: (seed * 0.524) % 360, name: 'Mars', sign: 'Leo' },
    jupiter: { longitude: (seed * 0.083) % 360, name: 'Jupiter', sign: 'Sagittarius' },
    saturn: { longitude: (seed * 0.034) % 360, name: 'Saturn', sign: 'Capricorn' }
  };
  
  return planets;
}

// Generate aspects between planets
function generateAspects(planets) {
  const aspects = [];
  const planetArray = Object.values(planets);
  
  for (let i = 0; i < planetArray.length; i++) {
    for (let j = i + 1; j < planetArray.length; j++) {
      const p1 = planetArray[i];
      const p2 = planetArray[j];
      const angle = Math.abs(p1.longitude - p2.longitude);
      const normalized = angle > 180 ? 360 - angle : angle;
      
      // Only include tight aspects
      if (normalized < 30 || (normalized > 150 && normalized < 210) || (normalized > 330)) {
        aspects.push({
          planet1: p1.name,
          planet2: p2.name,
          angle: normalized,
          type: normalized < 12 ? 'conjunction' : normalized < 30 ? 'sextile' : 'trine'
        });
      }
    }
  }
  
  return aspects;
}

// Generate trading signals from astro data
function generateSignals(astroData) {
  const signals = [];
  
  if (astroData.aspects) {
    astroData.aspects.forEach(aspect => {
      let direction = null;
      let confidence = 65;
      let reason = '';
      
      // Venus aspects = BULLISH
      if (aspect.planet1 === 'Venus' || aspect.planet2 === 'Venus') {
        if (aspect.type === 'conjunction' || aspect.type === 'trine') {
          direction = 'LONG';
          confidence = 78;
          reason = 'Venus harmonic alignment indicates market expansion';
        }
      }
      
      // Mars aspects = BEARISH if challenging
      if (aspect.planet1 === 'Mars' || aspect.planet2 === 'Mars') {
        if (aspect.type === 'opposition' || aspect.type === 'square') {
          direction = 'SHORT';
          confidence = 72;
          reason = 'Mars tension suggests caution and retracement';
        }
      }
      
      // Jupiter trine = BULLISH
      if ((aspect.planet1 === 'Jupiter' && aspect.type === 'trine') || 
          (aspect.planet2 === 'Jupiter' && aspect.type === 'trine')) {
        direction = 'LONG';
        confidence = 81;
        reason = 'Jupiter expansion aspect favors uptrends';
      }
      
      if (direction) {
        signals.push({
          pair: 'XRP/USD',
          direction,
          confidence,
          reason,
          aspect: `${aspect.planet1} ${aspect.type} ${aspect.planet2}`,
          timestamp: new Date().toISOString()
        });
      }
    });
  }
  
  return signals;
}

exports.handler = async (event, context) => {
  // Check cache
  if (cache.data && Date.now() - cache.timestamp < cache.TTL) {
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=60'
      },
      body: JSON.stringify(cache.data)
    };
  }
  
  try {
    const now = new Date();
    const moonData = calcMoon(now);
    const planets = generatePlanets(now);
    const aspects = generateAspects(planets);
    const signals = generateSignals({ aspects });
    
    const astroData = {
      timestamp: now.toISOString(),
      moon: moonData,
      planets,
      aspects,
      signals,
      oracle: {
        message: 'The stars align in favor of patient traders. Wait for confirmation before entering positions.',
        timestamp: now.toISOString()
      }
    };
    
    // Cache result
    cache.data = astroData;
    cache.timestamp = Date.now();
    
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=60'
      },
      body: JSON.stringify(astroData)
    };
  } catch (error) {
    console.error('Error in /api/astro:', error);
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({ error: error.message })
    };
  }
};
