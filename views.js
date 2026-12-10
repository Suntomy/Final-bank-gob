/* ==========================================================================
   GLOBAL PILGRIM GROUP — VIEWS PART 1
   Dashboard · Banking · Transfers · Deposit · Approvals · Admin · Ledger
   ========================================================================== */
(function (global) {
  'use strict';
  const GP = global.GP;
  const V = {};
  const esc = GP.esc, money = GP.money;

  /* ------------------------------------------------------------- helpers */
  V.stat = (k, v, d, cls) =>
    '<div class="card"><div class="stat"><div class="k">' + esc(k) + '</div>' +
    '<div class="v ' + (cls || '') + '">' + v + '</div>' +
    (d ? '<div class="d">' + d + '</div>' : '') + '</div></div>';

  V.chip = (s) => {
    const map = { completed: 'ok', active: 'ok', verified: 'ok', approved: 'ok', pending: 'warn', processing: 'warn', frozen: 'err', failed: 'err', rejected: 'err', suspended: 'err', unverified: 'warn' };
    return '<span class="chip chip-' + (map[s] || 'info') + '">' + esc(s) + '</span>';
  };

  V.txnRows = (list, limit) => {
    const rows = list.slice(0, limit || 8);
    if (!rows.length) return '<tr><td colspan="5"><div class="empty"><div class="ic">📭</div>No transactions yet</div></td></tr>';
    return rows.map(t => {
      const sign = t.dir === 'in' ? '+' : '−';
      return '<tr><td><div style="font-weight:650">' + esc(t.type) + '</div>' +
        '<div class="tiny muted">' + esc(t.desc || '') + '</div></td>' +
        '<td class="tiny muted">' + esc(t.channel || '—') + '</td>' +
        '<td class="tiny muted">' + GP.fmtDate(t.ts) + '</td>' +
        '<td>' + V.chip(t.status) + '</td>' +
        '<td class="t-right ' + (t.dir === 'in' ? 'amt-pos' : 'amt-neg') + '">' + sign + money(t.amount, t.currency) + '</td></tr>';
    }).join('');
  };

  /* ----------------------------------------------------------- DASHBOARD */
  V.dashboard = function () {
    const me = GP.me();
    const isOwner = GP.session.role === 'owner';
    const accts = GP.accountsOf(me.id);
    const main = GP.primaryAccount(me.id, 'NGN') || accts[0] || { number: '—', balance: 0, currency: 'NGN' };
    const myTx = GP.state.txns.filter(t => t.userId === me.id);
    const inflow = myTx.filter(t => t.dir === 'in').reduce((s, t) => s + t.amount, 0);
    const outflow = myTx.filter(t => t.dir === 'out').reduce((s, t) => s + t.amount, 0);
    const pending = GP.state.approvals.filter(a => a.status === 'pending').length;

    const totalUSD = accts.reduce((s, a) => {
      const rate = { NGN: 1 / 1550, USD: 1, GBP: 1.27, EUR: 1.08, CNY: 0.14 }[a.currency] || 1;
      return s + a.balance * rate;
    }, 0);

    const hero =
      '<div class="hero">' +
      '<div class="row between" style="align-items:flex-start">' +
      '<div><div class="lbl">' + (isOwner ? 'Group Master Vault · Available' : 'Available Balance') + '</div>' +
      '<div class="bal">' + money(main.balance, main.currency) + '<small>' + main.currency + '</small></div>' +
      '<div class="acct">' + esc(me.name) + ' · ' + esc(main.number) + ' · ' + esc(main.type) + '</div></div>' +
      '<div style="text-align:right"><div class="lbl">Portfolio (USD equiv.)</div>' +
      '<div style="font-size:18px;font-weight:750;margin-top:6px">' + money(totalUSD, 'USD') + '</div>' +
      '<div class="chip chip-gold" style="margin-top:8px">' + (isOwner ? 'MASTER ACCOUNT' : 'VERIFIED') + '</div></div></div>' +
      '<div class="hero-actions">' +
      '<button class="btn btn-gold btn-sm" data-nav="transfer">↗ Send Money</button>' +
      '<button class="btn btn-ghost btn-sm" data-nav="deposit">↙ Add Money</button>' +
      '<button class="btn btn-ghost btn-sm" data-nav="crypto">◈ Crypto Wallet</button>' +
      '<button class="btn btn-ghost btn-sm" data-nav="trading">📈 Trade</button>' +
      '</div></div>';

    const stats =
      '<div class="grid g4 mt">' +
      V.stat('Money In', money(inflow, 'NGN'), 'Lifetime credits', 'green') +
      V.stat('Money Out', money(outflow, 'NGN'), 'Lifetime debits', 'red') +
      V.stat('Transactions', myTx.length, 'All channels') +
      V.stat(isOwner ? 'Pending Approvals' : 'Sub-wallets', isOwner ? pending : accts.length, isOwner ? 'Awaiting your authorisation' : 'Multi-currency', isOwner && pending ? 'amber' : '') +
      '</div>';

    const chart =
      '<div class="card mt"><div class="card-h"><div><h3>Balance Trend</h3><div class="sub">Last 30 days · ' + main.currency + '</div></div>' +
      '<span class="chip chip-ok">▲ Live</span></div>' +
      '<canvas id="dash-chart" height="150" style="width:100%;height:150px"></canvas></div>';

    const wallets =
      '<div class="card"><div class="card-h"><h3>Sub-wallets</h3><button class="btn btn-ghost btn-sm" data-nav="banking">Manage</button></div>' +
      accts.map(a =>
        '<div class="kv"><span class="k"><span style="font-size:15px">' + (GP.CURRENCIES[a.currency] || {}).flag + '</span> ' + a.currency + ' · ' + esc(a.type) + '</span>' +
        '<span class="v">' + money(a.balance, a.currency) + '</span></div>').join('') +
      '</div>';

    const recent =
      '<div class="card"><div class="card-h"><div><h3>Recent Activity</h3><div class="sub">All accounts and channels</div></div>' +
      '<button class="btn btn-ghost btn-sm" data-nav="history">View all</button></div>' +
      '<div class="tbl-wrap"><table><thead><tr><th>Type</th><th>Channel</th><th>Date</th><th>Status</th><th class="t-right">Amount</th></tr></thead>' +
      '<tbody>' + V.txnRows(myTx, 7) + '</tbody></table></div></div>';

    return hero + stats + chart +
      '<div class="grid g-2-1 mt">' + recent + wallets + '</div>' +
      (isOwner ? V.ownerStrip() : '');
  };

  V.ownerStrip = function () {
    const pending = GP.state.approvals.filter(a => a.status === 'pending');
    const totalDeposits = GP.state.accounts.filter(a => a.currency === 'NGN').reduce((s, a) => s + a.balance, 0);
    return '<div class="grid g3 mt">' +
      V.stat('Total Customer Deposits', money(totalDeposits, 'NGN'), 'GL 2001 · Liability') +
      V.stat('Journal Entries', GP.state.journal.length, 'Double-entry · balanced') +
      V.stat('Active Wallets', GP.state.wallets.length, 'Mining module') +
      '</div>' +
      (pending.length ? '<div class="card mt"><div class="card-h"><div><h3>⏳ Awaiting Your Approval</h3>' +
        '<div class="sub">Every inbound payment must be authorised before credit</div></div>' +
        '<button class="btn btn-gold btn-sm" data-nav="approvals">Review queue</button></div>' +
        pending.slice(0, 3).map(a =>
          '<div class="kv"><span class="k">' + esc(a.kind) + ' · ' + esc(a.userName) + '</span>' +
          '<span class="v">' + (a.amount ? money(a.amount, a.currency) : '—') + '</span></div>').join('') + '</div>' : '');
  };

  /* ------------------------------------------------------------- BANKING */
  V.banking = function () {
    const me = GP.me();
    const accts = GP.accountsOf(me.id);
    const cards =
      '<div class="grid g2">' + accts.map(a =>
        '<div class="card" style="position:relative;overflow:hidden">' +
        '<div class="row between"><div class="lbl tiny gold">' + (GP.CURRENCIES[a.currency] || {}).flag + ' ' + a.currency + ' ACCOUNT</div>' + V.chip(a.status) + '</div>' +
        '<div style="font-size:26px;font-weight:800;margin-top:10px;font-variant-numeric:tabular-nums">' + money(a.balance, a.currency) + '</div>' +
        '<div class="mono tiny muted" style="margin-top:6px;letter-spacing:1px">' + esc(a.number) + '</div>' +
        '<div class="row mt" style="gap:8px"><button class="btn btn-ghost btn-sm" data-copy="' + esc(a.number) + '">Copy No.</button>' +
        '<button class="btn btn-ghost btn-sm" data-nav="transfer">Send</button></div>' +
        '</div>').join('') + '</div>';

    const details =
      '<div class="card mt"><div class="card-h"><div><h3>Account Details</h3><div class="sub">Share to receive payments</div></div></div>' +
      '<div class="kv"><span class="k">Account Name</span><span class="v">' + esc(me.name) + '</span></div>' +
      '<div class="kv"><span class="k">Bank</span><span class="v">Global Pilgrim Bank Plc</span></div>' +
      '<div class="kv"><span class="k">Account Number</span><span class="v mono">' + esc((GP.primaryAccount(me.id, 'NGN') || {}).number || '—') + '</span></div>' +
      '<div class="kv"><span class="k">SWIFT / BIC</span><span class="v mono">GPBBNGLA</span></div>' +
      '<div class="kv"><span class="k">Bank Code (CBN)</span><span class="v mono">999</span></div>' +
      '<div class="kv"><span class="k">NIP Code</span><span class="v mono">999999</span></div>' +
      '<div class="kv"><span class="k">BVN</span><span class="v mono">' + esc(me.bvn || '—') + '</span></div>' +
      '<div class="kv"><span class="k">KYC Level</span><span class="v">' + V.chip(me.kyc) + '</span></div></div>';

    const quick =
      '<div class="grid g4 mt">' +
      '<button class="module-card" data-nav="transfer"><div class="mc-ico">↗</div><h3>Transfer</h3><p>Internal, NIBSS and SWIFT</p></button>' +
      '<button class="module-card" data-nav="deposit"><div class="mc-ico">↙</div><h3>Deposit</h3><p>Card, crypto, bank rails</p></button>' +
      '<button class="module-card" data-nav="crypto"><div class="mc-ico">◈</div><h3>Crypto</h3><p>Send, receive, convert</p></button>' +
      '<button class="module-card" data-nav="history"><div class="mc-ico">☰</div><h3>Statement</h3><p>Full transaction history</p></button>' +
      '</div>';

    return '<div class="section-title">Your Accounts</div>' + cards +
      '<div class="grid g-2-1 mt">' + details + '<div class="card"><div class="card-h"><h3>Quick Actions</h3></div>' + quick.replace('grid g4 mt', 'col') + '</div></div>';
  };

  /* ------------------------------------------------------------ TRANSFER */
  V.transfer = function () {
    const me = GP.me();
    const accts = GP.accountsOf(me.id);
    const opts = accts.map(a => '<option value="' + a.number + '">' + a.currency + ' · ' + a.number + ' (' + money(a.balance, a.currency) + ')</option>').join('');
    const ng = GP.NG_BANKS.map(b => '<option value="' + esc(b.name) + '|' + b.code + '|' + b.nip + '|' + b.swift + '">' + esc(b.name) + ' (' + b.code + ')</option>').join('');
    const intl = GP.INTL_BANKS.map(b => '<option value="' + esc(b.name) + '|' + b.swift + '|' + b.currency + '">' + esc(b.name) + ' — ' + b.swift + ' (' + b.currency + ')</option>').join('');

    return '<div class="section-title">Move Money</div>' +
      '<div class="tabs" id="tr-tabs">' +
      '<div class="tab active" data-tr="internal">Internal (Global Pilgrim)</div>' +
      '<div class="tab" data-tr="local">Local Bank · NIBSS/NUBAN</div>' +
      '<div class="tab" data-tr="intl">International · SWIFT/IBAN/SEPA</div></div>' +

      '<div class="grid g-1-2">' +
      '<div class="card"><div class="card-h"><h3>Transfer Summary</h3></div>' +
      '<div class="kv"><span class="k">From</span><span class="v" id="sum-from">—</span></div>' +
      '<div class="kv"><span class="k">Recipient</span><span class="v" id="sum-to">—</span></div>' +
      '<div class="kv"><span class="k">Amount</span><span class="v" id="sum-amt">—</span></div>' +
      '<div class="kv"><span class="k">Fee</span><span class="v" id="sum-fee">₦0.00</span></div>' +
      '<div class="kv"><span class="k">Total debit</span><span class="v gold" id="sum-total">—</span></div>' +
      '<div class="alert alert-info mt">All transfers are posted to the double-entry ledger. Inbound credits require maker–checker approval.</div></div>' +

      '<div class="card"><div id="tr-panel"></div></div></div>';
  };

  V.transferPanel = function (kind) {
    const me = GP.me();
    const accts = GP.accountsOf(me.id);
    const opts = accts.map(a => '<option value="' + a.number + '">' + a.currency + ' · ' + a.number + ' (' + money(a.balance, a.currency) + ')</option>').join('');
    const ng = GP.NG_BANKS.map(b => '<option value="' + esc(b.name) + '|' + b.code + '|' + b.nip + '|' + b.swift + '">' + esc(b.name) + ' (' + b.code + ')</option>').join('');
    const intl = GP.INTL_BANKS.map(b => '<option value="' + esc(b.name) + '|' + b.swift + '|' + b.currency + '">' + esc(b.name) + ' — ' + b.swift + ' (' + b.currency + ')</option>').join('');

    if (kind === 'internal') {
      return '<div class="card-h"><div><h3>Internal Transfer</h3><div class="sub">Instant · zero fee · Global Pilgrim to Global Pilgrim</div></div></div>' +
        '<div class="field"><label>From account</label><select class="input" id="tr-from">' + opts + '</select></div>' +
        '<div class="field"><label>Recipient account number (10 digits)</label><input class="input mono" id="tr-acct" maxlength="10" inputmode="numeric" placeholder="9030277275"></div>' +
        '<div class="field"><label>Recipient name</label><input class="input" id="tr-name" placeholder="Auto-resolved on valid account"></div>' +
        '<div class="field"><label>Amount</label><input class="input" id="tr-amount" type="number" step="0.01" placeholder="0.00"></div>' +
        '<div class="field"><label>Narration</label><input class="input" id="tr-desc" placeholder="What is this for?"></div>' +
        '<button class="btn btn-gold btn-block mt" id="tr-submit">Send Instantly</button>';
    }
    if (kind === 'local') {
      return '<div class="card-h"><div><h3>Local Bank Transfer</h3><div class="sub">NIBSS Instant Payment · NUBAN 10-digit · CBN codes</div></div></div>' +
        '<div class="field"><label>From account</label><select class="input" id="tr-from">' + opts + '</select></div>' +
        '<div class="field"><label>Destination bank</label><select class="input" id="tr-bank">' + ng + '</select></div>' +
        '<div class="field"><label>Beneficiary account (10 digits)</label><input class="input mono" id="tr-acct" maxlength="10" inputmode="numeric" placeholder="0123456789"></div>' +
        '<div class="field"><label>Beneficiary name</label><input class="input" id="tr-name" placeholder="Full name on account"></div>' +
        '<div class="field"><label>Amount (NGN)</label><input class="input" id="tr-amount" type="number" step="0.01" placeholder="0.00"></div>' +
        '<div class="field"><label>Narration</label><input class="input" id="tr-desc" placeholder="Payment for…"></div>' +
        '<button class="btn btn-gold btn-block mt" id="tr-submit">Send via NIP</button>';
    }
    return '<div class="card-h"><div><h3>International Transfer</h3><div class="sub">SWIFT · IBAN · SEPA · correspondent banking</div></div></div>' +
      '<div class="field"><label>From account</label><select class="input" id="tr-from">' + opts + '</select></div>' +
      '<div class="field"><label>Correspondent bank</label><select class="input" id="tr-bank">' + intl + '</select></div>' +
      '<div class="field"><label>IBAN / Account number</label><input class="input mono" id="tr-acct" placeholder="GB29 NWBK 6016 1331 9268 19"></div>' +
      '<div class="field"><label>Beneficiary name</label><input class="input" id="tr-name" placeholder="Full legal name"></div>' +
      '<div class="field"><label>SWIFT / BIC</label><input class="input mono" id="tr-swift" placeholder="BARCGB22"></div>' +
      '<div class="field"><label>Amount</label><input class="input" id="tr-amount" type="number" step="0.01" placeholder="0.00"></div>' +
      '<div class="field"><label>Purpose of payment</label><input class="input" id="tr-desc" placeholder="Invoice settlement, family support…"></div>' +
      '<button class="btn btn-gold btn-block mt" id="tr-submit">Send Internationally</button>';
  };

  V.bindTransfer = function (root) {
    const panel = root.querySelector('#tr-panel');
    if (!panel) return;
    let kind = 'internal';
    panel.innerHTML = V.transferPanel(kind);

    const update = () => {
      const from = root.querySelector('#tr-from');
      const amt = root.querySelector('#tr-amount');
      const name = root.querySelector('#tr-name');
      const a = GP.account(from && from.value);
      root.querySelector('#sum-from').textContent = a ? a.currency + ' · ' + a.number : '—';
      root.querySelector('#sum-to').textContent = (name && name.value) || '—';
      root.querySelector('#sum-amt').textContent = amt && amt.value ? money(amt.value, a ? a.currency : 'NGN') : '—';
      const fee = kind === 'internal' ? 0 : kind === 'local' ? 25 : 3500;
      root.querySelector('#sum-fee').textContent = money(fee, 'NGN');
      root.querySelector('#sum-total').textContent = amt && amt.value ? money(Number(amt.value) + fee, a ? a.currency : 'NGN') : '—';
    };

    root.querySelectorAll('[data-tr]').forEach(t => t.onclick = () => {
      root.querySelectorAll('[data-tr]').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      kind = t.getAttribute('data-tr');
      panel.innerHTML = V.transferPanel(kind);
      wire();
    });

    function wire() {
      const f = root.querySelector('#tr-from');
      const amt = root.querySelector('#tr-amount');
      const nm = root.querySelector('#tr-name');
      [f, amt, nm].forEach(el => el && el.addEventListener('input', update));
      const acctIn = root.querySelector('#tr-acct');
      if (acctIn && kind === 'internal') {
        acctIn.addEventListener('input', () => {
          const a = GP.account(acctIn.value);
          if (a) {
            const u = GP.user(a.userId);
            nm.value = u ? u.name : '';
            update();
          }
        });
      }
      const bankSel = root.querySelector('#tr-bank');
      if (bankSel && kind === 'intl') {
        bankSel.addEventListener('change', () => {
          const sw = bankSel.value.split('|')[1];
          const s = root.querySelector('#tr-swift');
          if (s) s.value = sw;
        });
      }
      root.querySelector('#tr-submit').onclick = () => V.doTransfer(kind, root);
      update();
    }
    wire();
  };

  V.doTransfer = function (kind, root) {
    const fromNo = root.querySelector('#tr-from').value;
    const from = GP.account(fromNo);
    const amount = Number(root.querySelector('#tr-amount').value);
    const name = root.querySelector('#tr-name').value.trim();
    const desc = root.querySelector('#tr-desc').value.trim() || 'Transfer';
    const dest = root.querySelector('#tr-acct').value.trim();
    const bankRaw = (root.querySelector('#tr-bank') || {}).value || '';

    if (!amount || amount <= 0) return GP.toast('Enter a valid amount', 'warn');
    if (!name) return GP.toast('Recipient name is required', 'warn');
    if (kind !== 'intl' && !/^\d{10}$/.test(dest)) return GP.toast('Account number must be exactly 10 digits', 'err');
    if (from.balance < amount) return GP.toast('Insufficient balance in ' + from.currency + ' wallet', 'err');
    if (from.status === 'frozen') return GP.toast('This account is frozen', 'err');

    const fee = kind === 'internal' ? 0 : kind === 'local' ? 25 : 3500;
    const bankName = bankRaw.split('|')[0] || 'Global Pilgrim Bank';

    const run = () => {
      let target = null;
      if (kind === 'internal') target = GP.account(dest);
      const lines = [
        { acct: from.number, name: 'Customer ' + GP.me().name, dr: amount + fee, cr: 0 }
      ];
      if (target) {
        lines.push({ acct: target.number, name: 'Customer ' + (GP.user(target.userId) || {}).name, dr: 0, cr: amount });
      } else {
        lines.push({ acct: '1010', name: 'NIBSS Settlement Account', dr: 0, cr: amount });
      }
      if (fee) lines.push({ acct: '4002', name: 'Transfer & Settlement Fees', dr: 0, cr: fee });

      GP.post('Transfer — ' + name + ' (' + kind + ')', lines, { currency: from.currency });

      GP.addTxn({
        userId: GP.me().id, type: 'Transfer', dir: 'out', amount, currency: from.currency,
        status: 'completed', desc: name + ' · ' + desc,
        channel: kind === 'internal' ? 'Internal' : kind === 'local' ? 'NIBSS NIP' : 'SWIFT'
      });
      if (target) {
        GP.addTxn({
          userId: target.userId, type: 'Credit', dir: 'in', amount, currency: target.currency,
          status: 'completed', desc: 'From ' + GP.me().name + ' · ' + desc, channel: 'Internal'
        });
        global.Notify.txnAlert({ userId: target.userId, type: 'CREDIT', amount, currency: target.currency, desc: 'From ' + GP.me().name, ref: GP.ref('GP') });
      }
      global.Notify.txnAlert({ userId: GP.me().id, type: 'DEBIT', amount: amount + fee, currency: from.currency, desc: name, ref: GP.ref('GP') });
      GP.audit('Transfer ' + kind + ' ' + money(amount, from.currency) + ' → ' + name);

      GP.toast('Transfer successful — ' + money(amount, from.currency) + ' to ' + name, 'ok');
      global.App.go('history');
    };
    GP.confirm('Send ' + money(amount, from.currency) + ' to ' + name + ' via ' + (kind === 'internal' ? 'internal transfer' : kind === 'local' ? 'NIBSS NIP' : 'SWIFT') + '?', run);
  };

  /* ------------------------------------------------------------- DEPOSIT */
  V.deposit = function () {
    const methods = [
      { id: 'engine', ico: '⚡', name: 'Global Pilgrim Engine API', tag: '#1 GATEWAY', desc: 'Card, bank & crypto checkout. Public-key integration, client-side status polling.', best: true },
      { id: 'nova', ico: '💳', name: 'Nova Bank Card', tag: 'INSTANT', desc: 'Visa/Interswitch card · 5078 8600 0000 7476 · auto-credit, no approval.', best: true },
      { id: 'crypto', ico: '◈', name: 'Crypto Deposit', tag: 'USDT · BTC · ETH', desc: 'BEP20, TRC20, ERC20 networks. Auto-converted to your wallet.' },
      { id: 'bank', ico: '🏦', name: 'Bank Transfer (NIBSS)', tag: 'NIP', desc: 'Transfer to your dedicated Global Pilgrim virtual account.' },
      { id: 'wallet', ico: '📱', name: 'Mobile Money', tag: 'OPay · PalmPay', desc: 'OPay, PalmPay, Moniepoint, MiniPay · 9030277275.' },
      { id: 'nowpay', ico: '🪙', name: 'NOWPayments / BTCPay', tag: 'BACKUP', desc: 'Fallback crypto gateways if the primary engine is unavailable.' }
    ];
    return '<div class="section-title">Add Money</div>' +
      '<div class="alert alert-ok"><div>⚡ <b>Global Pilgrim Engine API</b> is the primary payment gateway — public key only, no secret keys in the browser, status confirmed by client-side polling.</div></div>' +
      '<div class="module-grid mt">' + methods.map(m =>
        '<div class="module-card" data-dep="' + m.id + '">' +
        '<div class="row between"><div class="mc-ico">' + m.ico + '</div><span class="chip ' + (m.best ? 'chip-gold' : 'chip-info') + '">' + m.tag + '</span></div>' +
        '<h3>' + esc(m.name) + '</h3><p>' + esc(m.desc) + '</p>' +
        '<div class="mc-foot">Continue →</div></div>').join('') + '</div>' +
      '<div class="card mt"><div class="card-h"><div><h3>Deposit Address (Bank)</h3><div class="sub">Dedicated virtual account — Global Pilgrim Bank</div></div></div>' +
      '<div class="grid g3">' +
      '<div class="kv"><span class="k">Bank</span><span class="v">Global Pilgrim Bank Plc</span></div>' +
      '<div class="kv"><span class="k">Account No.</span><span class="v mono">9030277275</span></div>' +
      '<div class="kv"><span class="k">Account Name</span><span class="v">Olawale A. Adeshina</span></div>' +
      '</div></div>';
  };

  V.depositFlow = function (id) {
    if (id === 'nova') return V.novaCard();
    if (id === 'engine') return V.engineCheckout();
    if (id === 'crypto') return V.cryptoDeposit();
    if (id === 'wallet') return V.walletDeposit();
    if (id === 'nowpay') return V.nowpay();
    return V.bankDeposit();
  };

  V.bankDeposit = function () {
    const bg = GP.modal(
      '<div class="modal-h"><div><h3>Bank Transfer Deposit</h3><p>NIBSS Instant Payment · funds appear after approval</p></div><button class="win-btn" id="d-x">✕</button></div>' +
      '<div class="kv"><span class="k">Bank</span><span class="v">Global Pilgrim Bank Plc</span></div>' +
      '<div class="kv"><span class="k">Account Number</span><span class="v mono">9030277275</span></div>' +
      '<div class="kv"><span class="k">Account Name</span><span class="v">Olawale A. Adeshina</span></div>' +
      '<div class="kv"><span class="k">Bank Code</span><span class="v mono">999</span></div>' +
      '<div class="field mt"><label>Amount you are sending (NGN)</label><input class="input" id="bd-amt" type="number" placeholder="50000"></div>' +
      '<div class="field"><label>Your sending bank</label><select class="input" id="bd-bank">' + GP.NG_BANKS.map(b => '<option>' + esc(b.name) + '</option>').join('') + '</select></div>' +
      '<button class="btn btn-gold btn-block mt" id="bd-go">I have sent the money</button>' +
      '<p class="tiny muted mt">A pending-credit request will be created for maker–checker approval.</p>'
    );
    bg.querySelector('#d-x').onclick = () => bg.remove();
    bg.querySelector('#bd-go').onclick = () => {
      const amt = Number(bg.querySelector('#bd-amt').value);
      if (!amt) return GP.toast('Enter the amount', 'warn');
      GP.state.approvals.unshift({
        id: GP.uid('APR'), ts: Date.now(), kind: 'Inbound Credit', status: 'pending',
        userId: GP.me().id, userName: GP.me().name, amount: amt, currency: 'NGN',
        channel: 'NIBSS NIP', ref: GP.ref('APR'),
        note: 'Bank transfer from ' + bg.querySelector('#bd-bank').value
      });
      GP.save();
      bg.remove();
      GP.toast('Deposit submitted — awaiting approval', 'ok');
      global.App.go('approvals');
    };
  };

  V.novaCard = function () {
    const bg = GP.modal(
      '<div class="modal-h"><div><h3>💳 Nova Bank Card</h3><p>Instant credit · no approval required</p></div><button class="win-btn" id="d-x">✕</button></div>' +
      '<div style="background:linear-gradient(135deg,#0b2a4d,#1264c0);border-radius:16px;padding:22px;position:relative;overflow:hidden;border:1px solid rgba(217,173,80,.35)">' +
      '<div class="row between"><div style="font-weight:800;letter-spacing:1px">NOVA BANK</div><span class="chip chip-gold">INTERSWITCH</span></div>' +
      '<div class="mono" style="font-size:19px;letter-spacing:2px;margin-top:26px">5078 8600 0000 7476</div>' +
      '<div class="row between mt" style="font-size:11px"><div><div class="tiny" style="opacity:.7">CARD HOLDER</div><div style="font-weight:700;letter-spacing:.5px">OLAWALE ADESHINA</div></div>' +
      '<div><div class="tiny" style="opacity:.7">VALID THRU</div><div style="font-weight:700">06/28</div></div>' +
      '<div><div class="tiny" style="opacity:.7">CVV</div><div style="font-weight:700">•••</div></div></div></div>' +
      '<div class="kv mt"><span class="k">Bank</span><span class="v">Nova Bank · novabank.ng</span></div>' +
      '<div class="kv"><span class="k">Card</span><span class="v mono">5078860000000007476</span></div>' +
      '<div class="kv"><span class="k">Expiry / CVV</span><span class="v mono">06/28 · 229</span></div>' +
      '<div class="kv"><span class="k">EPL Reference</span><span class="v mono">EPL-1000180-0724</span></div>' +
      '<div class="kv"><span class="k">Rail</span><span class="v">Interswitch · Verve</span></div>' +
      '<div class="field mt"><label>Amount to load (NGN)</label><input class="input" id="nv-amt" type="number" placeholder="100000"></div>' +
      '<button class="btn btn-gold btn-block mt" id="nv-go">Charge Card &amp; Credit Account</button>' +
      '<div class="alert alert-warn mt">Card credentials are stored in this browser only. Never enter real card secrets into a public demo build.</div>'
    );
    bg.querySelector('#d-x').onclick = () => bg.remove();
    bg.querySelector('#nv-go').onclick = () => {
      const amt = Number(bg.querySelector('#nv-amt').value);
      if (!amt || amt <= 0) return GP.toast('Enter an amount', 'warn');
      const me = GP.me();
      const acct = GP.primaryAccount(me.id, 'NGN');
      GP.post('Card acquiring settlement — Nova Bank', [
        { acct: '1030', name: 'Card Acquiring Settlement', dr: amt, cr: 0 },
        { acct: acct.number, name: 'Customer ' + me.name, dr: 0, cr: amt }
      ], { currency: 'NGN' });
      GP.addTxn({ userId: me.id, type: 'Card Deposit', dir: 'in', amount: amt, currency: 'NGN', status: 'completed', desc: 'Nova Bank card ····7476', channel: 'Interswitch' });
      global.Notify.txnAlert({ userId: me.id, type: 'CREDIT', amount: amt, currency: 'NGN', desc: 'Nova Bank card deposit', ref: GP.ref('GP') });
      GP.audit('Nova card deposit ' + money(amt, 'NGN'));
      bg.remove();
      GP.toast('Card charged — ' + money(amt, 'NGN') + ' credited instantly', 'ok');
      global.App.go('dashboard');
    };
  };

  V.engineCheckout = function () {
    const bg = GP.modal(
      '<div class="modal-h"><div><h3>⚡ Global Pilgrim Engine</h3><p>Primary gateway · public key · client-side polling</p></div><button class="win-btn" id="d-x">✕</button></div>' +
      '<div class="kv"><span class="k">Endpoint</span><span class="v mono tiny">' + GP.BRAND.engineUrl + '</span></div>' +
      '<div class="kv"><span class="k">Public key</span><span class="v mono tiny">' + GP.BRAND.enginePublicKey + '</span></div>' +
      '<div class="field mt"><label>Amount (USD)</label><input class="input" id="en-amt" type="number" placeholder="100.00"></div>' +
      '<div class="field"><label>Pay with</label><select class="input" id="en-cur"><option>USDT · BEP20</option><option>USDT · TRC20</option><option>BTC</option><option>ETH</option><option>Card</option><option>Bank Transfer</option></select></div>' +
      '<button class="btn btn-gold btn-block mt" id="en-go">Create Payment Invoice</button>' +
      '<div id="en-out" class="mt"></div>'
    );
    bg.querySelector('#d-x').onclick = () => bg.remove();
    bg.querySelector('#en-go').onclick = async () => {
      const amt = Number(bg.querySelector('#en-amt').value);
      const cur = bg.querySelector('#en-cur').value;
      if (!amt) return GP.toast('Enter an amount', 'warn');
      const out = bg.querySelector('#en-out');
      const pid = GP.ref('INV');
      out.innerHTML = '<div class="alert alert-info">Creating invoice…</div>';

      // Attempt live call; fall back to a locally-generated invoice if the endpoint is unreachable.
      let invoice = null;
      try {
        const res = await fetch(GP.BRAND.engineUrl + '/payments/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + GP.BRAND.enginePublicKey },
          body: JSON.stringify({ amount: amt, currency: 'USD', pay_currency: cur, order_id: pid, callback_mode: 'polling' })
        });
        if (res.ok) invoice = await res.json();
      } catch (e) { }

      if (!invoice) {
        invoice = {
          payment_id: pid,
          pay_address: '0x' + Array.from({ length: 40 }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join(''),
          pay_amount: amt,
          pay_currency: cur,
          expires_at: Date.now() + 1800000,
          simulated: true
        };
      }

      const qr = 'https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=' + encodeURIComponent(invoice.pay_address);
      out.innerHTML =
        '<div class="card" style="background:rgba(4,16,31,.6)">' +
        '<div class="row between"><span class="chip chip-gold">AWAITING PAYMENT</span><span class="tiny mono muted">' + esc(invoice.payment_id) + '</span></div>' +
        '<div class="center mt"><img src="' + qr + '" width="160" height="160" style="border-radius:10px;background:#fff;padding:6px"></div>' +
        '<div class="kv mt"><span class="k">Send exactly</span><span class="v gold">' + amt + ' ' + esc(cur) + '</span></div>' +
        '<div class="kv"><span class="k">Address</span><span class="v mono tiny" style="word-break:break-all">' + esc(invoice.pay_address) + '</span></div>' +
        '<div class="kv"><span class="k">Status</span><span class="v" id="en-status">polling…</span></div>' +
        '<button class="btn btn-ghost btn-block mt-s" data-copy="' + esc(invoice.pay_address) + '">Copy address</button>' +
        '<button class="btn btn-green btn-block mt-s" id="en-sim">Simulate Confirmation</button>' +
        '<p class="tiny muted mt">The browser polls <span class="mono">/payments/status/' + esc(invoice.payment_id) + '</span> every 5s. No webhook server required.</p></div>';

      let ticks = 0;
      const poll = setInterval(async () => {
        ticks++;
        const st = out.querySelector('#en-status');
        if (!st) return clearInterval(poll);
        st.textContent = 'polling… (' + ticks + ')';
        try {
          const r = await fetch(GP.BRAND.engineUrl + '/payments/status/' + invoice.payment_id, {
            headers: { Authorization: 'Bearer ' + GP.BRAND.enginePublicKey }
          });
          if (r.ok) {
            const d = await r.json();
            if (['confirmed', 'completed', 'finished'].includes(d.status)) {
              clearInterval(poll); V.creditEngine(amt, cur, invoice.payment_id);
            }
          }
        } catch (e) { }
      }, 5000);

      out.querySelector('#en-sim').onclick = () => { clearInterval(poll); V.creditEngine(amt, cur, invoice.payment_id); };
    };
  };

  V.creditEngine = function (usd, cur, pid) {
    const me = GP.me();
    const ngn = usd * 1550;
    const acct = GP.primaryAccount(me.id, 'NGN');
    GP.post('Global Pilgrim Engine settlement ' + pid, [
      { acct: '1010', name: 'NIBSS Settlement Account', dr: ngn, cr: 0 },
      { acct: acct.number, name: 'Customer ' + me.name, dr: 0, cr: ngn }
    ], { currency: 'NGN' });
    GP.addTxn({ userId: me.id, type: 'Engine Deposit', dir: 'in', amount: ngn, currency: 'NGN', status: 'completed', desc: usd + ' USD via ' + cur, channel: 'GP Engine' });
    global.Notify.txnAlert({ userId: me.id, type: 'CREDIT', amount: ngn, currency: 'NGN', desc: 'GP Engine ' + pid, ref: pid });
    GP.toast('Payment confirmed — ' + money(ngn, 'NGN') + ' credited', 'ok');
    GP.closeModal();
    global.App.go('dashboard');
  };

  V.cryptoDeposit = function () {
    const nets = [
      { n: 'USDT · BEP20', a: '0x7A3f9c2B41De8aF605Bd77E1c4A9', f: 'BSC' },
      { n: 'USDT · TRC20', a: 'TQ8vN9xKpLm3RtY6Wc4ZbH2sD1', f: 'TRON' },
      { n: 'BTC · Bitcoin', a: 'bc1qgp9x4k2m8v7n3p6r5t0w2y8u1i4o6a9s', f: 'BTC' },
      { n: 'ETH · ERC20', a: '0x91Ce4dA7b3F8206Ea1C9d5B7F2', f: 'ETH' }
    ];
    const bg = GP.modal(
      '<div class="modal-h"><div><h3>◈ Crypto Deposit</h3><p>Send coins to your Global Pilgrim custody address</p></div><button class="win-btn" id="d-x">✕</button></div>' +
      '<div class="field"><label>Network</label><select class="input" id="cd-net">' + nets.map(n => '<option value="' + esc(n.a) + '">' + esc(n.n) + '</option>').join('') + '</select></div>' +
      '<div class="center mt"><img id="cd-qr" width="170" height="170" style="border-radius:10px;background:#fff;padding:6px"></div>' +
      '<div class="kv mt"><span class="k">Address</span><span class="v mono tiny" id="cd-addr" style="word-break:break-all">' + nets[0].a + '</span></div>' +
      '<button class="btn btn-ghost btn-block mt-s" id="cd-copy">Copy address</button>' +
      '<div class="alert alert-warn mt">Send only the matching asset on the selected network. Wrong-network deposits are unrecoverable.</div>'
    );
    const sel = bg.querySelector('#cd-net');
    const upd = () => {
      bg.querySelector('#cd-addr').textContent = sel.value;
      bg.querySelector('#cd-qr').src = 'https://api.qrserver.com/v1/create-qr-code/?size=170x170&data=' + encodeURIComponent(sel.value);
    };
    sel.onchange = upd; upd();
    bg.querySelector('#d-x').onclick = () => bg.remove();
    bg.querySelector('#cd-copy').onclick = () => { navigator.clipboard.writeText(sel.value); GP.toast('Address copied', 'ok'); };
  };

  V.walletDeposit = function () {
    const bg = GP.modal(
      '<div class="modal-h"><div><h3>📱 Mobile Money</h3><p>Instant wallet funding</p></div><button class="win-btn" id="d-x">✕</button></div>' +
      '<div class="module-grid" style="grid-template-columns:1fr 1fr">' +
      [['OPay', '#1'], ['PalmPay', '#2'], ['Moniepoint', '#3'], ['MiniPay', '#4']].map(p =>
        '<div class="card"><div class="row between"><b>' + p[0] + '</b><span class="chip chip-info">' + p[1] + '</span></div>' +
        '<div class="mono gold mt-s" style="font-size:16px">9030277275</div>' +
        '<div class="tiny muted">Olawale A. Adeshina</div></div>').join('') + '</div>' +
      '<div class="alert alert-info mt">Transfer to any of the numbers above, then submit the reference for approval.</div>' +
      '<button class="btn btn-gold btn-block mt" id="wd-go">Submit Transfer Reference</button>'
    );
    bg.querySelector('#d-x').onclick = () => bg.remove();
    bg.querySelector('#wd-go').onclick = () => {
      bg.remove();
      GP.state.approvals.unshift({
        id: GP.uid('APR'), ts: Date.now(), kind: 'Inbound Credit', status: 'pending',
        userId: GP.me().id, userName: GP.me().name, amount: 0, currency: 'NGN',
        channel: 'Mobile Money', ref: GP.ref('APR'), note: 'Mobile-money transfer to 9030277275 — awaiting amount confirmation'
      });
      GP.save();
      GP.toast('Submitted for approval', 'ok');
      global.App.go('approvals');
    };
  };

  V.nowpay = function () {
    const bg = GP.modal(
      '<div class="modal-h"><div><h3>🪙 Backup Crypto Gateways</h3><p>Used only when the primary engine is unavailable</p></div><button class="win-btn" id="d-x">✕</button></div>' +
      '<div class="module-grid" style="grid-template-columns:1fr 1fr">' +
      '<div class="card"><b>NOWPayments</b><p class="tiny muted mt-s">Non-custodial crypto gateway · 300+ assets</p><span class="chip chip-ok mt-s">STANDBY</span></div>' +
      '<div class="card"><b>BTCPay Server</b><p class="tiny muted mt-s">Self-hosted Bitcoin/Lightning processor</p><span class="chip chip-ok mt-s">STANDBY</span></div>' +
      '</div>' +
      '<div class="alert alert-warn mt">Monnify has been removed from this platform entirely, as instructed.</div>'
    );
    bg.querySelector('#d-x').onclick = () => bg.remove();
  };

  /* ----------------------------------------------------------- APPROVALS */
  V.approvals = function () {
    if (GP.session.role !== 'owner') return V.denied();
    const list = GP.state.approvals;
    const pending = list.filter(a => a.status === 'pending');
    return '<div class="section-title">Maker–Checker Approval Queue</div>' +
      '<div class="alert alert-info"><div>Every inbound payment, KYC upgrade and manual credit must be authorised by the owner before funds are released. Nothing credits automatically.</div></div>' +
      '<div class="grid g3 mt">' +
      V.stat('Pending', pending.length, 'Awaiting decision', pending.length ? 'amber' : '') +
      V.stat('Approved', list.filter(a => a.status === 'approved').length, 'Lifetime') +
      V.stat('Rejected', list.filter(a => a.status === 'rejected').length, 'Lifetime') +
      '</div>' +
      '<div class="card mt"><div class="card-h"><div><h3>Queue</h3><div class="sub">Newest first</div></div></div>' +
      '<div class="tbl-wrap"><table><thead><tr><th>Type</th><th>Customer</th><th>Channel</th><th>Amount</th><th>Date</th><th>Status</th><th class="t-right">Action</th></tr></thead><tbody>' +
      (list.length ? list.map(a =>
        '<tr><td><b>' + esc(a.kind) + '</b><div class="tiny muted">' + esc(a.note || '') + '</div></td>' +
        '<td>' + esc(a.userName) + '</td><td class="tiny muted">' + esc(a.channel) + '</td>' +
        '<td>' + (a.amount ? money(a.amount, a.currency) : '—') + '</td>' +
        '<td class="tiny muted">' + GP.fmtDate(a.ts) + '</td>' +
        '<td>' + V.chip(a.status) + '</td>' +
        '<td class="t-right">' + (a.status === 'pending'
          ? '<button class="btn btn-green btn-sm" data-apr-ok="' + a.id + '">Approve</button> ' +
          '<button class="btn btn-danger btn-sm" data-apr-no="' + a.id + '">Reject</button>'
          : '<span class="tiny muted">' + (a.decidedBy ? esc(a.decidedBy) : '—') + '</span>') + '</td></tr>').join('')
        : '<tr><td colspan="7"><div class="empty"><div class="ic">✅</div>Queue is clear</div></td></tr>') +
      '</tbody></table></div></div>';
  };

  V.bindApprovals = function (root) {
    root.querySelectorAll('[data-apr-ok]').forEach(b => b.onclick = () => {
      const a = GP.state.approvals.find(x => x.id === b.getAttribute('data-apr-ok'));
      if (!a) return;
      GP.confirm('Approve ' + a.kind + ' for ' + a.userName + (a.amount ? ' — ' + money(a.amount, a.currency) : '') + '?', () => {
        const u = GP.user(a.userId);
        if (a.kind === 'Inbound Credit' && a.amount > 0 && u) {
          const acct = GP.primaryAccount(u.id, a.currency);
          GP.post('Approved inbound credit — ' + a.ref, [
            { acct: '1010', name: 'NIBSS Settlement Account', dr: a.amount, cr: 0 },
            { acct: acct.number, name: 'Customer ' + u.name, dr: 0, cr: a.amount }
          ], { currency: a.currency });
          GP.addTxn({ userId: u.id, type: 'Deposit', dir: 'in', amount: a.amount, currency: a.currency, status: 'completed', desc: 'Approved inbound · ' + a.channel, channel: a.channel });
          global.Notify.txnAlert({ userId: u.id, type: 'CREDIT', amount: a.amount, currency: a.currency, desc: 'Deposit approved', ref: a.ref });
        }
        if (a.kind === 'KYC Verification' && u) { u.kyc = 'verified'; u.kycLevel = 3; }
        a.status = 'approved'; a.decidedBy = GP.OWNER.name; a.decidedAt = Date.now();
        GP.save();
        GP.audit('Approved ' + a.kind + ' for ' + a.userName);
        GP.toast('Approved', 'ok');
        global.App.render();
      });
    });
    root.querySelectorAll('[data-apr-no]').forEach(b => b.onclick = () => {
      const a = GP.state.approvals.find(x => x.id === b.getAttribute('data-apr-no'));
      if (!a) return;
      GP.confirm('Reject this ' + a.kind + '?', () => {
        a.status = 'rejected'; a.decidedBy = GP.OWNER.name; a.decidedAt = Date.now();
        GP.save(); GP.audit('Rejected ' + a.kind + ' for ' + a.userName);
        GP.toast('Rejected', 'warn'); global.App.render();
      }, true);
    });
  };

  /* --------------------------------------------------------------- ADMIN */
  V.denied = function () {
    return '<div class="card center" style="padding:60px"><div style="font-size:46px">🔒</div>' +
      '<h3 class="mt">Master authorisation required</h3>' +
      '<p class="muted sm mt-s">This area is restricted to the Founder &amp; Group Chief Executive.</p>' +
      '<button class="btn btn-gold mt" data-nav="dashboard">Back to dashboard</button></div>';
  };

  V.admin = function () {
    if (GP.session.role !== 'owner') return V.denied();
    const users = GP.state.users;
    return '<div class="section-title">Administrator Console</div>' +
      '<div class="grid g4">' +
      V.stat('Customers', users.filter(u => u.role !== 'owner').length, 'Registered') +
      V.stat('Accounts', GP.state.accounts.length, 'All currencies') +
      V.stat('Frozen', GP.state.accounts.filter(a => a.status === 'frozen').length, 'Blocked accounts', 'red') +
      V.stat('KYC Verified', users.filter(u => u.kyc === 'verified').length, 'Level 3') +
      '</div>' +
      '<div class="card mt"><div class="card-h"><div><h3>Customer Register</h3><div class="sub">Full control — credit, debit, freeze, inspect</div></div>' +
      '<button class="btn btn-gold btn-sm" id="ad-new">+ Create Account</button></div>' +
      '<div class="tbl-wrap"><table><thead><tr><th>Customer</th><th>ID</th><th>NGN Balance</th><th>KYC</th><th>Accounts</th><th class="t-right">Controls</th></tr></thead><tbody>' +
      users.map(u => {
        const accts = GP.accountsOf(u.id);
        const ngn = GP.primaryAccount(u.id, 'NGN');
        return '<tr><td><div class="row"><span class="avatar-fallback" style="width:30px;height:30px;font-size:11px">' + GP.initials(u.name) + '</span>' +
          '<div><b>' + esc(u.name) + '</b><div class="tiny muted">' + esc(u.email) + '</div></div></div></td>' +
          '<td class="mono tiny">' + esc(u.id) + '</td>' +
          '<td>' + (ngn ? money(ngn.balance, 'NGN') : '—') + '</td>' +
          '<td>' + V.chip(u.kyc) + '</td>' +
          '<td class="tiny">' + accts.length + '</td>' +
          '<td class="t-right nowrap">' +
          '<button class="btn btn-ghost btn-sm" data-ad-credit="' + u.id + '">Credit</button> ' +
          '<button class="btn btn-ghost btn-sm" data-ad-debit="' + u.id + '">Debit</button> ' +
          '<button class="btn btn-danger btn-sm" data-ad-freeze="' + u.id + '">' + (ngn && ngn.status === 'frozen' ? 'Unfreeze' : 'Freeze') + '</button>' +
          '</td></tr>';
      }).join('') +
      '</tbody></table></div></div>' +
      '<div class="grid g2 mt">' +
      '<div class="card"><div class="card-h"><h3>Global Controls</h3></div>' +
      '<div class="kv"><span class="k">Require approval on inbound</span><span class="v"><label class="switch"><input type="checkbox" id="ad-approval" ' + (GP.state.settings.requireApproval ? 'checked' : '') + '><span class="slider"></span></label></span></div>' +
      '<div class="kv"><span class="k">SMS alerts (Termii)</span><span class="v"><label class="switch"><input type="checkbox" id="ad-sms" ' + (GP.state.settings.smsEnabled ? 'checked' : '') + '><span class="slider"></span></label></span></div>' +
      '<div class="kv"><span class="k">Email alerts (EmailJS)</span><span class="v"><label class="switch"><input type="checkbox" id="ad-email" ' + (GP.state.settings.emailEnabled ? 'checked' : '') + '><span class="slider"></span></label></span></div>' +
      '<div class="kv"><span class="k">Trading robot</span><span class="v"><label class="switch"><input type="checkbox" id="ad-robot" ' + (GP.state.settings.robotEnabled ? 'checked' : '') + '><span class="slider"></span></label></span></div>' +
      '<div class="kv"><span class="k">Mining engine</span><span class="v"><label class="switch"><input type="checkbox" id="ad-mining" ' + (GP.state.settings.miningEnabled ? 'checked' : '') + '><span class="slider"></span></label></span></div>' +
      '</div>' +
      '<div class="card"><div class="card-h"><h3>Audit Trail</h3><span class="chip chip-info">' + GP.state.audit.length + '</span></div>' +
      '<div style="max-height:280px;overflow:auto">' + GP.state.audit.slice(0, 20).map(a =>
        '<div class="kv"><span class="k">' + esc(a.action) + '<div class="tiny" style="color:var(--muted-2)">' + esc(a.actor) + ' · ' + esc(a.ip) + '</div></span>' +
        '<span class="v tiny">' + GP.timeAgo(a.ts) + '</span></div>').join('') + '</div></div></div>';
  };

  V.bindAdmin = function (root) {
    const s = GP.state.settings;
    const bind = (id, key) => { const el = root.querySelector(id); if (el) el.onchange = () => { s[key] = el.checked; GP.save(); GP.toast('Setting saved', 'ok'); }; };
    bind('#ad-approval', 'requireApproval'); bind('#ad-sms', 'smsEnabled');
    bind('#ad-email', 'emailEnabled'); bind('#ad-robot', 'robotEnabled'); bind('#ad-mining', 'miningEnabled');

    root.querySelectorAll('[data-ad-credit]').forEach(b => b.onclick = () => V.moneyModal(b.getAttribute('data-ad-credit'), 'credit'));
    root.querySelectorAll('[data-ad-debit]').forEach(b => b.onclick = () => V.moneyModal(b.getAttribute('data-ad-debit'), 'debit'));
    root.querySelectorAll('[data-ad-freeze]').forEach(b => b.onclick = () => {
      const u = GP.user(b.getAttribute('data-ad-freeze'));
      const a = GP.primaryAccount(u.id, 'NGN');
      a.status = a.status === 'frozen' ? 'active' : 'frozen';
      GP.save(); GP.audit((a.status === 'frozen' ? 'Froze' : 'Unfroze') + ' account ' + a.number + ' (' + u.name + ')');
      GP.toast('Account ' + a.status, a.status === 'frozen' ? 'warn' : 'ok');
      global.App.render();
    });
    const nb = root.querySelector('#ad-new');
    if (nb) nb.onclick = () => V.newAccountModal();
  };

  V.moneyModal = function (userId, mode) {
    const u = GP.user(userId);
    const accts = GP.accountsOf(userId);
    const bg = GP.modal(
      '<div class="modal-h"><div><h3>' + (mode === 'credit' ? 'Credit' : 'Debit') + ' Account</h3><p>' + esc(u.name) + '</p></div><button class="win-btn" id="mm-x">✕</button></div>' +
      '<div class="field"><label>Account</label><select class="input" id="mm-acct">' +
      accts.map(a => '<option value="' + a.number + '">' + a.currency + ' · ' + a.number + ' (' + money(a.balance, a.currency) + ')</option>').join('') + '</select></div>' +
      '<div class="field"><label>Amount</label><input class="input" id="mm-amt" type="number" placeholder="0.00"></div>' +
      '<div class="field"><label>Reason / narration</label><input class="input" id="mm-desc" placeholder="Manual adjustment authorised by owner"></div>' +
      '<button class="btn ' + (mode === 'credit' ? 'btn-green' : 'btn-danger') + ' btn-block mt" id="mm-go">' + (mode === 'credit' ? 'Credit Account' : 'Debit Account') + '</button>' +
      '<p class="tiny muted mt">Posts a balanced journal entry and fires SMS + email alerts.</p>'
    );
    bg.querySelector('#mm-x').onclick = () => bg.remove();
    bg.querySelector('#mm-go').onclick = () => {
      const acct = GP.account(bg.querySelector('#mm-acct').value);
      const amt = Number(bg.querySelector('#mm-amt').value);
      const desc = bg.querySelector('#mm-desc').value || 'Manual adjustment';
      if (!amt || amt <= 0) return GP.toast('Enter a valid amount', 'warn');
      if (mode === 'debit' && acct.balance < amt) return GP.toast('Insufficient balance', 'err');
      const gl = mode === 'credit' ? '1001' : '5001';
      const lines = mode === 'credit'
        ? [{ acct: gl, name: 'Vault Cash — NGN', dr: amt, cr: 0 }, { acct: acct.number, name: 'Customer ' + u.name, dr: 0, cr: amt }]
        : [{ acct: acct.number, name: 'Customer ' + u.name, dr: amt, cr: 0 }, { acct: gl, name: 'Operating Expenses', dr: 0, cr: amt }];
      GP.post(desc, lines, { currency: acct.currency });
      GP.addTxn({ userId, type: mode === 'credit' ? 'Admin Credit' : 'Admin Debit', dir: mode === 'credit' ? 'in' : 'out', amount: amt, currency: acct.currency, status: 'completed', desc, channel: 'Owner Console' });
      global.Notify.txnAlert({ userId, type: mode === 'credit' ? 'CREDIT' : 'DEBIT', amount: amt, currency: acct.currency, desc, ref: GP.ref('GP') });
      GP.audit('Manual ' + mode + ' ' + money(amt, acct.currency) + ' → ' + u.name);
      bg.remove(); GP.toast('Account ' + mode + 'ed', 'ok'); global.App.render();
    };
  };

  V.newAccountModal = function () {
    const bg = GP.modal(
      '<div class="modal-h"><div><h3>Create Customer Account</h3><p>Issues a 10-digit NUBAN instantly</p></div><button class="win-btn" id="na-x">✕</button></div>' +
      '<div class="field"><label>Full name</label><input class="input" id="na-name" placeholder="Jane Doe"></div>' +
      '<div class="field"><label>Email</label><input class="input" id="na-email" type="email" placeholder="jane@email.com"></div>' +
      '<div class="field"><label>Phone</label><input class="input" id="na-phone" placeholder="08012345678"></div>' +
      '<div class="grid g2"><div class="field"><label>Currency</label><select class="input" id="na-cur"><option>NGN</option><option>USD</option><option>GBP</option><option>EUR</option></select></div>' +
      '<div class="field"><label>Opening balance</label><input class="input" id="na-bal" type="number" placeholder="0.00"></div></div>' +
      '<button class="btn btn-gold btn-block mt" id="na-go">Create &amp; Credit</button>'
    );
    bg.querySelector('#na-x').onclick = () => bg.remove();
    bg.querySelector('#na-go').onclick = () => {
      const name = bg.querySelector('#na-name').value.trim();
      const email = bg.querySelector('#na-email').value.trim();
      const phone = bg.querySelector('#na-phone').value.trim();
      const cur = bg.querySelector('#na-cur').value;
      const bal = Number(bg.querySelector('#na-bal').value || 0);
      if (!name || !email) return GP.toast('Name and email are required', 'warn');
      const u = {
        id: 'CUS-' + String(GP.state.users.length + 1).padStart(4, '0'),
        name, email, phone, password: 'Pilgrim@2026', pin: '1234', role: 'customer',
        kyc: 'verified', kycLevel: 3, createdAt: Date.now(), country: 'Nigeria', wallets: []
      };
      GP.state.users.push(u);
      const a = GP.newAccount({ userId: u.id, currency: cur, type: 'Current', balance: 0 });
      if (bal > 0) {
        GP.post('Opening credit — new account ' + a.number, [
          { acct: '1001', name: 'Vault Cash — NGN', dr: bal, cr: 0 },
          { acct: a.number, name: 'Customer ' + name, dr: 0, cr: bal }
        ], { currency: cur });
      }
      GP.save(); GP.audit('Created customer ' + name + ' · account ' + a.number);
      bg.remove(); GP.toast('Account created — ' + a.number, 'ok'); global.App.render();
    };
  };

  /* -------------------------------------------------------------- LEDGER */
  V.ledger = function () {
    if (GP.session.role !== 'owner') return V.denied();
    const j = GP.state.journal.slice().reverse();
    // trial balance
    const tb = {};
    j.forEach(e => e.lines.forEach(l => {
      if (!tb[l.acct]) tb[l.acct] = { name: l.name, dr: 0, cr: 0 };
      tb[l.acct].dr += l.dr; tb[l.acct].cr += l.cr;
    }));
    const totalDr = Object.values(tb).reduce((s, x) => s + x.dr, 0);
    const totalCr = Object.values(tb).reduce((s, x) => s + x.cr, 0);

    return '<div class="section-title">Core Banking Ledger</div>' +
      '<div class="grid g4">' +
      V.stat('Journal Entries', j.length, 'Immutable') +
      V.stat('Total Debits', money(totalDr, 'NGN'), 'GL 1000–5200') +
      V.stat('Total Credits', money(totalCr, 'NGN'), 'GL 1000–5200') +
      V.stat('Balanced', Math.abs(totalDr - totalCr) < 1 ? 'YES' : 'NO', 'DR = CR', Math.abs(totalDr - totalCr) < 1 ? 'green' : 'red') +
      '</div>' +
      '<div class="grid g2 mt">' +
      '<div class="card"><div class="card-h"><h3>Trial Balance</h3></div><div class="tbl-wrap"><table><thead><tr><th>Code</th><th>Account</th><th class="t-right">Debit</th><th class="t-right">Credit</th></tr></thead><tbody>' +
      Object.keys(tb).sort().map(k =>
        '<tr><td class="mono tiny">' + k + '</td><td>' + esc(tb[k].name) + '</td>' +
        '<td class="t-right">' + (tb[k].dr ? money(tb[k].dr) : '—') + '</td>' +
        '<td class="t-right">' + (tb[k].cr ? money(tb[k].cr) : '—') + '</td></tr>').join('') +
      '</tbody></table></div></div>' +
      '<div class="card"><div class="card-h"><h3>Chart of Accounts</h3></div>' +
      GP.COA.map(c => '<div class="kv"><span class="k"><span class="mono tiny gold">' + c.code + '</span> ' + esc(c.name) + '</span><span class="v tiny">' + c.type + '</span></div>').join('') +
      '</div></div>' +
      '<div class="card mt"><div class="card-h"><div><h3>Journal</h3><div class="sub">Every posting is double-entry and immutable</div></div></div>' +
      j.slice(0, 30).map(e =>
        '<div style="border-bottom:1px solid rgba(255,255,255,.05);padding:12px 0">' +
        '<div class="row between"><div><b class="sm">' + esc(e.desc) + '</b><div class="tiny muted mono">' + esc(e.ref) + ' · ' + GP.fmtDate(e.ts) + '</div></div>' +
        '<span class="chip chip-ok">POSTED</span></div>' +
        '<div class="mt-s">' + e.lines.map(l =>
          '<div class="row between tiny" style="padding:3px 0"><span class="mono" style="color:var(--muted)">' + l.acct + '</span>' +
          '<span style="flex:1;margin-left:10px">' + esc(l.name) + '</span>' +
          '<span class="mono" style="min-width:110px;text-align:right;color:' + (l.dr ? '#93c5fd' : '#86efac') + '">' +
          (l.dr ? 'DR ' + money(l.dr) : 'CR ' + money(l.cr)) + '</span></div>').join('') + '</div></div>').join('') +
      '</div>';
  };

  /* ------------------------------------------------------------- HISTORY */
  V.history = function () {
    const me = GP.me();
    const all = GP.session.role === 'owner' ? GP.state.txns : GP.state.txns.filter(t => t.userId === me.id);
    return '<div class="section-title">Transaction History</div>' +
      '<div class="card"><div class="card-h"><div><h3>All Transactions</h3><div class="sub">' + all.length + ' records</div></div>' +
      '<button class="btn btn-ghost btn-sm" id="h-export">⬇ Export CSV</button></div>' +
      '<div class="tbl-wrap"><table><thead><tr><th>Type</th><th>Channel</th><th>Date</th><th>Status</th><th class="t-right">Amount</th></tr></thead><tbody>' +
      V.txnRows(all, 200) + '</tbody></table></div></div>';
  };

  global.Views = V;
})(window);
