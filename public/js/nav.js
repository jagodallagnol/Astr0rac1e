/**
 * Navigation & Wallet Setup
 */

import { appState, showToast } from './app.js';

export function setupNavigation() {
  // Setup page switching
  document.querySelectorAll('[data-page]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const pageName = btn.getAttribute('data-page');
      switchPage(pageName);
    });
  });
  
  // Setup inner tab switching
  document.querySelectorAll('[data-inner-tab]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const tabName = btn.getAttribute('data-inner-tab');
      const section = btn.getAttribute('data-section');
      switchInnerTab(section, tabName);
    });
  });
}

export function setupConnectWallet() {
  const setupBtn = document.getElementById('setupBtn');
  if (setupBtn) {
    setupBtn.addEventListener('click', () => {
      const walletAddr = document.getElementById('walletAddr')?.value.trim();
      const apiEndpoint = document.getElementById('apiEndpoint')?.value.trim() || 'http://localhost:3000';
      
      if (!walletAddr) {
        showToast('❌ Enter wallet address', 3000);
        return;
      }
      
      // Save to localStorage
      localStorage.setItem('walletAddr', walletAddr);
      localStorage.setItem('apiEndpoint', apiEndpoint);
      
      // Update app state
      appState.walletAddress = walletAddr;
      appState.apiEndpoint = apiEndpoint;
      appState.isConnected = true;
      
      // Hide setup modal
      const setupModal = document.getElementById('setup');
      if (setupModal) {
        setupModal.classList.add('hidden');
      }
      
      showToast('✓ Wallet connected', 2000);
      
      // Reload data
      location.reload();
    });
  }
  
  const skipBtn = document.getElementById('skipBtn');
  if (skipBtn) {
    skipBtn.addEventListener('click', () => {
      const setupModal = document.getElementById('setup');
      if (setupModal) {
        setupModal.classList.add('hidden');
      }
    });
  }
}

function switchPage(pageName) {
  // Hide all pages
  document.querySelectorAll('[data-page-content]').forEach(page => {
    page.classList.remove('active');
  });
  
  // Show selected page
  const targetPage = document.querySelector(`[data-page-content="${pageName}"]`);
  if (targetPage) {
    targetPage.classList.add('active');
  }
  
  // Update nav active state
  document.querySelectorAll('[data-page]').forEach(btn => {
    btn.classList.remove('active');
  });
  document.querySelector(`[data-page="${pageName}"]`)?.classList.add('active');
}

function switchInnerTab(section, tab) {
  // Hide all inner pages in section
  document.querySelectorAll(`[data-inner-content="${section}"]`).forEach(page => {
    page.classList.remove('active');
  });
  
  // Show selected
  document.querySelector(`[data-inner-content="${section}"][data-tab="${tab}"]`)?.classList.add('active');
  
  // Update tab active state
  document.querySelectorAll(`[data-section="${section}"][data-inner-tab]`).forEach(btn => {
    btn.classList.remove('active');
  });
  document.querySelector(`[data-section="${section}"][data-inner-tab="${tab}"]`)?.classList.add('active');
}

// Toggle wallet address visibility
export function toggleWalletInput() {
  const input = document.getElementById('walletAddr');
  const toggle = event.target;
  
  if (input.type === 'password') {
    input.type = 'text';
    toggle.textContent = 'HIDE';
  } else {
    input.type = 'password';
    toggle.textContent = 'SHOW';
  }
}

// Show setup modal
export function showSetup() {
  const setupModal = document.getElementById('setup');
  if (setupModal) {
    setupModal.classList.remove('hidden');
  }
}
