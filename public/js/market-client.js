/**
 * Market Data Client
 * Fetches XRPL market prices and historical data
 */

import { appState } from './app.js';

export async function fetchMarketPrices(pairs = ['XRP/USD']) {
  const endpoint = appState.apiEndpoint || window.location.origin;
  const pairsStr = pairs.join(',');
  const url = `${endpoint}/.netlify/functions/market-data?pairs=${pairsStr}`;

  try {
    console.log(`📊 Fetching market data: ${url}`);
    
    const response = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      headers: { 'Accept': 'application/json' }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('✓ Market data received:', data);
    return data;
  } catch (error) {
    console.error('❌ Market API Error:', error.message);
    throw error;
  }
}

export async function fetchHistoricalData(pair = 'XRP/USD', days = 30) {
  const endpoint = appState.apiEndpoint || window.location.origin;
  const url = `${endpoint}/.netlify/functions/market-data?pairs=${pair}&historical=true&days=${days}`;

  try {
    console.log(`📈 Fetching historical data: ${pair} (${days} days)`);
    
    const response = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      headers: { 'Accept': 'application/json' }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('✓ Historical data received:', data);
    return data;
  } catch (error) {
    console.error('❌ Historical API Error:', error.message);
    throw error;
  }
}

export async function runBacktest(pair, startDate, endDate, strategy = 'astro') {
  const endpoint = appState.apiEndpoint || window.location.origin;
  const url = `${endpoint}/.netlify/functions/backtest`;

  try {
    console.log(`🔄 Running backtest: ${pair} from ${startDate} to ${endDate}`);
    
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pair, startDate, endDate, strategy })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('✓ Backtest results:', data);
    return data;
  } catch (error) {
    console.error('❌ Backtest Error:', error.message);
    throw error;
  }
}
