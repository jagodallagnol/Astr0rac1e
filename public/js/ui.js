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
export function renderSignals(signals) {
  const container = document.getElementById('signals-container');
  if (!container) return;

  if (!signals || signals.length === 0) {
    container.innerHTML = '<div class="signal-card empty">No signals at this time</div>';
    return;
  }

  container.innerHTML = signals.map(signal => {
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
          <button class="action-btn" onclick="window.signSignal(${signals.indexOf(signal)})">✍️ SIGN</button>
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
  const moonContainer = document.getElementById('moon-phase');
  if (moonContainer && astroData.moonPhase) {
    const phaseEmoji = getMoonEmoji(astroData.moonPhase.phase);
    const phasePercent = Math.round(astroData.moonPhase.illumination * 100);
    
    moonContainer.innerHTML = `
      <div class="moon-display">
        <span class="moon-emoji">${phaseEmoji}</span>
        <div class="moon-info">
          <div class="moon-phase-name">${astroData.moonPhase.name}</div>
          <div class="moon-illumination">${phasePercent}% illuminated</div>
        </div>
      </div>
    `;
  }

  // Render zodiac position
  const sunContainer = document.getElementById('sun-zodiac');
  if (sunContainer && astroData.sun) {
    const sign = getZodiacSign(astroData.sun.longitude);
    const degree = astroData.sun.longitude % 30;
    
    sunContainer.innerHTML = `
      <div class="zodiac-position">
        <div class="zodiac-icon">${getZodiacEmoji(sign)}</div>
        <div class="zodiac-info">
          <div class="zodiac-name">Sun in ${sign}</div>
          <div class="zodiac-degree">${degree.toFixed(1)}°</div>
        </div>
      </div>
    `;
  }

  // Render aspects
  const aspectsContainer = document.getElementById('aspects-list');
  if (aspectsContainer && astroData.aspects) {
    aspectsContainer.innerHTML = astroData.aspects.map(aspect => {
      const aspectType = getAspectType(aspect.angle);
      const color = getAspectColor(aspectType);
      
      return `
        <div class="aspect-item" style="border-left-color: ${color}">
          <span class="aspect-planets">${aspect.planet1} ⚛ ${aspect.planet2}</span>
          <span class="aspect-type">${aspectType}</span>
          <span class="aspect-angle">${aspect.angle.toFixed(1)}°</span>
        </div>
      `;
    }).join('');
  }

  // Render oracle
  const oracleContainer = document.getElementById('oracle-text');
  if (oracleContainer && astroData.oracle) {
    oracleContainer.innerHTML = `
      <div class="oracle-message">
        "${astroData.oracle.message}"
        <div class="oracle-timestamp">${astroData.oracle.timestamp}</div>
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
