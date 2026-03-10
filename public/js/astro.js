const API_BASE = 'http://localhost:3000';
const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];

export async function fetchAstroData() {
    try {
        const res = await fetch(`${API_BASE}/api/astro`);
        if (!res.ok) throw new Error('API error');
        return await res.json();
    } catch (err) {
        console.error('Astro fetch error:', err);
        throw err;
    }
}

export function renderPlanets(planets) {
    planets.forEach(p => {
        const elemId = p.name.toLowerCase();
        const elem = document.getElementById(`${elemId}-pos`);
        if (!elem) return;
        
        let html = `
            <span class="planet-icon">${p.icon}</span>
            <span class="planet-name">${p.sign} ${p.deg}°</span>
        `;
        if (p.retro) {
            html += `<span class="retrograde">℞ RETRO</span>`;
        }
        elem.innerHTML = html;
    });
}

export function renderSignals(sig, moonData, aspects) {
    // Moon phase
    const moonIcon = {
        'New Moon': '🌑',
        'Waxing Crescent': '🌒',
        'First Quarter': '🌓',
        'Waxing Gibbous': '🌔',
        'Full Moon': '🌕',
        'Waning Gibbous': '🌖',
        'Last Quarter': '🌗',
        'Waning Crescent': '🌘'
    };
    
    document.getElementById('moon-icon').textContent = moonIcon[moonData.name] || '🌙';
    document.getElementById('moon-name').textContent = moonData.name;
    document.getElementById('moon-illum').textContent = `Illumination: ${moonData.illum}%`;
    
    const moonSignal = document.getElementById('moon-signal');
    moonSignal.textContent = `SIGNAL: ${moonData.sig}`;
    moonSignal.className = `signal-badge signal-${moonData.sig.toLowerCase()}`;
    
    // Overall signal
    const overallSignal = document.getElementById('overall-signal');
    overallSignal.innerHTML = `
        <span class="signal-badge signal-${sig.overall.toLowerCase()}">
            ⚡ ${sig.overall}
        </span>
    `;
    
    // Aspects
    const aspectsList = document.getElementById('aspects-list');
    if (aspects.length > 0) {
        aspectsList.innerHTML = aspects.slice(0, 5).map(asp => `
            <li class="aspect-item">
                <strong>${asp.p1.name}</strong> ${asp.asp.sym} <strong>${asp.p2.name}</strong><br>
                <span class="aspect-tight">${asp.asp.name}</span> | Orb: ${asp.orb}°
            </li>
        `).join('');
    }
}

export function renderWheel(planets) {
    const canvas = document.getElementById('wheel');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const w = canvas.offsetWidth;
    const h = canvas.offsetHeight;
    
    canvas.width = w;
    canvas.height = h;
    
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) / 2 - 40;
    
    // Clear
    ctx.fillStyle = 'rgba(13, 10, 22, 0.8)';
    ctx.fillRect(0, 0, w, h);
    
    // Draw zodiac circle
    ctx.strokeStyle = 'rgba(201, 168, 76, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    
    // Draw zodiac houses
    ctx.strokeStyle = 'rgba(201, 168, 76, 0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 12; i++) {
        const angle = (i * 30) * Math.PI / 180;
        const x1 = cx + Math.cos(angle) * (radius - 10);
        const y1 = cy + Math.sin(angle) * (radius - 10);
        const x2 = cx + Math.cos(angle) * (radius + 10);
        const y2 = cy + Math.sin(angle) * (radius + 10);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        
        // Zodiac signs
        const signAngle = (i * 30 + 15) * Math.PI / 180;
        const signX = cx + Math.cos(signAngle) * (radius + 30);
        const signY = cy + Math.sin(signAngle) * (radius + 30);
        ctx.fillStyle = 'rgba(201, 168, 76, 0.6)';
        ctx.font = '11px "Cinzel", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(SIGNS[i].substring(0, 3).toUpperCase(), signX, signY);
    }
    
    // Draw planets
    planets.slice(0, 10).forEach(p => {
        const angle = p.raw * Math.PI / 180;
        const x = cx + Math.cos(angle) * (radius - 20);
        const y = cy + Math.sin(angle) * (radius - 20);
        
        // Planet circle
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
        
        // Planet icon nearby
        ctx.font = '14px';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.icon, x, y);
    });
    
    // Draw center
    ctx.fillStyle = 'rgba(221, 232, 248, 0.3)';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
}
