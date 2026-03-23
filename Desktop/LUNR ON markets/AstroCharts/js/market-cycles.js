// ============================================
// Market Cycles Rendere
// ============================================

const MarketCycles = (() => {

    // Safely get I18n token or fallback string
    const t = (fallback) => fallback;

    function renderVolatilityHeatmap(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const data = HeatmapVolatility.getHeatmapData('dayOfMonth');
        
        if (!data || data.length === 0) {
            container.innerHTML = '<div style="padding:20px; text-align:center; color:#8b8e98;">Calculating heatmap...</div>';
            return;
        }

        let html = `
        <div style="padding:16px;">
            <div style="display:grid; grid-template-columns:repeat(7, 1fr); gap:8px; margin-bottom:16px;">
        `;

        data.forEach((day, idx) => {
            if (!day) return;
            const color = HeatmapVolatility.getColorForIntensity(day.intensity || 0);
            const dayNum = idx + 1;
            const atrStr = (day.value || 0).toFixed(2);
            
            const intensity = day.intensity || 0;
            let intensityLabel = 'Low';
            if (intensity > 70) intensityLabel = 'VERY HIGH';
            else if (intensity > 50) intensityLabel = 'High';
            else if (intensity > 30) intensityLabel = 'Medium';
            else if (intensity > 10) intensityLabel = 'Low';

            html += `
            <div style="
                background:${color};
                border:1px solid rgba(255,255,255,0.1);
                border-radius:6px;
                padding:12px;
                text-align:center;
                font-size:11px;
                min-height:80px;
                display:flex;
                flex-direction:column;
                justify-content:center;
                align-items:center;
                box-shadow: inset 0 0 8px rgba(0,0,0,0.3);
            ">
                <div style="font-weight:700; color:#fff; font-size:16px; font-family:'Outfit', sans-serif;">${dayNum}</div>
                <div style="color:#1f2330; font-weight:600; font-size:9px; margin-top:6px;">${intensityLabel}</div>
                <div style="color:#1f2330; font-size:8px; margin-top:3px; opacity:0.8;">ATR: ${atrStr}</div>
            </div>
            `;
        });

        html += `
            </div>
            <div class="panel" style="border-left:3px solid #e6b350;">
                <div style="font-weight:600; color:#e6b350; font-size:11px; margin-bottom:6px;">HEATMAP INTERPRETATION</div>
                <ul style="margin:0; padding-left:16px; font-size:10px; color:#8b8e98; line-height:1.6;">
                    <li><strong style="color:#d9d9d9;">Red/Orange:</strong> Highly volatile days - expect large price swings.</li>
                    <li><strong style="color:#d9d9d9;">Yellow:</strong> Medium volatility - standard trading conditions.</li>
                    <li><strong style="color:#d9d9d9;">Green:</strong> Calm days - smaller movements and less risk.</li>
                </ul>
            </div>
        </div>
        `;

        container.innerHTML = html;
    }

    function renderOrbPreview(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const planets = Ephemeris.getPlanets(new Date());
        // For simplicity we just assume default configurations
        const aspects = OrbDynamic.getAllAspectsDynamic(planets, {
            applicableAspects: [0, 60, 90, 120, 180],
            signalStrength: 0.7,
            daysFromPeak: 0
        });

        const stats = OrbDynamic.getOrbStatistics(aspects);

        let html = `
        <div style="padding:16px;">
            <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:12px; margin-bottom:16px;">
                <div class="panel">
                    <div style="color:#8b8e98; font-size:9px; text-transform:uppercase; margin-bottom:4px;">Active Aspects</div>
                    <div style="font-size:20px; font-weight:700; color:#00ff88;">${stats.count}</div>
                </div>
                <div class="panel">
                    <div style="color:#8b8e98; font-size:9px; text-transform:uppercase; margin-bottom:4px;">Avg Orb</div>
                    <div style="font-size:20px; font-weight:700; color:#4a90e2;">${stats.avgOrb}°</div>
                </div>
                <div class="panel">
                    <div style="color:#8b8e98; font-size:9px; text-transform:uppercase; margin-bottom:4px;">Applying</div>
                    <div style="font-size:20px; font-weight:700; color:#e6b350;">${stats.applying}</div>
                </div>
                <div class="panel">
                    <div style="color:#8b8e98; font-size:9px; text-transform:uppercase; margin-bottom:4px;">Separating</div>
                    <div style="font-size:20px; font-weight:700; color:#ff3b30;">${stats.separating}</div>
                </div>
            </div>

            <table style="width:100%; border-collapse:collapse; font-size:11px;">
                <thead>
                    <tr style="border-bottom:1px solid #1f2330;">
                        <th style="padding:10px; text-align:left; color:#b2b5be;">Planetary Aspect</th>
                        <th style="padding:10px; text-align:center; color:#b2b5be;">Orb (°)</th>
                        <th style="padding:10px; text-align:center; color:#b2b5be;">Velocity</th>
                        <th style="padding:10px; text-align:center; color:#b2b5be;">Status</th>
                    </tr>
                </thead>
                <tbody>
        `;

        aspects.slice(0, 8).forEach((asp, idx) => {
            const orbVal = parseFloat(asp.orb);
            const status = asp.isApplying ? 'Applying' : asp.isSeparating ? 'Separating' : 'Exact';
            const statusColor = asp.isApplying ? '#e6b350' : asp.isSeparating ? '#ff3b30' : '#00ff88';
            
            let orbPrecision = 'Normal';
            let orbIcon = '[~]';
            if (orbVal < 1) { orbPrecision = 'EXACT'; orbIcon = '[E]'; }
            else if (orbVal < 3) { orbPrecision = 'Good'; orbIcon = '[G]'; }
            else if (orbVal < 6) { orbPrecision = 'Weak'; orbIcon = '[W]'; }

            html += `
            <tr style="border-bottom:1px solid #1f2330;">
                <td style="padding:10px; font-weight:600; color:#d9d9d9;">${asp.planet1} ${asp.aspect.substring(0, 4)} ${asp.planet2}</td>
                <td style="padding:10px; text-align:center; color:#4a90e2; font-weight:600;">${orbIcon} ${orbVal.toFixed(2)}°<br><span style="font-size:8px; color:#8b8e98;">${orbPrecision}</span></td>
                <td style="padding:10px; text-align:center; color:#8b8e98;">${asp.orbData.velocity}°/day</td>
                <td style="padding:10px; text-align:center; color:${statusColor}; font-weight:600;">${status}</td>
            </tr>
            `;
        });

        html += `
                </tbody>
            </table>
        </div>
        `;
        container.innerHTML = html;
    }

    function renderPlanetaryDeclination(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const date = new Date();
        const planets = Ephemeris.getPlanets(date);
        const declData = DeclinationOscillator.getPlanetDeclinotions(planets, date);
        const composite = DeclinationOscillator.getCompositeOscillator(planets, date);

        let html = `
        <div style="padding:16px;">
            <div style="display:grid; grid-template-columns:1fr 2fr; gap:16px; margin-bottom:16px;">
                <div class="panel" style="display:flex; flex-direction:column; justify-content:center; align-items:center;">
                    <div style="color:#8b8e98; font-size:9px; text-transform:uppercase; margin-bottom:8px;">Composite Oscillator</div>
                    <div style="font-size:32px; font-weight:700; color:${DeclinationOscillator.getTrendColor(composite.value)}; text-shadow:0 0 10px ${DeclinationOscillator.getTrendColor(composite.value)}66;">
                        ${composite.value > 0 ? '+' : ''}${composite.value.toFixed(2)}°
                    </div>
                    <div style="font-size:12px; color:#d9d9d9; margin-top:8px;">
                        ${DeclinationOscillator.getTrendText(composite.trend)} ${composite.trend.toUpperCase()}
                    </div>
                </div>
                <div class="panel">
                    <table style="width:100%; border-collapse:collapse; font-size:11px;">
                        <tbody>
        `;

        declData.forEach((d, idx) => {
            const borderStyle = idx < declData.length - 1 ? 'border-bottom:1px solid #1f2330;' : '';
            const isExtreme = d.isMaxNorth || d.isMaxSouth;
            
            html += `
            <tr style="${borderStyle}">
                <td style="padding:8px; font-weight:600; color:${d.color};">${d.icon} ${d.name}</td>
                <td style="padding:8px; text-align:right; font-weight:700; color:${DeclinationOscillator.getTrendColor(d.declination)};">${d.declination > 0 ? '+' : ''}${d.declination.toFixed(2)}°</td>
                <td style="padding:8px; text-align:center; color:#d9d9d9;">${DeclinationOscillator.getTrendText(d.trend)}</td>
                <td style="padding:8px; text-align:right; color:#8b8e98;">
                    ${isExtreme ? '<span style="color:#e6b350;">MAX EXTREME</span>' : d.declination > 0 ? 'North' : 'South'}
                </td>
            </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
            
            <div class="panel" style="border-left:3px solid #00d4ff;">
                <div style="font-weight:600; color:#00d4ff; font-size:11px; margin-bottom:6px;">PLANETARY DECLINATION</div>
                <div style="font-size:10px; color:#8b8e98; line-height:1.6;">
                    Declination is the celestial latitude (North/South). Reversals at extreme boundaries (&gt;22° or &lt;-22°) often correlate directly with major market tops and bottoms. Fast planets like the Moon move quickly between these extremes.
                </div>
            </div>
        </div>
        `;

        container.innerHTML = html;
    }

    function renderBacktestingReport(containerId, aspectsCache) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const BT = (typeof window.Backtesting !== 'undefined') ? window.Backtesting : (typeof Backtesting !== 'undefined' ? Backtesting : null);
        if (!BT || !BT.generateCorrelationReport || !aspectsCache) {
             container.innerHTML = '<div style="padding:20px; color:#8b8e98; text-align:center;">Loading backtesting data...</div>';
             return;
        }

        const aspectsToTest = [
            { name: "Sun-Venus Trine", type: "Trine", p1: "Sun", p2: "Venus" },
            { name: "Jupiter-Saturn Trine", type: "Trine", p1: "Jupiter", p2: "Saturn" },
            { name: "Moon-Jupiter Sextile", type: "Sextile", p1: "Moon", p2: "Jupiter" },
            { name: "Sun-Mars Square", type: "Square", p1: "Sun", p2: "Mars" },
            { name: "Moon-Saturn Opp.", type: "Opposition", p1: "Moon", p2: "Saturn" }
        ];

        const aspectsWithPredicates = aspectsToTest.map(asp => ({
            name: asp.name,
            predicateFn: (date) => {
                const year = date.getUTCFullYear();
                const month = String(date.getUTCMonth() + 1).padStart(2, '0');
                const day = String(date.getUTCDate()).padStart(2, '0');
                const dateStr = `${year}-${month}-${day}`;
                
                const dayAspects = aspectsCache[dateStr];
                if (!dayAspects || dayAspects.length === 0) return false;
                
                return dayAspects.some(a =>
                    a.aspect === asp.type &&
                    ((a.planet1 === asp.p1 && a.planet2 === asp.p2) ||
                     (a.planet1 === asp.p2 && a.planet2 === asp.p1))
                );
            }
        }));

        const report = BT.generateCorrelationReport(
            aspectsWithPredicates.map(asp => ({
                name: asp.name,
                predicateFn: asp.predicateFn
            }))
        );

        let html = `
            <table style="width:100%; border-collapse:collapse; font-size:11px; font-family:'Inter', sans-serif;">
                <thead>
                    <tr style="border-bottom:1px solid #1f2330; color:#b2b5be;">
                        <th style="padding:10px; text-align:left;">Aspect</th>
                        <th style="padding:10px; text-align:center;">Count</th>
                        <th style="padding:10px; text-align:center;">Win Rate %</th>
                        <th style="padding:10px; text-align:center;">Avg Return %</th>
                        <th style="padding:10px; text-align:center;">Max Gain %</th>
                        <th style="padding:10px; text-align:center;">Max Loss %</th>
                        <th style="padding:10px; text-align:center;">Std Dev</th>
                    </tr>
                </thead>
                <tbody>
        `;

        if (report.length === 0) {
            html += `<tr><td colspan="7" style="padding:16px; text-align:center; color:#8b8e98;">No backtesting correlations found in range.</td></tr>`;
        } else {
            report.forEach((asp, idx) => {
                const bgColor = idx % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'transparent';
                const winRate = parseFloat(asp.winRate || 0);
                const winColor = winRate >= 60 ? '#00ff88' : winRate >= 50 ? '#e6b350' : '#ff3b30';
                
                html += `
                    <tr style="background:${bgColor}; border-bottom:1px solid #1f2330;">
                        <td style="padding:10px; color:#d9d9d9; font-weight:600;">${asp.aspectType}</td>
                        <td style="padding:10px; text-align:center; color:#8b8e98;">${asp.count}</td>
                        <td style="padding:10px; text-align:center; color:${winColor}; font-weight:700;">${asp.winRate}%</td>
                        <td style="padding:10px; text-align:center; color:#d9d9d9;">${asp.avgReturn}%</td>
                        <td style="padding:10px; text-align:center; color:#00ff88; font-weight:600;">+${asp.maxGain}%</td>
                        <td style="padding:10px; text-align:center; color:#ff3b30; font-weight:600;">${asp.maxLoss}%</td>
                        <td style="padding:10px; text-align:center; color:#8b8e98;">${asp.stdDev}</td>
                    </tr>
                `;
            });
        }

        html += `
                </tbody>
            </table>
            <div style="padding:16px 0 0 0; font-size:10px; color:#8b8e98; line-height:1.6;">
                <span style="color:#e6b350; font-weight:600;">INTERPRETATION: </span> 
                "Win Rate" is the percentage of historical days where price closed higher when this aspect was exact.
            </div>
        `;

        container.innerHTML = html;
    }

    function renderCosmicTimeline(containerId, events) {
        const container = document.getElementById(containerId);
        if (!container) return;

        if (!events || events.length === 0) {
            container.innerHTML = '<div style="padding:20px; color:#8b8e98; text-align:center;">No historical events detected in this range.</div>';
            return;
        }

        let html = '';
        // Sort and reverse to show most recent first or chronological? Let's show chronological for backtesting history
        const sorted = [...events].sort((a,b) => (typeof a.time === 'string' ? new Date(a.time) : a.time) - (typeof b.time === 'string' ? new Date(b.time) : b.time));

        sorted.forEach(evt => {
            if (!evt.text) return; // Only show events with labels
            
            const date = new Date(typeof evt.time === 'string' ? evt.time : evt.time * 1000);
            const dateStr = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
            const color = evt.highlight ? '#e6b350' : '#8b8e98';
            const bgColor = evt.highlight ? 'rgba(230,179,80,0.1)' : 'transparent';

            html += `
                <div style="border-bottom:1px solid #1f2330; padding:12px 8px; background:${bgColor}; border-radius:4px; margin-bottom:4px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                        <span style="color:${color}; font-weight:700; font-size:11px;">${evt.text}</span>
                        <span style="color:#b2b5be; font-size:10px;">${dateStr}</span>
                    </div>
                    <div style="font-size:9px; color:#8b8e98; text-transform:uppercase;">
                        ${evt.type === 'full' ? 'Full Moon Cycle' : evt.type === 'new' ? 'New Moon Cycle' : 'Planetary Event'}
                    </div>
                </div>
            `;
        });

        container.innerHTML = html || '<div style="padding:20px; color:#8b8e98; text-align:center;">No major events labeled.</div>';
    }

    return {
        renderVolatilityHeatmap,
        renderOrbPreview,
        renderPlanetaryDeclination,
        renderBacktestingReport,
        renderCosmicTimeline
    };

})();
