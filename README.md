# ◆ CryptoVision — Real-Time Crypto Dashboard

A live cryptocurrency tracking dashboard powered by the CoinGecko API. Track prices, market caps, and trends with an interactive chart and currency converter.

![HTML](https://img.shields.io/badge/HTML5-E34F26?style=flat&logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-1572B6?style=flat&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)
![CoinGecko](https://img.shields.io/badge/API-CoinGecko-8DC63F?style=flat)
[![Live Demo](https://img.shields.io/badge/Live_Demo-Visit-brightgreen?style=flat)](https://zaydensth.github.io/cryptovision-dashboard/)

🌐 **[View Live Demo](https://zaydensth.github.io/cryptovision-dashboard/)**

---

## ✨ Features

- 📡 **Live data** from CoinGecko public API (no key required)
- 📈 **Interactive price chart** — click any coin to see its chart
- ⏱️ **Time range selector** — 24H, 7D, 30D, 90D, 1Y
- 🔍 **Search** — filter coins by name or symbol in real-time
- 💱 **Quick Converter** — convert between BTC/ETH/SOL and USD/EUR/IDR
- 🌑 **Dark mode UI** with ambient glow effects
- 🔄 **Auto-refresh** — data updates every 60 seconds
- 📱 **Fully responsive** layout

## 📊 Dashboard Sections

| Section | Data |
|---------|------|
| Market Overview | Total Market Cap, 24h Volume, BTC Dominance, Active Coins |
| Price Chart | Historical price with canvas-drawn line chart |
| Coin Table | Top 20 coins — price, 24h %, market cap, 7d sparkline |
| Converter | Real-time crypto-to-fiat converter |

## 🚀 Quick Start

```bash
open index.html
```

> No build step required. Uses CoinGecko free public API.

## 🛠️ Tech Stack

- **Vanilla JS** — Fetch API, Canvas 2D chart, DOM manipulation
- **CoinGecko API** — `/coins/markets`, `/coins/{id}/market_chart`
- **CSS3** — Glassmorphism cards, CSS Grid, custom animations

## 📁 File Structure

```
crypto-dashboard/
├── index.html   — Dashboard layout (185 lines)
├── style.css    — Dark theme & components (20KB)
└── app.js       — API calls, chart rendering, converter (21KB)
```

## 👨‍💻 Author

**Andika Zulist** — Frontend Developer & Freelancer
Available for dashboard, data visualization, and web scraping projects.
