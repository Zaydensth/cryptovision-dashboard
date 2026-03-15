/* ============================================================
   CryptoVision — Dashboard JavaScript v2.0
   Real-time crypto data from CoinGecko API
   Enhanced with animations, tooltips & UX improvements
   ============================================================ */

const API_BASE = 'https://api.coingecko.com/api/v3';
let coinsData = [];
let selectedCoin = 'bitcoin';
let chartPricesCache = [];

// ============================================================
//  Utility Functions
// ============================================================

function formatCurrency(num, decimals = 2) {
    if (num >= 1e12) return '$' + (num / 1e12).toFixed(2) + 'T';
    if (num >= 1e9) return '$' + (num / 1e9).toFixed(2) + 'B';
    if (num >= 1e6) return '$' + (num / 1e6).toFixed(2) + 'M';
    if (num >= 1e3) return '$' + num.toLocaleString('en-US', { maximumFractionDigits: decimals });
    return '$' + num.toFixed(decimals);
}

function formatPercent(num) {
    if (num == null) return '--';
    const sign = num >= 0 ? '+' : '';
    return `${sign}${num.toFixed(2)}%`;
}

function formatTime() {
    return new Date().toLocaleTimeString('en-US', { hour12: false });
}

// ============================================================
//  Number Counting Animation
// ============================================================

function animateValue(element, endValue, prefix = '', suffix = '', duration = 800) {
    const startTime = performance.now();
    const startValue = 0;

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // Ease out cubic
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = startValue + (endValue - startValue) * eased;

        if (endValue >= 1e12) {
            element.textContent = prefix + (current / 1e12).toFixed(2) + 'T' + suffix;
        } else if (endValue >= 1e9) {
            element.textContent = prefix + (current / 1e9).toFixed(2) + 'B' + suffix;
        } else if (endValue >= 1e6) {
            element.textContent = prefix + (current / 1e6).toFixed(2) + 'M' + suffix;
        } else if (endValue >= 1e3) {
            element.textContent = prefix + Math.round(current).toLocaleString('en-US') + suffix;
        } else {
            element.textContent = prefix + current.toFixed(2) + suffix;
        }

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }
    requestAnimationFrame(update);
}

// ============================================================
//  API Functions
// ============================================================

async function fetchGlobalData() {
    try {
        const res = await fetch(`${API_BASE}/global`);
        const data = await res.json();
        const global = data.data;

        const mcapEl = document.getElementById('totalMcap');
        const volEl = document.getElementById('totalVolume');
        const coinsEl = document.getElementById('activeCoins');

        // Animate the numbers
        animateValue(mcapEl, global.total_market_cap.usd, '$');

        const mcapChange = global.market_cap_change_percentage_24h_usd;
        const mcapChangeEl = document.getElementById('totalMcapChange');
        mcapChangeEl.textContent = formatPercent(mcapChange);
        mcapChangeEl.className = `overview-change ${mcapChange >= 0 ? 'up' : 'down'}`;

        animateValue(volEl, global.total_volume.usd, '$');

        const btcDom = global.market_cap_percentage.btc.toFixed(1);
        document.getElementById('btcDominance').textContent = btcDom + '%';
        document.getElementById('btcDomBar').style.width = btcDom + '%';

        animateValue(coinsEl, global.active_cryptocurrencies, '', '', 1000);
        document.getElementById('lastUpdated').textContent = 'Updated: ' + formatTime();
    } catch (err) {
        console.error('Failed to fetch global data:', err);
    }
}

async function fetchCoins() {
    try {
        const res = await fetch(
            `${API_BASE}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=20&page=1&sparkline=true&price_change_percentage=24h`
        );
        coinsData = await res.json();
        renderCoinTable(coinsData);

        // Update chart for selected coin
        const coin = coinsData.find(c => c.id === selectedCoin);
        if (coin) {
            updateChartInfo(coin);
        }
    } catch (err) {
        console.error('Failed to fetch coins:', err);
        document.getElementById('coinTableBody').innerHTML = `
            <tr><td colspan="6" style="text-align:center;padding:40px;color:var(--text-tertiary);">
                ⚠️ Failed to load data. Check your connection or try again.
            </td></tr>
        `;
    }
}

async function fetchChartData(coinId, days = 7) {
    try {
        const res = await fetch(
            `${API_BASE}/coins/${coinId}/market_chart?vs_currency=usd&days=${days}`
        );
        const data = await res.json();
        chartPricesCache = data.prices;
        renderChart(data.prices, days);
    } catch (err) {
        console.error('Failed to fetch chart data:', err);
    }
}

// ============================================================
//  Render Functions
// ============================================================

function renderCoinTable(coins) {
    const tbody = document.getElementById('coinTableBody');

    // Empty state
    if (coins.length === 0) {
        tbody.innerHTML = `
            <tr><td colspan="6">
                <div class="empty-state">
                    <div class="empty-state-icon">🔍</div>
                    <div class="empty-state-text">No coins found matching your search</div>
                </div>
            </td></tr>
        `;
        return;
    }

    tbody.innerHTML = coins.map((coin, idx) => {
        const change = coin.price_change_percentage_24h;
        const changeClass = change >= 0 ? 'up' : 'down';

        return `
            <tr data-coin-id="${coin.id}" class="${coin.id === selectedCoin ? 'active' : ''}" style="animation-delay: ${idx * 0.04}s">
                <td>${idx + 1}</td>
                <td>
                    <div class="coin-info">
                        <img class="coin-icon" src="${coin.image}" alt="${coin.name}" loading="lazy" onerror="this.style.display='none'">
                        <span class="coin-name">${coin.name}</span>
                        <span class="coin-symbol">${coin.symbol}</span>
                    </div>
                </td>
                <td>${formatCurrency(coin.current_price, coin.current_price < 1 ? 6 : 2)}</td>
                <td><span class="change-badge ${changeClass}">${formatPercent(change)}</span></td>
                <td>${formatCurrency(coin.market_cap)}</td>
                <td><canvas class="sparkline-canvas" data-sparkline='${JSON.stringify(coin.sparkline_in_7d?.price || [])}'></canvas></td>
            </tr>
        `;
    }).join('');

    // Add click handlers
    tbody.querySelectorAll('tr').forEach(row => {
        row.addEventListener('click', () => {
            selectedCoin = row.dataset.coinId;
            const coin = coinsData.find(c => c.id === selectedCoin);
            if (coin) {
                updateChartInfo(coin);
                fetchChartData(selectedCoin, getActiveDays());

                // Update active state
                tbody.querySelectorAll('tr').forEach(r => r.classList.remove('active'));
                row.classList.add('active');
            }
        });
    });

    // Draw sparklines
    renderSparklines();
}

function updateChartInfo(coin) {
    document.getElementById('chartCoinName').textContent = coin.name;
    document.getElementById('chartPrice').textContent = formatCurrency(coin.current_price, coin.current_price < 1 ? 6 : 2);

    const changeEl = document.getElementById('chartChange');
    const change = coin.price_change_percentage_24h;
    changeEl.textContent = formatPercent(change);
    changeEl.className = `chart-change ${change >= 0 ? 'up' : 'down'}`;
}

function renderSparklines() {
    document.querySelectorAll('.sparkline-canvas').forEach(canvas => {
        const data = JSON.parse(canvas.dataset.sparkline || '[]');
        if (!data.length) return;

        const ctx = canvas.getContext('2d');
        const w = canvas.width = 80;
        const h = canvas.height = 30;

        const min = Math.min(...data);
        const max = Math.max(...data);
        const range = max - min || 1;

        const isUp = data[data.length - 1] >= data[0];
        const color = isUp ? '#10b981' : '#ef4444';

        ctx.clearRect(0, 0, w, h);
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;

        const step = w / (data.length - 1);
        data.forEach((val, i) => {
            const x = i * step;
            const y = h - ((val - min) / range) * (h - 4) - 2;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });

        ctx.stroke();

        // Gradient fill
        const lastX = (data.length - 1) * step;
        const lastY = h - ((data[data.length - 1] - min) / range) * (h - 4) - 2;
        ctx.lineTo(lastX, h);
        ctx.lineTo(0, h);
        ctx.closePath();

        const gradient = ctx.createLinearGradient(0, 0, 0, h);
        gradient.addColorStop(0, isUp ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)');
        gradient.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gradient;
        ctx.fill();
    });
}

// ============================================================
//  Chart (Canvas-based, no library)
// ============================================================

function renderChart(prices, days) {
    const canvas = document.getElementById('priceChart');
    const ctx = canvas.getContext('2d');
    const rect = canvas.parentElement.getBoundingClientRect();

    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = rect.height + 'px';
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const padding = { top: 20, right: 20, bottom: 40, left: 70 };
    const chartW = w - padding.left - padding.right;
    const chartH = h - padding.top - padding.bottom;

    // Extract values
    const values = prices.map(p => p[1]);
    const timestamps = prices.map(p => p[0]);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;

    const isUp = values[values.length - 1] >= values[0];
    const lineColor = isUp ? '#10b981' : '#ef4444';

    ctx.clearRect(0, 0, w, h);

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    const gridLines = 5;
    for (let i = 0; i <= gridLines; i++) {
        const y = padding.top + (chartH / gridLines) * i;
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(w - padding.right, y);
        ctx.stroke();

        // Price labels
        const price = max - (range / gridLines) * i;
        ctx.fillStyle = '#5a6478';
        ctx.font = '11px Inter, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(formatCurrency(price), padding.left - 10, y + 4);
    }

    // Time labels
    const timeLabels = 6;
    ctx.fillStyle = '#5a6478';
    ctx.textAlign = 'center';
    for (let i = 0; i <= timeLabels; i++) {
        const idx = Math.floor((timestamps.length - 1) / timeLabels * i);
        const x = padding.left + (chartW / timeLabels) * i;
        const date = new Date(timestamps[idx]);

        let label;
        if (days <= 1) label = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
        else if (days <= 30) label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        else label = date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });

        ctx.fillText(label, x, h - padding.bottom + 20);
    }

    // Draw line with animation
    ctx.beginPath();
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const step = chartW / (values.length - 1);
    values.forEach((val, i) => {
        const x = padding.left + i * step;
        const y = padding.top + chartH - ((val - min) / range) * chartH;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Gradient fill
    const lastIdx = values.length - 1;
    ctx.lineTo(padding.left + lastIdx * step, padding.top + chartH);
    ctx.lineTo(padding.left, padding.top + chartH);
    ctx.closePath();

    const gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
    gradient.addColorStop(0, isUp ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fill();

    // Current price dot with glow
    const lastVal = values[lastIdx];
    const dotX = padding.left + lastIdx * step;
    const dotY = padding.top + chartH - ((lastVal - min) / range) * chartH;

    // Outer glow
    ctx.beginPath();
    ctx.arc(dotX, dotY, 10, 0, Math.PI * 2);
    ctx.fillStyle = isUp ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)';
    ctx.fill();

    // Outer ring
    ctx.beginPath();
    ctx.arc(dotX, dotY, 8, 0, Math.PI * 2);
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.3;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Inner dot
    ctx.beginPath();
    ctx.arc(dotX, dotY, 4, 0, Math.PI * 2);
    ctx.fillStyle = lineColor;
    ctx.fill();

    // Store chart metadata for tooltip
    canvas._chartMeta = { padding, chartW, chartH, values, timestamps, min, max, range, step, isUp, days };
}

// ============================================================
//  Chart Tooltip
// ============================================================

function setupChartTooltip() {
    const canvas = document.getElementById('priceChart');
    const tooltip = document.getElementById('chartTooltip');

    canvas.addEventListener('mousemove', (e) => {
        const meta = canvas._chartMeta;
        if (!meta) return;

        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const { padding, chartW, chartH, values, timestamps, min, range, step, days } = meta;

        // Check if mouse is in chart area
        if (mouseX < padding.left || mouseX > padding.left + chartW ||
            mouseY < padding.top || mouseY > padding.top + chartH) {
            tooltip.classList.remove('visible');
            return;
        }

        // Find closest data point
        const dataIdx = Math.round((mouseX - padding.left) / step);
        const clampedIdx = Math.max(0, Math.min(dataIdx, values.length - 1));

        const price = values[clampedIdx];
        const time = new Date(timestamps[clampedIdx]);

        // Format date based on timeframe
        let dateStr;
        if (days <= 1) {
            dateStr = time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
        } else {
            dateStr = time.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        }

        tooltip.querySelector('.tooltip-price').textContent = formatCurrency(price, price < 1 ? 6 : 2);
        tooltip.querySelector('.tooltip-date').textContent = dateStr;

        // Position tooltip
        let tooltipX = mouseX + 12;
        let tooltipY = mouseY - 40;

        // Prevent going off-screen right
        const tooltipW = tooltip.offsetWidth || 120;
        if (tooltipX + tooltipW > rect.width) {
            tooltipX = mouseX - tooltipW - 12;
        }

        tooltip.style.left = tooltipX + 'px';
        tooltip.style.top = Math.max(0, tooltipY) + 'px';
        tooltip.classList.add('visible');

        // Draw crosshair on canvas
        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;

        // Re-render chart then draw crosshair
        if (chartPricesCache.length) {
            renderChart(chartPricesCache, days);

            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = 'rgba(255,255,255,0.15)';
            ctx.lineWidth = 1;

            const pointX = padding.left + clampedIdx * step;
            const pointY = padding.top + chartH - ((price - min) / range) * chartH;

            // Vertical line
            ctx.beginPath();
            ctx.moveTo(pointX, padding.top);
            ctx.lineTo(pointX, padding.top + chartH);
            ctx.stroke();

            // Horizontal line
            ctx.beginPath();
            ctx.moveTo(padding.left, pointY);
            ctx.lineTo(padding.left + chartW, pointY);
            ctx.stroke();

            ctx.restore();

            // Highlight dot
            ctx.beginPath();
            ctx.arc(pointX, pointY, 5, 0, Math.PI * 2);
            ctx.fillStyle = meta.isUp ? '#10b981' : '#ef4444';
            ctx.fill();
            ctx.beginPath();
            ctx.arc(pointX, pointY, 8, 0, Math.PI * 2);
            ctx.strokeStyle = meta.isUp ? 'rgba(16,185,129,0.4)' : 'rgba(239,68,68,0.4)';
            ctx.lineWidth = 2;
            ctx.stroke();
        }
    });

    canvas.addEventListener('mouseleave', () => {
        tooltip.classList.remove('visible');
        // Re-render clean chart
        if (chartPricesCache.length) {
            renderChart(chartPricesCache, canvas._chartMeta?.days || 7);
        }
    });
}

// ============================================================
//  Converter
// ============================================================

async function updateConverter() {
    const amount = parseFloat(document.getElementById('convertAmount').value) || 0;
    const from = document.getElementById('convertFrom').value;
    const to = document.getElementById('convertTo').value;
    const resultEl = document.getElementById('convertResult');

    if (amount <= 0) {
        resultEl.textContent = '--';
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/simple/price?ids=${from}&vs_currencies=${to}`);
        const data = await res.json();
        const rate = data[from]?.[to];

        if (rate) {
            const result = amount * rate;
            const symbols = { usd: '$', eur: '€', idr: 'Rp', btc: '₿' };
            const symbol = symbols[to] || '';

            if (to === 'btc') {
                resultEl.textContent = symbol + result.toFixed(8);
            } else if (to === 'idr') {
                resultEl.textContent = symbol + Math.round(result).toLocaleString('id-ID');
            } else {
                resultEl.textContent = symbol + result.toLocaleString('en-US', { maximumFractionDigits: 2 });
            }

            // Flash effect
            resultEl.classList.add('updated');
            setTimeout(() => resultEl.classList.remove('updated'), 600);
        }
    } catch (err) {
        resultEl.textContent = 'Error';
    }
}

// ============================================================
//  Event Listeners
// ============================================================

function getActiveDays() {
    const activeBtn = document.querySelector('.tf-btn.active');
    return parseInt(activeBtn?.dataset.days || '7');
}

// Timeframe buttons
document.querySelectorAll('.tf-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tf-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        fetchChartData(selectedCoin, parseInt(btn.dataset.days));
    });
});

// Search
document.getElementById('searchInput').addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    const filtered = coinsData.filter(c =>
        c.name.toLowerCase().includes(query) ||
        c.symbol.toLowerCase().includes(query)
    );
    renderCoinTable(filtered);
});

// Converter events
document.getElementById('convertAmount').addEventListener('input', updateConverter);
document.getElementById('convertFrom').addEventListener('change', updateConverter);
document.getElementById('convertTo').addEventListener('change', updateConverter);

document.getElementById('swapBtn').addEventListener('click', () => {
    updateConverter();
});

// Window resize
let resizeTimeout;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
        if (chartPricesCache.length) {
            renderChart(chartPricesCache, getActiveDays());
        }
    }, 200);
});

// ============================================================
//  Initialize
// ============================================================

async function init() {
    await Promise.all([
        fetchGlobalData(),
        fetchCoins(),
    ]);

    fetchChartData(selectedCoin, 7);
    updateConverter();
    setupChartTooltip();

    // Auto refresh every 60 seconds
    setInterval(() => {
        fetchGlobalData();
        fetchCoins();
    }, 60000);
}

init();
