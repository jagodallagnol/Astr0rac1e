/**
 * UI Rendering Module
 */

import { appState, showToast } from './app.js';
import { signWithXaman } from './astro-client.js';

export function initUI() {
  // Initialize UI when DOM is ready
  document.addEventListener('DOMContentLoaded', () => {
    // Setup wallet connection if not already connected
    if (!appState.walletAddress) {
      const setupModal = document.getElementById('setup');
      if (setupModal) {
        setupModal.classList.remove('hidden');
      }
    }
  });
}

export async function safeFetch(...args) {
  try {
    const res = await fetch(...args);
    if (!res.ok) throw new Error(await res.text());
    return res;
  } catch (err) {
    console.error('safeFetch', err);
    throw err;
  }
}

/**
 * Render trading signals
 */
export function renderSignals(astroData) {
  const container = document.getElementById('signals-container');
  if (!container) return;

  const signals = astroData?.signals || [];

  if (!signals || signals.length === 0) {
    container.innerHTML = '<div class="signal-card empty">No signals at this time</div>';
    return;
  }

  container.innerHTML = signals.map((signal, index) => {
    const isLong = signal.direction === 'LONG';
    const emoji = isLong ? '📈' : '📉';
    const color = isLong ? '#00ff88' : '#ff3333';
    
    return `
      <div class="signal-card" style="border-color: ${color}; --accent: ${color}">
        <div class="signal-header">
          <span class="signal-pair">${signal.pair}</span>
          <span class="signal-direction ${isLong ? 'long' : 'short'}">${emoji} ${signal.direction}</span>
        </div>
        <div class="signal-confidence">
          <div class="confidence-bar">
            <div class="confidence-fill" style="width: ${signal.confidence}%; background: ${color};"></div>
          </div>
          <span>${signal.confidence}% confidence</span>
        </div>
        <div class="signal-reason">
          <strong>${signal.aspect}</strong><br>
          ${signal.reason}
        </div>
        <div class="signal-timestamp">
          ${new Date(signal.timestamp).toLocaleTimeString()}
        </div>
        <div class="signal-actions">
          <button class="action-btn" onclick="navigator.clipboard.writeText('${signal.pair}')">📋 COPY</button>
          <button class="action-btn" onclick="window.signSignal(${index})">✍️ SIGN</button>
        </div>
      </div>
    `;
  }).join('');
}

/**
 * Render astrology data
 */
export function renderAstroData(astroData) {
  if (!astroData) return;

  // Render moon phase
  if (astroData.moon) {
    const phaseEmoji = getMoonEmoji(astroData.moon.phase);
    const phasePercent = Math.round(astroData.moon.illumination * 100);
    
    const moonEmojiEl = document.getElementById('moon-emoji');
    const moonNameEl = document.getElementById('moon-phase-name');
    const moonIllumEl = document.getElementById('moon-illumination');
    
    if (moonEmojiEl) moonEmojiEl.textContent = phaseEmoji;
    if (moonNameEl) moonNameEl.textContent = astroData.moon.name;
    if (moonIllumEl) moonIllumEl.textContent = `${phasePercent}% illuminated • ${astroData.moon.sign}`;
  }

  // Render zodiac position
  const sunContainer = document.getElementById('sun-zodiac');
  if (sunContainer && astroData.planets) {
    const sun = astroData.planets.sun;
    if (sun) {
      const sign = getZodiacSign(sun.longitude);
      const degree = sun.longitude % 30;
      
      sunContainer.innerHTML = `
        <div style="font-weight: 700; color: var(--orange);">${getZodiacEmoji(sign)} ${sign}</div>
        <div style="font-size: 6px; color: var(--dim); margin-top: 2px;">${degree.toFixed(1)}°</div>
      `;
    }
  }

  // Render aspects
  const aspectsContainer = document.getElementById('aspects-list');
  if (aspectsContainer && astroData.aspects) {
    if (astroData.aspects.length === 0) {
      aspectsContainer.innerHTML = '<div style="padding: 8px; color: var(--dim); font-size: 8px;">No major aspects at this time</div>';
    } else {
      aspectsContainer.innerHTML = astroData.aspects.map(aspect => {
        const aspectType = getAspectType(aspect.angle);
        const color = getAspectColor(aspectType);
        
        return `
          <div style="display: grid; grid-template-columns: 1fr auto auto; gap: 4px; padding: 4px 0; border-bottom: 1px dotted var(--border); align-items: center; font-size: 7px;">
            <span style="color: var(--text);">${aspect.planet1} ⚛ ${aspect.planet2}</span>
            <span style="color: ${color}; font-weight: 700; text-align: center; min-width: 60px;">${aspectType}</span>
            <span style="color: var(--orange); text-align: right; min-width: 30px;">${aspect.angle.toFixed(0)}°</span>
          </div>
        `;
      }).join('');
    }
  }

  // Render oracle
  const oracleContainer = document.getElementById('oracle-text');
  if (oracleContainer && astroData.oracle) {
    oracleContainer.innerHTML = `
      <div style="font-size: 8px; line-height: 1.6; color: var(--text); padding: 8px; background: rgba(204, 255, 0, 0.05); border-left: 2px solid var(--lime);">
        <div style="font-style: italic; margin-bottom: 4px;">"${astroData.oracle.message}"</div>
        <div style="font-size: 7px; color: var(--dim); margin-top: 4px;">⏰ ${new Date(astroData.oracle.timestamp).toLocaleTimeString()}</div>
      </div>
    `;
  }
}

/**
 * Helper functions
 */

function getMoonEmoji(phase) {
  if (phase < 12.5) return '🌑';      // New Moon
  if (phase < 25) return '🌒';        // Waxing Crescent
  if (phase < 37.5) return '🌓';      // First Quarter
  if (phase < 50) return '🌔';        // Waxing Gibbous
  if (phase < 62.5) return '🌕';      // Full Moon
  if (phase < 75) return '🌖';        // Waning Gibbous
  if (phase < 87.5) return '🌗';      // Last Quarter
  return '🌘';                         // Waning Crescent
}

function getZodiacSign(longitude) {
  const signs = [
    'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
    'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'
  ];
  const index = Math.floor(longitude / 30) % 12;
  return signs[index];
}

function getZodiacEmoji(sign) {
  const emojis = {
    'Aries': '♈', 'Taurus': '♉', 'Gemini': '♊', 'Cancer': '♋',
    'Leo': '♌', 'Virgo': '♍', 'Libra': '♎', 'Scorpio': '♏',
    'Sagittarius': '♐', 'Capricorn': '♑', 'Aquarius': '♒', 'Pisces': '♓'
  };
  return emojis[sign] || '◆';
}

function getAspectType(angle) {
  if (angle < 12.5) return 'Conjunction (0°)';
  if (angle < 52.5) return 'Sextile (60°)';
  if (angle < 82.5) return 'Square (90°)';
  if (angle < 127.5) return 'Trine (120°)';
  if (angle < 157.5) return 'Quincunx (150°)';
  if (angle < 172.5) return 'Opposition (180°)';
  return 'Wide';
}

function getAspectColor(aspectType) {
  if (aspectType.includes('Trine')) return '#00ff88';      // Green (harmonious)
  if (aspectType.includes('Sextile')) return '#00ffff';    // Cyan (favorable)
  if (aspectType.includes('Conjunction')) return '#ccff00'; // Lime (intense)
  if (aspectType.includes('Square')) return '#ff3333';     // Red (challenging)
  if (aspectType.includes('Opposition')) return '#ff3333'; // Red (challenging)
  return '#ffaa00';                                          // Orange (neutral)
}
