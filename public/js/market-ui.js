/**
 * Market UI Module
 * Rendering for market prices and backtest results
 */

import { appState } from './app.js';
import { fetchMarketPrices, runBacktest } from './market-client.js';

export async function renderMarketData(marketData) {
  if (!marketData || !marketData.pairs) return;

  const container = document.getElementById('market-container');
  if (!container) return;

  const pairsHtml = Object.entries(marketData.pairs).map(([pair, data]) => {
    const isPositive = data.price > 0;
    const color = isPositive ? '#00ff88' : '#ff3333';
    
    return `
      <div class="market-pair" style="border: 1px solid ${color}; padding: 8px; margin: 4px 0;">
        <div style="display: grid; grid-template-columns: auto 1fr; gap: 8px; align-items: center;">
          <div style="font-weight: 700; color: var(--cyan);">${pair}</div>
          <div style="text-align: right;">
            <div style="color: ${color}; font-size: 14px; font-weight: 700;">$${data.price.toFixed(4)}</div>
            <div style="font-size: 10px; color: var(--dim);">XRPL • ${data.timestamp}</div>
          </div>
        </div>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="panel">
      <div class="panel-header">
        <span><span class="panel-icon">📊</span><span class="panel-title">Market Data</span></span>
      </div>
      <div style="font-size: 10px; margin-bottom: 8px; color: var(--dim);">
        ⏰ Updated: ${new Date(marketData.timestamp).toLocaleTimeString()}
      </div>
      ${pairsHtml}
    </div>
  `;
}

export async function renderBacktestResults(backtestData) {
  if (!backtestData || !backtestData.analysis) return;

  const container = document.getElementById('backtest-results');
  if (!container) return;

  const { pair, analysis, period, signals } = backtestData;
  const { totalSignals, wins, losses, winRate, avgProfit, totalProfit, maxProfit, maxLoss } = analysis;

  const signalsHtml = signals.slice(0, 10).map((signal, idx) => {
    const color = signal.direction === 'LONG' ? '#00ff88' : '#ff3333';
    return `
      <div style="padding: 4px; border-bottom: 1px dotted var(--border); font-size: 8px;">
        <div style="display: grid; grid-template-columns: auto auto auto 1fr; gap: 4px;">
          <span style="color: var(--orange);">${signal.date}</span>
          <span style="color: ${color}; font-weight: 700;">${signal.direction}</span>
          <span style="color: var(--green);">${signal.confidence}%</span>
          <span style="color: var(--dim);">${signal.moonPhase}</span>
        </div>
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <div class="panel">
      <div class="panel-header">
        <span><span class="panel-icon">⏮</span><span class="panel-title">Backtest Results</span></span>
      </div>
      
      <div style="font-size: 9px; color: var(--dim); margin-bottom: 8px;">
        ${pair} • ${period.startDate} to ${period.endDate}
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px; margin-bottom: 8px; font-size: 8px;">
        <div style="background: rgba(0, 255, 136, 0.1); padding: 4px; border: 1px solid #00ff88;">
          <div style="color: var(--dim);">Total Signals</div>
          <div style="color: #00ff88; font-weight: 700; font-size: 12px;">${totalSignals}</div>
        </div>
        <div style="background: rgba(204, 255, 0, 0.1); padding: 4px; border: 1px solid #ccff00;">
          <div style="color: var(--dim);">Win Rate</div>
          <div style="color: #ccff00; font-weight: 700; font-size: 12px;">${winRate}%</div>
        </div>
        <div style="background: rgba(0, 255, 136, 0.1); padding: 4px; border: 1px solid #00ff88;">
          <div style="color: var(--dim);">Wins</div>
          <div style="color: #00ff88; font-weight: 700; font-size: 12px;">${wins}</div>
        </div>
        <div style="background: rgba(255, 51, 51, 0.1); padding: 4px; border: 1px solid #ff3333;">
          <div style="color: var(--dim);">Losses</div>
          <div style="color: #ff3333; font-weight: 700; font-size: 12px;">${losses}</div>
        </div>
      </div>

      <div style="background: rgba(204, 255, 0, 0.05); padding: 6px; border-left: 2px solid #ccff00; margin-bottom: 8px; font-size: 8px;">
        <div style="color: var(--dim);">Total P&L</div>
        <div style="color: #ccff00; font-weight: 700; font-size: 12px;">$${totalProfit}</div>
        <div style="color: var(--dim); margin-top: 2px; font-size: 7px;">Avg per trade: $${avgProfit}</div>
      </div>

      <div style="font-size: 8px; font-weight: 700; color: var(--text); margin-bottom: 4px;">Recent Signals:</div>
      <div style="max-height: 200px; overflow-y: auto;">
        ${signalsHtml}
      </div>
    </div>
  `;
}

export async function initMarketUI() {
  // Add market update button
  const btn = document.createElement('button');
  btn.textContent = '📊 UPDATE MARKET';
  btn.style.cssText = 'padding: 8px 12px; background: var(--dark); border: 1px solid var(--lime); color: var(--lime); cursor: pointer; font-size: 10px; margin: 4px 0;';
  btn.onclick = async () => {
    try {
      const data = await fetchMarketPrices(['XRP/USD']);
      await renderMarketData(data);
    } catch (e) {
      console.error('Market update error:', e);
    }
  };

  const marketContainer = document.getElementById('market-container');
  if (marketContainer && !marketContainer.querySelector('button')) {
    marketContainer.parentElement.insertBefore(btn, marketContainer);
  }

  // Add backtest button
  const backtestBtn = document.createElement('button');
  backtestBtn.textContent = '⏮ RUN BACKTEST';
  backtestBtn.style.cssText = 'padding: 8px 12px; background: var(--dark); border: 1px solid var(--orange); color: var(--orange); cursor: pointer; font-size: 10px; margin: 4px 0;';
  backtestBtn.onclick = async () => {
    try {
      const data = await runBacktest('XRP/USD', '2026-02-01', '2026-03-10', 'astro');
      await renderBacktestResults(data);
    } catch (e) {
      console.error('Backtest error:', e);
    }
  };

  const backtestContainer = document.getElementById('backtest-results');
  if (backtestContainer && !backtestContainer.querySelector('button')) {
    backtestContainer.parentElement.insertBefore(backtestBtn, backtestContainer);
  }
}
