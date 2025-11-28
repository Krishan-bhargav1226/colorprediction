document.addEventListener('DOMContentLoaded', () => {
    const ls = {
        get(key, fallback) { try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
        set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { } }
    };

    // Elements
    const balanceEl = document.getElementById('balance');
    const depositAmountEl = document.getElementById('deposit-amount');
    const withdrawAmountEl = document.getElementById('withdraw-amount');
    const depositStatusEl = document.getElementById('deposit-status');
    const withdrawStatusEl = document.getElementById('withdraw-status');

    // Withdrawal Inputs
    const bankNameEl = document.getElementById('bank-name');
    const accountNumberEl = document.getElementById('account-number');
    const ifscCodeEl = document.getElementById('ifsc-code');

    const wallet = {
        get balance() { return ls.get('demo_balance', 0); },
        set balance(v) { ls.set('demo_balance', Math.max(0, Math.floor(v))); if (balanceEl) balanceEl.textContent = wallet.balance; }
    };
    if (balanceEl) balanceEl.textContent = wallet.balance;

    if (depositAmountEl) {
        const btn = document.getElementById('deposit-btn');
        if (btn) btn.addEventListener('click', () => {
            const raw = Number(depositAmountEl.value);
            if (!Number.isFinite(raw) || raw <= 0) { depositStatusEl.textContent = 'Enter a positive amount.'; return; }
            wallet.balance = wallet.balance + Math.floor(raw);
            depositStatusEl.textContent = `Deposited ${Math.floor(raw)} Rupees.`;
            depositAmountEl.value = '';
        });
    }

    if (withdrawAmountEl) {
        const wbtn = document.getElementById('withdraw-btn');
        if (wbtn) wbtn.addEventListener('click', () => {
            const raw = Number(withdrawAmountEl.value);
            const bankName = bankNameEl ? bankNameEl.value.trim() : '';
            const accNum = accountNumberEl ? accountNumberEl.value.trim() : '';
            const ifsc = ifscCodeEl ? ifscCodeEl.value.trim() : '';

            if (!Number.isFinite(raw) || raw <= 0) { withdrawStatusEl.textContent = 'Enter a positive amount.'; return; }
            if (!bankName || !accNum || !ifsc) { withdrawStatusEl.textContent = 'Please fill in all bank details.'; return; }

            const amt = Math.floor(raw);
            if (amt > wallet.balance) { withdrawStatusEl.textContent = 'Insufficient balance.'; return; }

            // Deduct immediately
            wallet.balance = wallet.balance - amt;
            withdrawStatusEl.textContent = `Withdrawal of ${amt} Rupees in processing...`;
            withdrawStatusEl.style.color = 'var(--warning)';

            // Clear inputs
            withdrawAmountEl.value = '';
            if (bankNameEl) bankNameEl.value = '';
            if (accountNumberEl) accountNumberEl.value = '';
            if (ifscCodeEl) ifscCodeEl.value = '';

            // 2 minutes delay
            setTimeout(() => {
                withdrawStatusEl.textContent = `Withdrawal of ${amt} Rupees successful!`;
                withdrawStatusEl.style.color = 'var(--accent)';
            }, 2 * 60 * 1000); // 2 minutes
        });
    }
});
