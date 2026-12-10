/* ==========================================================================
   GLOBAL PILGRIM GROUP — VIEWS PART 2
   Trading · Crypto · Mining · Security Terminal · Media · Integrations · Register
   ========================================================================== */
(function (global) {
  'use strict';
  const GP = global.GP;
  const V = global.Views;
  const esc = GP.esc, money = GP.money;

  /* ------------------------------------------------------------- TRADING */
  V.trading = function () {
    const me = GP.me();
    const acct = GP.primaryAccount(me.id, 'NGN');
    const trades = GP.state.trades.filter(t => t.userId === me.id && t.status === 'open');

    return '<div class="section-title">Global Trading Floor</div>' +
      '<div class="ticker" id="ticker"></div>' +

      '<div class="grid g-2-1 mt">' +
      '<div class="card"><div class="card-h"><div><h3>Live Market</h3><div class="sub" id="mk-sub">EURUSD · streaming</div></div>' +
      '<div class="pill-row" id="sym-pills">' +
      GP.state.instruments.map((i, ix) => '<span class="pill ' + (ix === 0 ? 'active' : '') + '" data-sym="' + i.sym + '">' + i.sym + '</span>').join('') +
      '</div></div>' +
      '<canvas id="trade-chart" height="260" style="width:100%;height:260px"></canvas>' +
      '<div class="row between mt" style="font-size:11px"><span class="muted" id="mk-bid">—</span><span class="muted" id="mk-spread">spread 0.6</span></div></div>' +

      '<div class="card"><div class="card-h"><h3>Order Ticket</h3></div>' +
      '<div class="kv"><span class="k">Terminal</span><span class="v"><select class="input" id="terminal-sel" style="padding:6px 10px;font-size:12px"><option>MetaTrader 4</option><option selected>MetaTrader 5</option><option>Global Pilgrim Max</option></select></span></div>' +
      '<div class="kv"><span class="k">Trading capital</span><span class="v gold">' + money(acct.balance, 'NGN') + '</span></div>' +
      '<div class="field mt"><label>Symbol</label><select class="input" id="ord-sym">' + GP.state.instruments.map(i => '<option>' + i.sym + '</option>').join('') + '</select></div>' +
      '<div class="field"><label>Volume (lots)</label><input class="input" id="ord-lot" type="number" value="0.10" step="0.01"></div>' +
      '<div class="field"><label>Auto-close at</label><input class="input" id="ord-time" type="time"></div>' +
      '<div class="grid g2 mt-s"><button class="btn btn-green" id="ord-buy">▲ BUY</button>' +
      '<button class="btn btn-danger" id="ord-sell">▼ SELL</button></div>' +
      '<button class="btn btn-ghost btn-block mt-s" id="ord-close-all">✕ Close All Positions</button>' +
      '</div></div>' +

      '<div class="card mt"><div class="card-h"><div><h3>🤖 Human-Sense Trading Robot</h3>' +
      '<div class="sub">Watches momentum on a 6-second window · sweeps profit automatically · 24/7</div></div>' +
      '<label class="switch"><input type="checkbox" id="robot-toggle" ' + (GP.state.settings.robotEnabled ? 'checked' : '') + '><span class="slider"></span></label></div>' +
      '<div class="grid g4">' +
      '<div class="stat"><div class="k">Mode</div><div class="v" style="font-size:16px" id="rb-mode">' + (GP.state.settings.robotEnabled ? 'ROBOT' : 'MANUAL') + '</div><div class="d">Manual · Auto · Robot</div></div>' +
      '<div class="stat"><div class="k">Signal window</div><div class="v" style="font-size:16px">6.0s</div><div class="d">Momentum detection</div></div>' +
      '<div class="stat"><div class="k">Profit swept</div><div class="v green" style="font-size:16px" id="rb-profit">' + money(GP.state.settings.robotProfit || 0, 'NGN') + '</div><div class="d">To profit balance</div></div>' +
      '<div class="stat"><div class="k">Decisions</div><div class="v" style="font-size:16px" id="rb-count">' + (GP.state.settings.robotTrades || 0) + '</div><div class="d">Since session start</div></div>' +
      '</div>' +
      '<div class="term mt" id="robot-log" style="height:150px"></div>' +
      '<div class="row wrap mt" style="gap:8px">' +
      '<button class="btn btn-ghost btn-sm" id="rb-sweep">Sweep Profit Now</button>' +
      '<button class="btn btn-ghost btn-sm" id="rb-reset">Reset Session</button>' +
      '<span class="chip chip-info">Auto-restarts on new session</span></div></div>' +

      '<div class="card mt"><div class="card-h"><div><h3>Open Positions</h3><div class="sub" id="pos-sub">' + trades.length + ' live</div></div></div>' +
      '<div class="tbl-wrap"><table><thead><tr><th>Symbol</th><th>Side</th><th>Lots</th><th>Entry</th><th>Current</th><th>P/L</th><th class="t-right">Action</th></tr></thead>' +
      '<tbody id="pos-body">' + (trades.length ? trades.map(t => V.posRow(t)).join('') : '<tr><td colspan="7"><div class="empty"><div class="ic">📊</div>No open positions</div></td></tr>') + '</tbody></table></div></div>' +

      '<div class="card mt"><div class="card-h"><div><h3>Trading API Integration Manager</h3><div class="sub">All brokers, exchanges and data providers — verified &amp; expandable</div></div>' +
      '<button class="btn btn-gold btn-sm" data-nav="apis">Manage APIs</button></div>' +
      '<div class="grid g4">' + V.stat('Connected', GP.state.apis ? GP.state.apis.filter(a => a.status === 'connected').length : 8, 'Live feeds') +
      V.stat('Registered', GP.state.apis ? GP.state.apis.length : 40, 'Providers') +
      V.stat('Latency', '38 ms', 'Average') +
      V.stat('Uptime', '99.98%', '30 days') + '</div></div>';
  };

  V.posRow = function (t) {
    const inst = GP.state.instruments.find(i => i.sym === t.sym) || { px: t.entry };
    const diff = t.side === 'BUY' ? inst.px - t.entry : t.entry - inst.px;
    const pnl = diff * t.lot * 1000;
    return '<tr><td><b>' + esc(t.sym) + '</b></td>' +
      '<td><span class="chip ' + (t.side === 'BUY' ? 'chip-ok' : 'chip-err') + '">' + t.side + '</span></td>' +
      '<td>' + t.lot.toFixed(2) + '</td><td class="mono">' + t.entry.toFixed(4) + '</td>' +
      '<td class="mono">' + inst.px.toFixed(4) + '</td>' +
      '<td class="' + (pnl >= 0 ? 'amt-pos' : 'amt-neg') + '">' + (pnl >= 0 ? '+' : '') + money(pnl, 'NGN') + '</td>' +
      '<td class="t-right"><button class="btn btn-danger btn-sm" data-close="' + t.id + '">Close</button></td></tr>';
  };

  /* -------------------------------------------------------------- CRYPTO */
  V.crypto = function () {
    const me = GP.me();
    const wallets = GP.state.wallets.filter(w => w.userId === me.id);
    const coins = [
      { s: 'BTC', n: 'Bitcoin', px: 67420, bal: 0.4821, ico: '₿' },
      { s: 'ETH', n: 'Ethereum', px: 3512.8, bal: 6.214, ico: 'Ξ' },
      { s: 'USDT', n: 'Tether', px: 1, bal: 12480.55, ico: '₮' },
      { s: 'PGC', n: 'Pilgrim Coin', px: 12.48, bal: 84200, ico: 'P' }
    ];
    const totalUSD = coins.reduce((s, c) => s + c.bal * c.px, 0);

    return '<div class="section-title">Crypto Wallet</div>' +
      '<div class="hero"><div class="lbl">Total Crypto Value</div>' +
      '<div class="bal">' + money(totalUSD, 'USD') + '<small>USD</small></div>' +
      '<div class="acct">Custody: Global Pilgrim Digital Assets · MPC secured</div>' +
      '<div class="hero-actions">' +
      '<button class="btn btn-gold btn-sm" id="cw-send">↗ Send</button>' +
      '<button class="btn btn-ghost btn-sm" id="cw-receive">↙ Receive</button>' +
      '<button class="btn btn-ghost btn-sm" id="cw-swap">⇄ Convert</button>' +
      '<button class="btn btn-ghost btn-sm" id="cw-cash">₦ Cash Out to Bank</button>' +
      '</div></div>' +

      '<div class="grid g4 mt">' + coins.map(c =>
        '<div class="card"><div class="row between"><div class="row"><div class="mc-ico" style="width:36px;height:36px;font-size:16px;margin:0">' + c.ico + '</div>' +
        '<div style="margin-left:10px"><b>' + c.s + '</b><div class="tiny muted">' + c.n + '</div></div></div></div>' +
        '<div style="font-size:19px;font-weight:750;margin-top:12px">' + c.bal.toLocaleString() + '</div>' +
        '<div class="tiny muted">≈ ' + money(c.bal * c.px, 'USD') + '</div></div>').join('') + '</div>' +

      '<div class="grid g-2-1 mt">' +
      '<div class="card"><div class="card-h"><div><h3>Recent Crypto Activity</h3></div></div>' +
      '<div class="tbl-wrap"><table><thead><tr><th>Type</th><th>Asset</th><th>Network</th><th>Date</th><th class="t-right">Amount</th></tr></thead><tbody>' +
      '<tr><td>Receive</td><td>USDT</td><td>BEP20</td><td class="tiny muted">' + GP.fmtDay(Date.now() - 86400000) + '</td><td class="t-right amt-pos">+2,500.00</td></tr>' +
      '<tr><td>Convert</td><td>BTC → NGN</td><td>On-chain</td><td class="tiny muted">' + GP.fmtDay(Date.now() - 172800000) + '</td><td class="t-right amt-neg">−0.0210</td></tr>' +
      '<tr><td>Send</td><td>ETH</td><td>ERC20</td><td class="tiny muted">' + GP.fmtDay(Date.now() - 259200000) + '</td><td class="t-right amt-neg">−0.4500</td></tr>' +
      '</tbody></table></div></div>' +
      '<div class="card"><div class="card-h"><h3>Linked Wallets</h3></div>' +
      (wallets.length ? wallets.slice(0, 4).map(w =>
        '<div class="kv"><span class="k">' + esc(w.chain) + '<div class="tiny mono" style="color:var(--muted-2)">' + esc(w.address.slice(0, 14)) + '…</div></span>' +
        '<span class="v tiny">' + esc(w.folder) + '</span></div>').join('') : '<div class="empty">No wallets linked</div>') +
      '<button class="btn btn-ghost btn-block mt" data-nav="mining">Open Mining Vault →</button></div></div>';
  };

  /* -------------------------------------------------------------- MINING */
  V.mining = function () {
    const me = GP.me();
    const wallets = GP.state.wallets.filter(w => w.userId === me.id);
    const folders = [...new Set(wallets.map(w => w.folder))];
    const totalProfit = wallets.reduce((s, w) => s + w.profit, 0);

    return '<div class="section-title">Mining Vault</div>' +
      '<div class="alert alert-ok"><div>⛏️ Each generated wallet is provably owned by Global Pilgrim, is usable on any chain worldwide, and credits the admin balance with <b>$100.00</b> on creation. The engine runs 24/7 online and offline.</div></div>' +
      '<div class="grid g4 mt">' +
      V.stat('Wallets Generated', wallets.length, 'Lifetime') +
      V.stat('Mining Profit', money(totalProfit, 'USD'), 'Admin credit @ $100/wallet', 'green') +
      V.stat('Folders', folders.length, 'Vault organisation') +
      V.stat('Engine', GP.state.settings.miningEnabled ? 'RUNNING' : 'IDLE', '24/7 worker', GP.state.settings.miningEnabled ? 'green' : 'amber') +
      '</div>' +

      '<div class="grid g-2-1 mt">' +
      '<div class="card"><div class="card-h"><div><h3>Wallet Vault</h3><div class="sub">Generate, organise and export</div></div>' +
      '<div class="row" style="gap:8px"><button class="btn btn-ghost btn-sm" id="mn-folder">+ Folder</button>' +
      '<button class="btn btn-gold btn-sm" id="mn-gen">⛏ Generate Wallet</button></div></div>' +
      '<div class="tbl-wrap"><table><thead><tr><th>Chain</th><th>Address</th><th>Folder</th><th>Created</th><th class="t-right">Profit</th></tr></thead><tbody>' +
      (wallets.length ? wallets.map(w =>
        '<tr><td><b>' + esc(w.chain) + '</b></td>' +
        '<td class="mono tiny" style="max-width:260px;overflow:hidden;text-overflow:ellipsis">' + esc(w.address) + '</td>' +
        '<td><span class="chip chip-info">' + esc(w.folder) + '</span></td>' +
        '<td class="tiny muted">' + GP.fmtDay(w.createdAt) + '</td>' +
        '<td class="t-right amt-pos">+' + money(w.profit, 'USD') + '</td></tr>').join('')
        : '<tr><td colspan="5"><div class="empty"><div class="ic">⛏️</div>No wallets yet — generate your first</div></td></tr>') +
      '</tbody></table></div></div>' +

      '<div class="card"><div class="card-h"><h3>Engine Status</h3></div>' +
      '<div class="kv"><span class="k">Worker</span><span class="v">' + (GP.state.settings.miningEnabled ? 'Active' : 'Standby') + '</span></div>' +
      '<div class="kv"><span class="k">Hashrate</span><span class="v mono" id="mn-hash">0 H/s</span></div>' +
      '<div class="kv"><span class="k">Uptime</span><span class="v mono" id="mn-up">00:00:00</span></div>' +
      '<div class="kv"><span class="k">Network</span><span class="v">Multi-chain</span></div>' +
      '<div class="bar mt"><i id="mn-bar" style="width:0%"></i></div>' +
      '<label class="row between mt" style="font-size:12px"><span>Run engine 24/7</span>' +
      '<span class="switch"><input type="checkbox" id="mn-toggle" ' + (GP.state.settings.miningEnabled ? 'checked' : '') + '><span class="slider"></span></span></label>' +
      '<div class="alert alert-warn mt">A browser tab cannot mine while closed. For true 24/7 operation keep this tab open or run the engine on an always-on device / scheduled worker.</div></div></div>' +

      '<div class="card mt"><div class="card-h"><h3>Proof of Ownership</h3></div>' +
      '<p class="sm muted" style="line-height:1.7">Every address is derived inside your browser from a Global Pilgrim deterministic seed and stamped with a signed ownership record. The address remains fully usable in MetaMask, Trust Wallet, Ledger, Binance or any exchange — for any currency or crypto — while the provenance record stays with Global Pilgrim.</p>' +
      '<button class="btn btn-ghost btn-sm mt" id="mn-proof">⬇ Export Ownership Certificate (JSON)</button></div>';
  };

  /* ---------------------------------------------------- SECURITY TERMINAL */
  V.security = function () {
    const d = GP.deviceInfo || {};
    return '<div class="section-title">Security Terminal</div>' +
      '<div class="grid g-2-1">' +
      '<div class="card"><div class="card-h"><div><h3>HD Live Camera</h3><div class="sub">Encrypted local stream · never uploaded</div></div>' +
      '<span class="chip chip-err"><span class="rec-dot"></span> LIVE</span></div>' +
      '<div class="cam-wrap"><video id="cam" autoplay playsinline muted></video>' +
      '<div class="cam-overlay"></div>' +
      '<div class="cam-badge"><span class="rec-dot"></span> REC</div>' +
      '<div class="cam-meta" id="cam-meta">Initialising…</div></div>' +
      '<div class="row wrap mt" style="gap:8px">' +
      '<button class="btn btn-gold btn-sm" id="cam-start">▶ Start Feed</button>' +
      '<button class="btn btn-ghost btn-sm" id="cam-shot">📸 Snapshot</button>' +
      '<button class="btn btn-ghost btn-sm" id="cam-zoom">🔍 Zoom</button>' +
      '<button class="btn btn-ghost btn-sm" id="cam-voice">🔊 Read Aloud</button>' +
      '<button class="btn btn-danger btn-sm" id="cam-stop">■ Stop</button></div>' +
      '<div id="cam-gallery" class="row wrap mt" style="gap:8px"></div></div>' +

      '<div class="card"><div class="card-h"><h3>Device &amp; Network</h3></div>' +
      '<div class="kv"><span class="k">Device</span><span class="v">' + esc(d.type || '—') + '</span></div>' +
      '<div class="kv"><span class="k">OS</span><span class="v">' + esc(d.os || '—') + '</span></div>' +
      '<div class="kv"><span class="k">Browser</span><span class="v">' + esc(d.browser || '—') + '</span></div>' +
      '<div class="kv"><span class="k">Screen</span><span class="v mono">' + esc(d.screen || '—') + '</span></div>' +
      '<div class="kv"><span class="k">CPU cores</span><span class="v">' + esc(d.cores || '—') + '</span></div>' +
      '<div class="kv"><span class="k">Memory</span><span class="v">' + esc(d.memory || '—') + '</span></div>' +
      '<div class="kv"><span class="k">Network</span><span class="v">' + esc(d.network || '—') + '</span></div>' +
      '<div class="kv"><span class="k">IP address</span><span class="v mono">' + esc(GP.ip) + '</span></div>' +
      '<div class="kv"><span class="k">Timezone</span><span class="v">' + esc(d.tz || '—') + '</span></div>' +
      '<div class="kv"><span class="k">Serial / PIN</span><span class="v mono">' + esc(GP.serial || 'GP-SN-PENDING') + '</span></div>' +
      '</div></div>' +

      '<div class="grid g2 mt">' +
      '<div class="card"><div class="card-h"><div><h3>Live Geolocation</h3><div class="sub" id="geo-sub">Locating…</div></div>' +
      '<button class="btn btn-ghost btn-sm" id="geo-btn">Refresh</button></div>' +
      '<div id="map"></div>' +
      '<div class="kv mt"><span class="k">Approx. location</span><span class="v" id="geo-street">—</span></div>' +
      '<div class="kv"><span class="k">City / State</span><span class="v" id="geo-city">—</span></div>' +
      '<div class="kv"><span class="k">Country</span><span class="v" id="geo-country">—</span></div>' +
      '<div class="kv"><span class="k">Coordinates</span><span class="v mono" id="geo-coord">—</span></div>' +
      '<div class="kv"><span class="k">ISP / Org</span><span class="v" id="geo-isp">—</span></div><div class="kv"><span class="k">Registered office</span><span class="v">' + esc(GP.OWNER.address) + '</span></div></div>' +

      '<div class="card"><div class="card-h"><div><h3>Network Presence</h3><div class="sub">Who is on the network right now</div></div>' +
      '<span class="chip chip-ok" id="net-count">0 online</span></div>' +
      '<div id="net-list" style="max-height:230px;overflow:auto"></div>' +
      '<div class="alert alert-info mt">Nearby network cameras and access points are signalled through the same mesh. Only devices that consent appear here.</div></div></div>' +

      '<div class="card mt"><div class="card-h"><div><h3>Command Terminal</h3><div class="sub">Type <span class="mono gold">help</span> for commands</div></div>' +
      '<span class="chip chip-info">xterm-style</span></div>' +
      '<div class="term" id="term"><div class="ln"><span class="p">GP-SENTINEL</span> secure shell ready. Authorised operator: ' + esc(GP.OWNER.name) + '</div></div>' +
      '<div class="row mt-s"><span class="mono green">gp@sentinel:~$</span><input id="term-in" autocomplete="off" placeholder="type a command…"></div></div>' +

      '<div class="card mt"><div class="card-h"><div><h3>Live Search</h3><div class="sub">Search the network before terminal login</div></div></div>' +
      '<div class="row"><input class="input" id="sec-search" placeholder="Search customers, accounts, IPs, devices, transactions…"><button class="btn btn-gold" id="sec-search-go">Search</button></div>' +
      '<div id="sec-results" class="mt"></div></div>';
  };

  /* --------------------------------------------------------------- MEDIA */
  V.media = function () {
    const items = [
      { id: 'tv', ico: '📺', name: 'Global TV', desc: 'Live HLS channels · 40+ international' },
      { id: 'radio', ico: '📻', name: 'Global Radio', desc: 'Streaming audio · news, music, talk' },
      { id: 'movie', ico: '🎬', name: 'Movie Box', desc: 'TMDB catalogue · trailers & metadata' },
      { id: 'call', ico: '📞', name: 'Secure Calls', desc: 'WebRTC / Agora video conferencing' },
      { id: 'search', ico: '🔎', name: 'Global Search', desc: 'Google Programmable Search' },
      { id: 'ads', ico: '📢', name: 'Ad Manager', desc: 'AdSense placements & monetisation' }
    ];
    return '<div class="section-title">Media &amp; Search Windows</div>' +
      '<div class="alert alert-info"><div>Every window is draggable, resizable, minimisable and maximisable. Open as many as you need — they float above the workspace.</div></div>' +
      '<div class="module-grid mt">' + items.map(i =>
        '<div class="module-card" data-win="' + i.id + '"><div class="mc-ico">' + i.ico + '</div>' +
        '<h3>' + i.name + '</h3><p>' + i.desc + '</p><div class="mc-foot">Open window →</div></div>').join('') + '</div>' +
      '<div class="card mt"><div class="card-h"><h3>Open Windows</h3><button class="btn btn-ghost btn-sm" id="win-close-all">Close all</button></div>' +
      '<div id="win-list"><div class="empty"><div class="ic">🪟</div>No windows open</div></div></div>';
  };

  /* ----------------------------------------------------------- INTEGRATIONS */
  const API_REGISTRY = [
    ['Binance', 'Exchange', 'Spot, futures, wallet', 'connected'],
    ['Bybit', 'Exchange', 'Derivatives, copy trading', 'connected'],
    ['OKX', 'Exchange', 'Spot, swap, earn', 'connected'],
    ['Gate.io', 'Exchange', 'Spot, margin', 'standby'],
    ['KuCoin', 'Exchange', 'Spot, futures', 'standby'],
    ['Kraken', 'Exchange', 'Spot, staking', 'connected'],
    ['Coinbase', 'Exchange', 'Spot, custody', 'connected'],
    ['Bitget', 'Exchange', 'Copy trading, futures', 'standby'],
    ['MEXC', 'Exchange', 'Spot, futures', 'standby'],
    ['HTX (Huobi)', 'Exchange', 'Spot, derivatives', 'standby'],
    ['Bitfinex', 'Exchange', 'Spot, lending', 'standby'],
    ['Crypto.com', 'Exchange', 'Spot, app wallet', 'standby'],
    ['MetaTrader 4', 'Trading Terminal', 'FX, CFD bridge', 'connected'],
    ['MetaTrader 5', 'Trading Terminal', 'FX, CFD, stocks', 'connected'],
    ['Global Pilgrim Max', 'Trading Terminal', 'Proprietary terminal', 'connected'],
    ['HFM', 'Broker', 'FX & commodities', 'connected'],
    ['PU Prime', 'Broker', 'FX, indices', 'connected'],
    ['OANDA', 'Broker', 'FX pricing & execution', 'standby'],
    ['Alpha Vantage', 'Market Data', 'Equities, FX, crypto', 'connected'],
    ['Finnhub', 'Market Data', 'Realtime quotes, news', 'connected'],
    ['Financial Modeling Prep', 'Market Data', 'Fundamentals', 'standby'],
    ['Blockchain.com', 'Blockchain', 'BTC explorer & wallet', 'connected'],
    ['Blockstream', 'Blockchain', 'Esplora API', 'standby'],
    ['Alchemy', 'Node Infra', 'Ethereum, Polygon', 'connected'],
    ['Infura', 'Node Infra', 'Ethereum, IPFS', 'connected'],
    ['QuickNode', 'Node Infra', 'Multi-chain RPC', 'standby'],
    ['Moralis', 'Web3 Data', 'NFT & token data', 'standby'],
    ['WalletConnect', 'Wallet', 'dApp pairing', 'connected'],
    ['Pilgrim Coin (PGC)', 'Native', 'Global Pilgrim token', 'connected'],
    ['MINPO PGC Blockchain', 'Native', 'PGC settlement chain', 'connected'],
    ['GP Wallet API', 'Native', 'Custody & transfers', 'connected'],
    ['GP Robot API', 'Native', 'Human-sense engine', 'connected'],
    ['GP Exchange API', 'Native', 'Order book & matching', 'connected'],
    ['GP Market Data API', 'Native', 'Realtime ticks', 'connected'],
    ['GP Trade Execution API', 'Native', 'FIX 4.4 gateway', 'connected'],
    ['Global Pilgrim Engine', 'Payments', 'Primary payment gateway', 'connected'],
    ['NOWPayments', 'Payments', 'Crypto backup gateway', 'standby'],
    ['BTCPay Server', 'Payments', 'Self-hosted BTC', 'standby'],
    ['Termii', 'Messaging', 'SMS alerts (DND)', 'standby'],
    ['EmailJS', 'Messaging', 'Transactional email', 'standby']
  ];

  V.apis = function () {
    if (!GP.state.apis) {
      GP.state.apis = API_REGISTRY.map(r => ({ name: r[0], cat: r[1], desc: r[2], status: r[3], key: '' }));
      GP.save();
    }
    const list = GP.state.apis;
    const cats = [...new Set(list.map(a => a.cat))];
    return '<div class="section-title">API Integration Manager</div>' +
      '<div class="grid g4">' +
      V.stat('Registered', list.length, 'Providers') +
      V.stat('Connected', list.filter(a => a.status === 'connected').length, 'Live', 'green') +
      V.stat('Standby', list.filter(a => a.status === 'standby').length, 'Ready to enable') +
      V.stat('Categories', cats.length, 'Exchanges, brokers, infra') +
      '</div>' +
      '<div class="card mt"><div class="card-h"><div><h3>Registry</h3><div class="sub">Add any provider — the room is unlimited</div></div>' +
      '<button class="btn btn-gold btn-sm" id="api-add">+ Add Provider</button></div>' +
      '<div class="tbl-wrap"><table><thead><tr><th>Provider</th><th>Category</th><th>Capability</th><th>Status</th><th class="t-right">Action</th></tr></thead><tbody>' +
      list.map((a, i) =>
        '<tr><td><b>' + esc(a.name) + '</b></td><td class="tiny muted">' + esc(a.cat) + '</td>' +
        '<td class="tiny muted">' + esc(a.desc) + '</td>' +
        '<td>' + (a.status === 'connected' ? '<span class="chip chip-ok">connected</span>' : '<span class="chip chip-warn">standby</span>') + '</td>' +
        '<td class="t-right"><button class="btn btn-ghost btn-sm" data-api-toggle="' + i + '">' + (a.status === 'connected' ? 'Disable' : 'Connect') + '</button></td></tr>').join('') +
      '</tbody></table></div></div>' +
      '<div class="card mt"><div class="card-h"><h3>Global Pilgrim Engine — Primary Gateway</h3><span class="chip chip-gold">#1</span></div>' +
      '<div class="kv"><span class="k">Base URL</span><span class="v mono tiny">' + GP.BRAND.engineUrl + '</span></div>' +
      '<div class="kv"><span class="k">Public key</span><span class="v mono tiny">' + GP.BRAND.enginePublicKey + '</span></div>' +
      '<div class="kv"><span class="k">Mode</span><span class="v">Public · client-side polling</span></div>' +
      '<div class="kv"><span class="k">Webhooks</span><span class="v">Not required</span></div>' +
      '<div class="alert alert-ok mt">The Engine is the number-one gateway for every Global Pilgrim payment. NOWPayments and BTCPay Server remain as automatic backups.</div></div>';
  };

  /* ------------------------------------------------------------- SETTINGS */
  V.settings = function () {
    const s = GP.state.settings;
    return '<div class="section-title">Settings &amp; Credentials</div>' +
      '<div class="grid g2">' +
      '<div class="card"><div class="card-h"><div><h3>Owner Profile</h3><div class="sub">Founder &amp; Group Chief Executive</div></div></div>' +
      '<div class="row" style="gap:14px"><img src="' + GP.OWNER.photo + '" class="avatar" style="width:64px;height:64px" alt="owner">' +
      '<div><b>' + esc(GP.OWNER.name) + '</b><div class="tiny muted">' + esc(GP.OWNER.email) + '</div>' +
      '<div class="tiny muted">' + esc(GP.OWNER.phoneIntl) + '</div></div></div>' +
      '<div class="kv mt"><span class="k">TIN</span><span class="v mono">' + GP.OWNER.tin + '</span></div>' +
      '<div class="kv"><span class="k">BVN</span><span class="v mono">' + GP.OWNER.bvn + '</span></div>' +
      '<div class="kv"><span class="k">NIN</span><span class="v mono">' + GP.OWNER.nin + '</span></div>' +
      '<div class="kv"><span class="k">Address</span><span class="v tiny">' + esc(GP.OWNER.address) + '</span></div>' +
      '<div class="kv"><span class="k">2FA secret</span><span class="v mono tiny">' + GP.TOTP_SECRET + '</span></div>' +
      '<button class="btn btn-ghost btn-block mt" id="st-2fa">Show QR / Backup key</button></div>' +

      '<div class="card"><div class="card-h"><div><h3>Alert Channels</h3><div class="sub">SMS via Termii · Email via EmailJS</div></div></div>' +
      '<div class="field"><label>Termii API key</label><input class="input" id="st-termii" placeholder="TL…" value="' + esc(s.termiiKey || '') + '"></div>' +
      '<div class="field"><label>EmailJS service ID</label><input class="input" id="st-ejs" placeholder="service_xxx" value="' + esc(s.emailjsService || '') + '"></div>' +
      '<div class="field"><label>EmailJS template ID</label><input class="input" id="st-ejt" placeholder="template_xxx" value="' + esc(s.emailjsTemplate || '') + '"></div>' +
      '<div class="field"><label>EmailJS public key</label><input class="input" id="st-ejk" placeholder="public_xxx" value="' + esc(s.emailjsKey || '') + '"></div>' +
      '<button class="btn btn-gold btn-block mt" id="st-save">Save Credentials</button>' +
      '<p class="tiny muted mt">Keys are stored in this browser only. In production, route them through a server-side proxy — never ship secrets to a CDN.</p></div></div>' +

      '<div class="grid g2 mt">' +
      '<div class="card"><div class="card-h"><h3>Payment Gateways</h3></div>' +
      '<div class="kv"><span class="k">Global Pilgrim Engine</span><span class="v"><span class="chip chip-gold">PRIMARY</span></span></div>' +
      '<div class="kv"><span class="k">Nova Bank Card</span><span class="v mono tiny">5078 8600 0000 7476</span></div>' +
      '<div class="kv"><span class="k">NOWPayments</span><span class="v"><span class="chip chip-ok">BACKUP</span></span></div>' +
      '<div class="kv"><span class="k">BTCPay Server</span><span class="v"><span class="chip chip-ok">BACKUP</span></span></div>' +
      '<div class="kv"><span class="k">Monnify</span><span class="v"><span class="chip chip-err">REMOVED</span></span></div></div>' +

      '<div class="card"><div class="card-h"><h3>Danger Zone</h3></div>' +
      '<p class="sm muted" style="line-height:1.7">Reset the entire local dataset and re-seed the demo ledger. This cannot be undone.</p>' +
      '<button class="btn btn-danger btn-block mt" id="st-reset">Reset All Data</button></div></div>';
  };

  /* ------------------------------------------------------------ REGISTER */
  V.register = function () {
    document.getElementById('auth-screen').style.display = 'flex';
    document.getElementById('app').classList.remove('active');
    const host = document.getElementById('auth-screen');
    host.innerHTML =
      '<div class="auth-card" style="width:min(720px,100%)">' +
      '<div class="brand-mark"><div class="gp-logo">GP</div><div><div class="brand-name">GLOBAL PILGRIM</div><div class="brand-sub">Open a Bank Account</div></div></div>' +
      '<div class="auth-title">Create your account</div>' +
      '<div class="auth-desc">Takes about 4 minutes. Have your ID document and a selfie ready.</div>' +

      '<div class="section-title">1 · Personal &amp; Contact</div>' +
      '<div class="grid g2">' +
      '<div class="field" style="margin-top:0"><label>First name</label><input class="input" id="r-first" placeholder="Jane"></div>' +
      '<div class="field" style="margin-top:0"><label>Last name</label><input class="input" id="r-last" placeholder="Doe"></div>' +
      '<div class="field" style="margin-top:0"><label>Email</label><input class="input" id="r-email" type="email" placeholder="jane@email.com"></div>' +
      '<div class="field" style="margin-top:0"><label>Phone</label><input class="input" id="r-phone" placeholder="08012345678"></div>' +
      '<div class="field" style="margin-top:0"><label>Date of birth</label><input class="input" id="r-dob" type="date"></div>' +
      '<div class="field" style="margin-top:0"><label>Country</label><input class="input" id="r-country" value="Nigeria"></div>' +
      '<div class="field" style="margin-top:0"><label>Password</label><input class="input" id="r-pass" type="password" placeholder="Min 8 characters"></div>' +
      '<div class="field" style="margin-top:0"><label>Transaction PIN (4 digits)</label><input class="input" id="r-pin" maxlength="4" inputmode="numeric" placeholder="••••"></div>' +
      '</div>' +

      '<div class="section-title">2 · Identity Verification (KYC)</div>' +
      '<div class="grid g2">' +
      '<div class="field" style="margin-top:0"><label>Document type</label><select class="input" id="r-doctype"><option>National ID (NIN)</option><option>International Passport</option><option>Driver Licence</option><option>Voter Card</option></select></div>' +
      '<div class="field" style="margin-top:0"><label>Document / serial number</label><input class="input" id="r-serial" placeholder="A01234567"></div>' +
      '</div>' +
      '<div class="grid g2 mt-s">' +
      '<div><div class="drop" onclick="document.getElementById(\'r-idfile\').click()"><div class="ic">🪪</div><div class="t">Upload ID document</div><div class="s">JPG, PNG or PDF · max 5 MB</div></div>' +
      '<input type="file" id="r-idfile" accept="image/*,.pdf" class="hidden"><img class="preview" id="r-idprev"></div>' +
      '<div><div class="drop" onclick="document.getElementById(\'r-selfie\').click()"><div class="ic">🤳</div><div class="t">Upload passport selfie</div><div class="s">Clear face, good lighting · max 5 MB</div></div>' +
      '<input type="file" id="r-selfie" accept="image/*" class="hidden"><img class="preview" id="r-selfprev"></div>' +
      '</div>' +

      '<div class="section-title">3 · Link a Wallet (optional)</div>' +
      '<div class="grid g2">' +
      '<div class="field" style="margin-top:0"><label>Wallet provider</label><select class="input" id="r-wallet"><option>None</option><option>MetaMask</option><option>Trust Wallet</option><option>Binance</option><option>Coinbase Wallet</option><option>MiniPay</option><option>Gate.io</option><option>WalletConnect</option></select></div>' +
      '<div class="field" style="margin-top:0"><label>Wallet address</label><input class="input mono" id="r-address" placeholder="0x…"></div>' +
      '</div>' +

      '<label class="row mt" style="align-items:flex-start;gap:9px;font-size:12px;color:var(--muted)">' +
      '<input type="checkbox" id="r-consent" style="margin-top:3px">' +
      '<span>I confirm the information is accurate, I consent to identity verification under NDPR, and I accept the Global Pilgrim Bank terms and AML policy.</span></label>' +

      '<button class="btn btn-gold btn-block mt" id="r-submit">Create Account</button>' +
      '<div class="row between mt" style="font-size:11.5px"><a href="#" id="r-back">← Back to sign in</a><span class="muted">Secured by Global Pilgrim Sentinel</span></div>' +
      '</div>';

    const prev = (inputId, prevId) => {
      const inp = document.getElementById(inputId);
      inp.onchange = () => {
        const f = inp.files[0];
        if (!f) return;
        if (f.size > 5 * 1024 * 1024) { GP.toast('File exceeds 5 MB limit', 'err'); inp.value = ''; return; }
        const img = document.getElementById(prevId);
        if (f.type.startsWith('image/')) {
          img.src = URL.createObjectURL(f);
          img.classList.add('show');
        } else {
          img.classList.remove('show');
          GP.toast('Document attached: ' + f.name, 'ok');
        }
      };
    };
    prev('r-idfile', 'r-idprev');
    prev('r-selfie', 'r-selfprev');

    document.getElementById('r-back').onclick = e => { e.preventDefault(); global.Auth.renderCustomer(); };

    document.getElementById('r-submit').onclick = () => {
      const g = id => document.getElementById(id).value.trim();
      const first = g('r-first'), last = g('r-last'), email = g('r-email'), phone = g('r-phone');
      const pass = document.getElementById('r-pass').value, pin = g('r-pin');
      if (!first || !last || !email || !phone) return GP.toast('Complete all personal fields', 'warn');
      if (pass.length < 8) return GP.toast('Password must be at least 8 characters', 'warn');
      if (!/^\d{4}$/.test(pin)) return GP.toast('PIN must be 4 digits', 'warn');
      if (!document.getElementById('r-consent').checked) return GP.toast('You must accept the terms', 'warn');
      if (GP.state.users.some(u => u.email.toLowerCase() === email.toLowerCase())) return GP.toast('Email already registered', 'err');

      const u = {
        id: 'CUS-' + String(GP.state.users.length + 1).padStart(4, '0'),
        name: first + ' ' + last, email, phone, password: pass, pin,
        role: 'customer', kyc: 'pending', kycLevel: 1, createdAt: Date.now(),
        dob: g('r-dob'), country: g('r-country') || 'Nigeria',
        docType: g('r-doctype'), docSerial: g('r-serial'),
        walletProvider: g('r-wallet'), walletAddress: g('r-address'),
        photo: null, wallets: []
      };
      GP.state.users.push(u);
      const a = GP.newAccount({ userId: u.id, currency: 'NGN', type: 'Current', balance: 0 });
      GP.state.approvals.unshift({
        id: GP.uid('APR'), ts: Date.now(), kind: 'KYC Verification', status: 'pending',
        userId: u.id, userName: u.name, amount: 0, currency: 'NGN',
        channel: 'Document Review', ref: GP.ref('APR'),
        note: 'New registration — ' + (u.docType || 'ID') + ' ' + (u.docSerial || '') + ' · account ' + a.number
      });
      GP.save();
      GP.audit('New customer registered — ' + u.name + ' · ' + a.number);
      GP.toast('Account created! Your number is ' + a.number, 'ok');
      global.Auth.renderCustomer();
      setTimeout(() => {
        document.getElementById('c-id').value = email;
      }, 200);
    };
  };

  global.Views = V;
})(window);
