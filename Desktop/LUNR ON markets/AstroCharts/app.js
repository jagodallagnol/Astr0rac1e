// ============================================
// AstroCharts - Main Logic with Real Data
// ============================================
console.log("APP.JS LOADED AND RUNNING");

// ============================================
// Info Modal Function
// ============================================
window.showInfoModal = function(title, content) {
    const modal = document.getElementById('infoModal');
    const titleEl = document.getElementById('infoModalTitle');
    const contentEl = document.getElementById('infoModalContent');
    if (!modal || !titleEl || !contentEl) return;
    titleEl.textContent = title;
    contentEl.innerHTML = content;
    modal.style.display = 'flex';
};

// Close modal on backdrop click
document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('infoModal');
    if (modal) {
        modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
    }
});


// Initialize Main Chart
try {
const chartContainer = document.getElementById('mainChart');
const chartOptions = {
    autoSize: true,
    layout: {
        textColor: '#b2b5be',
        background: { type: 'solid', color: 'transparent' },
    },
    grid: {
        vertLines: { color: 'rgba(42, 46, 57, 0.5)' },
        horzLines: { color: 'rgba(42, 46, 57, 0.5)' },
    },
    crosshair: { mode: LightweightCharts.CrosshairMode.Normal },
    rightPriceScale: { borderColor: 'rgba(42, 46, 57, 0.5)' },
    timeScale: {
        borderColor: 'rgba(42, 46, 57, 0.5)',
        timeVisible: true,
    },
};

const chart = LightweightCharts.createChart(chartContainer, chartOptions);

const candleSeries = chart.addCandlestickSeries({
    upColor: '#e6b350', // Gold up candles
    downColor: 'rgba(255,255,255,0.8)', // White down candles
    borderDownColor: 'rgba(255,255,255,0.8)',
    borderUpColor: '#e6b350',
    wickDownColor: 'rgba(255,255,255,0.8)',
    wickUpColor: '#e6b350',
});

// HTML Overlay Container
const moonContainer = document.createElement('div');
moonContainer.id = 'moon-overlay-container';
moonContainer.style.position = 'absolute';
moonContainer.style.top = '0';
moonContainer.style.left = '0';
moonContainer.style.width = '100%';
moonContainer.style.height = '100%';
moonContainer.style.pointerEvents = 'none';
chartContainer.appendChild(moonContainer);

let moonElements = [];
let showAstroMarkers = true;

function drawMoonsOverlay(moonEventsArr, data, activeChart) {
    if (!showAstroMarkers) {
        moonContainer.innerHTML = '';
        moonElements = [];
        return;
    }
    moonContainer.innerHTML = ''; // clear
    moonElements = [];

    moonEventsArr.forEach(evt => {
        // Create Line
        const line = document.createElement('div');
        line.style.position = 'absolute';
        line.style.width = '1px';
        line.style.backgroundColor = evt.highlight ? 'rgba(230, 179, 80, 0.4)' : 'rgba(255,255,255,0.1)';
        line.style.top = '40px';
        line.style.bottom = '20px';
        line.style.zIndex = '5';
        moonContainer.appendChild(line);

        // Create Moon icon
        const moon = document.createElement('div');
        moon.classList.add('custom-moon-marker');
        moon.classList.add(`moon-${evt.type}`);
        moon.style.top = '30px';
        moonContainer.appendChild(moon);

        // Create Label if exists
        let label = null;
        if (evt.text) {
            label = document.createElement('div');
            label.classList.add('event-label');
            label.innerText = evt.text;
            
            // Randomize Y position slightly to avoid overlap
            const randomY = 60 + Math.random() * 80;
            label.style.top = `${randomY}px`;
            
            if (evt.highlight) {
                label.style.color = '#e6b350';
                label.style.borderColor = '#e6b350';
            }
            moonContainer.appendChild(label);
        }

        moonElements.push({ time: evt.time, element: moon, line: line, label: label });
    });

    activeChart.timeScale().subscribeVisibleTimeRangeChange(syncMoons);
    // Initial sync
    setTimeout(syncMoons, 50);
}

function syncMoons() {
    moonElements.forEach(item => {
        const coordinate = chart.timeScale().timeToCoordinate(item.time);
        if (coordinate !== null) {
            item.element.style.left = `${coordinate}px`;
            item.element.style.display = 'block';
            
            item.line.style.left = `${coordinate}px`;
            item.line.style.display = 'block';
            
            if (item.label) {
                item.label.style.left = `${coordinate}px`;
                item.label.style.display = 'block';
            }
        } else {
            item.element.style.display = 'none';
            item.line.style.display = 'none';
            if (item.label) item.label.style.display = 'none';
        }
    });
}

// ============================================
// Backtesting Astro Chart (S&P 500)
// ============================================
const backtestContainer = document.getElementById('backtestChart');
const backtestChart = LightweightCharts.createChart(backtestContainer, {
    autoSize: true,
    layout: {
        textColor: '#8b8e98',
        background: { type: 'solid', color: 'transparent' },
        fontFamily: "'Inter', sans-serif",
    },
    grid: {
        vertLines: { color: 'rgba(42, 46, 57, 0.3)' },
        horzLines: { color: 'rgba(42, 46, 57, 0.3)' },
    },
    rightPriceScale: { visible: false },
    timeScale: {
        borderColor: 'rgba(42, 46, 57, 0.5)',
        rightOffset: 5,
        timeVisible: true,
        secondsVisible: false,
    },
    handleScroll: true,
    handleScale: true
});

const areaSeries = backtestChart.addAreaSeries({
    lineColor: '#e6b350',
    topColor: 'rgba(230, 179, 80, 0.4)',
    bottomColor: 'rgba(230, 179, 80, 0.0)',
    lineWidth: 1,
});

// ============================================
// Real Data Integration
// ============================================
let currentTimeframe = '1d';
let currentSymbol = 'BTCUSDT';
let activeTabId = 'dashboard-page';

async function loadDataAndAstrology(symbol = 'BTCUSDT', interval = '1d') {
    currentSymbol = symbol;
    currentTimeframe = interval;
    console.log("loadDataAndAstrology called with", symbol, interval);
    try {
        const sigEl = document.getElementById('mainSentimentText'); // use the text element
        if (sigEl) sigEl.innerHTML = `ANALYZING...`;
        
        // Reset needle to neutral (0 deg) while analyzing
        updateSentimentNeedle(50);
        
        // 1. Fetch Binance Crypto Data (Deep fetch for backtesting if needed)
        // For the main chart we use 1000 candles, for backtesting we'll use more
        const klines = await API.getBinanceKlines(symbol, interval, 1000);
        window.lastKlines = klines;
        
        // Update chart time axis settings based on timeframe
        const isIntraday = ['1m','3m','5m','15m','30m','1h','2h','4h','6h','8h','12h'].includes(interval);
        chart.applyOptions({
            timeScale: {
                timeVisible: isIntraday,
                secondsVisible: ['1m','3m','5m'].includes(interval),
            }
        });
        
        // 2. Fetch Deep Data for Backtesting (e.g. 3000 candles)
        const deepKlines = await API.getBinanceHistoricalDeep(symbol, interval, 3);
        window.deepKlines = deepKlines;

        // Populate the smaller backtestChart on the Dashboard with deep data
        const areaData = deepKlines.map(c => ({ time: c.time, value: c.close }));
        areaSeries.setData(areaData);
        backtestChart.timeScale().fitContent();
        
        // 3. Astrological Calculations
        const moonEventsArr = [];
        let lastPhase = -1;
        let jupSaturnMarkerAdded = false;
        let lastFullMoonDate = null;

        klines.forEach((candle, i) => {
            const d = new Date(typeof candle.time === 'string' ? candle.time : candle.time * 1000);
            const t = (d.getTime() / 1000 - 946728000) / 3155760000; // rough Julian centuries for speed if needed, or use Ephemeris.jCenturies
            const jc = (Ephemeris.moonNode ? (d.getTime() / 86400000 + 2440587.5 - 2451545.0) / 36525 : 0); // precise

            // Check Moon Phases
            const phase = Ephemeris.moonPhaseAngle(d);
            if (lastPhase !== -1) {
                // DETECT NEW MOON
                if (lastPhase > 300 && phase < 30 && lastPhase > phase) {
                    const node = Ephemeris.moonNode(jc);
                    const sun = Ephemeris.sunLongitude(jc);
                    const isEclipse = Math.abs(norm180(sun - node)) < 15 || Math.abs(norm180(sun - node - 180)) < 15;
                    
                    moonEventsArr.push({ 
                        time: candle.time, 
                        type: 'new', 
                        text: isEclipse ? 'SOLAR ECLIPSE' : '',
                        highlight: isEclipse
                    });
                }
                // DETECT FULL MOON
                else if (lastPhase < 180 && phase >= 180) {
                    const node = Ephemeris.moonNode(jc);
                    const sun = Ephemeris.sunLongitude(jc);
                    const isEclipse = Math.abs(norm180(sun - node)) < 15 || Math.abs(norm180(sun - node - 180)) < 15;
                    
                    // Identify Moon Type
                    let moonType = 'FULL MOON';
                    const dist = Ephemeris.moonDistance(jc);
                    if (dist < 360000) moonType = 'SUPER MOON';
                    
                    const moonName = getMoonName(d);
                    if (moonName) moonType = `${moonName.toUpperCase()} FULL MOON`;

                    if (lastFullMoonDate && d.getMonth() === lastFullMoonDate.getMonth()) moonType = 'BLUE MOON';
                    if (isEclipse) moonType = 'LUNAR ECLIPSE';

                    moonEventsArr.push({ 
                        time: candle.time, 
                        type: 'full', 
                        text: moonType,
                        highlight: isEclipse || moonType.includes('SUPER') || moonType.includes('ECLIPSE')
                    });
                    lastFullMoonDate = new Date(d);
                }
            }
            lastPhase = phase;

            // Check Significant Conjunctions (for labels)
            if (i % 20 === 0) { // Check every 20 candles to save CPU
                const pts = Ephemeris.getPlanets(d);
                const jup = pts.find(p => p.name === 'Jupiter');
                const sat = pts.find(p => p.name === 'Saturn');
                const mar = pts.find(p => p.name === 'Mars');
                
                // Jup-Sat
                let distJS = Math.abs(jup.lon - sat.lon);
                if (distJS > 180) distJS = 360 - distJS;
                if (distJS < 2.0 && !jupSaturnMarkerAdded) {
                    moonEventsArr.push({ time: candle.time, type: 'full', text: 'JUP-SAT CONJUNCTION', highlight: true });
                    jupSaturnMarkerAdded = true;
                } else if (distJS > 5.0) jupSaturnMarkerAdded = false;
            }
        });

        // 4. Render Main Chart
        candleSeries.setData(klines);
        chart.timeScale().fitContent();
        
        // Update Title - Targeted update to keep cryptoSelect!
        const tfLabel = interval.toUpperCase();
        const cryptoSelectEl = document.getElementById('cryptoSelect');
        if (cryptoSelectEl) {
            // Update the title by setting the select value if needed, 
            // but we usually want to update a label.
            // Since we went back to a styled select, we just ensures it matches.
            cryptoSelectEl.value = symbol;
        }
        
        drawMoonsOverlay(moonEventsArr, klines, chart);

        // 5. Update Backtesting Markers on Area Chart
        const btMarkers = [];
        moonEventsArr.forEach(evt => {
            if (evt.highlight || evt.text) {
                btMarkers.push({
                    time: evt.time,
                    position: 'aboveBar',
                    color: evt.highlight ? '#e6b350' : '#8b8e98',
                    shape: 'circle',
                    text: evt.text ? evt.text.split(' ')[0] : ''
                });
            }
        });
        areaSeries.setMarkers(btMarkers);
        
        // 6. Initialize Market Cycles Data with deepKlines
        try {
            if (typeof HeatmapVolatility !== 'undefined' && typeof MarketCycles !== 'undefined') {
                const formattedData = deepKlines.map(c => ({
                    open: c.open, high: c.high, low: c.low, close: c.close,
                    date: new Date(typeof c.time === 'string' ? c.time : c.time * 1000)
                }));
                HeatmapVolatility.calculateATR(formattedData);
                HeatmapVolatility.buildDayOfMonthMatrix();
                
                if (typeof CosmicEvents !== 'undefined') {
                    CosmicEvents.renderMoonTimeline(klines);
                    CosmicEvents.renderMoonPanel();
                }

                Backtesting.setHistoricalData(deepKlines);
                
                const aspectsCache = {};
                // Cache aspects for the deep timeframe
                deepKlines.forEach((c, idx) => {
                    if (idx % 5 === 0 || idx > deepKlines.length - 100) { // Sampling for large datasets
                        const d = new Date(typeof c.time === 'string' ? c.time : c.time * 1000);
                        const dateKey = typeof c.time === 'string' ? c.time : d.toISOString();
                        const pts = Ephemeris.getPlanets(d);
                        aspectsCache[dateKey] = OrbDynamic.getAllAspectsDynamic(pts, {
                            applicableAspects: [0, 60, 90, 120, 180],
                            signalStrength: 0.5,
                            daysFromPeak: 0
                        });
                    }
                });
                window.lastAspectsCache = aspectsCache;
                window.lastMoonEvents = moonEventsArr;
        
                if (activeTabId === 'market-cycles-page') {
                    MarketCycles.renderBacktestingReport('backtesting-table-panel', window.lastAspectsCache);
                    MarketCycles.renderCosmicTimeline('cosmic-events-timeline', window.lastMoonEvents);
                }
                
                MarketCycles.renderVolatilityHeatmap('heatmap-panel');
                MarketCycles.renderOrbPreview('orbs-panel');
                MarketCycles.renderPlanetaryDeclination('declination-panel');
            }
        } catch (mcErr) {
            console.error("Market Cycles Error:", mcErr);
        }

        // 7. Calculate Final Sentiment Score & Update Gauge
        calculateAndSetSentiment(klines[klines.length-1]);

    } catch(err) {
        console.error("Error loading data", err);
    }
}

function calculateAndSetSentiment(lastCandle) {
    if (!lastCandle) return;
    const now = new Date(typeof lastCandle.time === 'string' ? lastCandle.time : lastCandle.time * 1000);
    const pts = Ephemeris.getPlanets(now);
    const aspects = (typeof Aspects !== 'undefined') ? Aspects.getAspects(pts) : [];
    
    // Weight-based scoring
    let score = 50; // Neutral start
    
    aspects.forEach(asp => {
        // Simple weights: 0 (conjunction) is neutral/positive, 60/120 (trine/sextile) positive, 90/180 negative/tense
        if ([60, 120].includes(asp.angle)) score += 5;
        if ([90, 180].includes(asp.angle)) score -= 7;
        if (asp.angle === 0) score += 3; // Conjunction added boost
    });
    
    // Clamp score
    score = Math.max(0, Math.min(100, score));
    
    // Update Needle
    updateSentimentNeedle(score);
    
    // Update Text
    const textEl = document.getElementById('mainSentimentText');
    if (textEl) {
        if (score > 60) {
            textEl.innerText = "BULLISH";
            textEl.style.color = "#00ff88";
        } else if (score < 40) {
            textEl.innerText = "BEARISH";
            textEl.style.color = "#ff3b30";
        } else {
            textEl.innerText = "NEUTRAL";
            textEl.style.color = "#e6b350";
        }
    }
}

function updateSentimentNeedle(score) {
    const needle = document.getElementById('sentimentNeedle');
    if (needle) {
        // Map 0-100 to -90 to +90 degrees
        const deg = -90 + (score * 1.8);
        needle.style.transform = `translateX(-50%) rotate(${deg}deg)`;
    }
}

// Ensure the helper is available
function norm180(x) { 
    x = (x % 360 + 360) % 360; 
    return x > 180 ? x - 360 : x; 
}

function getMoonName(date) {
    const month = date.getMonth();
    const names = [
        "Wolf", "Snow", "Worm", "Pink", "Flower", "Strawberry",
        "Buck", "Sturgeon", "Harvest", "Hunter", "Beaver", "Cold"
    ];
    return names[month] || "";
}

// ============================================
// Start sequence
// ============================================
// Initial load
loadDataAndAstrology();

// Add event listener for crypto select
const cryptoSelect = document.getElementById('cryptoSelect');
if (cryptoSelect) {
    cryptoSelect.addEventListener('change', (e) => {
        loadDataAndAstrology(e.target.value, currentTimeframe);
    });
}

// Add event listener for timeframe selector
const timeframeSelector = document.getElementById('timeframeSelector');
if (timeframeSelector) {
    timeframeSelector.addEventListener('click', (e) => {
        const btn = e.target.closest('.tf-btn');
        if (!btn) return;
        
        // Update active class
        document.querySelectorAll('.tf-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const tf = btn.getAttribute('data-tf');
        loadDataAndAstrology(currentSymbol, tf);
    });
}

// Add event listener for Astrochart Toggle
const astroToggle = document.getElementById('astroToggle');
if (astroToggle) {
    astroToggle.addEventListener('change', (e) => {
        showAstroMarkers = e.target.checked;
        if (window.lastMoonEvents && window.lastKlines) {
            drawMoonsOverlay(window.lastMoonEvents, window.lastKlines, chart);
        }
    });
}

// ============================================
// Tab Navigation Logic
// ============================================
document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        // Ignore disabled tabs
        if (tab.style.cursor === 'not-allowed') return;

        // Update active tab styling
        document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        // Hide all pages
        document.querySelectorAll('.page-container').forEach(page => {
            page.style.display = 'none';
        });

        // Show target page
        const targetId = tab.getAttribute('data-tab');
        console.log("Switching to tab:", targetId);
        if (targetId) {
            activeTabId = targetId;
            const targetPage = document.getElementById(targetId);
            if (targetPage) {
                targetPage.style.display = 'flex';
            } else {
                console.error("Target page not found:", targetId);
                return;
            }
            
            // Resize charts if switching back to dashboard
            if (targetId === 'dashboard-page') {
                setTimeout(() => {
                    try {
                        if (chart) chart.timeScale().fitContent();
                        if (backtestChart) backtestChart.timeScale().fitContent();
                    } catch(e) { console.warn("Chart resize warn:", e); }
                }, 50);
            }

            // Re-render Market Cycles components on tab switch
            if (targetId === 'market-cycles-page') {
                setTimeout(() => {
                    try {
                        if (typeof MarketCycles !== 'undefined') {
                            console.log("Re-rendering Market Cycles...");
                            MarketCycles.renderVolatilityHeatmap('heatmap-panel');
                            MarketCycles.renderOrbPreview('orbs-panel');
                            MarketCycles.renderPlanetaryDeclination('declination-panel');
                            if (window.lastAspectsCache) {
                                MarketCycles.renderBacktestingReport('backtesting-table-panel', window.lastAspectsCache);
                            }
                            if (window.lastMoonEvents) {
                                MarketCycles.renderCosmicTimeline('cosmic-events-timeline', window.lastMoonEvents);
                            }
                        }
                    } catch(e) { console.error('Market Cycles re-render error:', e); }
                }, 50);
            }

            // Re-render Astro Calendar components
            if (targetId === 'astro-calendar-page') {
                setTimeout(() => {
                    try {
                        console.log("Re-rendering Astro Calendar...");
                        initAstroCalendar();
                    } catch(e) { console.error('Astro Calendar re-render error:', e); }
                }, 50);
            }
        }
    });
});

// ============================================
// Astro Calendar Initialization
// ============================================
function initAstroCalendar() {
    try {
        const now = new Date();
        
        // 1. Draw Moon Components
        if (typeof CosmicEvents !== 'undefined') {
            CosmicEvents.renderMoonPanel();
            if (window.lastKlines) {
                CosmicEvents.renderMoonTimeline(window.lastKlines);
            }
        }

        // 2. Draw Astro Wheel
        if (typeof Wheel !== 'undefined' && typeof Aspects !== 'undefined') {
            const planets = Ephemeris.getPlanets(now);
            const aspects = Aspects.getAspects(planets);
            Wheel.draw(planets, aspects);
        }
        
        // 2. Populate Upcoming Events
        if (typeof CosmicEvents !== 'undefined') {
            const events = CosmicEvents.getUpcoming(now);
            const eventsPanel = document.getElementById('eventspanel');
            eventsPanel.innerHTML = '';
            
            if (events.length === 0) {
                eventsPanel.innerHTML = '<div style="color:#8b8e98; text-align:center; padding:20px;">No major events in next 30 days.</div>';
            } else {
                events.forEach(evt => {
                    const dateStr = evt.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
                    
                    // Color coding based on signal
                    let sigColor = '#8b8e98';
                    if (evt.sig === 'BULLISH') sigColor = '#00ff88';
                    if (evt.sig === 'BEARISH') sigColor = '#ff3b30';
                    if (evt.sig === 'NEUTRAL') sigColor = '#e6b350';
                    
                    const eventHTML = `
                        <div style="border-bottom: 1px solid #1f2330; padding: 12px 0; margin-bottom: 4px;">
                            <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
                                <div style="font-weight:600; color:${evt.color}; font-size:13px; display:flex; align-items:center; gap:8px;">
                                    <div style="width:8px; height:8px; border-radius:50%; background:${evt.color}; box-shadow:0 0 8px ${evt.color}80;"></div>
                                    ${evt.name}
                                </div>
                                <div style="font-size:11px; color:#b2b5be;">${dateStr}</div>
                            </div>
                            <div style="font-size:10px; font-weight:700; color:${sigColor}; margin-bottom:4px;">SIGNAL: ${evt.sig}</div>
                            <div style="font-size:11px; color:#8b8e98; line-height:1.4;">${evt.why}</div>
                        </div>
                    `;
                    eventsPanel.innerHTML += eventHTML;
                });
            }
        }
        // Initial signal (Analisi in corso...)
        document.getElementById('sentiment-signal').innerHTML = `<h3 id="sentiment-signal-text" class="analyzing-banner">ANALYZING...</h3>`;
    } catch(err) {
        document.getElementById('astro-calendar-page').innerHTML += `<div style="color:red; position:absolute; z-index:9999; top:50px; left:50px;">Astro Calendar Error: ${err.message}</div>`;
        console.error("Astro Calendar Error:", err);
    }
}

// Initialize Calendar
setTimeout(initAstroCalendar, 500);

} catch (e) {
    console.error("FATAL ERROR IN APP.JS:", e);
    document.body.innerHTML += `<div style="color:red; position:absolute; z-index:9999; top:10px; left:10px;">ERROR: ${e.message}</div>`;
}
