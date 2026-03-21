/* ══════════════════════════════════════════════════════════
   js/events.js  —  Upcoming Cosmic Events Scanner
   Brute-force daily scan for the next 30 days
   ══════════════════════════════════════════════════════════ */

const CosmicEvents = (() => {

  /**
   * Scans forward from `now` up to 32 days and collects
   * significant astrological events with market signals.
   *
   * @param  {Date} now
   * @returns {Array<Object>}  up to 6 events
   */
  function getUpcoming(now) {
    const events = [];
    const found  = new Set();      // prevent duplicate event types
    const MS_DAY = 86_400_000;
    
    // Cache signs to avoid repeated calls
    let signs = null;
    try {
      signs = Ephemeris.getSigns();
    } catch (err) {
      console.warn('[CosmicEvents] Warning: getSigns() failed, using English fallback');
      signs = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
    }

    for (let d = 1; d <= 33 && events.length < 6; d++) {
      const today = new Date(now.getTime() + d * MS_DAY);
      const yest  = new Date(now.getTime() + (d - 1) * MS_DAY);

      // ── Full Moon ──────────────────────────────────────
      if (!found.has('full-moon')) {
        const a  = Ephemeris.moonPhaseAngle(today);
        const ap = Ephemeris.moonPhaseAngle(yest);
        if (ap < 180 && a >= 180) {
          found.add('full-moon');
          events.push({
            name:  'Full Moon',
            date:  today,
            color: '#c0d4f0',
            sig:   'NEUTRAL',
            why:   'Peak energy — high emotional volatility, potential reversal point.',
          });
        }
      }

      // ── New Moon ───────────────────────────────────────
      if (!found.has('new-moon')) {
        const a  = Ephemeris.moonPhaseAngle(today);
        const ap = Ephemeris.moonPhaseAngle(yest);
        // Crosses zero (either direction wrap)
        if ((ap > 350 && a < 10) || (ap > 300 && a < ap - 200)) {
          found.add('new-moon');
          events.push({
            name:  'New Moon',
            date:  today,
            color: '#405060',
            sig:   'NEUTRAL',
            why:   'New cycle begins — watch for breakout direction after the conjunction.',
          });
        }
      }

      // ── Sun enters new sign ────────────────────────────
      if (!found.has('sun-ingress')) {
        const s1 = Math.floor(Ephemeris.planetLongitude('Sun', yest)  / 30);
        const s2 = Math.floor(Ephemeris.planetLongitude('Sun', today) / 30);
        if (s1 !== s2) {
          found.add('sun-ingress');
          events.push({
            name:  `Sun enters ${signs[s2 % 12]}`,
            date:  today,
            color: '#f0d080',
            sig:   'BULLISH',
            why:   'Solar ingress — dominant energy and market archetype shifts to new sign.',
          });
        }
      }

      // ── Mercury Retrograde begins ──────────────────────
      if (!found.has('merc-rx')) {
        const r1 = Ephemeris.isRetrograde('Mercury', yest);
        const r2 = Ephemeris.isRetrograde('Mercury', today);
        if (!r1 && r2) {
          found.add('merc-rx');
          events.push({
            name:  'Mercury Retrograde begins',
            date:  today,
            color: '#ff5544',
            sig:   'BEARISH',
            why:   'Mercury ℞ starts — avoid new contracts, tech/crypto volatility increases, miscommunications.',
          });
        }
      }

      // ── Mercury goes Direct ────────────────────────────
      if (!found.has('merc-direct')) {
        const r1 = Ephemeris.isRetrograde('Mercury', yest);
        const r2 = Ephemeris.isRetrograde('Mercury', today);
        if (r1 && !r2) {
          found.add('merc-direct');
          events.push({
            name:  'Mercury goes Direct',
            date:  today,
            color: '#00ff88',
            sig:   'BULLISH',
            why:   'Mercury Direct — clarity returns, contracts resume, favorable for new starts.',
          });
        }
      }

      // ── Jupiter enters new sign ────────────────────────
      if (!found.has('jup-ingress')) {
        const j1 = Math.floor(Ephemeris.planetLongitude('Jupiter', yest)  / 30);
        const j2 = Math.floor(Ephemeris.planetLongitude('Jupiter', today) / 30);
        if (j1 !== j2) {
          found.add('jup-ingress');
          events.push({
            name:  `Jupiter enters ${signs[j2 % 12]}`,
            date:  today,
            color: '#e0a060',
            sig:   'BULLISH',
            why:   'Jupiter ingress — major 12-year cycle shift, expansion energy moves to new archetype.',
          });
        }
      }
    }

    return events;
  }

  // Helper: Arrow character
  const arrow = (s) => s === 'BULLISH' ? '[UP]' : s === 'BEARISH' ? '[DN]' : '[--]';

  // Helper: Get moon phase CSS circle
  function getMoonPhaseCSS(angle) {
    const phase = angle % 360;
    if (phase < 45 || phase > 315) return '<div style="width:16px; height:16px; border-radius:50%; background:#1a1c24; border:1px solid #4a4e5a;"></div>'; // New
    if (phase < 135) return '<div style="width:16px; height:16px; border-radius:50%; background:linear-gradient(90deg, #1a1c24 50%, #c8d8ec 50%); border:1px solid #4a4e5a;"></div>'; // Waxing
    if (phase < 225) return '<div style="width:16px; height:16px; border-radius:50%; background:#c8d8ec; border:1px solid #4a4e5a; box-shadow:0 0 5px rgba(200,216,236,0.5);"></div>'; // Full
    return '<div style="width:16px; height:16px; border-radius:50%; background:linear-gradient(90deg, #c8d8ec 50%, #1a1c24 50%); border:1px solid #4a4e5a;"></div>'; // Waning
  }

  // Helper: Get SVG graphics for moon
  function moonSVG(angle) {
    const r      = 38;
    const cx     = 44, cy = 44;
    const waxing = angle < 180;
    const kx     = Math.abs(Math.cos(angle * Math.PI / 180));

    return `
      <svg viewBox="0 0 88 88" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="mg" cx="40%" cy="40%">
            <stop offset="0%"   stop-color="#d0ddf0"/>
            <stop offset="100%" stop-color="#506070"/>
          </radialGradient>
          <clipPath id="mc"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>
        </defs>
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#mg)" opacity=".88"/>
        <ellipse cx="${cx}" cy="${cy}"
          rx="${r * kx || 0.5}" ry="${r}"
          fill="${waxing ? '#07051a' : '#c8d8ec'}"
          opacity="${kx > 0.05 ? 0.93 : 0}"
          clip-path="url(#mc)"/>
        <circle cx="${cx}" cy="${cy}" r="${r}"
          fill="none" stroke="rgba(192,212,240,.25)" stroke-width="1"/>
      </svg>`;
  }

  function renderMoonPanel() {
    const container = document.getElementById('moonpanel');
    if (!container) return;
    
    const now = new Date();
    const angle = Ephemeris.moonPhaseAngle(now);
    const illumination = Math.round((1 - Math.cos(angle * Math.PI / 180)) * 50);
    
    let planets = [];
    try { planets = Ephemeris.getPlanets(now); } catch(e) {}
    const moonPlanet = planets.find(p => p.name === 'Moon') || { sign: 'Aries', glyph: 'ARI', deg: '0.0' };

    let sig = 'NEUTRAL';
    let cls = 'neut';
    let why = 'Standard lunar operations. No major emotional spikes.';
    if (angle > 350 || angle < 10) { sig = 'NEUTRAL'; why = 'New Moon: Cycle begins, watch for breakout direction.'; }
    if (angle > 170 && angle < 190) { sig = 'BEARISH'; cls = 'bear'; why = 'Full Moon: Peak emotional energy, potential reversal.'; }
    
    const signWhy = `The Moon represents public sentiment and emotional reactivity in ${moonPlanet.sign}.`;

    container.innerHTML = `
      <div style="display:flex; gap:16px; align-items:center;">
        <div style="width:88px; height:88px;">${moonSVG(angle)}</div>
        <div style="flex:1">
          <div style="font-weight:bold; font-size:14px; margin-bottom:4px; color:#fff;">THE MOON</div>
          <div style="font-size:12px; color:#00ff88; margin-bottom:4px;">
            IN ${moonPlanet.sign.toUpperCase()} [${moonPlanet.glyph}] · ${moonPlanet.deg}°
          </div>
          <div style="font-size:10px; color:#8b8e98; margin-bottom:8px;">ILLUMINATION: ${illumination}% · PHASE: ${angle.toFixed(1)}°</div>
          <div style="background:rgba(255,255,255,0.05); border-left:3px solid ${sig==='BULLISH'?'#00ff88':sig==='BEARISH'?'#ff3b30':'#b2b5be'}; padding:8px; border-radius:4px;">
            <div style="font-size:10px; font-weight:bold; color:${sig==='BULLISH'?'#00ff88':sig==='BEARISH'?'#ff3b30':'#b2b5be'}; margin-bottom:4px;">${arrow(sig)} ${sig}</div>
            <div style="font-size:10px; color:#d9d9d9;">${why}</div>
          </div>
          <div style="font-size:9px; color:#8b8e98; line-height:1.5; margin-top:6px;">📍 ${signWhy}</div>
        </div>
      </div>
    `;
  }

  function renderMoonTimeline(candles) {
      const container = document.getElementById('moonTimeline');
      if (!container) return;
      
      if (!candles || !Array.isArray(candles) || candles.length === 0) {
        container.innerHTML = '<div style="padding:10px; color:#888;">Loading lunar cycle...</div>';
        return;
      }

      let html = `<div style="display: flex; align-items: center; gap: 8px; padding: 8px; height: 100%; overflow-x: auto;">`;
      
      // Show ~15 moon phases across the timeline
      const interval = Math.max(1, Math.floor(candles.length / 15));
      for (let i = Math.max(0, candles.length - 15 * interval); i < candles.length; i += interval) {
        const candle = candles[i];
        if (!candle || !candle.time) continue;
        
        const date = new Date(candle.time);
        const moonAngle = Ephemeris.moonPhaseAngle(date);
        const moonCSS = getMoonPhaseCSS(moonAngle);
        
        let phaseName = 'New';
        if (moonAngle < 45 || moonAngle > 315) phaseName = 'New';
        else if (moonAngle < 135) phaseName = 'Waxing';
        else if (moonAngle < 225) phaseName = 'Full';
        else phaseName = 'Waning';
        
        html += `
          <div style="display: flex; flex-direction: column; align-items: center; min-width: 60px; padding: 6px; background: rgba(0,0,0,0.3); border-radius: 4px; border: 1px solid rgba(147,112,219,0.3);">
            <div style="margin-bottom: 8px;">${moonCSS}</div>
            <div style="font-size: 8px; color: #b0bec5; text-align: center; line-height: 1.2;">
              ${phaseName}<br>${date.toLocaleDateString('en-US').slice(0, 5)}
            </div>
            <div style="font-size: 7px; color: #888; margin-top: 2px;">${moonAngle.toFixed(0)}°</div>
          </div>
        `;
      }
      
      html += '</div>';
      container.innerHTML = html;
  }

  return { getUpcoming, renderMoonPanel, renderMoonTimeline };

})();
