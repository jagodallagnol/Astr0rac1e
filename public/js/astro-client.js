/**
 * Astro Data Client
 * Fetches ephemeris & astro data from backend API
 * NO SECRETS in client code - all via backend proxy
 */

import { appState } from './app.js';

export async function fetchAstro() {
  const endpoint = appState.apiEndpoint || window.location.origin;
  const path = '/.netlify/functions/astro';
  const fullUrl = `${endpoint}${path}`;
  
  try {
    console.log(`📡 Fetching from: ${fullUrl}`);
    
    const response = await fetch(fullUrl, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        'Accept': 'application/json'
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log('✓ Astro data received:', data);
    
    return data;
  } catch (error) {
    console.error('❌ Astro API Error:', error.message);
    
    // Try fallback to relative path
    try {
      console.log('⚠ Trying relative path fallback...');
      const response = await fetch(path, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          'Accept': 'application/json'
        }
      });
      
      if (!response.ok) throw new Error('Fallback also failed');
      return await response.json();
    } catch (fallbackError) {
      console.error('❌ Fallback failed:', fallbackError);
      throw error;
    }
  }
}

/**
 * Generate trading signals based on astro aspects
 */
export function generateSignals(astroData) {
  if (!astroData || !astroData.aspects) return [];
  
  const signals = [];
  
  // Analyze aspects for trading signals
  astroData.aspects.forEach(aspect => {
    let direction = 'NEUTRAL';
    let confidence = 65;
    let reason = '';
    
    // Venus aspects → BULLISH
    if (aspect.planet1 === 'Venus' || aspect.planet2 === 'Venus') {
      if (aspect.type === 'conjunction' || aspect.type === 'trine') {
        direction = 'LONG';
        confidence = 78;
        reason = 'Venus harmonic alignment indicates market expansion';
      }
    }
    
    // Mars aspects → BEARISH if retrograde or square
    if (aspect.planet1 === 'Mars' || aspect.planet2 === 'Mars') {
      if (aspect.type === 'opposition' || aspect.type === 'square') {
        direction = 'SHORT';
        confidence = 72;
        reason = 'Mars tension suggests caution and retracement';
      }
    }
    
    // Jupiter trine → BULLISH
    if ((aspect.planet1 === 'Jupiter' && aspect.type === 'trine') || 
        (aspect.planet2 === 'Jupiter' && aspect.type === 'trine')) {
      direction = 'LONG';
      confidence = 81;
      reason = 'Jupiter expansion aspect favors uptrends';
    }
    
    if (direction !== 'NEUTRAL') {
      signals.push({
        pair: 'XRP/USD',
        direction,
        confidence,
        reason,
        aspect: `${aspect.planet1} ${aspect.type} ${aspect.planet2}`,
        timestamp: new Date().toISOString()
      });
    }
  });
  
  return signals;
}

/**
 * Create XUMM payload for signing transactions
 */
export async function createXummPayload(tx, memo = '') {
  const endpoint = appState.apiEndpoint || window.location.origin;
  const url = `${endpoint}/.netlify/functions/xumm-payload`;
  
  try {
    console.log('🔐 Creating XUMM payload for:', tx);
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ tx, memo })
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const payload = await response.json();
    console.log('✓ XUMM payload created:', payload);
    
    return payload;
  } catch (error) {
    console.error('❌ XUMM Payload Error:', error);
    throw error;
  }
}

/**
 * Build XRPL OfferCreate transaction for trading
 */
export function buildXrplTx(signal, walletAddress) {
  if (!walletAddress || !walletAddress.startsWith('r')) {
    throw new Error('Invalid wallet address');
  }
  
  const amount = '500'; // USD amount to trade
  const sequence = Math.floor(Math.random() * 1000000); // Generate sequence
  const fee = '12'; // XRP drops
  
  // Buy XRP with USD (LONG signal)
  if (signal.direction === 'LONG') {
    return {
      Account: walletAddress,
      TransactionType: 'OfferCreate',
      TakerGets: amount, // USD
      TakerPays: {
        currency: 'XRP',
        value: '100', // XRP amount
        issuer: 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH'
      },
      Fee: fee,
      Sequence: sequence
    };
  }
  
  // Sell XRP for USD (SHORT signal)
  return {
    Account: walletAddress,
    TransactionType: 'OfferCreate',
    TakerGets: {
      currency: 'USD',
      value: amount,
      issuer: 'rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH'
    },
    TakerPays: '100000000', // 100 XRP in drops
    Fee: fee,
    Sequence: sequence
  };
}

/**
 * Sign transaction with Xaman (opens QR/deeplink)
 */
export async function signWithXaman(signal, walletAddress) {
  try {
    const tx = buildXrplTx(signal, walletAddress);
    const memo = `ÆTHER Oracle • ${signal.direction} • ${signal.aspect} • Conf: ${signal.confidence}%`;
    
    const payload = await createXummPayload(tx, memo);
    
    // Return URL to open Xaman
    if (payload.next?.xumm) {
      return {
        uuid: payload.uuid,
        xummUrl: payload.next.xumm,
        deepLink: payload.next.deeplink,
        qr: payload.refs?.qr_png || null
      };
    }
    
    throw new Error('No signing URL in payload');
  } catch (error) {
    console.error('❌ Sign error:', error);
    throw error;
  }
}
