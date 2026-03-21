/* ══════════════════════════════════════════════════════════
   js/backtesting.js  —  Historical Backtesting Module
   Correlates planetary aspects with historical XRP price movements
   Scans 2013-present data to calculate statistical relationships
   ══════════════════════════════════════════════════════════ */

const Backtesting = (() => {

  // Historical price data
  // Format: { date: Date, open: num, close: num, high: num, low: num, volume: num }
  let historicalData = [];

  // Backtesting results cache
  let correlationCache = {};

  /**
   * Set historical data directly from Binance Klines
   */
  function setHistoricalData(klinesData) {
      historicalData = klinesData.map(c => ({
          date: new Date(c.time || c.date),
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
          volume: c.volume || 0
      }));
      console.log(`[Backtesting] Set ${historicalData.length} records dynamically.`);
  }

  /**
   * Load historical XRP data from JSON file, CoinGecko API, or stub data
   * @param {Date} startDate - Beginning of historical range (default: 2013-01-01)
   * @param {Date} endDate - End of historical range (default: today)
   * @returns {Promise<Array>} Array of daily OHLCV data
   */
  async function loadHistoricalData(startDate = new Date(2013, 0, 1), endDate = new Date()) {
    try {
      console.log(`[Backtesting] Loading XRP data: ${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`);

      // Try 1: Load from local JSON file (fastest - Kaggle data)
      let data = await loadFromJSON();
      if (data && data.length > 0) {
        historicalData = data;
        console.log(`[Backtesting] ✅ Loaded ${historicalData.length} daily candles from JSON file`);
        return historicalData;
      }

      // Try 2: Load from CoinGecko API
      console.log('[Backtesting] JSON file not found, trying CoinGecko API...');
      data = await fetchCoinGeckoData(startDate, endDate);
      if (data && data.length > 0) {
        historicalData = data;
        console.log(`[Backtesting] ✅ Loaded ${historicalData.length} daily candles from CoinGecko`);
        return historicalData;
      }

      // Try 3: Fall back to stub data
      throw new Error('No data from JSON or CoinGecko');
    } catch (err) {
      console.error('[Backtesting] All data sources failed:', err);
      console.log('[Backtesting] Falling back to stub data...');
      historicalData = generateStubData(startDate, endDate);
      console.log(`[Backtesting] ⚠️ Generated ${historicalData.length} stub daily candles`);
      return historicalData;
    }
  }

  /**
   * Load historical data from JSON file (e.g., downloaded from Kaggle)
   * File should be at /data/xrp_historical.json
   */
  async function loadFromJSON() {
    try {
      const response = await fetch('./data/xrp_historical.json');
      if (!response.ok) {
        console.warn('[Backtesting] JSON file not found (404)');
        return null;
      }

      const jsonData = await response.json();
      if (!Array.isArray(jsonData)) {
        console.warn('[Backtesting] Invalid JSON format');
        return null;
      }

      // Parse JSON data into OHLCV format
      const data = jsonData.map(row => ({
        date: new Date(row.date),
        open: parseFloat(row.open),
        high: parseFloat(row.high),
        low: parseFloat(row.low),
        close: parseFloat(row.close),
        volume: parseFloat(row.volume || 0)
      })).sort((a, b) => a.date - b.date);

      console.log(`[Backtesting] Parsed ${data.length} records from JSON`);
      return data;
    } catch (err) {
      console.warn('[Backtesting] Error loading JSON:', err);
      return null;
    }
  }

  /**
   * Fetch daily OHLCV data from CoinGecko for XRP (Ripple)
   * API: https://api.coingecko.com/api/v3/coins/ripple/market_chart
   * Rate limit: 10-50 calls/minute (free tier)
   */
  async function fetchCoinGeckoData(startDate, endDate) {
    const startMs = startDate.getTime();
    const endMs = endDate.getTime();
    const allData = [];

    // CoinGecko free API returns max 1 year of daily data per request
    // We need to split into chunks and make multiple requests with delays
    let currentStart = new Date(startDate);
    
    while (currentStart < endDate) {
      // Calculate end date for this chunk (1 year max)
      let chunkEnd = new Date(currentStart);
      chunkEnd.setFullYear(chunkEnd.getFullYear() + 1);
      if (chunkEnd > endDate) chunkEnd = new Date(endDate);

      const fromTimestamp = Math.floor(currentStart.getTime() / 1000);
      const toTimestamp = Math.floor(chunkEnd.getTime() / 1000);

      try {
        console.log(`[Backtesting] Fetching CoinGecko chunk: ${currentStart.toISOString().split('T')[0]} to ${chunkEnd.toISOString().split('T')[0]}`);

        const url = `https://api.coingecko.com/api/v3/coins/ripple/market_chart/range?vs_currency=usd&from=${fromTimestamp}&to=${toTimestamp}`;
        const response = await fetch(url);

        if (!response.ok) {
          throw new Error(`CoinGecko API error: ${response.status}`);
        }

        const json = await response.json();
        
        if (json.prices && json.prices.length > 0) {
          // Convert CoinGecko format [timestamp_ms, price] to our OHLCV format
          const chunkData = json.prices.map((pricePoint, idx) => {
            const timestamp = pricePoint[0];
            const close = pricePoint[1];
            
            // For daily data without OHLC, we estimate:
            // - open: price from previous candle (or current if first)
            // - high: close + 2% random
            // - low: close - 2% random
            const prevClose = idx > 0 ? json.prices[idx - 1][1] : close;
            const volatility = 0.02;
            
            return {
              date: new Date(timestamp),
              open: prevClose,
              close: close,
              high: close * (1 + Math.random() * volatility),
              low: close * (1 - Math.random() * volatility),
              volume: 0 // CoinGecko free tier doesn't include volume in market_chart/range
            };
          });

          allData.push(...chunkData);
          console.log(`[Backtesting] Got ${chunkData.length} data points from this chunk`);
        }

        // Rate limit: wait 1 second between API calls
        await new Promise(resolve => setTimeout(resolve, 1000));

      } catch (err) {
        console.error(`[Backtesting] Error fetching chunk (${currentStart.toISOString().split('T')[0]}):`, err);
        // Continue with next chunk even if one fails
      }

      currentStart = new Date(chunkEnd);
      currentStart.setDate(currentStart.getDate() + 1); // Move to next day
    }

    // Sort by date ascending
    allData.sort((a, b) => a.date - b.date);

    // Remove duplicates (same date)
    const uniqueData = [];
    const seenDates = new Set();
    for (const candle of allData) {
      const dateKey = candle.date.toISOString().split('T')[0];
      if (!seenDates.has(dateKey)) {
        seenDates.add(dateKey);
        uniqueData.push(candle);
      }
    }

    return uniqueData;
  }

  /**
   * Generate stub historical data for testing
   */
  function generateStubData(startDate, endDate) {
    const data = [];
    let price = 0.05; // XRP started ~$0.05 in 2013

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      // Normal distribution: most days ±15%, but occasionally extreme moves
      let volatility;
      const rand = Math.random();
      
      if (rand < 0.02) {
        // 2% chance of extreme positive move (+75% to +120%)
        volatility = 0.75 + Math.random() * 0.45;
      } else if (rand < 0.04) {
        // 2% chance of extreme negative move (-30% to -50%)
        volatility = -0.30 - Math.random() * 0.20;
      } else if (rand < 0.15) {
        // 11% chance of big move (±30%)
        volatility = (Math.random() - 0.5) * 0.6;
      } else {
        // 85% normal days (±15%)
        volatility = (Math.random() - 0.5) * 0.30;
      }
      
      const close = price * (1 + volatility);
      const high = Math.max(price, close) * (1 + Math.random() * 0.02);
      const low = Math.min(price, close) * (1 - Math.random() * 0.02);
      const open = price;

      data.push({
        date: new Date(d),
        open,
        close,
        high,
        low,
        volume: Math.random() * 100000000
      });

      price = close;
    }

    return data;
  }

  /**
   * Calculate price change % over N periods (default: 48 hours / 2 days)
   * @param {number} startIdx - Index in historicalData to start from
   * @param {number} periods - Number of periods to measure (default: 2 for 48h)
   * @returns {number} Percentage change (e.g., 2.5 for +2.5%)
   */
  function getPriceChangePercent(startIdx, periods = 2) {
    if (startIdx + periods >= historicalData.length) return null;

    const startPrice = historicalData[startIdx].close;
    const endPrice = historicalData[startIdx + periods].close;

    return ((endPrice - startPrice) / startPrice) * 100;
  }

  /**
   * Scan historical data for a specific planetary aspect
   * @param {string} aspectType - e.g., "Moon-Mars Conjunction" or "Sun-Venus Opposition"
   * @param {function} predicateFn - Function(date) returns true if aspect is active
   * @param {number} lookAhead - Hours after aspect to measure price impact (default: 48)
   * @returns {Object} Correlation stats { count, avgReturn, stdDev, winRate, maxGain, maxLoss }
   */
  function correlateAspect(aspectType, predicateFn, lookAhead = 48) {
    if (historicalData.length === 0) {
      console.warn('[Backtesting] No historical data loaded');
      return null;
    }

    const periods = Math.ceil(lookAhead / 24);
    const returns = [];
    let aspectOccurrences = 0;

    // Scan through each day in historical data
    for (let i = 0; i < historicalData.length - periods; i++) {
      const currentDate = historicalData[i].date;

      // Check if aspect is active on this date
      if (predicateFn(currentDate)) {
        aspectOccurrences++;

        // Calculate price change over next N periods
        const priceChange = getPriceChangePercent(i, periods);
        if (priceChange !== null) {
          returns.push(priceChange);
        }
      }
    }

    if (returns.length === 0) {
      return {
        aspectType,
        count: 0,
        avgReturn: 0,
        stdDev: 0,
        winRate: 0,
        maxGain: 0,
        maxLoss: 0,
        message: `No occurrences of ${aspectType} in historical data`
      };
    }

    // Calculate statistics
    const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length;
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - avgReturn, 2), 0) / returns.length;
    const stdDev = Math.sqrt(variance);
    const winRate = (returns.filter(r => r > 0).length / returns.length) * 100;
    const maxGain = Math.max(...returns);
    const maxLoss = Math.min(...returns);

    const result = {
      aspectType,
      count: aspectOccurrences,
      occurrences: returns.length,
      avgReturn: avgReturn.toFixed(2),
      stdDev: stdDev.toFixed(2),
      winRate: winRate.toFixed(1),
      maxGain: maxGain.toFixed(2),
      maxLoss: maxLoss.toFixed(2),
      returns
    };

    // Cache result
    correlationCache[aspectType] = result;
    return result;
  }

  /**
   * Generate correlation report for multiple aspects
   * @param {Array} aspects - Array of { name, predicateFn }
   * @returns {Array} Sorted by win rate (best first)
   */
  function generateCorrelationReport(aspects = []) {
    if (!aspects || aspects.length === 0) return [];
    
    const report = aspects
      .map(asp => {
        try {
          return correlateAspect(asp.name, asp.predicateFn);
        } catch (err) {
          console.warn(`[Backtesting] Error correlating aspect ${asp.name}:`, err);
          return null;
        }
      })
      .filter(item => item !== null && item !== undefined);

    // Sort by win rate descending
    return report.sort((a, b) => {
      const aWin = parseFloat(a.winRate || 0);
      const bWin = parseFloat(b.winRate || 0);
      return bWin - aWin;
    });
  }

  /**
   * Get pre-calculated correlation for a specific aspect
   */
  function getCorrelation(aspectType) {
    return correlationCache[aspectType] || null;
  }

  /**
   * Clear cache and reset
   */
  function reset() {
    historicalData = [];
    correlationCache = {};
  }

  /**
   * Export data for external analysis
   */
  function exportData() {
    return {
      historicalData,
      correlationCache,
      timestamp: new Date().toISOString()
    };
  }

  // ── Public API ─────────────────────────────────────────
  return {
    loadHistoricalData,
    setHistoricalData,
    correlateAspect,
    generateCorrelationReport,
    getCorrelation,
    getPriceChangePercent,
    reset,
    exportData,
    get data() { return historicalData; },
    get cache() { return correlationCache; }
  };

})();
