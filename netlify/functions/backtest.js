/**
 * Netlify Function: /api/backtest
 * POST /api/backtest - Run backtest on XRPL historical data with astro signals
 * Body: { pair: 'XRP/USD', startDate: '2026-01-01', endDate: '2026-03-10', strategy: 'astro' }
 */

// Generate moon phases for date range
function generateMoonPhasesForRange(startDate, endDate) {
  const phases = [];
  const current = new Date(startDate);
  
  while (current <= new Date(endDate)) {
    const phase = calculateMoonPhase(current);
    phases.push({
      date: new Date(current).toISOString().split('T')[0],
      phase,
      timestamp: current.getTime()
    });
    current.setDate(current.getDate() + 1);
  }
  
  return phases;
}

// Calculate moon phase for a date
function calculateMoonPhase(date) {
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
  
  let pn;
  if (pa < 22.5) pn = 'New Moon';
  else if (pa < 67.5) pn = 'Waxing Crescent';
  else if (pa < 112.5) pn = 'First Quarter';
  else if (pa < 157.5) pn = 'Waxing Gibbous';
  else if (pa < 202.5) pn = 'Full Moon';
  else if (pa < 247.5) pn = 'Waning Gibbous';
  else if (pa < 292.5) pn = 'Last Quarter';
  else pn = 'Waning Crescent';
  
  return { phase: pn, angle: pa };
}

// Generate signals based on astro + technical
function generateBacktestSignals(prices, moonPhases) {
  const signals = [];
  
  for (let i = 1; i < prices.length; i++) {
    const prev = prices[i - 1];
    const curr = prices[i];
    const changePercent = ((curr.price - prev.price) / prev.price) * 100;
    
    const moonData = moonPhases[i];
    
    // Signal logic: combine astro + technicals
    let direction = null;
    let confidence = 0;
    let reason = '';
    
    // Full Moon = more volatile, LONG bias
    if (moonData.phase === 'Full Moon' && changePercent > 0.5) {
      direction = 'LONG';
      confidence = 72;
      reason = 'Full Moon + positive price action';
    }
    // New Moon = consolidation, SHORT on downtrend
    else if (moonData.phase === 'New Moon' && changePercent < -0.5) {
      direction = 'SHORT';
      confidence = 68;
      reason = 'New Moon + negative price action';
    }
    // Waxing = uptrend bias
    else if (moonData.phase.includes('Waxing') && changePercent > 0.3) {
      direction = 'LONG';
      confidence = 65;
      reason = 'Waxing Moon + uptrend';
    }
    // Waning = downtrend bias
    else if (moonData.phase.includes('Waning') && changePercent < -0.3) {
      direction = 'SHORT';
      confidence = 65;
      reason = 'Waning Moon + downtrend';
    }
    
    if (direction) {
      signals.push({
        date: new Date(curr.timestamp).toISOString().split('T')[0],
        direction,
        confidence,
        reason,
        priceAtSignal: curr.price,
        changePercent: changePercent.toFixed(2),
        moonPhase: moonData.phase
      });
    }
  }
  
  return signals;
}

// Analyze backtest results
function analyzeResults(signals, prices) {
  if (signals.length === 0) {
    return {
      totalSignals: 0,
      wins: 0,
      losses: 0,
      winRate: 0,
      avgProfit: 0,
      maxProfit: 0,
      maxLoss: 0
    };
  }
  
  let wins = 0;
  let losses = 0;
  let totalProfit = 0;
  let maxProfit = 0;
  let maxLoss = 0;
  
  signals.forEach((signal, idx) => {
    if (idx < signals.length - 1) {
      const nextSignal = signals[idx + 1];
      const entryPrice = signal.priceAtSignal;
      const exitPrice = nextSignal.priceAtSignal;
      
      let profit = 0;
      if (signal.direction === 'LONG') {
        profit = exitPrice - entryPrice;
      } else {
        profit = entryPrice - exitPrice;
      }
      
      if (profit > 0) {
        wins++;
        maxProfit = Math.max(maxProfit, profit);
      } else {
        losses++;
        maxLoss = Math.min(maxLoss, profit);
      }
      
      totalProfit += profit;
    }
  });
  
  const winRate = signals.length > 0 ? (wins / signals.length * 100).toFixed(1) : 0;
  const avgProfit = signals.length > 0 ? (totalProfit / signals.length).toFixed(2) : 0;
  
  return {
    totalSignals: signals.length,
    wins,
    losses,
    winRate: parseFloat(winRate),
    avgProfit: parseFloat(avgProfit),
    totalProfit: totalProfit.toFixed(2),
    maxProfit: maxProfit.toFixed(2),
    maxLoss: maxLoss.toFixed(2)
  };
}

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    const { pair = 'XRP/USD', startDate, endDate, strategy = 'astro' } = JSON.parse(event.body);
    
    if (!startDate || !endDate) {
      throw new Error('Missing startDate or endDate');
    }

    // Fetch historical prices
    const days = Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24));
    const marketResponse = await fetch(
      `${process.env.NETLIFY_URL || 'http://localhost:8888'}/.netlify/functions/market-data?pairs=${pair}&historical=true&days=${days}`
    );
    
    const marketData = await marketResponse.json();
    
    if (!marketData.history || !marketData.history[pair]) {
      throw new Error(`No historical data for ${pair}`);
    }
    
    const prices = marketData.history[pair].prices;
    const moonPhases = generateMoonPhasesForRange(startDate, endDate);
    
    // Generate signals
    const signals = generateBacktestSignals(prices, moonPhases);
    
    // Analyze results
    const analysis = analyzeResults(signals, prices);
    
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        pair,
        strategy,
        period: { startDate, endDate },
        signals,
        analysis,
        network: 'XRPL',
        timestamp: new Date().toISOString()
      })
    };
  } catch (error) {
    console.error('❌ Backtest Error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: error.message })
    };
  }
};
