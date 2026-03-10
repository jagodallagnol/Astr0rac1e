import { initUI, renderSignals, renderAstroData } from './ui.js';
import { fetchAstro, signWithXaman } from './astro-client.js';
import { setupNavigation, setupConnectWallet } from './nav.js';
import { fetchMarketPrices, runBacktest as runBacktestAPI } from './market-client.js';
import { renderMarketData, renderBacktestResults, initMarketUI } from './market-ui.js';

// App state
export const appState = {
  apiEndpoint: localStorage.getItem('apiEndpoint') || window.location.origin,
  walletAddr: localStorage.getItem('walletAddr') || '',
  astroData: null,
  isConnected: localStorage.getItem('demoMode') === 'true' || false,
  operationMode: localStorage.getItem('operationMode') || 'notify',
  isDemoMode: localStorage.getItem('demoMode') === 'true' || false,
  balance: 10000,
  pnl: 0,
  trades: 0,
  winRate: 0,
  logs: []
};

// Logging system
export function addLog(message, type = 'info') {
  const timestamp = new Date().toLocaleTimeString('en-US', { hour12: false });
  const logEntry = { message, type, timestamp };
  
  appState.logs.push(logEntry);
  if (appState.logs.length > 50) appState.logs.shift(); // Keep last 50 logs
  
  // Update UI
  const logsSection = document.querySelector('[data-inner-content="bot"][data-tab="active"]');
  if (logsSection) {
    const logDiv = logsSection.querySelector('.logs-section');
    if (logDiv) {
      const html = appState.logs.map(log => {
        const classList = `log-entry ${log.type}`;
        return `<div class="${classList}">[${log.type.toUpperCase()}]: ${log.message}</div>`;
      }).join('');
      logDiv.innerHTML = html;
      logDiv.scrollTop = logDiv.scrollHeight;
    }
  }
  
  console.log(`[${type.toUpperCase()}] ${message}`);
}

// Initialize UI & navigation
initUI();
setupNavigation();
setupConnectWallet();
initMarketUI();

// Boot function - fetch astro data and render
async function boot(){
  try{
    addLog('Caricamento dati astrologici...', 'info');
    
    // Fetch and render astro data
    const astroData = await fetchAstro();
    if(astroData) {
      appState.astroData = astroData;
      console.log('✓ Astro data fetched:', astroData);
      renderAstroData(astroData);
      renderSignals(astroData);
      addLog('✓ Dati astrali caricati', 'success');
      
      // Update strategy status
      const strategyStatus = document.getElementById('strategy-status');
      if (strategyStatus) {
        const moonPhase = astroData.moon?.name || 'Sconosciuto';
        strategyStatus.textContent = `Moon: ${moonPhase}`;
      }
    }

    // Fetch and render market data
    try {
      addLog('Aggiornamento prezzi XRPL...', 'info');
      const marketData = await fetchMarketPrices(['XRP/USD']);
      if (marketData) {
        appState.marketData = marketData;
        console.log('✓ Market data fetched:', marketData);
        await renderMarketData(marketData);
        addLog('✓ Prezzi aggiornati', 'success');
        
        // Update asset displays
        if (marketData['XRP/USD']) {
          const price = marketData['XRP/USD'].price;
          document.getElementById('asset-xrp').textContent = `$${price.toFixed(2)}`;
        }
      }
    } catch (e) {
      console.warn('⚠ Market data fetch failed:', e.message);
      addLog('⚠ Errore nel caricamento prezzi', 'warning');
    }
  }catch(e){
    console.error('❌ Boot error:', e);
    addLog(`❌ Errore: ${e.message}`, 'error');
    showToast('⚠ Could not fetch data', 3000);
  }
}

// Initial boot + periodic refresh (every 60 seconds)
boot();
setInterval(boot, 60000);

/**
 * Run backtest
 */
export async function runBacktest(pair = 'XRP/USD', days = 30) {
  try {
    addLog(`⏮ Backtest ${days}d su ${pair}`, 'info');
    
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const result = await runBacktestAPI(pair, startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0], 'moon_correlation');
    
    if (result) {
      // Update stats
      appState.trades = result.totalSignals || 0;
      appState.winRate = result.winRate || 0;
      appState.pnl = result.totalPnL || 0;
      
      // Update UI
      document.getElementById('bot-trades').textContent = appState.trades;
      document.getElementById('bot-winrate').textContent = `${appState.winRate}%`;
      document.getElementById('bot-pnl').textContent = `${appState.pnl > 0 ? '+' : ''}$${appState.pnl.toFixed(0)}`;
      
      addLog(`✓ Backtest completato: ${result.winRate}% win rate`, 'success');
      return result;
    }
  } catch (e) {
    console.error('Backtest error:', e);
    addLog(`❌ Backtest fallito: ${e.message}`, 'error');
  }
  return null;
}

/**
 * Sign a signal with Xaman
 */
export async function signSignal(index) {
  const signals = appState.astroData?.signals || [];
  const signal = signals[index];
  
  if (!signal) {
    showToast('❌ Signal not found', 2000);
    return;
  }
  
  if (!appState.walletAddr && !appState.isDemoMode) {
    showToast('❌ Connect wallet first', 2000);
    return;
  }
  
  try {
    showToast('🔐 Opening Xaman for signature...', 3000);
    addLog(`🔐 Signing: ${signal.pair} ${signal.direction}`, 'info');
    
    if (!appState.isDemoMode) {
      const result = await signWithXaman(signal, appState.walletAddr);
      
      // Open Xaman app or QR
      if (result.deepLink) {
        window.location.href = result.deepLink;
      } else if (result.xummUrl) {
        window.open(result.xummUrl, '_blank');
      }
    }
    
    showToast(`✓ Signing: ${signal.pair} ${signal.direction}`, 2000);
    addLog(`✓ Firma: ${signal.pair} ${signal.direction}`, 'success');
  } catch (error) {
    console.error('Sign error:', error);
    showToast(`❌ Could not sign: ${error.message}`, 3000);
    addLog(`❌ Errore firma: ${error.message}`, 'error');
  }
}

// Toast utility
export function showToast(message, duration = 3000) {
  const toast = document.getElementById('toast') || (() => {
    const el = document.createElement('div');
    el.id = 'toast';
    el.style.cssText = 'position:fixed;top:80px;left:50%;transform:translateX(-50%);z-index:999;background:#0a0a0a;border:1px solid #ccff00;padding:8px 18px;font-size:8px;letter-spacing:2px;color:#ccff00;opacity:0;transition:.3s;pointer-events:none;';
    document.body.appendChild(el);
    return el;
  })();
  
  toast.textContent = message;
  toast.style.opacity = '1';
  toast.style.pointerEvents = 'auto';
  
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.pointerEvents = 'none';
  }, duration);
}

// Export for global scope
window.signSignal = signSignal;
