/* ══════════════════════════════════════════════════════════
   js/heatmap-volatility.js  —  Volatility Heatmap Module
   Visualizes historical ATR (Average True Range) by day of month
   and by planetary configuration to identify patterns
   ══════════════════════════════════════════════════════════ */

const HeatmapVolatility = (() => {

  // Volatility data indexed by day-of-month and configuration
  let volatilityMatrix = {};  // { dayOfMonth: { config: atrValue } }
  let atrByConfig = {};       // { configName: [atrValues] }
  let historicalATR = [];

  const ATR_PERIOD = 14;  // Standard ATR calculation period

  /**
   * Calculate True Range for a single candle
   * TR = max(High - Low, |High - prevClose|, |Low - prevClose|)
   */
  function calculateTrueRange(candle, prevClose) {
    const hl = candle.high - candle.low;
    const hc = Math.abs(candle.high - prevClose);
    const lc = Math.abs(candle.low - prevClose);
    return Math.max(hl, hc, lc);
  }

  /**
   * Calculate ATR (Average True Range) for historical data
   * @param {Array} ohlcData - Historical OHLCV data from Backtesting module
   * @param {number} period - ATR period (default: 14)
   * @returns {Array} ATR values aligned with input data
   */
  function calculateATR(ohlcData, period = ATR_PERIOD) {
    if (ohlcData.length < period) {
      console.warn('[HeatmapVolatility] Insufficient data for ATR calculation');
      return [];
    }

    const atrValues = [];
    let trValues = [];

    // Calculate true range for each candle
    for (let i = 0; i < ohlcData.length; i++) {
      const prevClose = i === 0 ? ohlcData[i].open : ohlcData[i - 1].close;
      const tr = calculateTrueRange(ohlcData[i], prevClose);
      trValues.push(tr);
    }

    // Calculate ATR as SMA of TR
    for (let i = period - 1; i < trValues.length; i++) {
      const atr = trValues.slice(i - period + 1, i + 1)
        .reduce((a, b) => a + b, 0) / period;
      atrValues.push({
        date: ohlcData[i].date,
        atr: atr,
        dayOfMonth: ohlcData[i].date.getDate()
      });
    }

    historicalATR = atrValues;
    return atrValues;
  }

  /**
   * Build volatility matrix by day of month
   * Shows which days historically had highest ATR
   * @returns {Object} { 1-31: avgATR }
   */
  function buildDayOfMonthMatrix() {
    const matrix = {};

    for (let day = 1; day <= 31; day++) {
      matrix[day] = {
        atrValues: [],
        count: 0,
        avgATR: 0,
        maxATR: 0,
        minATR: Infinity
      };
    }

    // Populate with historical ATR data
    historicalATR.forEach(atrPoint => {
      const day = atrPoint.dayOfMonth;
      matrix[day].atrValues.push(atrPoint.atr);
      matrix[day].count++;
      matrix[day].maxATR = Math.max(matrix[day].maxATR, atrPoint.atr);
      matrix[day].minATR = Math.min(matrix[day].minATR, atrPoint.atr);
    });

    // Calculate averages
    Object.keys(matrix).forEach(day => {
      if (matrix[day].count > 0) {
        matrix[day].avgATR = matrix[day].atrValues.reduce((a, b) => a + b, 0) / matrix[day].count;
      }
    });

    volatilityMatrix = matrix;
    return matrix;
  }

  /**
   * Build volatility matrix by planetary configuration
   * Groups days by aspect configuration and calculates average volatility
   * @param {Array} aspects - Daily aspect configurations
   * @returns {Object} { configName: { avgATR, count, days } }
   */
  function buildConfigurationMatrix(aspects) {
    atrByConfig = {};

    // Create configuration profiles from aspect data
    if (!Array.isArray(aspects) || aspects.length === 0) {
      console.warn('[HeatmapVolatility] No aspect data provided');
      return atrByConfig;
    }

    // Map each ATR value to its corresponding aspect config
    historicalATR.forEach(atrPoint => {
      const matchingAspect = aspects.find(a => 
        a.date.getTime() === atrPoint.date.getTime()
      );

      if (matchingAspect) {
        const config = matchingAspect.config || 'UNKNOWN';
        
        if (!atrByConfig[config]) {
          atrByConfig[config] = {
            config,
            atrValues: [],
            count: 0,
            avgATR: 0,
            volatilityScore: 0
          };
        }

        atrByConfig[config].atrValues.push(atrPoint.atr);
        atrByConfig[config].count++;
      }
    });

    // Calculate statistics
    Object.keys(atrByConfig).forEach(config => {
      const data = atrByConfig[config];
      if (data.count > 0) {
        data.avgATR = data.atrValues.reduce((a, b) => a + b, 0) / data.count;
        // Volatility score: normalized to 0-100
        const maxATR = Math.max(...historicalATR.map(a => a.atr));
        data.volatilityScore = (data.avgATR / maxATR) * 100;
      }
    });

    return atrByConfig;
  }

  /**
   * Get volatility heatmap data for rendering
   * @param {string} mode - 'dayOfMonth' or 'configuration'
   * @returns {Array} Formatted for visualization
   */
  function getHeatmapData(mode = 'dayOfMonth') {
    const data = [];

    if (mode === 'dayOfMonth') {
      for (let day = 1; day <= 31; day++) {
        const dayData = volatilityMatrix[day];
        if (dayData) {
          data.push({
            label: `Day ${day}`,
            value: dayData.avgATR,
            count: dayData.count,
            max: dayData.maxATR,
            min: dayData.minATR || 0,
            intensity: (dayData.avgATR / Math.max(...Object.values(volatilityMatrix).map(d => d.avgATR))) * 100
          });
        }
      }
    } else if (mode === 'configuration') {
      Object.values(atrByConfig).forEach(config => {
        data.push({
          label: config.config,
          value: config.avgATR,
          count: config.count,
          volatilityScore: config.volatilityScore,
          intensity: config.volatilityScore
        });
      });
      // Sort by intensity descending
      data.sort((a, b) => b.intensity - a.intensity);
    }

    return data;
  }

  /**
   * Get color code for intensity level (0-100)
   * Red (high) → Yellow (medium) → Green (low)
   */
  function getColorForIntensity(intensity) {
    if (intensity > 70) return '#ff3333';      // Red - very high volatility
    if (intensity > 50) return '#ff8800';      // Orange - high volatility
    if (intensity > 30) return '#ffdd00';      // Yellow - medium volatility
    if (intensity > 10) return '#88ff00';      // Light green - low volatility
    return '#00ff88';                          // Green - very low volatility
  }

  /**
   * Identify high-volatility periods (top N%)
   * @param {number} percentile - Top N% to return (default: 20)
   * @returns {Array} Sorted high-volatility periods
   */
  function getHighVolatilityPeriods(percentile = 20) {
    const allData = getHeatmapData('dayOfMonth')
      .concat(getHeatmapData('configuration'));

    const threshold = Math.percentile(
      allData.map(d => d.value),
      (100 - percentile)
    );

    return allData
      .filter(d => d.value >= threshold)
      .sort((a, b) => b.value - a.value);
  }

  /**
   * Correlate volatility spikes with specific aspects
   * @param {string} aspectType - e.g., "Moon-Mars Conjunction"
   * @returns {Object} Volatility stats when aspect is active
   */
  function correlateAspectVolatility(aspectType, aspectDates = []) {
    const aspectATR = [];
    const nonAspectATR = [];

    historicalATR.forEach(atrPoint => {
      const isAspectDate = aspectDates.some(d => 
        d.getTime() === atrPoint.date.getTime()
      );

      if (isAspectDate) {
        aspectATR.push(atrPoint.atr);
      } else {
        nonAspectATR.push(atrPoint.atr);
      }
    });

    const aspectAvg = aspectATR.reduce((a, b) => a + b, 0) / aspectATR.length || 0;
    const nonAspectAvg = nonAspectATR.reduce((a, b) => a + b, 0) / nonAspectATR.length || 0;
    const volatilityInfluence = ((aspectAvg - nonAspectAvg) / nonAspectAvg) * 100;

    return {
      aspectType,
      aspectAvgATR: aspectAvg.toFixed(4),
      nonAspectAvgATR: nonAspectAvg.toFixed(4),
      volatilityInfluence: volatilityInfluence.toFixed(1),
      aspectOccurrences: aspectATR.length,
      message: volatilityInfluence > 0 
        ? `${aspectType} correlates with ${volatilityInfluence.toFixed(1)}% HIGHER volatility`
        : `${aspectType} correlates with ${Math.abs(volatilityInfluence).toFixed(1)}% LOWER volatility`
    };
  }

  /**
   * Export heatmap data
   */
  function exportData() {
    return {
      volatilityMatrix,
      atrByConfig,
      historicalATR: historicalATR.slice(-365), // Last year
      timestamp: new Date().toISOString()
    };
  }

  // ── Math helper ────────────────────────────────────────
  Math.percentile = function(arr, p) {
    const sorted = arr.slice().sort((a, b) => a - b);
    const index = (p / 100) * (sorted.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index % 1;

    if (lower === upper) return sorted[lower];
    return sorted[lower] * (1 - weight) + sorted[upper] * weight;
  };

  // ── Public API ─────────────────────────────────────────
  return {
    calculateATR,
    buildDayOfMonthMatrix,
    buildConfigurationMatrix,
    getHeatmapData,
    getColorForIntensity,
    getHighVolatilityPeriods,
    correlateAspectVolatility,
    exportData,
    get matrix() { return volatilityMatrix; },
    get configMatrix() { return atrByConfig; },
    get atr() { return historicalATR; }
  };

})();
