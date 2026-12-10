/* ==========================================================================
   GLOBAL PILGRIM GROUP — APPLICATION SHELL & ROUTER
   ========================================================================== */
(function (global) {
  'use strict';
  const GP = global.GP;
  const App = { route: 'dashboard' };

  const NAV = [
    { group: 'Overview', items: [
      { r: 'dashboard', i: '◉', t: 'Dashboard' },
      { r: 'banking', i: '▤', t: 'Accounts' },
      { r: 'transfer', i: '↗', t: 'Transfer' },
      { r: 'deposit', i: '↙', t: 'Add Money' },
      { r: 'history', i: '☰', t: 'Transactions' }
    ]},
    { group: 'Markets', items: [
      { r: 'trading', i: '📈', t: 'Trading Floor' },
      { r: 'apis', i: '⚙', t: 'API Manager' }
    ]},
    { group: 'Digital Assets', items: [
      { r: 'crypto', i: '◈', t: 'Crypto Wallet' },
      { r: 'mining', i: '⛏', t: 'Mining Vault' }
    ]},
    { group: 'Security', items: [
      { r: 'security', i: '🛡', t: 'Security Terminal' },
      { r: 'media', i: '🪟', t: 'Media & Search' }
    ]},
    { group: 'Administration', owner: true, items: [
      { r: 'approvals', i: '✓', t: 'Approvals', badge: true },
      { r: 'admin', i: '👤', t: 'Admin Console' },
      { r: 'ledger', i: '📚', t: 'Core Ledger' }
    ]},
    { group: 'System', items: [
      { r: 'settings', i: '⚒', t: 'Settings' }
    ]}
  ];

  const TITLES = {
    dashboard: ['Dashboard', 'Overview of your Global Pilgrim position'],
    banking: ['Accounts', 'Multi-currency accounts and details'],
    transfer: ['Transfer', 'Internal, NIBSS and international rails'],
    deposit: ['Add Money', 'Fund your account'],
    history: ['Transactions', 'Complete statement'],
    trading: ['Trading Floor', 'FX, metals, indices and crypto'],
    apis: ['API Manager', 'Integrations and providers'],
    crypto: ['Crypto Wallet', 'Send, receive and convert'],
    mining: ['Mining Vault', 'Wallet generation and rewards'],
    security: ['Security Terminal', 'Live surveillance and telemetry'],
    media: ['Media & Search', 'Floating window manager'],
    approvals: ['Approvals', 'Maker–checker authorisation queue'],
    admin: ['Admin Console', 'Customer and account control'],
    ledger: ['Core Ledger', 'Double-entry general ledger'],
    settings: ['Settings', 'Credentials and preferences']
  };

  App.sidebar = function () {
    const isOwner = GP.session.role === 'owner';
    const pending = GP.state.approvals.filter(a => a.status === 'pending').length;
    const me = GP.me();
    return '<div class="sb-head"><div class="gp-logo sm">GP</div>' +
      '<div><div class="brand-name">GLOBAL PILGRIM</div><div class="brand-sub">' + (isOwner ? 'MASTER CONSOLE' : 'BANKING') + '</div></div></div>' +
      '<div class="sb-nav">' +
      NAV.filter(g => !g.owner || isOwner).map(g =>
        '<div class="sb-group">' + g.group + '</div>' +
        g.items.map(it =>
          '<div class="nav-item ' + (App.route === it.r ? 'active' : '') + '" data-nav="' + it.r + '">' +
          '<span class="ico">' + it.i + '</span><span>' + it.t + '</span>' +
          (it.badge && pending ? '<span class="badge">' + pending + '</span>' : '') + '</div>').join('')
      ).join('') +
      '</div>' +
      '<div class="sb-foot"><div class="row" style="gap:9px">' +
      '<img src="' + GP.OWNER.photo + '" class="avatar" alt="owner" onerror="this.style.display=\'none\'">' +
      '<div style="flex:1;min-width:0"><div style="font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + GP.esc(me.name) + '</div>' +
      '<div class="tiny muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (isOwner ? 'Founder & Group CEO' : 'Customer') + '</div></div>' +
      '<button class="icon-btn" id="logout" title="Sign out">⏻</button></div></div>';
  };

  App.topbar = function () {
    const t = TITLES[App.route] || ['Global Pilgrim', ''];
    const me = GP.me();
    const unread = global.Notify ? global.Notify.unread() : 0;
    return '<div class="topbar">' +
      '<button class="icon-btn mob-toggle" id="mob-menu">☰</button>' +
      '<div><h1>' + t[0] + '</h1><div class="crumb">' + t[1] + '</div></div>' +
      '<div class="tb-right">' +
      '<span class="chip chip-ok" style="gap:6px"><span class="rec-dot" style="background:#22c55e"></span>LIVE</span>' +
      '<button class="icon-btn" id="bell" title="Alerts">🔔' + (unread ? '<span class="dot"></span>' : '') + '</button>' +
      '<button class="icon-btn" data-nav="settings" title="Settings">⚒</button>' +
      '<div class="row" style="gap:8px;cursor:pointer" data-nav="settings">' +
      '<img src="' + (me.photo || GP.OWNER.photo) + '" class="avatar" alt="" onerror="this.style.display=\'none\'">' +
      '<div style="line-height:1.2"><div style="font-size:12px;font-weight:700">' + GP.esc(me.name.split(' ')[0]) + '</div>' +
      '<div class="tiny muted">' + (GP.session.role === 'owner' ? 'Master' : 'Customer') + '</div></div></div>' +
      '</div></div>';
  };

  App.render = function () {
    if (!GP.session) return;
    const app = document.getElementById('app');
    const me = GP.me();
    if (!me) { App.logout(); return; }

    app.innerHTML =
      '<aside class="sidebar" id="sidebar">' + App.sidebar() + '</aside>' +
      '<div class="main">' + App.topbar() +
      '<div class="content" id="content"><div class="page" id="page"></div></div></div>';

    const page = document.getElementById('page');
    const fn = global.Views[App.route] || global.Views.dashboard;
    try {
      page.innerHTML = fn();
    } catch (e) {
      console.error(e);
      page.innerHTML = '<div class="card"><h3>Render error</h3><p class="sm muted mt-s">' + GP.esc(e.message) + '</p></div>';
    }

    if (global.Modules) {
      try { global.Modules.bind(App.route, page); } catch (e) { console.warn('bind error', e); }
    }

    // shell wiring
    const lo = document.getElementById('logout');
    if (lo) lo.onclick = () => GP.confirm('Sign out of the Global Pilgrim console?', () => App.logout());
    const mm = document.getElementById('mob-menu');
    if (mm) mm.onclick = () => document.getElementById('sidebar').classList.toggle('open');
    const bell = document.getElementById('bell');
    if (bell) bell.onclick = App.alerts;

    document.querySelectorAll('[data-nav]').forEach(el => {
      el.onclick = (e) => { e.preventDefault(); App.go(el.getAttribute('data-nav')); };
    });
    document.querySelectorAll('[data-copy]').forEach(el => {
      el.onclick = () => { navigator.clipboard.writeText(el.getAttribute('data-copy')); GP.toast('Copied', 'ok'); };
    });
  };

  App.go = function (route) {
    App.route = route;
    const c = document.getElementById('content');
    if (c) c.scrollTop = 0;
    App.render();
    const sb = document.getElementById('sidebar');
    if (sb) sb.classList.remove('open');
  };

  App.alerts = function () {
    const list = (GP.state.alerts || []).slice(0, 12);
    GP.modal(
      '<div class="modal-h"><div><h3>Alert Centre</h3><p>SMS, email and in-app notifications</p></div>' +
      '<button class="win-btn" onclick="GP.closeModal()">✕</button></div>' +
      (list.length ? list.map(a =>
        '<div class="kv"><span class="k"><b>' + GP.esc(a.type || a.channel) + '</b><div class="tiny muted">' + GP.esc(a.message || a.subject || '') + '</div></span>' +
        '<span class="v tiny">' + GP.timeAgo(a.ts) + '</span></div>').join('')
        : '<div class="empty"><div class="ic">🔔</div>No alerts yet</div>') +
      '<button class="btn btn-ghost btn-block mt" id="al-clear">Mark all read</button>'
    );
    const b = document.getElementById('al-clear');
    if (b) b.onclick = () => {
      (GP.state.alerts || []).forEach(a => a.read = true);
      GP.save(); GP.closeModal(); App.render();
    };
  };

  App.enter = function () {
    const auth = document.getElementById('auth-screen');
    if (auth) auth.style.display = 'none';
    document.getElementById('app').classList.add('active');
    App.route = 'dashboard';
    App.render();
    if (global.Modules) global.Modules.startMarket();
  };

  App.logout = function () {
    GP.logout();
    document.getElementById('app').classList.remove('active');
    const auth = document.getElementById('auth-screen');
    auth.style.display = 'flex';
    global.Auth.renderMaster();
    GP.toast('Signed out securely', 'ok');
  };

  global.App = App;

  /* ---------------------------------------------------------------- BOOT */
  document.addEventListener('DOMContentLoaded', () => {
    GP.state.settings = GP.state.settings || {};
    global.Auth.boot();
    // clock in auth footer / global
    setInterval(() => {
      const el = document.getElementById('gp-clock');
      if (el) el.textContent = new Date().toLocaleTimeString('en-GB');
    }, 1000);
  });
})(window);
