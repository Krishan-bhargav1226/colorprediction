// Game logic for play page
document.addEventListener('DOMContentLoaded', () => {
    const ls = {
        get(key, fallback) { try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
        set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { } }
    };

    function secureRandomInt(min, max) {
        const range = max - min + 1;
        if (window.crypto && crypto.getRandomValues) {
            const maxUint = 0xFFFFFFFF;
            const threshold = Math.floor(maxUint / range) * range;
            let x;
            do { const arr = new Uint32Array(1); crypto.getRandomValues(arr); x = arr[0]; } while (x >= threshold);
            return min + (x % range);
        }
        return min + Math.floor(Math.random() * range);
    }

    const DEFAULTS = { roundDuration: 30, historySize: 30 };
    function getSetting(key, fallback) { return ls.get('setting_' + key, fallback); }

    // Elements
    const balanceEl = document.getElementById('balance');
    const globalStatusEl = document.getElementById('global-status');

    const wallet = {
        get balance() { return ls.get('demo_balance', 0); },
        set balance(v) { ls.set('demo_balance', Math.max(0, Math.floor(v))); if (balanceEl) balanceEl.textContent = wallet.balance; }
    };
    if (balanceEl) balanceEl.textContent = wallet.balance;

    // Tabs
    const tabs = document.querySelectorAll('.tab');
    tabs.forEach(t => t.addEventListener('click', () => {
        tabs.forEach(x => x.classList.remove('active'));
        t.classList.add('active');
        const target = t.dataset.target;
        document.querySelectorAll('#color-panel, #number-panel').forEach(p => p.style.display = (p.id === target ? '' : 'none'));
    }));

    // concurrency
    let busy = false;
    function setBusy(flag) { busy = flag; if (globalStatusEl) globalStatusEl.textContent = flag ? 'Round in progress' : 'Idle'; }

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
        return () => clearInterval(iv);
    }

    // history helper
    function logHistory(entry) {
        const h = ls.get('demo_history', []);
        h.unshift(Object.assign({ ts: Date.now() }, entry));
        const max = getSetting('historySize', DEFAULTS.historySize);
        h.splice(max);
        ls.set('demo_history', h);
    }

    // Win popup + confetti helpers
    const winModal = document.getElementById('win-modal');
    const winTitle = document.getElementById('win-title');
    const winMessage = document.getElementById('win-message');
    const winPayout = document.getElementById('win-payout');
    const winClose = document.getElementById('win-close');
    const confettiRoot = document.getElementById('confetti');

    // Loss popup helpers
    const lossModal = document.getElementById('loss-modal');
    const lossClose = document.getElementById('loss-close');

    function clearConfetti() {
        if (!confettiRoot) return;
        while (confettiRoot.firstChild) confettiRoot.removeChild(confettiRoot.firstChild);
    }

    function createConfetti(amount = 30) {
        if (!confettiRoot) return;
        const colors = ['#ef4444', '#22c55e', '#7c3aed', '#f59e0b', '#3b82f6', '#06b6d4'];
        for (let i = 0; i < amount; i++) {
            const el = document.createElement('div');
            el.className = 'piece animate';
            const w = 10 + Math.round(Math.random() * 22);
            const h = 14 + Math.round(Math.random() * 36);
            el.style.width = w + 'px';
            el.style.height = h + 'px';
            el.style.left = (Math.random() * 100) + '%';
            el.style.background = colors[Math.floor(Math.random() * colors.length)];
            const dur = 1200 + Math.round(Math.random() * 2200);
            el.style.animationDuration = (dur / 1000) + 's';
            el.style.top = (-8 - Math.random() * 6) + '%';
            el.style.opacity = (0.85 + Math.random() * 0.25).toString();
            confettiRoot.appendChild(el);
        }
    }

    let winTimeout = null;
    function showWinPopup(payout, text) {
        if (!winModal) return;
        if (winTimeout) { clearTimeout(winTimeout); winTimeout = null; }
        winPayout.textContent = payout;
        winMessage.textContent = text || `You won ${payout} Rupees!`;
        winModal.setAttribute('aria-hidden', 'false');
        winModal.style.display = '';
        clearConfetti();
        createConfetti(60);
        winTimeout = setTimeout(hideWinPopup, 3600);
    }

    function hideWinPopup() {
        if (!winModal) return;
        winModal.setAttribute('aria-hidden', 'true');
        winModal.style.display = 'none';
        clearConfetti();
        if (winTimeout) { clearTimeout(winTimeout); winTimeout = null; }
    }

    if (winClose) winClose.addEventListener('click', hideWinPopup);

    // Loss Popup Logic
    let lossTimeout = null;
    function showLossPopup() {
        if (!lossModal) return;
        if (lossTimeout) { clearTimeout(lossTimeout); lossTimeout = null; }
        lossModal.setAttribute('aria-hidden', 'false');
        lossModal.style.display = '';
        lossTimeout = setTimeout(hideLossPopup, 3600);
    }

    function hideLossPopup() {
        if (!lossModal) return;
        lossModal.setAttribute('aria-hidden', 'true');
        lossModal.style.display = 'none';
        if (lossTimeout) { clearTimeout(lossTimeout); lossTimeout = null; }
    }

    if (lossClose) lossClose.addEventListener('click', hideLossPopup);

    // close with Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            hideWinPopup();
            hideLossPopup();
        }
    });

    // Pattern generator: 3 wins, 2 losses cycle per game
    function getPatternStateKey(game) { return `pattern_pos_${game}`; }
    function getNextOutcome(game) {
        const pos = ls.get(getPatternStateKey(game), 0) || 0;
        const pattern = [1, 1, 1, 0, 0];
        const outcome = !!pattern[pos % pattern.length];
        ls.set(getPatternStateKey(game), (pos + 1) % pattern.length);
        return outcome;
    }

    // Color selection
    let selectedColor = null;
    const colorCircles = document.querySelectorAll('#color-pick .circle');
    const colorBetEl = document.getElementById('color-bet');
    const colorTimerEl = document.getElementById('color-timer');
    const colorMeterEl = document.getElementById('color-meter');
    const colorStatusEl = document.getElementById('color-status');

    colorCircles.forEach(c => c.addEventListener('click', () => {
        colorCircles.forEach(x => x.classList.remove('selected'));
        c.classList.add('selected');
        selectedColor = c.dataset.value;
        if (colorStatusEl) colorStatusEl.textContent = `Selected ${selectedColor.toUpperCase()}`;
    }));

    // Number selection
    let selectedNumber = null;
    const numButtons = document.querySelectorAll('#num-grid .num');
    const numberBetEl = document.getElementById('number-bet');
    const numberTimerEl = document.getElementById('number-timer');
    const numberMeterEl = document.getElementById('number-meter');
    const numberStatusEl = document.getElementById('number-status');

    numButtons.forEach(b => b.addEventListener('click', () => {
        numButtons.forEach(x => x.classList.remove('selected'));
        b.classList.add('selected');
        selectedNumber = Number(b.dataset.value);
        if (numberStatusEl) numberStatusEl.textContent = `Selected ${selectedNumber}`;
    }));

    // Duration buttons
    function setDurButtonsDisabled(panelId, disabled) {
        document.querySelectorAll(`#${panelId} .dur-btn`).forEach(b => b.disabled = disabled);
    }

    function startRound(game, duration) {
        if (busy) return;
        if (game === 'color') {
            const bet = Math.floor(Number(colorBetEl.value));
            if (!Number.isFinite(bet) || bet <= 0) { if (colorStatusEl) colorStatusEl.textContent = 'Enter a valid positive bet.'; return; }
            if (bet > wallet.balance) { if (colorStatusEl) colorStatusEl.textContent = 'Insufficient balance.'; return; }
            // lock bet
            wallet.balance = wallet.balance - bet;
            if (colorStatusEl) colorStatusEl.textContent = 'Round running... Choose a color.';
            setDurButtonsDisabled('color-panel', true);
            const stop = runTimedRound({
                durationSec: duration,
                onTick: (secLeft, progress) => {
                    if (colorTimerEl) colorTimerEl.textContent = secLeft;
                    if (colorMeterEl) colorMeterEl.style.width = `${progress * 100}%`;
                },
                onEnd: () => {
                    // Determine outcome per 3-win/2-loss pattern
                    const shouldWin = getNextOutcome('color');
                    const colors = ['red', 'green', 'violet'];
                    let result;
                    if (shouldWin && selectedColor) {
                        result = selectedColor;
                    } else {
                        const choices = colors.filter(c => c !== selectedColor);
                        result = choices[secureRandomInt(0, choices.length - 1)];
                    }
                    const win = (selectedColor && selectedColor === result);
                    const payout = win ? bet * 3 : 0; // 1/3 odds => 3x payout
                    wallet.balance = wallet.balance + payout;
                    if (colorStatusEl) colorStatusEl.innerHTML = `Result: ${result.toUpperCase()} — ${win ? 'You won' : 'You lost'}. ${win ? 'Payout +' + payout : 'No payout'}.`;
                    if (colorTimerEl) colorTimerEl.textContent = '0';
                    if (colorMeterEl) colorMeterEl.style.width = '0%';
                    logHistory({ game: 'color', choice: selectedColor, result, bet, payout, win });
                    if (win) {
                        showWinPopup(payout, `You predicted ${result.toUpperCase()} and won ${payout} Rupees!`);
                    } else {
                        showLossPopup();
                    }
                    selectedColor = null; colorCircles.forEach(x => x.classList.remove('selected'));
                    setDurButtonsDisabled('color-panel', false);
                }
            });
        }
        if (game === 'number') {
            const bet = Math.floor(Number(numberBetEl.value));
            if (!Number.isFinite(bet) || bet <= 0) { if (numberStatusEl) numberStatusEl.textContent = 'Enter a valid positive bet.'; return; }
            if (bet > wallet.balance) { if (numberStatusEl) numberStatusEl.textContent = 'Insufficient balance.'; return; }
            wallet.balance = wallet.balance - bet;
            if (numberStatusEl) numberStatusEl.textContent = 'Round running... Choose a number.';
            setDurButtonsDisabled('number-panel', true);
            runTimedRound({
                durationSec: duration,
                onTick: (secLeft, progress) => {
                    if (numberTimerEl) numberTimerEl.textContent = secLeft;
                    if (numberMeterEl) numberMeterEl.style.width = `${progress * 100}%`;
                },
                onEnd: () => {
                    const shouldWin = getNextOutcome('number');
                    let result;
                    if (shouldWin && Number.isFinite(selectedNumber)) {
                        result = selectedNumber;
                    } else {
                        const choices = Array.from({ length: 9 }, (_, i) => i + 1).filter(n => n !== selectedNumber);
                        result = choices[secureRandomInt(0, choices.length - 1)];
                    }
                    const win = (selectedNumber !== null && selectedNumber === result);
                    const payout = win ? bet * 9 : 0;
                    wallet.balance = wallet.balance + payout;
                    if (numberStatusEl) numberStatusEl.innerHTML = `Result: ${result} — ${win ? 'You won' : 'You lost'}. ${win ? 'Payout +' + payout : 'No payout'}.`;
                    if (numberTimerEl) numberTimerEl.textContent = '0';
                    if (numberMeterEl) numberMeterEl.style.width = '0%';
                    logHistory({ game: 'number', choice: selectedNumber, result, bet, payout, win });
                    if (win) {
                        showWinPopup(payout, `You predicted ${result} and won ${payout} Rupees!`);
                    } else {
                        showLossPopup();
                    }
                    selectedNumber = null; numButtons.forEach(x => x.classList.remove('selected'));
                    setDurButtonsDisabled('number-panel', false);
                }
            });
        }
    }

    // wire duration buttons
    document.querySelectorAll('#color-panel .dur-btn').forEach(b => b.addEventListener('click', () => startRound('color', Number(b.dataset.duration))));
    document.querySelectorAll('#number-panel .dur-btn').forEach(b => b.addEventListener('click', () => startRound('number', Number(b.dataset.duration))));

});
