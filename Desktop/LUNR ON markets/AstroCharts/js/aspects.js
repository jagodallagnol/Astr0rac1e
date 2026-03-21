/* ══════════════════════════════════════════════════════════
   js/aspects.js  —  Planetary Aspect Detection Engine
   ══════════════════════════════════════════════════════════ */

const Aspects = (() => {
  window.I18n = window.I18n || null;

  // ── Aspect definitions ─────────────────────────────────
  // sig: 'bull' | 'bear' | 'neut'
  const DEFS = [
    {
      name: I18n?.t?.('ASPECT_CONJUNCTION') || 'Conjunction',   angle:   0, orb: 8,
      sym:  'CNJ', sig: 'bull',
      why:  I18n?.t?.('ASPECT_CONJUNCTION_WHY') || 'Energies merge — amplification of both planets. Strong directional move expected.',
    },
    {
      name: I18n?.t?.('ASPECT_SEXTILE') || 'Sextile',       angle:  60, orb: 5,
      sym:  'SXT', sig: 'bull',
      why:  I18n?.t?.('ASPECT_SEXTILE_WHY') || 'Harmonious opportunity — easy flow, market-friendly, trend continuation favored.',
    },
    {
      name: I18n?.t?.('ASPECT_SQUARE') || 'Square',        angle:  90, orb: 7,
      sym:  'SQR',  sig: 'bear',
      why:  I18n?.t?.('ASPECT_SQUARE_WHY') || 'Tension & friction — conflict between forces, volatility spike likely.',
    },
    {
      name: I18n?.t?.('ASPECT_TRINE') || 'Trine',         angle: 120, orb: 7,
      sym:  'TRI', sig: 'bull',
      why:  I18n?.t?.('ASPECT_TRINE_WHY') || 'Most harmonious aspect — abundance, luck, effortless positive energy flow.',
    },
    {
      name: I18n?.t?.('ASPECT_OPPOSITION') || 'Opposition',    angle: 180, orb: 7,
      sym:  'OPP', sig: 'bear',
      why:  I18n?.t?.('ASPECT_OPPOSITION_WHY') || 'Polarity tension — opposing forces, tug-of-war in the market, reversals possible.',
    },
    {
      name: I18n?.t?.('ASPECT_QUINCUNX') || 'Quincunx',      angle: 150, orb: 3,
      sym:  'QNC', sig: 'neut',
      why:  I18n?.t?.('ASPECT_QUINCUNX_WHY') || 'Adjustment required — erratic shifts, uncertainty, mixed signals, re-evaluation.',
    },
    {
      name: I18n?.t?.('ASPECT_SEMI_SEXTILE') || 'Semi-Sextile',  angle:  30, orb: 2,
      sym:  'SSX', sig: 'neut',
      why:  I18n?.t?.('ASPECT_SEMI_SEXTILE_WHY') || 'Mild interplay — subtle energy shift, minor influence on direction.',
    },
  ];

  // ── Helpers ────────────────────────────────────────────

  /**
   * Computes the shortest angular separation between two ecliptic longitudes.
   * Result is always in [0, 180].
   */
  function angularSep(a, b) {
    let diff = Math.abs(a - b);
    if (diff > 180) diff = 360 - diff;
    return diff;
  }

  // ── Public API ─────────────────────────────────────────

  /**
   * Scans all unique planet pairs and returns active aspects,
   * sorted by tightness (smallest orb first relative to allowed orb).
   *
   * @param  {Array} planets  — output of Ephemeris.getPlanets()
   * @returns {Array}         — aspect objects
   */
  function getAspects(planets) {
    const results = [];

    for (let i = 0; i < planets.length; i++) {
      for (let j = i + 1; j < planets.length; j++) {
        const p1  = planets[i];
        const p2  = planets[j];
        const sep = angularSep(p1.raw, p2.raw);

        for (const def of DEFS) {
          const orb = Math.abs(sep - def.angle);
          if (orb <= def.orb) {
            results.push({
              p1,
              p2,
              asp:   def,
              orb:   orb.toFixed(1),
              tight: 1 - orb / def.orb,   // 1 = exact, 0 = at orb limit
            });
          }
        }
      }
    }

    // Tightest aspects first
    return results.sort((a, b) => b.tight - a.tight);
  }

  return { getAspects, DEFS };

})();
