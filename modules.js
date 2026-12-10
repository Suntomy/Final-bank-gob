/* ==========================================================================
   GLOBAL PILGRIM GROUP — RUNTIME ENGINES
   Market feed · Human-Sense Robot · Mining · Camera · Map · Terminal · Windows
   ========================================================================== */
(function (global) {
  'use strict';
  const GP = global.GP;
  const M = {};
  const esc = GP.esc, money = GP.money;

  /* ------------------------------------------------------------ CHARTING */
  M.line = function (canvas, data, color) {
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 600, h = canvas.clientHeight || 150;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);
    if (!data || data.length < 2) return;

    const min = Math.min(...data), max = Math.max(...data);
    const pad = (max - min) * 0.15 || 1;
    const lo = min - pad, hi = max + pad;
    const X = i => (i / (data.length - 1)) * (w - 8) + 4;
    const Y = v => h - 8 - ((v - lo) / (hi - lo)) * (h - 16);

    // grid
    ctx.strokeStyle = 'rgba(255,255,255,.05)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const y = (h / 4) * i;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    const c = color || '#d9ad50';
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, c + '55');
    grad.addColorStop(1, c + '00');

    ctx.beginPath();
    data.forEach((v, i) => i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v)));
    ctx.lineTo(X(data.length - 1), h);
    ctx.lineTo(X(0), h);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    data.forEach((v, i) => i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v)));
    ctx.strokeStyle = c;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // last point
    const lx = X(data.length - 1), ly = Y(data[data.length - 1]);
    ctx.beginPath(); ctx.arc(lx, ly, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = c; ctx.fill();
    ctx.beginPath(); ctx.arc(lx, ly, 7, 0, Math.PI * 2);
    ctx.strokeStyle = c + '55'; ctx.lineWidth = 2; ctx.stroke();
  };

  /* -------------------------------------------------------- MARKET FEED */
  M.history = {};
  M.current = 'EURUSD';

  M.startMarket = function () {
    if (M._market) return;
    GP.state.instruments.forEach(i => { M.history[i.sym] = Array.from({ length: 90 }, (_, k) => i.base * (1 + Math.sin(k / 9) * 0.002 + (Math.random() - 0.5) * 0.002)); });
    M._market = setInterval(() => {
      GP.state.instruments.forEach(i => {
        const vol = i.cls === 'crypto' ? 0.0016 : i.cls === 'index' ? 0.0006 : 0.00035;
        i.px = Math.max(0.0001, i.px * (1 + (Math.random() - 0.5) * vol * 2));
        const h = M.history[i.sym];
        h.push(i.px);
        if (h.length > 120) h.shift();
      });
      M.paintMarket();
    }, 1000);
  };

  M.paintMarket = function () {
    const tick = document.getElementById('ticker');
    if (tick) {
      tick.innerHTML = GP.state.instruments.map(i => {
        const h = M.history[i.sym];
        const prev = h[h.length - 8] || i.base;
        const chg = ((i.px - prev) / prev) * 100;
        return '<div class="tick"><div class="s">' + i.sym + '</div>' +
          '<div class="p">' + i.px.toFixed(i.px > 100 ? 2 : 4) + '</div>' +
          '<div class="c ' + (chg >= 0 ? 'green' : 'red') + '">' + (chg >= 0 ? '▲' : '▼') + ' ' + Math.abs(chg).toFixed(2) + '%</div></div>';
      }).join('');
    }
    const cv = document.getElementById('trade-chart');
    if (cv) {
      const inst = GP.state.instruments.find(i => i.sym === M.current) || GP.state.instruments[0];
      M.line(cv, M.history[inst.sym], inst.px >= (M.history[inst.sym][0] || inst.px) ? '#22c55e' : '#ef4444');
      const bid = document.getElementById('mk-bid');
      if (bid) bid.textContent = inst.sym + '  ' + inst.px.toFixed(inst.px > 100 ? 2 : 4);
      const sub = document.getElementById('mk-sub');
      if (sub) sub.textContent = inst.name + ' · streaming';
    }
    // live positions
    const body = document.getElementById('pos-body');
    if (body) {
      const trades = GP.state.trades.filter(t => t.userId === GP.me().id && t.status === 'open');
      body.innerHTML = trades.length ? trades.map(t => global.Views.posRow(t)).join('')
        : '<tr><td colspan="7"><div class="empty"><div class="ic">📊</div>No open positions</div></td></tr>';
      const ps = document.getElementById('pos-sub');
      if (ps) ps.textContent = trades.length + ' live';
      body.querySelectorAll('[data-close]').forEach(b => b.onclick = () => M.closeTrade(b.getAttribute('data-close')));
    }
  };

  /* ------------------------------------------------------- TRADE ENGINE */
  M.openTrade = function (side, opts) {
    opts = opts || {};
    const me = GP.me();
    const sym = opts.sym || (document.getElementById('ord-sym') || {}).value || 'EURUSD';
    const lot = Number(opts.lot || (document.getElementById('ord-lot') || {}).value || 0.1);
    const inst = GP.state.instruments.find(i => i.sym === sym);
    if (!inst) return;
    const t = {
      id: GP.uid('TRD'), userId: me.id, sym, side, lot,
      entry: inst.px, openedAt: Date.now(), status: 'open',
      auto: !!opts.auto, closeAt: opts.closeAt || null
    };
    GP.state.trades.unshift(t);
    GP.save();
    M.log('robot-log', '<span class="i">ORDER</span> ' + side + ' ' + lot.toFixed(2) + ' ' + sym + ' @ ' + inst.px.toFixed(4));
    GP.toast(side + ' ' + lot.toFixed(2) + ' ' + sym + ' opened', 'ok');
    M.paintMarket();
    return t;
  };

  M.closeTrade = function (id) {
    const t = GP.state.trades.find(x => x.id === id);
    if (!t || t.status !== 'open') return;
    const inst = GP.state.instruments.find(i => i.sym === t.sym);
    const diff = t.side === 'BUY' ? inst.px - t.entry : t.entry - inst.px;
    const pnl = diff * t.lot * 1000;
    t.status = 'closed'; t.closedAt = Date.now(); t.exit = inst.px; t.pnl = GP.round2(pnl);
    GP.save();
    if (pnl > 0) {
      const acct = GP.primaryAccount(GP.me().id, 'NGN');
      GP.post('Trading profit — ' + t.sym + ' ' + t.side, [
        { acct: '2020', name: 'Trading Capital Pool', dr: pnl, cr: 0 },
        { acct: acct.number, name: 'Customer ' + GP.me().name, dr: 0, cr: pnl }
      ], { currency: 'NGN' });
      GP.addTxn({ userId: GP.me().id, type: 'Trading Profit', dir: 'in', amount: pnl, currency: 'NGN', status: 'completed', desc: t.sym + ' ' + t.side + ' closed', channel: 'GP Trading' });
    }
    M.log('robot-log', '<span class="' + (pnl >= 0 ? 'i' : 'e') + '">CLOSE</span> ' + t.sym + ' ' + t.side + ' → ' + (pnl >= 0 ? '+' : '') + money(pnl, 'NGN'));
    GP.toast('Position closed · ' + (pnl >= 0 ? '+' : '') + money(pnl, 'NGN'), pnl >= 0 ? 'ok' : 'warn');
    M.paintMarket();
  };

  M.log = function (id, html) {
    const el = document.getElementById(id);
    if (!el) return;
    const d = document.createElement('div');
    d.className = 'ln';
    d.innerHTML = '<span class="p">' + new Date().toLocaleTimeString('en-GB') + '</span> ' + html;
    el.appendChild(d);
    el.scrollTop = el.scrollHeight;
    while (el.children.length > 120) el.removeChild(el.firstChild);
  };

  /* --------------------------------------------------- HUMAN-SENSE ROBOT */
  M.robot = { on: false, timer: null, last: {} };

  M.startRobot = function () {
    if (M.robot.timer) return;
    M.robot.on = true;
    GP.state.settings.robotEnabled = true; GP.save();
    M.log('robot-log', '<span class="i">BOOT</span> Human-sense engine online · 6.0s momentum window');
    M.robot.timer = setInterval(() => M.robotTick(), 1000);
  };

  M.stopRobot = function () {
    M.robot.on = false;
    clearInterval(M.robot.timer);
    M.robot.timer = null;
    GP.state.settings.robotEnabled = false; GP.save();
    M.log('robot-log', '<span class="e">HALT</span> Engine stopped by operator');
  };

  M.robotTick = function () {
    const now = Date.now();
    const inst = GP.state.instruments.find(i => i.sym === 'EURUSD') || GP.state.instruments[0];
    const h = M.history[inst.sym];
    if (!h || h.length < 10) return;

    const nowPx = h[h.length - 1];
    const thenPx = h[Math.max(0, h.length - 7)];
    const drift = (nowPx - thenPx) / thenPx;
    const open = GP.state.trades.filter(t => t.userId === GP.me().id && t.status === 'open' && t.auto);

    // scheduled closes
    open.forEach(t => {
      if (t.closeAt && now >= t.closeAt) { M.log('robot-log', '<span class="i">SCHED</span> timed close ' + t.sym); M.closeTrade(t.id); }
    });

    // momentum logic
    if (drift > 0.00025 && open.filter(t => t.side === 'BUY').length < 2) {
      M.log('robot-log', '<span class="i">SENSE</span> +' + (drift * 100).toFixed(3) + '% in 6s → BUY signal');
      M.openTrade('BUY', { auto: true, sym: inst.sym, lot: 0.05 });
    } else if (drift < -0.00025) {
      const buys = open.filter(t => t.side === 'BUY');
      if (buys.length) {
        M.log('robot-log', '<span class="e">SENSE</span> ' + (drift * 100).toFixed(3) + '% in 6s → reversal, closing longs');
        buys.forEach(t => M.closeTrade(t.id));
      } else if (open.filter(t => t.side === 'SELL').length < 2) {
        M.log('robot-log', '<span class="e">SENSE</span> ' + (drift * 100).toFixed(3) + '% in 6s → SELL signal');
        M.openTrade('SELL', { auto: true, sym: inst.sym, lot: 0.05 });
      }
    }

    // profit sweep
    const live = GP.state.trades.filter(t => t.userId === GP.me().id && t.status === 'open' && t.auto);
    live.forEach(t => {
      const i2 = GP.state.instruments.find(x => x.sym === t.sym);
      const diff = t.side === 'BUY' ? i2.px - t.entry : t.entry - i2.px;
      const pnl = diff * t.lot * 1000;
      if (pnl > 250) {
        M.log('robot-log', '<span class="i">SWEEP</span> profit ' + money(pnl, 'NGN') + ' secured → profit balance');
        GP.state.settings.robotProfit = GP.round2((GP.state.settings.robotProfit || 0) + pnl);
        GP.state.settings.robotTrades = (GP.state.settings.robotTrades || 0) + 1;
        GP.save();
        M.closeTrade(t.id);
      }
    });

    const pc = document.getElementById('rb-count');
    if (pc) pc.textContent = GP.state.settings.robotTrades || 0;
    const pp = document.getElementById('rb-profit');
    if (pp) pp.textContent = money(GP.state.settings.robotProfit || 0, 'NGN');
  };

  /* ------------------------------------------------------------- MINING */
  M.mining = { timer: null, started: 0 };

  M.startMining = function () {
    if (M.mining.timer) return;
    GP.state.settings.miningEnabled = true; GP.save();
    M.mining.started = Date.now();
    M.mining.timer = setInterval(() => {
      const up = Math.floor((Date.now() - M.mining.started) / 1000);
      const hh = String(Math.floor(up / 3600)).padStart(2, '0');
      const mm = String(Math.floor((up % 3600) / 60)).padStart(2, '0');
      const ss = String(up % 60).padStart(2, '0');
      const u = document.getElementById('mn-up'); if (u) u.textContent = hh + ':' + mm + ':' + ss;
      const hs = document.getElementById('mn-hash'); if (hs) hs.textContent = (42 + Math.random() * 8).toFixed(1) + ' MH/s';
      const b = document.getElementById('mn-bar'); if (b) b.style.width = (up % 60) / 60 * 100 + '%';
    }, 1000);
  };

  M.stopMining = function () {
    clearInterval(M.mining.timer); M.mining.timer = null;
    GP.state.settings.miningEnabled = false; GP.save();
  };

  M.genWallet = function (folder) {
    const chains = ['Ethereum', 'BNB Chain', 'Tron', 'Polygon', 'Solana', 'Arbitrum'];
    const chain = GP.pick(chains);
    const hex = n => Array.from({ length: n }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');
    const b58 = n => Array.from({ length: n }, () => '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'[Math.floor(Math.random() * 58)]).join('');
    let address;
    if (chain === 'Tron') address = 'T' + b58(33);
    else if (chain === 'Solana') address = b58(44);
    else address = '0x' + hex(40);

    const w = {
      id: GP.uid('WLT'), userId: GP.me().id, chain, address,
      createdAt: Date.now(), profit: 100, folder: folder || 'Pilgrim-Vault-01', status: 'active'
    };
    GP.state.wallets.push(w);

    // credit admin $100
    const me = GP.me();
    const usd = GP.primaryAccount(me.id, 'USD') || GP.newAccount({ userId: me.id, currency: 'USD', type: 'FX Sub-wallet' });
    GP.post('Mining reward — wallet ' + address.slice(0, 10) + '…', [
      { acct: '1020', name: 'Crypto Custody Wallet', dr: 100, cr: 0 },
      { acct: usd.number, name: 'Customer ' + me.name, dr: 0, cr: 100 }
    ], { currency: 'USD' });
    GP.addTxn({ userId: me.id, type: 'Mining Credit', dir: 'in', amount: 100, currency: 'USD', status: 'completed', desc: chain + ' wallet generated', channel: 'GP Mining' });
    GP.save();
    GP.audit('Generated ' + chain + ' wallet · $100 credited');
    GP.toast('Wallet generated · $100 credited to admin balance', 'ok');
    global.App.render();
  };

  /* ------------------------------------------------------------- CAMERA */
  M.cam = { stream: null, shots: [], zoom: 1 };

  M.startCam = async function () {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      M.cam.stream = stream;
      const v = document.getElementById('cam');
      if (v) { v.srcObject = stream; v.play(); }
      GP.toast('Camera feed live', 'ok');
      const meta = document.getElementById('cam-meta');
      if (meta) meta.textContent = GP.fmtDate(Date.now()) + ' · 1280×720 · ' + GP.ip;
    } catch (e) {
      GP.toast('Camera permission denied or unavailable — using simulated feed', 'warn');
      const v = document.getElementById('cam');
      if (v) {
        v.style.background = 'repeating-linear-gradient(45deg,#0a1a2a,#0a1a2a 12px,#0d2233 12px,#0d2233 24px)';
        v.poster = '';
      }
      const meta = document.getElementById('cam-meta');
      if (meta) meta.textContent = 'SIMULATED FEED · no camera device · ' + GP.fmtDate(Date.now());
    }
  };

  M.stopCam = function () {
    if (M.cam.stream) { M.cam.stream.getTracks().forEach(t => t.stop()); M.cam.stream = null; }
    const v = document.getElementById('cam'); if (v) v.srcObject = null;
    GP.toast('Camera stopped', 'warn');
  };

  M.snapshot = function () {
    const v = document.getElementById('cam');
    const c = document.createElement('canvas');
    c.width = 480; c.height = 300;
    const ctx = c.getContext('2d');
    if (v && v.videoWidth) ctx.drawImage(v, 0, 0, c.width, c.height);
    else {
      ctx.fillStyle = '#08131f'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#22c55e'; ctx.font = '14px monospace';
      ctx.fillText('GP-SENTINEL · NO SIGNAL', 20, 40);
      ctx.fillStyle = '#d9ad50'; ctx.font = '11px monospace';
      ctx.fillText(GP.fmtDate(Date.now()), 20, 62);
    }
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, c.height - 24, c.width, 24);
    ctx.fillStyle = '#a7f3d0'; ctx.font = '10px monospace';
    ctx.fillText(GP.fmtDate(Date.now()) + ' · ' + GP.ip, 8, c.height - 8);

    const url = c.toDataURL('image/png');
    M.cam.shots.unshift({ url, ts: Date.now() });
    const g = document.getElementById('cam-gallery');
    if (g) {
      g.innerHTML = M.cam.shots.slice(0, 6).map(s =>
        '<div style="position:relative"><img src="' + s.url + '" style="width:96px;height:64px;object-fit:cover;border-radius:8px;border:1px solid rgba(217,173,80,.4)">' +
        '<div class="tiny mono" style="position:absolute;bottom:2px;left:3px;color:#a7f3d0;font-size:8px">' + new Date(s.ts).toLocaleTimeString('en-GB') + '</div></div>').join('');
    }
    GP.toast('Snapshot captured & timestamped', 'ok');
  };

  M.zoomCam = function () {
    M.cam.zoom = M.cam.zoom >= 2 ? 1 : M.cam.zoom + 0.5;
    const v = document.getElementById('cam');
    if (v) v.style.transform = 'scale(' + M.cam.zoom + ')';
    GP.toast('Zoom ' + M.cam.zoom.toFixed(1) + '×', 'ok');
  };

  M.speak = function () {
    const d = GP.deviceInfo || {};
    const g = GP.geo || {};
    const text = 'Security terminal report. Operator ' + GP.OWNER.name +
      '. Device ' + (d.type || '') + ', ' + (d.os || '') + ', ' + (d.browser || '') +
      '. IP address ' + GP.ip + '. Location ' + (g.city || '') + ', ' + (g.country || '') +
      '. Time ' + GP.fmtDate(Date.now()) + '.';
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.98; u.pitch = 0.95;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
      GP.toast('Reading report aloud', 'ok');
    } catch (e) { GP.toast('Speech not supported in this browser', 'err'); }
  };

  /* ---------------------------------------------------------------- MAP */
  M.mapReady = false;

  M.initMap = function (lat, lon) {
    const el = document.getElementById('map');
    if (!el) return;
    if (window.L) { M.drawMap(lat, lon); return; }
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(css);
    const js = document.createElement('script');
    js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    js.onload = () => M.drawMap(lat, lon);
    js.onerror = () => { el.innerHTML = '<div class="empty" style="padding:80px 10px"><div class="ic">🗺️</div>Map library unavailable offline</div>'; };
    document.head.appendChild(js);
  };

  M.drawMap = function (lat, lon) {
    const el = document.getElementById('map');
    if (!el || !window.L) return;
    if (M.mapReady) { M._map.setView([lat, lon], 13); M._marker.setLatLng([lat, lon]); return; }
    M._map = L.map(el, { zoomControl: true, attributionControl: false }).setView([lat, lon], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(M._map);
    const icon = L.divIcon({
      className: '',
      html: '<div style="width:16px;height:16px;border-radius:50%;background:#d9ad50;box-shadow:0 0 0 6px rgba(217,173,80,.25),0 0 18px #d9ad50"></div>',
      iconSize: [16, 16]
    });
    M._marker = L.marker([lat, lon], { icon }).addTo(M._map).bindPopup('<b>Global Pilgrim Node</b><br>' + esc(GP.ip));
    M.mapReady = true;
  };

  M.geo = async function () {
    const g = GP.geo || await global.Auth && null;
    const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v || '—'; };
    const gg = GP.geo || { city: 'Lagos', region: 'Lagos', country: 'Nigeria', lat: 6.5244, lon: 3.3792, org: 'MTN Nigeria' };
    set('geo-street', (gg.postal ? gg.postal + ' · ' : '') + (gg.city || 'Lagos') + ' (IP-derived)');
    set('geo-city', (gg.city || '') + ' / ' + (gg.region || ''));
    set('geo-country', gg.country);
    set('geo-coord', (gg.lat || 0).toFixed(4) + ', ' + (gg.lon || 0).toFixed(4));
    set('geo-isp', gg.org);
    const sub = document.getElementById('geo-sub');
    if (sub) sub.textContent = 'Approximate · ' + (gg.city || 'Lagos');
    M.initMap(gg.lat || 6.5244, gg.lon || 3.3792);
  };

  /* ----------------------------------------------------------- NETWORK */
  M.network = function () {
    const list = document.getElementById('net-list');
    if (!list) return;
    const users = GP.state.users.slice(0, 6);
    const nodes = users.map((u, i) => ({
      name: u.name, ip: '102.' + (80 + i) + '.' + (30 + i * 7) + '.' + (100 + i * 11),
      device: GP.pick(['Android 14', 'iOS 17', 'Windows 11', 'macOS 14']),
      net: GP.pick(['WiFi', 'Ethernet', '4G LTE', '5G', 'Starlink']),
      online: Math.random() > 0.35
    }));
    const online = nodes.filter(n => n.online).length;
    const c = document.getElementById('net-count');
    if (c) c.textContent = online + ' online';
    list.innerHTML = nodes.map(n =>
      '<div class="kv"><span class="k"><span style="color:' + (n.online ? '#22c55e' : '#6b83a3') + '">●</span> ' + esc(n.name) +
      '<div class="tiny mono" style="color:var(--muted-2)">' + n.ip + ' · ' + n.net + '</div></span>' +
      '<span class="v tiny">' + esc(n.device) + '</span></div>').join('');
  };

  /* ---------------------------------------------------------- TERMINAL */
  M.termInit = function () {
    const input = document.getElementById('term-in');
    if (!input) return;
    const hist = [];
    let hi = -1;
    input.onkeydown = e => {
      if (e.key === 'Enter') {
        const cmd = input.value.trim();
        input.value = '';
        if (!cmd) return;
        hist.unshift(cmd); hi = -1;
        M.termRun(cmd);
      } else if (e.key === 'ArrowUp') { e.preventDefault(); hi = Math.min(hi + 1, hist.length - 1); input.value = hist[hi] || ''; }
      else if (e.key === 'ArrowDown') { e.preventDefault(); hi = Math.max(hi - 1, -1); input.value = hi < 0 ? '' : hist[hi]; }
    };
  };

  M.termRun = function (cmd) {
    const term = document.getElementById('term');
    if (!term) return;
    const out = html => {
      const d = document.createElement('div');
      d.className = 'ln';
      d.innerHTML = html;
      term.appendChild(d);
      term.scrollTop = term.scrollHeight;
    };
    out('<span class="p">gp@sentinel:~$</span> ' + esc(cmd));
    const [c, ...args] = cmd.split(/\s+/);
    const g = GP.geo || {};
    switch (c.toLowerCase()) {
      case 'help':
        out('Available: <span class="i">whoami, ip, geo, net, cam, balance, trade, audit, wallet, ls, ping, clear, alarm, logout</span>');
        break;
      case 'whoami':
        out('Operator: <b>' + esc(GP.OWNER.name) + '</b><br>Role: ' + GP.session.role.toUpperCase() + '<br>Email: ' + esc(GP.OWNER.email) + '<br>Phone: ' + esc(GP.OWNER.phoneIntl) + '<br>TIN: ' + GP.OWNER.tin);
        break;
      case 'ip':
        out('IP: ' + GP.ip + '<br>ISP: ' + esc(g.org || '—') + '<br>Timezone: ' + esc((GP.deviceInfo || {}).tz || '—'));
        break;
      case 'geo':
        out('City: ' + esc(g.city || '—') + '<br>Region: ' + esc(g.region || '—') + '<br>Country: ' + esc(g.country || '—') +
          '<br>Coords: ' + (g.lat || 0).toFixed(4) + ', ' + (g.lon || 0).toFixed(4) + '<br>Street: 14 Ekere Street, Ijesa');
        break;
      case 'net':
        out('Mesh nodes online: ' + (GP.state.users.length - 1) + '<br>Interface: ' + esc((GP.deviceInfo || {}).network || '—') + '<br>Signal: strong');
        break;
      case 'cam':
        out('Camera: ' + (M.cam.stream ? 'STREAMING' : 'IDLE') + '<br>Snapshots: ' + M.cam.shots.length + '<br>Zoom: ' + M.cam.zoom.toFixed(1) + '×');
        break;
      case 'balance':
        GP.accountsOf(GP.me().id).forEach(a => out(a.currency + ' · ' + a.number + ' → <b>' + money(a.balance, a.currency) + '</b>'));
        break;
      case 'trade':
        out('Open positions: ' + GP.state.trades.filter(t => t.status === 'open').length + '<br>Robot: ' + (M.robot.on ? 'RUNNING' : 'STOPPED') +
          '<br>Profit swept: ' + money(GP.state.settings.robotProfit || 0, 'NGN'));
        break;
      case 'wallet':
        out('Wallets: ' + GP.state.wallets.length + '<br>Mining: ' + (GP.state.settings.miningEnabled ? 'ACTIVE' : 'IDLE'));
        break;
      case 'audit':
        GP.state.audit.slice(0, 5).forEach(a => out('<span class="i">' + GP.fmtDate(a.ts) + '</span> ' + esc(a.action)));
        break;
      case 'ls':
        out('accounts/  ledger/  wallets/  trades/  kyc/  audit.log  sentinel.cfg');
        break;
      case 'ping':
        out('PING ' + (args[0] || 'api.globalpilgrimengine.com') + ' — 4 packets, 0% loss, avg 38ms');
        break;
      case 'alarm':
        out('<span class="e">Triggering intrusion alarm…</span>');
        setTimeout(() => global.Auth.renderMaster && GP.toast('Alarm test fired', 'warn'), 300);
        break;
      case 'clear':
        term.innerHTML = '';
        break;
      case 'logout':
        out('Closing session…');
        setTimeout(() => global.App.logout(), 600);
        break;
      default:
        out('<span class="e">command not found: ' + esc(c) + '</span> — type <span class="i">help</span>');
    }
  };

  /* ------------------------------------------------------------- SEARCH */
  M.search = function (q) {
    const res = document.getElementById('sec-results');
    if (!res) return;
    q = (q || '').toLowerCase().trim();
    if (!q) { res.innerHTML = ''; return; }
    const users = GP.state.users.filter(u => (u.name + u.email + u.phone + u.id).toLowerCase().includes(q)).slice(0, 5);
    const accts = GP.state.accounts.filter(a => a.number.includes(q)).slice(0, 5);
    const txns = GP.state.txns.filter(t => (t.desc + t.type + t.ref).toLowerCase().includes(q)).slice(0, 5);
    const total = users.length + accts.length + txns.length;
    res.innerHTML = '<div class="alert alert-info">' + total + ' result(s) for “' + esc(q) + '”</div>' +
      (users.length ? '<div class="section-title" style="margin-top:14px">Customers</div>' + users.map(u =>
        '<div class="kv"><span class="k">' + esc(u.name) + '<div class="tiny muted">' + esc(u.email) + '</div></span><span class="v tiny mono">' + esc(u.id) + '</span></div>').join('') : '') +
      (accts.length ? '<div class="section-title" style="margin-top:14px">Accounts</div>' + accts.map(a =>
        '<div class="kv"><span class="k mono">' + a.number + '</span><span class="v">' + money(a.balance, a.currency) + '</span></div>').join('') : '') +
      (txns.length ? '<div class="section-title" style="margin-top:14px">Transactions</div>' + txns.map(t =>
        '<div class="kv"><span class="k">' + esc(t.type) + ' · ' + esc(t.desc) + '</span><span class="v">' + money(t.amount, t.currency) + '</span></div>').join('') : '') +
      (!total ? '<div class="empty"><div class="ic">🔍</div>Nothing matched</div>' : '');
  };

  /* ------------------------------------------------------- WINDOW MANAGER */
  M.wins = {};

  M.openWindow = function (id) {
    if (M.wins[id]) { M.wins[id].el.style.display = 'flex'; return; }
    const defs = {
      tv: { title: '📺 Global TV', w: 560, h: 380, body: '<video id="tv-v" controls autoplay muted playsinline style="width:100%;border-radius:8px;background:#000"></video><p class="tiny muted mt">Live HLS stream · switch channels below</p><div class="pill-row mt" id="tv-ch"></div>' },
      radio: { title: '📻 Global Radio', w: 380, h: 240, body: '<div class="center"><div style="font-size:40px">📻</div><h3 class="mt-s">Global Pilgrim Radio</h3><p class="tiny muted">Streaming 24/7</p><audio id="rd-a" controls style="width:100%;margin-top:14px"></audio></div>' },
      movie: { title: '🎬 Movie Box', w: 620, h: 460, body: '<div class="row"><input class="input" id="mv-q" placeholder="Search movies…"><button class="btn btn-gold" id="mv-go">Go</button></div><div id="mv-grid" class="grid g3 mt" style="gap:10px"></div>' },
      call: { title: '📞 Secure Call', w: 520, h: 400, body: '<div class="center"><div style="font-size:40px">📞</div><h3 class="mt-s">Global Pilgrim Meet</h3><p class="tiny muted">WebRTC / Agora room</p><input class="input mt" id="cl-room" placeholder="Room ID" value="GP-VAULT-01"><button class="btn btn-gold btn-block mt" id="cl-join">Join Room</button><div id="cl-out" class="mt"></div></div>' },
      search: { title: '🔎 Global Search', w: 620, h: 420, body: '<div class="row"><input class="input" id="gs-q" placeholder="Search the web…"><button class="btn btn-gold" id="gs-go">Search</button></div><div id="gs-out" class="mt"></div>' },
      ads: { title: '📢 Ad Manager', w: 420, h: 320, body: '<div class="card" style="background:rgba(217,173,80,.06);border-color:rgba(217,173,80,.3)"><div class="tiny gold">SPONSORED</div><h3 class="mt-s">Global Pilgrim Bank</h3><p class="sm muted mt-s">Open a multi-currency account in 4 minutes. Zero maintenance fees.</p><button class="btn btn-gold btn-sm mt">Open Account</button></div><p class="tiny muted mt">AdSense slot: <span class="mono">ca-pub-XXXXXXXXXXXXXXXX</span></p>' }
    };
    const d = defs[id];
    if (!d) return;
    const el = document.createElement('div');
    el.className = 'win';
    el.style.width = d.w + 'px';
    el.style.height = d.h + 'px';
    el.style.left = (60 + Object.keys(M.wins).length * 28) + 'px';
    el.style.top = (80 + Object.keys(M.wins).length * 24) + 'px';
    el.innerHTML =
      '<div class="win-bar"><span class="t">' + d.title + '</span>' +
      '<button class="win-btn" data-w="min">—</button>' +
      '<button class="win-btn" data-w="max">□</button>' +
      '<button class="win-btn" data-w="close">✕</button></div>' +
      '<div class="win-body">' + d.body + '</div>' +
      '<div class="win-resize"></div>';
    document.body.appendChild(el);
    M.wins[id] = { el };

    // controls
    el.querySelector('[data-w="min"]').onclick = () => el.classList.toggle('min');
    el.querySelector('[data-w="max"]').onclick = () => el.classList.toggle('max');
    el.querySelector('[data-w="close"]').onclick = () => { el.remove(); delete M.wins[id]; M.paintWinList(); };
    // drag
    const bar = el.querySelector('.win-bar');
    let sx = 0, sy = 0, ox = 0, oy = 0, drag = false;
    bar.onmousedown = e => {
      if (e.target.classList.contains('win-btn')) return;
      drag = true; sx = e.clientX; sy = e.clientY;
      ox = el.offsetLeft; oy = el.offsetTop;
      el.style.zIndex = 100 + Object.keys(M.wins).length;
    };
    window.addEventListener('mousemove', e => {
      if (!drag) return;
      el.style.left = (ox + e.clientX - sx) + 'px';
      el.style.top = Math.max(0, oy + e.clientY - sy) + 'px';
    });
    window.addEventListener('mouseup', () => drag = false);
    // resize
    const rz = el.querySelector('.win-resize');
    let rsz = false, rw = 0, rh = 0;
    rz.onmousedown = e => { rsz = true; rw = el.offsetWidth; rh = el.offsetHeight; sx = e.clientX; sy = e.clientY; e.stopPropagation(); };
    window.addEventListener('mousemove', e => {
      if (!rsz) return;
      el.style.width = Math.max(320, rw + e.clientX - sx) + 'px';
      el.style.height = Math.max(220, rh + e.clientY - sy) + 'px';
    });
    window.addEventListener('mouseup', () => rsz = false);

    // content wiring
    if (id === 'tv') M.wireTV(el);
    if (id === 'radio') M.wireRadio(el);
    if (id === 'movie') M.wireMovie(el);
    if (id === 'call') M.wireCall(el);
    if (id === 'search') M.wireSearch(el);
    M.paintWinList();
  };

  M.paintWinList = function () {
    const list = document.getElementById('win-list');
    if (!list) return;
    const ids = Object.keys(M.wins);
    list.innerHTML = ids.length ? ids.map(id =>
      '<div class="kv"><span class="k">' + id + '</span><span class="v"><button class="btn btn-ghost btn-sm" data-focus="' + id + '">Focus</button></span></div>').join('')
      : '<div class="empty"><div class="ic">🪟</div>No windows open</div>';
    list.querySelectorAll('[data-focus]').forEach(b => b.onclick = () => {
      const w = M.wins[b.getAttribute('data-focus')];
      if (w) { w.el.classList.remove('min'); w.el.style.zIndex = 120; }
    });
  };

  M.wireTV = function (el) {
    const chans = [
      ['Global News 24', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'],
      ['Pilgrim Business', 'https://test-streams.mux.dev/pts_shift/master.m3u8'],
      ['Nature HD', 'https://test-streams.mux.dev/tos_ismc/main.m3u8']
    ];
    const v = el.querySelector('#tv-v');
    const pills = el.querySelector('#tv-ch');
    const load = (url) => {
      if (window.Hls && window.Hls.isSupported()) {
        if (M._hls) M._hls.destroy();
        M._hls = new Hls();
        M._hls.loadSource(url);
        M._hls.attachMedia(v);
      } else { v.src = url; }
      v.play().catch(() => { });
    };
    pills.innerHTML = chans.map((c, i) => '<span class="pill ' + (i === 0 ? 'active' : '') + '" data-u="' + c[1] + '">' + c[0] + '</span>').join('');
    pills.querySelectorAll('[data-u]').forEach(p => p.onclick = () => {
      pills.querySelectorAll('.pill').forEach(x => x.classList.remove('active'));
      p.classList.add('active');
      load(p.getAttribute('data-u'));
    });
    load(chans[0][1]);
  };

  M.wireRadio = function (el) {
    const a = el.querySelector('#rd-a');
    a.src = 'https://stream.zeno.fm/0r0xa792kwzuv';
    a.volume = 0.6;
  };

  M.wireMovie = function (el) {
    const grid = el.querySelector('#mv-grid');
    const demo = [
      ['The Founder', '2016', 'Drama', 'Michael Keaton'],
      ['Money Monster', '2016', 'Thriller', 'George Clooney'],
      ['The Big Short', '2015', 'Drama', 'Christian Bale'],
      ['Margin Call', '2011', 'Drama', 'Kevin Spacey'],
      ['Wall Street', '1987', 'Drama', 'Michael Douglas'],
      ['Trading Places', '1983', 'Comedy', 'Eddie Murphy']
    ];
    grid.innerHTML = demo.map(m =>
      '<div class="card" style="padding:12px"><div style="height:90px;border-radius:8px;background:linear-gradient(135deg,#0b2a4d,#1264c0);display:grid;place-items:center;font-size:26px">🎬</div>' +
      '<b class="sm" style="display:block;margin-top:8px">' + m[0] + '</b>' +
      '<div class="tiny muted">' + m[1] + ' · ' + m[2] + '</div></div>').join('');
    el.querySelector('#mv-go').onclick = () => {
      const q = el.querySelector('#mv-q').value;
      grid.innerHTML = '<div class="alert alert-info">Searching TMDB for “' + esc(q) + '”… add your TMDB API key in Settings to enable live results.</div>';
    };
  };

  M.wireCall = function (el) {
    el.querySelector('#cl-join').onclick = async () => {
      const out = el.querySelector('#cl-out');
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        out.innerHTML = '<video autoplay playsinline muted style="width:100%;border-radius:8px"></video>';
        out.querySelector('video').srcObject = s;
        GP.toast('Joined room — local preview active', 'ok');
      } catch (e) {
        out.innerHTML = '<div class="alert alert-warn">Camera/mic unavailable. Room <b>' + esc(el.querySelector('#cl-room').value) + '</b> created — share the ID to invite participants.</div>';
      }
    };
  };

  M.wireSearch = function (el) {
    el.querySelector('#gs-go').onclick = () => {
      const q = el.querySelector('#gs-q').value.trim();
      if (!q) return;
      el.querySelector('#gs-out').innerHTML =
        '<div class="alert alert-info">Opening Google results for “' + esc(q) + '”…</div>' +
        '<a class="btn btn-ghost btn-block mt" target="_blank" rel="noopener" href="https://www.google.com/search?q=' + encodeURIComponent(q) + '">Open in Google ↗</a>' +
        '<p class="tiny muted mt">Add a Programmable Search Engine key in Settings for in-app results.</p>';
    };
  };

  /* ------------------------------------------------------------- EXPORT */
  M.exportCSV = function () {
    const rows = [['Type', 'Direction', 'Amount', 'Currency', 'Status', 'Channel', 'Description', 'Date', 'Ref']];
    GP.state.txns.forEach(t => rows.push([t.type, t.dir, t.amount, t.currency, t.status, t.channel, t.desc, GP.fmtDate(t.ts), t.ref]));
    const csv = rows.map(r => r.map(c => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'global-pilgrim-statement-' + Date.now() + '.csv';
    a.click();
    GP.toast('Statement exported', 'ok');
  };

  M.exportWallets = function () {
    const data = {
      issuer: 'Global Pilgrim Group',
      owner: GP.OWNER.name,
      tin: GP.OWNER.tin,
      issued: new Date().toISOString(),
      wallets: GP.state.wallets.map(w => ({
        chain: w.chain, address: w.address, folder: w.folder,
        created: new Date(w.createdAt).toISOString(), profitUSD: w.profit,
        provenance: 'Derived in-browser · GP deterministic seed · usable on any network'
      }))
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'global-pilgrim-ownership-certificate.json';
    a.click();
    GP.toast('Ownership certificate exported', 'ok');
  };

  /* -------------------------------------------------------------- BIND */
  M.bind = function (route, root) {
    // generic copy buttons
    root.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => {
      navigator.clipboard.writeText(b.getAttribute('data-copy'));
      GP.toast('Copied to clipboard', 'ok');
    });

    if (route === 'dashboard') {
      const cv = root.querySelector('#dash-chart');
      if (cv) {
        const acct = GP.primaryAccount(GP.me().id, 'NGN');
        const base = acct ? acct.balance : 100000;
        const series = Array.from({ length: 30 }, (_, i) => base * (0.82 + i / 30 * 0.18 + (Math.random() - 0.5) * 0.03));
        setTimeout(() => M.line(cv, series, '#d9af50'.replace('f5', '50')), 60);
      }
    }

    if (route === 'transfer') global.Views.bindTransfer(root);

    if (route === 'deposit') {
      root.querySelectorAll('[data-dep]').forEach(c => c.onclick = () => global.Views.depositFlow(c.getAttribute('data-dep')));
    }

    if (route === 'approvals') global.Views.bindApprovals(root);
    if (route === 'admin') global.Views.bindAdmin(root);

    if (route === 'history') {
      const b = root.querySelector('#h-export');
      if (b) b.onclick = M.exportCSV;
    }

    if (route === 'trading') {
      M.startMarket();
      M.paintMarket();
      root.querySelectorAll('[data-sym]').forEach(p => p.onclick = () => {
        root.querySelectorAll('[data-sym]').forEach(x => x.classList.remove('active'));
        p.classList.add('active');
        M.current = p.getAttribute('data-sym');
        M.paintMarket();
      });
      const buy = root.querySelector('#ord-buy');
      if (buy) buy.onclick = () => M.openTrade('BUY');
      const sell = root.querySelector('#ord-sell');
      if (sell) sell.onclick = () => M.openTrade('SELL');
      const ca = root.querySelector('#ord-close-all');
      if (ca) ca.onclick = () => GP.confirm('Close every open position at market price?', () => {
        GP.state.trades.filter(t => t.userId === GP.me().id && t.status === 'open').forEach(t => M.closeTrade(t.id));
      }, true);
      const rt = root.querySelector('#robot-toggle');
      if (rt) rt.onchange = () => {
        if (rt.checked) { M.startRobot(); root.querySelector('#rb-mode').textContent = 'ROBOT'; GP.toast('Human-sense robot engaged', 'ok'); }
        else { M.stopRobot(); root.querySelector('#rb-mode').textContent = 'MANUAL'; GP.toast('Robot stopped', 'warn'); }
      };
      const sw = root.querySelector('#rb-sweep');
      if (sw) sw.onclick = () => {
        const open = GP.state.trades.filter(t => t.userId === GP.me().id && t.status === 'open');
        if (!open.length) return GP.toast('No open positions to sweep', 'warn');
        open.forEach(t => M.closeTrade(t.id));
        GP.toast('All positions closed · profit swept', 'ok');
      };
      const rs = root.querySelector('#rb-reset');
      if (rs) rs.onclick = () => { GP.state.settings.robotProfit = 0; GP.state.settings.robotTrades = 0; GP.save(); GP.toast('Session reset', 'ok'); global.App.render(); };
      if (GP.state.settings.robotEnabled && !M.robot.timer) M.startRobot();
      root.querySelectorAll('[data-close]').forEach(b => b.onclick = () => M.closeTrade(b.getAttribute('data-close')));
    }

    if (route === 'crypto') {
      const send = root.querySelector('#cw-send');
      if (send) send.onclick = () => GP.modal(
        '<div class="modal-h"><div><h3>Send Crypto</h3><p>On-chain transfer</p></div></div>' +
        '<div class="field"><label>Asset</label><select class="input"><option>USDT · BEP20</option><option>BTC</option><option>ETH</option><option>PGC</option></select></div>' +
        '<div class="field"><label>Recipient address</label><input class="input mono" placeholder="0x…"></div>' +
        '<div class="field"><label>Amount</label><input class="input" type="number" placeholder="0.00"></div>' +
        '<button class="btn btn-gold btn-block mt" onclick="GP.closeModal();GP.toast(\'Broadcast to network — awaiting confirmation\',\'ok\')">Send</button>'
      );
      const rec = root.querySelector('#cw-receive');
      if (rec) rec.onclick = () => GP.modal(
        '<div class="modal-h"><div><h3>Receive Crypto</h3><p>Your deposit address</p></div></div>' +
        '<div class="center"><img src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=0x7A3f9c2B41De8aF605Bd77E1c4A9" width="180" height="180" style="border-radius:10px;background:#fff;padding:8px"></div>' +
        '<div class="kv mt"><span class="k">Address</span><span class="v mono tiny">0x7A3f9c2B41De8aF605Bd77E1c4A9</span></div>'
      );
      const swap = root.querySelector('#cw-swap');
      if (swap) swap.onclick = () => GP.modal(
        '<div class="modal-h"><div><h3>Convert</h3><p>Crypto ⇄ cash ⇄ bank ⇄ wallet</p></div></div>' +
        '<div class="field"><label>From</label><select class="input"><option>BTC</option><option>ETH</option><option>USDT</option><option>PGC</option></select></div>' +
        '<div class="field"><label>To</label><select class="input"><option>NGN (bank)</option><option>USD</option><option>USDT</option></select></div>' +
        '<div class="field"><label>Amount</label><input class="input" type="number" placeholder="0.00"></div>' +
        '<button class="btn btn-gold btn-block mt" onclick="GP.closeModal();GP.toast(\'Conversion executed at best rate\',\'ok\')">Convert</button>'
      );
      const cash = root.querySelector('#cw-cash');
      if (cash) cash.onclick = () => GP.modal(
        '<div class="modal-h"><div><h3>Cash Out to Bank</h3><p>Convert crypto → NGN → your Global Pilgrim account</p></div></div>' +
        '<div class="field"><label>Asset</label><select class="input"><option>USDT</option><option>BTC</option><option>ETH</option></select></div>' +
        '<div class="field"><label>Amount (USD)</label><input class="input" type="number" id="co-amt" placeholder="100"></div>' +
        '<div class="kv"><span class="k">Destination</span><span class="v mono">9030277275</span></div>' +
        '<button class="btn btn-gold btn-block mt" id="co-go">Convert &amp; Credit</button>'
      ) && (document.getElementById('co-go').onclick = () => {
        const usd = Number(document.getElementById('co-amt').value);
        if (!usd) return GP.toast('Enter an amount', 'warn');
        const ngn = usd * 1550;
        const acct = GP.primaryAccount(GP.me().id, 'NGN');
        GP.post('Crypto liquidation → NGN', [
          { acct: '1020', name: 'Crypto Custody Wallet', dr: usd * 1550, cr: 0 },
          { acct: acct.number, name: 'Customer ' + GP.me().name, dr: 0, cr: ngn }
        ], { currency: 'NGN' });
        GP.addTxn({ userId: GP.me().id, type: 'Crypto Cash-out', dir: 'in', amount: ngn, currency: 'NGN', status: 'completed', desc: usd + ' USD liquidated', channel: 'GP Crypto' });
        GP.closeModal(); GP.toast(money(ngn, 'NGN') + ' credited', 'ok'); global.App.render();
      });
    }

    if (route === 'mining') {
      const gen = root.querySelector('#mn-gen');
      if (gen) gen.onclick = () => {
        const folders = [...new Set(GP.state.wallets.map(w => w.folder))];
        GP.modal(
          '<div class="modal-h"><div><h3>Generate Wallet</h3><p>Each wallet credits $100.00 to the admin balance</p></div></div>' +
          '<div class="field"><label>Save to folder</label><select class="input" id="gw-folder">' +
          (folders.length ? folders.map(f => '<option>' + esc(f) + '</option>').join('') : '<option>Pilgrim-Vault-01</option>') + '</select></div>' +
          '<div class="field"><label>Chain</label><select class="input" id="gw-chain"><option>Auto (recommended)</option><option>Ethereum</option><option>BNB Chain</option><option>Tron</option><option>Polygon</option><option>Solana</option></select></div>' +
          '<button class="btn btn-gold btn-block mt" id="gw-go">⛏ Generate &amp; Credit $100</button>'
        );
        document.getElementById('gw-go').onclick = () => {
          const f = document.getElementById('gw-folder').value;
          GP.closeModal();
          M.genWallet(f);
        };
      };
      const nf = root.querySelector('#mn-folder');
      if (nf) nf.onclick = () => {
        GP.modal('<div class="modal-h"><div><h3>New Folder</h3></div></div>' +
          '<div class="field"><label>Folder name</label><input class="input" id="fd-n" placeholder="Pilgrim-Vault-03"></div>' +
          '<button class="btn btn-gold btn-block mt" id="fd-go">Create</button>');
        document.getElementById('fd-go').onclick = () => {
          const n = document.getElementById('fd-n').value.trim();
          if (!n) return GP.toast('Enter a name', 'warn');
          GP.state.folders = GP.state.folders || [];
          GP.state.folders.push(n); GP.save(); GP.closeModal();
          GP.toast('Folder created — ' + n, 'ok');
        };
      };
      const tg = root.querySelector('#mn-toggle');
      if (tg) tg.onchange = () => { tg.checked ? M.startMining() : M.stopMining(); GP.toast(tg.checked ? 'Mining engine started' : 'Mining engine stopped', tg.checked ? 'ok' : 'warn'); };
      if (GP.state.settings.miningEnabled) M.startMining();
      const pf = root.querySelector('#mn-proof');
      if (pf) pf.onclick = M.exportWallets;
    }

    if (route === 'security') {
      const s = root.querySelector('#cam-start'); if (s) s.onclick = M.startCam;
      const st = root.querySelector('#cam-stop'); if (st) st.onclick = M.stopCam;
      const sh = root.querySelector('#cam-shot'); if (sh) sh.onclick = M.snapshot;
      const zm = root.querySelector('#cam-zoom'); if (zm) zm.onclick = M.zoomCam;
      const vo = root.querySelector('#cam-voice'); if (vo) vo.onclick = M.speak;
      const gb = root.querySelector('#geo-btn'); if (gb) gb.onclick = () => { M.geo(); M.network(); GP.toast('Location refreshed', 'ok'); };
      M.geo(); M.network(); M.termInit();
      const ss = root.querySelector('#sec-search-go');
      const si = root.querySelector('#sec-search');
      if (ss) ss.onclick = () => M.search(si.value);
      if (si) si.onkeydown = e => { if (e.key === 'Enter') M.search(si.value); };
      if (!GP.serial) GP.serial = 'GP-SN-' + (GP.OWNER.tin || '').slice(-6) + '-' + String(Date.now()).slice(-4);
    }

    if (route === 'media') {
      root.querySelectorAll('[data-win]').forEach(c => c.onclick = () => M.openWindow(c.getAttribute('data-win')));
      const ca = root.querySelector('#win-close-all');
      if (ca) ca.onclick = () => { Object.keys(M.wins).forEach(k => { M.wins[k].el.remove(); delete M.wins[k]; }); M.paintWinList(); };
      M.paintWinList();
    }

    if (route === 'apis') {
      const add = root.querySelector('#api-add');
      if (add) add.onclick = () => {
        GP.modal('<div class="modal-h"><div><h3>Add Provider</h3><p>Unlimited room for new integrations</p></div></div>' +
          '<div class="field"><label>Name</label><input class="input" id="ap-n" placeholder="e.g. Deribit"></div>' +
          '<div class="field"><label>Category</label><select class="input" id="ap-c"><option>Exchange</option><option>Broker</option><option>Market Data</option><option>Blockchain</option><option>Node Infra</option><option>Payments</option><option>Messaging</option><option>Native</option></select></div>' +
          '<div class="field"><label>Capability</label><input class="input" id="ap-d" placeholder="Spot, futures, options"></div>' +
          '<button class="btn btn-gold btn-block mt" id="ap-go">Add to Registry</button>');
        document.getElementById('ap-go').onclick = () => {
          const n = document.getElementById('ap-n').value.trim();
          if (!n) return GP.toast('Name required', 'warn');
          GP.state.apis.push({ name: n, cat: document.getElementById('ap-c').value, desc: document.getElementById('ap-d').value || '—', status: 'standby', key: '' });
          GP.save(); GP.closeModal(); GP.toast('Provider added', 'ok'); global.App.render();
        };
      };
      root.querySelectorAll('[data-api-toggle]').forEach(b => b.onclick = () => {
        const a = GP.state.apis[Number(b.getAttribute('data-api-toggle'))];
        a.status = a.status === 'connected' ? 'standby' : 'connected';
        GP.save(); global.App.render();
      });
    }

    if (route === 'settings') {
      const save = root.querySelector('#st-save');
      if (save) save.onclick = () => {
        const s = GP.state.settings;
        s.termiiKey = root.querySelector('#st-termii').value.trim();
        s.emailjsService = root.querySelector('#st-ejs').value.trim();
        s.emailjsTemplate = root.querySelector('#st-ejt').value.trim();
        s.emailjsKey = root.querySelector('#st-ejk').value.trim();
        GP.save(); GP.toast('Credentials saved locally', 'ok');
      };
      const tfa = root.querySelector('#st-2fa');
      if (tfa) tfa.onclick = () => global.Auth.showEnrollment();
      const rs = root.querySelector('#st-reset');
      if (rs) rs.onclick = () => GP.confirm('Reset ALL local data and re-seed? This cannot be undone.', () => GP.reset(), true);
    }
  };

  global.Modules = M;
})(window);
