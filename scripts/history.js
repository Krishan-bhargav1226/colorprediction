document.addEventListener('DOMContentLoaded', () => {
  const ls = {
    get(key, fallback) { try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
  };

  const historyListEl = document.getElementById('history-list');
  const clearHistoryBtn = document.getElementById('clear-history');

  function renderHistory() {
    const list = ls.get('demo_history', []);
    if (!historyListEl) return;
    if (list.length === 0) { historyListEl.innerHTML = '<div class="muted-small">No history yet.</div>'; return; }

    // Build frequency summary
    const freq = { color: { red:0, green:0, violet:0 }, number: {} };
    for (let i=1;i<=9;i++) freq.number[i]=0;
    list.forEach(it => {
      if (it.game === 'color' && it.result) freq.color[it.result] = (freq.color[it.result]||0)+1;
      if (it.game === 'number' && Number.isFinite(it.result)) freq.number[it.result] = (freq.number[it.result]||0)+1;
    });

    // summary HTML
    const summary = [];
    summary.push(`<div style="display:flex;gap:12px;align-items:center;margin-bottom:8px">
      <div><strong>Color counts:</strong> 
        <span style="display:inline-flex;gap:8px;align-items:center;margin-left:8px">
          <span style="display:inline-flex;align-items:center;gap:6px"><span style="width:12px;height:12px;background:#ef4444;border-radius:50%"></span>Red:${freq.color.red}</span>
          <span style="display:inline-flex;align-items:center;gap:6px"><span style="width:12px;height:12px;background:#22c55e;border-radius:50%"></span>Green:${freq.color.green}</span>
          <span style="display:inline-flex;align-items:center;gap:6px"><span style="width:12px;height:12px;background:rebeccapurple;border-radius:50%"></span>Violet:${freq.color.violet}</span>
        </span>
      </div>`);

    const numCounts = Object.entries(freq.number).map(([n,c]) => `<span style="display:inline-block;width:26px;text-align:center">${n}:${c}</span>`).join(' ');
    summary.push(`<div style="margin-left:18px"><strong>Number counts:</strong> <div style="margin-top:6px">${numCounts}</div></div>`);

    // render list items
    const itemsHtml = list.map(it => {
      const d = new Date(it.ts).toLocaleString();
      const winLabel = it.win ? '<strong style="color:var(--accent)">WIN</strong>' : '<span style="color:var(--muted)">loss</span>';
      if (it.game === 'color') {
        const colorSwatch = `<span style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${it.result};margin-right:6px;vertical-align:middle"></span>`;
        return `<div style="padding:8px;border-bottom:1px dashed rgba(255,255,255,0.02)">${colorSwatch}<strong>${it.game}</strong> — ${d} — ${winLabel}<br/>Choice: ${it.choice || '—'} — Result: ${it.result} — Bet: ${it.bet} — Payout: ${it.payout}</div>`;
      }
      return `<div style="padding:8px;border-bottom:1px dashed rgba(255,255,255,0.02)"><strong>${it.game}</strong> — ${d} — ${winLabel}<br/>Choice: ${it.choice || '—'} — Result: ${it.result} — Bet: ${it.bet} — Payout: ${it.payout}</div>`;
    }).join('');

    historyListEl.innerHTML = `<div style="margin-bottom:8px">${summary.join('')}</div>${itemsHtml}`;
  }

  if (clearHistoryBtn) clearHistoryBtn.addEventListener('click', () => { ls.set('demo_history', []); renderHistory(); });
  renderHistory();
});
