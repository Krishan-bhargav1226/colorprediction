document.addEventListener('DOMContentLoaded', () => {
  // Utilities
  const ls = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
      catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
    }
  };

  function secureRandomInt(min, max) {
    const range = max - min + 1;
    if (window.crypto && crypto.getRandomValues) {
      const maxUint = 0xFFFFFFFF;
      const threshold = Math.floor(maxUint / range) * range;
      let x;
      do {
        const arr = new Uint32Array(1);
        crypto.getRandomValues(arr);
        x = arr[0];
      } while (x >= threshold);
      return min + (x % range);
    }
    return min + Math.floor(Math.random() * range);
  }

  function pickRedOrGreen() { return secureRandomInt(0, 1) === 0 ? 'red' : 'green'; }

  // Settings (persisted)
  function getSetting(key, fallback) { return ls.get('setting_' + key, fallback); }
  function setSetting(key, value) { ls.set('setting_' + key, value); }

  // Defaults
  const DEFAULTS = { roundDuration: 30, historySize: 30 };

  // Initialize settings inputs if present
  const roundDurationInput = document.getElementById('round-duration');
  const historySizeInput = document.getElementById('history-size');
  const settingsStatus = document.getElementById('settings-status');
  const saveSettingsBtn = document.getElementById('save-settings');
  const resetSettingsBtn = document.getElementById('reset-settings');

  function loadSettingsToUI() {
    if (roundDurationInput) roundDurationInput.value = getSetting('roundDuration', DEFAULTS.roundDuration);
    if (historySizeInput) historySizeInput.value = getSetting('historySize', DEFAULTS.historySize);
  }
  loadSettingsToUI();

  if (saveSettingsBtn) saveSettingsBtn.addEventListener('click', () => {
    const rd = Math.max(5, Math.min(300, Number(roundDurationInput.value || DEFAULTS.roundDuration)));
    const hs = Math.max(5, Math.min(200, Number(historySizeInput.value || DEFAULTS.historySize)));
    setSetting('roundDuration', rd);
    setSetting('historySize', hs);
    settingsStatus.textContent = 'Settings saved.';
    setTimeout(()=> settingsStatus.textContent = '', 1800);
  });
  if (resetSettingsBtn) resetSettingsBtn.addEventListener('click', () => {
    setSetting('roundDuration', DEFAULTS.roundDuration);
    setSetting('historySize', DEFAULTS.historySize);
    loadSettingsToUI();
    settingsStatus.textContent = 'Settings reset.';
    setTimeout(()=> settingsStatus.textContent = '', 1800);
  });

  // Elements
  const balanceEl = document.getElementById('balance');
  const depositAmountEl = document.getElementById('deposit-amount');
  const withdrawAmountEl = document.getElementById('withdraw-amount');
  const depositStatusEl = document.getElementById('deposit-status');
  const withdrawStatusEl = document.getElementById('withdraw-status');
  const globalStatusEl = document.getElementById('global-status');

  const wallet = {
    get balance() { return ls.get('demo_balance', 0); },
    set balance(v) { ls.set('demo_balance', Math.max(0, Math.floor(v))); renderBalance(); }
  };

  function renderBalance() { balanceEl.textContent = wallet.balance; }
  renderBalance();

  document.getElementById('deposit-btn').addEventListener('click', () => {
    const raw = Number(depositAmountEl.value);
    if (!Number.isFinite(raw) || raw <= 0) { depositStatusEl.textContent = 'Enter a positive amount.'; return; }
    wallet.balance = wallet.balance + Math.floor(raw);
    depositStatusEl.textContent = `Deposited ${Math.floor(raw)} credits.`;
    depositAmountEl.value = '';
  });

  document.getElementById('withdraw-btn').addEventListener('click', () => {
    const raw = Number(withdrawAmountEl.value);
    if (!Number.isFinite(raw) || raw <= 0) { withdrawStatusEl.textContent = 'Enter a positive amount.'; return; }
    const amt = Math.floor(raw);
    if (amt > wallet.balance) { withdrawStatusEl.textContent = 'Insufficient balance.'; return; }
    wallet.balance = wallet.balance - amt;
    withdrawStatusEl.textContent = `Withdrew ${amt} credits.`;
    withdrawAmountEl.value = '';
  });

  // Concurrency control
  let busy = false;
  function setBusy(flag) { busy = flag; globalStatusEl.textContent = flag ? 'Round in progress' : 'Idle'; }

  // Color game
  const colorChoiceEl = document.getElementById('color-choice');
  const colorBetEl = document.getElementById('color-bet');
  const colorStartBtn = document.getElementById('color-start');
  const colorTimerEl = document.getElementById('color-timer');
  const colorMeterEl = document.getElementById('color-meter');
  const colorStatusEl = document.getElementById('color-status');

  colorStartBtn.addEventListener('click', () => {
    if (busy) { colorStatusEl.textContent = 'Another round is running. Please wait.'; return; }
    const choice = colorChoiceEl.value;
    const bet = Math.floor(Number(colorBetEl.value));
    if (!Number.isFinite(bet) || bet <= 0) { colorStatusEl.textContent = 'Enter a valid positive bet.'; return; }
    if (bet > wallet.balance) { colorStatusEl.textContent = 'Insufficient balance.'; return; }
    wallet.balance = wallet.balance - bet;

    runTimedRound({
      durationSec: getSetting('roundDuration', DEFAULTS.roundDuration),
      onTick: (secLeft, progress) => {
        colorTimerEl.textContent = secLeft;
        colorMeterEl.style.width = `${progress * 100}%`;
        colorStatusEl.textContent = 'Round running...';
      },
      onEnd: () => {
        const result = pickRedOrGreen();
        const win = (result === choice);
        const payout = win ? bet * 2 : 0;
        wallet.balance = wallet.balance + payout;
        colorStatusEl.innerHTML = `Result: ${result.toUpperCase()} — ${win ? 'You won' : 'You lost'}. ${win ? 'Payout +' + payout : 'No payout'}.`;
        colorTimerEl.textContent = '0';
        colorMeterEl.style.width = '0%';
        logHistory({ game: 'color', choice, result, bet, payout });
      }
    });
  });

  // Number game
  const numberChoiceEl = document.getElementById('number-choice');
  const numberBetEl = document.getElementById('number-bet');
  const numberStartBtn = document.getElementById('number-start');
  const numberTimerEl = document.getElementById('number-timer');
  const numberMeterEl = document.getElementById('number-meter');
  const numberStatusEl = document.getElementById('number-status');

  numberStartBtn.addEventListener('click', () => {
    if (busy) { numberStatusEl.textContent = 'Another round is running. Please wait.'; return; }
    const choice = Math.floor(Number(numberChoiceEl.value));
    const bet = Math.floor(Number(numberBetEl.value));
    if (!Number.isFinite(bet) || bet <= 0) { numberStatusEl.textContent = 'Enter a valid positive bet.'; return; }
    if (bet > wallet.balance) { numberStatusEl.textContent = 'Insufficient balance.'; return; }
    wallet.balance = wallet.balance - bet;

    runTimedRound({
      durationSec: getSetting('roundDuration', DEFAULTS.roundDuration),
      onTick: (secLeft, progress) => {
        numberTimerEl.textContent = secLeft;
        numberMeterEl.style.width = `${progress * 100}%`;
        numberStatusEl.textContent = 'Round running...';
      },
      onEnd: () => {
        const result = secureRandomInt(1, 9);
        const win = (result === choice);
        const payout = win ? bet * 9 : 0;
        wallet.balance = wallet.balance + payout;
        numberStatusEl.innerHTML = `Result: ${result} — ${win ? 'You won' : 'You lost'}. ${win ? 'Payout +' + payout : 'No payout'}.`;
        numberTimerEl.textContent = '0';
        numberMeterEl.style.width = '0%';
        logHistory({ game: 'number', choice, result, bet, payout });
      }
    });
  });

  // ---------- History logging ----------
  const historyListEl = document.getElementById('history-list');
  const clearHistoryBtn = document.getElementById('clear-history');

  function logHistory(entry) {
    const h = ls.get('demo_history', []);
    const item = Object.assign({ ts: Date.now() }, entry);
    h.unshift(item);
    const max = getSetting('historySize', DEFAULTS.historySize);
    h.splice(max);
    ls.set('demo_history', h);
    renderHistory();
  }

  function renderHistory() {
    const list = ls.get('demo_history', []);
    if (!historyListEl) return;
    if (list.length === 0) { historyListEl.innerHTML = '<div class="muted-small">No history yet.</div>'; return; }
    historyListEl.innerHTML = list.map(it => {
      const d = new Date(it.ts).toLocaleString();
      return `<div style="padding:8px;border-bottom:1px dashed rgba(255,255,255,0.02)"><strong>${it.game}</strong> — ${d}<br/>Choice: ${it.choice} — Result: ${it.result} — Bet: ${it.bet} — Payout: ${it.payout}</div>`;
    }).join('');
  }

  if (clearHistoryBtn) clearHistoryBtn.addEventListener('click', () => { ls.set('demo_history', []); renderHistory(); });
  renderHistory();

  // ---------- Navigation & accessibility ----------
  const navToggle = document.getElementById('nav-toggle');
  const topNav = document.getElementById('top-nav');
  const navLinks = document.querySelectorAll('.top-nav .nav-link');

  if (navToggle && topNav) {
    navToggle.addEventListener('click', () => {
      const open = topNav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Smooth scroll for nav links
  navLinks.forEach(a => {
    a.addEventListener('click', (ev) => {
      const href = a.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      ev.preventDefault();
      const target = document.querySelector(href);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      // close mobile nav
      if (topNav && topNav.classList.contains('open')) { topNav.classList.remove('open'); navToggle.setAttribute('aria-expanded', 'false'); }
    });
  });

  // Active link on scroll using IntersectionObserver
  const sections = document.querySelectorAll('main section[id]');
  const obsOptions = { root: null, rootMargin: '0px 0px -60% 0px', threshold: 0 };
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const id = entry.target.id;
      const link = document.querySelector(`.top-nav .nav-link[href="#${id}"]`);
      if (link) link.classList.toggle('active', entry.isIntersecting);
    });
  }, obsOptions);
  sections.forEach(s => observer.observe(s));

  // Timer engine
  function runTimedRound({ durationSec, onTick, onEnd }) {
    setBusy(true);
    let remaining = durationSec;
    onTick?.(remaining, 0);
    const total = durationSec;
    const iv = setInterval(() => {
      remaining--;
      const progress = Math.min(1, (total - remaining) / total);
      onTick?.(Math.max(remaining, 0), progress);
      if (remaining <= 0) {
        clearInterval(iv);
        try { onEnd?.(); } finally { setBusy(false); }
      }
    }, 1000);
  }

});
