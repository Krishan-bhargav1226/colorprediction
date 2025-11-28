document.addEventListener('DOMContentLoaded', () => {
  const ls = {
    get(key, fallback) { try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { } }
  };

  const DEFAULTS = { roundDuration: 30, historySize: 30 };
  const roundDurEl = document.getElementById('round-duration');
  const histSizeEl = document.getElementById('history-size');
  const saveBtn = document.getElementById('save-settings');
  const resetBtn = document.getElementById('reset-settings');
  const statusEl = document.getElementById('settings-status');
  const themeBtn = document.getElementById('theme-toggle-btn');

  // Load current
  roundDurEl.value = ls.get('setting_roundDuration', DEFAULTS.roundDuration);
  histSizeEl.value = ls.get('setting_historySize', DEFAULTS.historySize);

  // Theme Toggle
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      if (window.toggleTheme) {
        window.toggleTheme();
      }
    });
  }

  saveBtn.addEventListener('click', () => {
    const rd = Number(roundDurEl.value);
    const hs = Number(histSizeEl.value);
    if (rd < 5 || rd > 300) { statusEl.textContent = 'Duration must be 5-300s'; return; }
    if (hs < 5 || hs > 200) { statusEl.textContent = 'History size must be 5-200'; return; }

    ls.set('setting_roundDuration', rd);
    ls.set('setting_historySize', hs);
    statusEl.textContent = 'Settings saved!';
    statusEl.style.color = 'var(--accent)';
    setTimeout(() => statusEl.textContent = '', 2000);
  });

  resetBtn.addEventListener('click', () => {
    ls.set('setting_roundDuration', DEFAULTS.roundDuration);
    ls.set('setting_historySize', DEFAULTS.historySize);
    roundDurEl.value = DEFAULTS.roundDuration;
    histSizeEl.value = DEFAULTS.historySize;
    statusEl.textContent = 'Settings reset to defaults.';
    setTimeout(() => statusEl.textContent = '', 2000);
  });
});
