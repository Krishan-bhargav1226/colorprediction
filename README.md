# Color & Number Prediction Demo

This is a small educational demo that simulates simple prediction games (color and number) with a local wallet stored in `localStorage`.

This is a small educational demo that simulates simple prediction games (color and number) with a local wallet stored in `localStorage`.

Project structure (important files):
- `index.html` — Landing / home page
- `play.html` — Main game interface (wallet, color & number games)
- `history.html` — Shows local play history
- `about.html` — How it works / explanation
- `settings.html` — Adjust demo settings (round duration, history size)
- `contact.html` — Contact/contribute notes
- `styles.css` — Shared site styles
- `common.js` — Shared UI behaviors (nav toggle, active link)
- `play.js` — Play page logic (wallet, games, history logging)
- `history.js` — Renders history and clears it
- `settings.js` — Settings page persistence

How to open locally:
1. Double-click `index.html` or open it in your browser.
2. Or from PowerShell run:

```powershell
Start-Process "d:\colorprediction\index.html"
```

Notes:
- This is purely a local demo for learning. No real money or network calls.
- Randomness uses `window.crypto` (secure RNG) when available.

If you want, I can:
- Add richer history UI (badges, colored outcomes).
- Add animations for wins/losses and toast notifications.
- Configure a small dev server and automated checks.
