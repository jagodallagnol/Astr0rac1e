/* ══════════════════════════════════════════════════════════
   js/ephemeris.js  —  Standalone Planetary Calculator
   Algorithms: Jean Meeus "Astronomical Algorithms" (2nd ed.)
   Accuracy: ~1 arcminute for dates near J2000.0
   ══════════════════════════════════════════════════════════ */

const Ephemeris = (() => {

  // ── Constants ──────────────────────────────────────────
  const RAD = Math.PI / 180;
  const DEG = 180 / Math.PI;

  // Zodiac data - use English defaults, will be localized on demand
  const SIGNS_EN = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
  
  const GLYPHS = ['ARI','TAU','GEM','CAN','LEO','VIR','LIB','SCO','SAG','CAP','AQU','PIS'];

  // Get localized SIGNS array (lazy-loaded)
  function getSigns() {
    return [
      'Aries',
      'Taurus',
      'Gemini',
      'Cancer',
      'Leo',
      'Virgo',
      'Libra',
      'Scorpio',
      'Sagittarius',
      'Capricorn',
      'Aquarius',
      'Pisces',
    ];
  }

  // Planet definitions (icon + colour for rendering) - lazy-loaded
  function getBodies() {
    return [
      { name: 'Sun',     icon: 'SUN', color: '#f0d080' },
      { name: 'Moon',    icon: 'MOO', color: '#c0d4f0' },
      { name: 'Mercury', icon: 'MER', color: '#a090c0' },
      { name: 'Venus',   icon: 'VEN', color: '#f080a0' },
      { name: 'Mars',    icon: 'MAR', color: '#ff5544' },
      { name: 'Jupiter', icon: 'JUP', color: '#e0a060' },
      { name: 'Saturn',  icon: 'SAT', color: '#a09060' },
      { name: 'Uranus',  icon: 'URA', color: '#60e0e0' },
      { name: 'Neptune', icon: 'NEP', color: '#4060ff' },
      { name: 'Pluto',   icon: 'PLU', color: '#806080' },
    ];
  }

  // ── Orbital elements (mean, VSOP87-lite) ───────────────
  // a = semi-major axis (AU)
  // e = eccentricity
  // i = inclination (deg)
  // L0, Ldot = mean longitude at J2000 + daily motion (deg/Julian century)
  // om = argument of perihelion (deg)
  // Om = longitude of ascending node (deg)
  const ORBITS = {
    Mercury: { a:0.38710,  e:0.20563, i:7.005,  L0:252.250, Ldot:149472.675, om:77.457,  Om:48.331  },
    Venus:   { a:0.72333,  e:0.00677, i:3.395,  L0:181.980, Ldot:58517.816,  om:131.563, Om:76.679  },
    Earth:   { a:1.00000,  e:0.01671, i:0.000,  L0:100.460, Ldot:36000.770,  om:102.937, Om:0.000   },
    Mars:    { a:1.52368,  e:0.09341, i:1.850,  L0:355.433, Ldot:19140.300,  om:336.060, Om:49.558  },
    Jupiter: { a:5.20260,  e:0.04849, i:1.303,  L0:34.351,  Ldot:3034.906,   om:14.331,  Om:100.464 },
    Saturn:  { a:9.55491,  e:0.05551, i:2.489,  L0:50.077,  Ldot:1222.114,   om:93.057,  Om:113.665 },
    Uranus:  { a:19.2184,  e:0.04630, i:0.773,  L0:314.055, Ldot:428.379,    om:173.005, Om:74.006  },
    Neptune: { a:30.1104,  e:0.00946, i:1.770,  L0:304.348, Ldot:218.459,    om:48.124,  Om:131.784 },
    Pluto:   { a:39.5447,  e:0.24882, i:17.140, L0:238.929, Ldot:145.181,    om:224.068, Om:110.307 },
  };

  // ── Helpers ────────────────────────────────────────────

  /** Normalise angle to [0, 360) */
  function norm360(x) { return ((x % 360) + 360) % 360; }

  /** Normalise angle to (-180, 180] */
  function norm180(x) { x = norm360(x); return x > 180 ? x - 360 : x; }

  /** Julian Day Number from a JS Date */
  function julianDay(date) {
    let y = date.getUTCFullYear();
    let m = date.getUTCMonth() + 1;
    const d = date.getUTCDate();
    const h = date.getUTCHours()
            + date.getUTCMinutes() / 60
            + date.getUTCSeconds() / 3600;

    if (m <= 2) { y--; m += 12; }
    const A = Math.floor(y / 100);
    const B = 2 - A + Math.floor(A / 4);

    return Math.floor(365.25 * (y + 4716))
         + Math.floor(30.6001 * (m + 1))
         + d + h / 24 + B - 1524.5;
  }

  /** Julian centuries from J2000.0 */
  function jCenturies(date) {
    return (julianDay(date) - 2451545.0) / 36525;
  }

  /**
   * Solve Kepler's equation:  E - e·sin(E) = M
   * Using Newton-Raphson iteration (< 1e-10 rad accuracy)
   */
  function solveKepler(M, e) {
    let E = M;
    for (let i = 0; i < 50; i++) {
      const dE = (M - (E - e * Math.sin(E))) / (1 - e * Math.cos(E));
      E += dE;
      if (Math.abs(dE) < 1e-10) break;
    }
    return E;
  }

  // ── Sun ────────────────────────────────────────────────

  /**
   * Returns apparent Sun ecliptic longitude (degrees)
   * Meeus Ch.25 — accurate to ~0.01°
   */
  function sunLongitude(t) {
    const L0 = norm360(280.46646 + 36000.76983 * t);
    const M  = norm360(357.52911 + 35999.05029 * t - 0.0001537 * t * t) * RAD;

    const C = (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(M)
            + (0.019993 - 0.000101 * t) * Math.sin(2 * M)
            +  0.000289 * Math.sin(3 * M);

    return norm360(L0 + C);
  }

  // ── Moon ───────────────────────────────────────────────

  /**
   * Returns Moon ecliptic longitude (degrees)
   * Meeus Ch.47 abbreviated — accurate to ~0.3°
   */
  function moonLongitude(t) {
    const L  = norm360(218.3165 + 481267.8813 * t);   // mean longitude
    const M  = norm360(357.5291 +  35999.0503 * t) * RAD; // Sun mean anomaly
    const Mm = norm360(134.9634 + 477198.8676 * t) * RAD; // Moon mean anomaly
    const D  = norm360(297.8502 + 445267.1115 * t) * RAD; // elongation
    const F  = norm360( 93.2720 + 483202.0175 * t) * RAD; // lat argument

    return norm360(
      L
      + 6.2888 * Math.sin(Mm)
      + 1.2740 * Math.sin(2*D - Mm)
      + 0.6583 * Math.sin(2*D)
      + 0.2136 * Math.sin(2*Mm)
      - 0.1851 * Math.sin(M)
      - 0.1143 * Math.sin(2*F)
      + 0.0588 * Math.sin(2*D - 2*Mm)
      + 0.0572 * Math.sin(2*D - M - Mm)
      + 0.0533 * Math.sin(2*D + Mm)
    );
  }

  /**
   * Returns Moon distance in km
   */
  function moonDistance(t) {
    const Mm = norm360(134.9634 + 477198.8676 * t) * RAD;
    const D  = norm360(297.8502 + 445267.1115 * t) * RAD;
    return 385001 - 20905 * Math.cos(Mm) - 3699 * Math.cos(2*D - Mm) - 2956 * Math.cos(2*D);
  }

  /**
   * Returns Moon's Mean Ascending Node longitude
   */
  function moonNode(t) {
    return norm360(125.044522 - 1934.136261 * t + 0.0020708 * t * t);
  }

  // ── Outer/Inner Planets ────────────────────────────────

  /**
   * Heliocentric ecliptic rectangular coordinates (AU)
   * for a planet with given orbital elements at epoch T
   */
  function heliocentricXYZ(orb, t) {
    const M   = norm360(orb.L0 + orb.Ldot * t - orb.om) * RAD;
    const E   = solveKepler(M, orb.e);
    const v   = 2 * Math.atan2(
                  Math.sqrt(1 + orb.e) * Math.sin(E / 2),
                  Math.sqrt(1 - orb.e) * Math.cos(E / 2)
                );
    const r   = orb.a * (1 - orb.e * Math.cos(E));
    const om  = (orb.om - orb.Om) * RAD;
    const Om  = orb.Om * RAD;
    const inc = orb.i * RAD;
    const u   = v + om;

    return {
      x: r * (Math.cos(Om) * Math.cos(u) - Math.sin(Om) * Math.sin(u) * Math.cos(inc)),
      y: r * (Math.sin(Om) * Math.cos(u) + Math.cos(Om) * Math.sin(u) * Math.cos(inc)),
      z: r *  Math.sin(u)  * Math.sin(inc),
    };
  }

  /**
   * Geocentric ecliptic longitude of a planet (degrees)
   * by subtracting Earth's heliocentric position
   */
  function planetLongitude(name, date) {
    const t = jCenturies(date);

    if (name === 'Sun')  return sunLongitude(t);
    if (name === 'Moon') return moonLongitude(t);

    const orb = ORBITS[name];
    if (!orb) return 0;

    const earth  = heliocentricXYZ(ORBITS.Earth, t);
    const planet = heliocentricXYZ(orb, t);

    return norm360(Math.atan2(planet.y - earth.y, planet.x - earth.x) * DEG);
  }

  // ── Retrograde detection ───────────────────────────────

  /**
   * Returns true if the planet appears to be moving retrograde today.
   * Compares ecliptic longitude with tomorrow's value.
   */
  function isRetrograde(name, date) {
    if (name === 'Sun' || name === 'Moon') return false;

    const lon0 = planetLongitude(name, date);
    const lon1 = planetLongitude(name, new Date(date.getTime() + 86_400_000));
    return norm180(lon1 - lon0) < 0;
  }

  // ── Moon phase ─────────────────────────────────────────

  /**
   * Moon phase angle in degrees: 0 = New, 180 = Full
   */
  function moonPhaseAngle(date) {
    const t = jCenturies(date);
    return norm360(moonLongitude(t) - sunLongitude(t));
  }

  // ── Sign conversion ────────────────────────────────────

  /**
   * Converts an ecliptic longitude (degrees) to zodiac sign info
   */
  function lonToSign(lon) {
    const d      = norm360(lon);
    const sIndex = Math.floor(d / 30);
    const deg    = (d % 30).toFixed(1);
    const signs = getSigns();
    return {
      sign:   signs[sIndex],
      glyph:  GLYPHS[sIndex],
      deg,
      sIndex,
      raw: d,
    };
  }

  // ── Public API ─────────────────────────────────────────

  /**
   * Returns an array of planet data objects for a given Date.
   * Each object: { name, icon, color, sign, glyph, deg, sIndex, raw, retro }
   */
  function getPlanets(date) {
    const bodies = getBodies();
    return bodies.map(b => {
      const lon  = planetLongitude(b.name, date);
      const info = lonToSign(lon);
      return {
        ...b,
        ...info,
        lon,
        retro: isRetrograde(b.name, date),
      };
    });
  }

  return {
    getPlanets,
    moonPhaseAngle,
    lonToSign,
    getSigns,
    GLYPHS,
    getBodies,
    moonDistance,
    moonNode,
    sunLongitude,
    moonLongitude,
    planetLongitude,
    isRetrograde
  };

})();

// Make globally accessible
window.Ephemeris = Ephemeris;
console.log('[Ephemeris] Module loaded');
