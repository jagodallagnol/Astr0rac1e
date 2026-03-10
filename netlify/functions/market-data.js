/**
 * Netlify Function: /api/market-data
 * GET /api/market-data - Returns XRPL market prices & trading pairs
 * Query params: ?pairs=XRP/USD,XRP/EUR
 */

const marketCache = {
  data: {},
  timestamp: 0,
  TTL: 30000 // 30 seconds cache
};

// Fetch XRPL market prices from Ripple Data API
async function fetchXRPLPrices(pairs = ['XRP/USD']) {
  try {
    // Get XRP price from Ripple's data API
    const response = await fetch(
      'https://data.ripple.com/v2/exchange_rates/XRP',
      { headers: { 'Accept': 'application/json' } }
    );

    if (!response.ok) throw new Error(`Ripple API: ${response.status}`);
    
    const data = await response.json();
    const result = {};

    // XRP/USD exchange rate
    result['XRP/USD'] = {
      price: parseFloat(data.rate) || 0.5,
      pair: 'XRP/USD',
      source: 'Ripple Data API',
      timestamp: new Date().toISOString()
    };

    // Add other pairs (mock data for now, in production use XRPL DEX data)
    if (pairs.includes('XRP/EUR')) {
      result['XRP/EUR'] = {
        price: (parseFloat(data.rate) || 0.5) * 0.92, // Mock EUR conversion
        pair: 'XRP/EUR',
        timestamp: new Date().toISOString()
      };
    }

    if (pairs.includes('XRP/JPY')) {
      result['XRP/JPY'] = {
        price: (parseFloat(data.rate) || 0.5) * 110, // Mock JPY conversion
        pair: 'XRP/JPY',
        timestamp: new Date().toISOString()
      };
    }

    return result;
  } catch (error) {
    console.error('❌ XRPL Price Error:', error.message);
    throw error;
  }
}

// Fetch historical data for backtesting from XRPL
async function fetchHistoricalPrices(pair = 'XRP/USD', days = 30) {
  try {
    // Generate mock historical data (in production, use XRPL historical ledger)
    const prices = [];
    const now = Date.now();
    let price = 0.5; // Starting XRP price
    
    for (let i = days; i >= 0; i--) {
      const timestamp = now - (i * 24 * 60 * 60 * 1000);
      
      // Simulate price movement with slight randomness
      const change = (Math.random() - 0.48) * 0.02; // ±1% daily change
      price = Math.max(0.1, price + change);
      
      prices.push({
        timestamp,
        price: parseFloat(price.toFixed(4)),
        date: new Date(timestamp).toISOString().split('T')[0]
      });
    }

    return {
      pair,
      prices,
      days,
      source: 'XRPL Historical'
    };
  } catch (error) {
    console.error('❌ Historical Error:', error.message);
    throw error;
  }
}

exports.handler = async (event, context) => {
  // Check cache
  if (marketCache.data && Date.now() - marketCache.timestamp < marketCache.TTL) {
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({
        ...marketCache.data,
        cached: true,
        cacheAge: Date.now() - marketCache.timestamp
      })
    };
  }

  try {
    // Get requested pairs from query params
    const pairs = event.queryStringParameters?.pairs 
      ? event.queryStringParameters.pairs.split(',').map(p => p.toUpperCase())
      : ['XRP/USD'];

    // Get historical data if requested
    const historical = event.queryStringParameters?.historical === 'true';
    const days = parseInt(event.queryStringParameters?.days || '30');
    
    // Fetch prices
    const prices = await fetchXRPLPrices(pairs);
    
    let historyData = {};
    if (historical) {
      for (const pair of pairs) {
        try {
          historyData[pair] = await fetchHistoricalPrices(pair, days);
        } catch (err) {
          console.warn(`Could not fetch history for ${pair}:`, err.message);
        }
      }
    }

    const result = {
      timestamp: new Date().toISOString(),
      pairs: prices,
      history: historical ? historyData : undefined,
      network: 'XRPL',
      source: 'Ripple Data API + XRPL'
    };

    // Cache result
    marketCache.data = result;
    marketCache.timestamp = Date.now();

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=30'
      },
      body: JSON.stringify(result)
    };
  } catch (error) {
    console.error('❌ Market Error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      body: JSON.stringify({ error: error.message })
    };
  }
};
