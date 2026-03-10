import { initUI, renderSignals, renderAstroData } from './ui.js';
import { fetchAstro, signWithXaman } from './astro-client.js';
import { setupNavigation, setupConnectWallet } from './nav.js';
import { fetchMarketPrices, runBacktest } from './market-client.js';
import { renderMarketData, renderBacktestResults, initMarketUI } from './market-ui.js';

// App state
export const appState = {
  apiEndpoint: localStorage.getItem('apiEndpoint') || window.location.origin,
  walletAddr: localStorage.getItem('walletAddr') || '',
  astroData: null,
  isConnected: false
};

// Initialize UI & navigation
initUI();
setupNavigation();
setupConnectWallet();
initMarketUI();

// Boot function - fetch astro data and render
async function boot(){
  try{
    // Fetch and render astro data
    const astroData = await fetchAstro();
    if(astroData) {
      appState.astroData = astroData;
      console.log('✓ Astro data fetched:', astroData);
      renderAstroData(astroData);
      renderSignals(astroData);
    }

    // Fetch and render market data
    try {
      const marketData = await fetchMarketPrices(['XRP/USD']);
      if (marketData) {
        appState.marketData = marketData;
        console.log('✓ Market data fetched:', marketData);
        await renderMarketData(marketData);
      }
    } catch (e) {
      console.warn('⚠ Market data fetch failed:', e.message);
    }
  }catch(e){
    console.error('❌ Boot error:', e);
    showToast('⚠ Could not fetch data', 3000);
  }
}

// Initial boot + periodic refresh (every 60 seconds)
boot();
setInterval(boot, 60000);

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
  
  if (!appState.walletAddr) {
    showToast('❌ Connect wallet first', 2000);
    return;
  }
  
  try {
    showToast('🔐 Opening Xaman for signature...', 3000);
    const result = await signWithXaman(signal, appState.walletAddr);
    
    // Open Xaman app or QR
    if (result.deepLink) {
      window.location.href = result.deepLink;
    } else if (result.xummUrl) {
      window.open(result.xummUrl, '_blank');
    }
    
    showToast(`✓ Signing: ${signal.pair} ${signal.direction}`, 2000);
  } catch (error) {
    console.error('Sign error:', error);
    showToast(`❌ Could not sign: ${error.message}`, 3000);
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
