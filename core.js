/* ==========================================================================
   GLOBAL PILGRIM GROUP — CORE ENGINE
   Pure client-side. No Node. No server. No Monnify.
   State · Ledger · Chart of Accounts · Banks · Auth (TOTP) · Utilities
   ========================================================================== */
(function (global) {
  'use strict';

  const STORE_KEY = 'gp_ecosystem_v1';
  const SESSION_KEY = 'gp_session_v1';
  const TOTP_SECRET = 'GPILGRIMBANKPLC2';
  const BACKUP_KEY = 'GP-2510009707826';

  /* ---------------------------------------------------------------- OWNER */
  const OWNER = {
    id: 'CUS-0001',
    name: 'Olawale Abdul-ganiyu Adeshina',
    first: 'Olawale',
    last: 'Adeshina',
    phone: '09030277275',
    phoneIntl: '+2349030277275',
    email: 'adegan95@gmail.com',
    email2: 'olawalzte@gmail.com',
    tin: '2510009707826',
    bvn: '22203477535',
    nin: '87142812384',
    address: '14 Ekere Street, Ijesa, Lagos, Nigeria',
    city: 'Lagos',
    state: 'Lagos',
    country: 'Nigeria',
    role: 'owner',
    password: 'Adegan95@2026',
    pin: '2026',
    photo: 'assets/owner-portrait.jpg'
  };

  const BRAND = {
    group: 'Global Pilgrim Group',
    tagline: 'Innovating for a Better Tomorrow',
    motto: 'Together for a Greater World',
    bank: 'Global Pilgrim Bank Plc',
    bankCode: '999',
    swift: 'GPBBNGLA',
    engine: 'Global Pilgrim Engine API',
    engineUrl: 'https://api.globalpilgrimengine.com/v1',
    enginePublicKey: 'gp_pk_live_9f2c41ab7d6e58c3',
    subsidiaries: [
      'Global Pilgrim Bank Plc',
      'Adegan Global Enterprise',
      'Pine Tree Solutions',
      'Adegan Automobile & Green Energy'
    ],
    support: 'support@globalpilgrim.group'
  };

  /* ---------------------------------------------------------------- BANKS */
  const NG_BANKS = [
    ['Access Bank', '044', '000014', 'ABNGNGLA'],
    ['Citibank Nigeria', '023', '000009', 'CITINGLA'],
    ['Ecobank Nigeria', '050', '000010', 'ECOCNGLA'],
    ['Fidelity Bank', '070', '000013', 'FIDTNGLA'],
    ['First Bank of Nigeria', '011', '000016', 'FBNINGLA'],
    ['First City Monument Bank', '214', '000003', 'FCMBNGLA'],
    ['Globus Bank', '103', '000027', 'GLOTNGLA'],
    ['Guaranty Trust Bank', '058', '000013', 'GTBINGLA'],
    ['Heritage Bank', '030', '000020', 'HETBNGLA'],
    ['Jaiz Bank', '301', '000006', 'JAIZNGLA'],
    ['Keystone Bank', '082', '000002', 'KEYSNGLA'],
    ['Lotus Bank', '303', '000029', 'LOTUNGLA'],
    ['Optimus Bank', '107', '000036', 'OPTINGLA'],
    ['Parallex Bank', '104', '000030', 'PARLNGLA'],
    ['Polaris Bank', '076', '000008', 'POLRNGLA'],
    ['PremiumTrust Bank', '105', '000031', 'PRETNGLA'],
    ['Providus Bank', '101', '000023', 'PROVNGLA'],
    ['Stanbic IBTC Bank', '221', '000012', 'SBICNGLA'],
    ['Standard Chartered', '068', '000021', 'SCBLNGLA'],
    ['Sterling Bank', '232', '000001', 'NAMENGLA'],
    ['SunTrust Bank', '100', '000022', 'SUTGNGLA'],
    ['Taj Bank', '302', '000026', 'TAJBNGLA'],
    ['Titan Trust Bank', '102', '000025', 'TITNNGLA'],
    ['Union Bank of Nigeria', '032', '000018', 'UBNINGLA'],
    ['United Bank for Africa', '033', '000004', 'UNAFNGLA'],
    ['Unity Bank', '215', '000011', 'UNTHNGLA'],
    ['Wema Bank', '035', '000017', 'WEMANGLA'],
    ['Zenith Bank', '057', '000015', 'ZEIBNGLA'],
    ['Kuda Microfinance Bank', '090267', '50211', 'KUDAINGLA'],
    ['Moniepoint MFB', '50515', '50515', 'MONINGLA'],
    ['OPay Digital Services', '999992', '999992', 'OPAYNGLA'],
    ['PalmPay', '999991', '999991', 'PALMNGLA'],
    ['FairMoney MFB', '51318', '51318', 'FAIRNGLA'],
    ['Carbon MFB', '565', '565', 'CARNNGLA'],
    ['VFD MFB', '090110', '566', 'VFDBNGLA'],
    ['Sparkle MFB', '51310', '51310', 'SPRKNGLA'],
    ['Rubies MFB', '125', '51304', 'RUBINGLA'],
    ['9 Payment Service Bank', '120001', '120001', '9PSBNGLA'],
    ['Hope Payment Service Bank', '120002', '120002', 'HOPENGLA'],
    ['MoMo Payment Service Bank', '120003', '120003', 'MOMONGLA'],
    ['SmartCash PSB', '120004', '120004', 'SMARNGLA'],
    ['Paga', '100002', '100002', 'PAGANGLA'],
    ['eTranzact', '100006', '100006', 'ETRZNGLA'],
    ['FirstMonie', '100014', '100014', 'FIRSTNGLA'],
    ['Paystack-Titan', '100039', '100039', 'PAYSNGLA'],
    ['Global Pilgrim Bank', '999', '999999', 'GPBBNGLA']
  ].map(b => ({ name: b[0], code: b[1], nip: b[2], swift: b[3], country: 'NG' }));

  const INTL_BANKS = [
    ['JPMorgan Chase', 'CHASUS33', 'USD', 'United States'],
    ['Bank of America', 'BOFAUS3N', 'USD', 'United States'],
    ['Citibank N.A.', 'CITIUS33', 'USD', 'United States'],
    ['Wells Fargo', 'WFBIUS6S', 'USD', 'United States'],
    ['Barclays Bank', 'BARCGB22', 'GBP', 'United Kingdom'],
    ['HSBC UK', 'HBUKGB4B', 'GBP', 'United Kingdom'],
    ['Lloyds Bank', 'LOYDGB2L', 'GBP', 'United Kingdom'],
    ['Deutsche Bank', 'DEUTDEFF', 'EUR', 'Germany'],
    ['BNP Paribas', 'BNPAFRPP', 'EUR', 'France'],
    ['Emirates NBD', 'EBILAEAD', 'AED', 'UAE'],
    ['Standard Chartered HK', 'SCBLHKHH', 'HKD', 'Hong Kong'],
    ['DBS Bank', 'DBSSSGSG', 'SGD', 'Singapore'],
    ['Mizuho Bank', 'MHCBJPJT', 'JPY', 'Japan'],
    ['Royal Bank of Canada', 'ROYCCAT2', 'CAD', 'Canada'],
    ['Global Pilgrim Bank Plc', 'GPBBNGLA', 'NGN', 'Nigeria']
  ].map(b => ({ name: b[0], swift: b[1], currency: b[2], country: b[3] }));

  const CURRENCIES = {
    NGN: { symbol: '₦', name: 'Nigerian Naira', flag: '🇳🇬', decimals: 2 },
    USD: { symbol: '$', name: 'US Dollar', flag: '🇺🇸', decimals: 2 },
    GBP: { symbol: '£', name: 'Pound Sterling', flag: '🇬🇧', decimals: 2 },
    EUR: { symbol: '€', name: 'Euro', flag: '🇪🇺', decimals: 2 },
    CNY: { symbol: '¥', name: 'Chinese Yuan', flag: '🇨🇳', decimals: 2 }
  };

  /* --------------------------------------------------- CHART OF ACCOUNTS */
  const COA = [
    { code: '1001', name: 'Vault Cash — NGN', type: 'Asset' },
    { code: '1002', name: 'Vault Cash — FX', type: 'Asset' },
    { code: '1010', name: 'NIBSS Settlement Account', type: 'Asset' },
    { code: '1020', name: 'Crypto Custody Wallet', type: 'Asset' },
    { code: '1030', name: 'Card Acquiring Settlement', type: 'Asset' },
    { code: '2001', name: 'Customer Deposits — NGN', type: 'Liability' },
    { code: '2002', name: 'Customer Deposits — FX', type: 'Liability' },
    { code: '2010', name: 'Pending Inbound Credits', type: 'Liability' },
    { code: '2020', name: 'Trading Capital Pool', type: 'Liability' },
    { code: '3001', name: 'Share Capital', type: 'Equity' },
    { code: '3010', name: 'Retained Earnings', type: 'Equity' },
    { code: '4001', name: 'Trading Income', type: 'Income' },
    { code: '4002', name: 'Transfer & Settlement Fees', type: 'Income' },
    { code: '4003', name: 'Mining Revenue', type: 'Income' },
    { code: '4004', name: 'Card & Gateway Fees', type: 'Income' },
    { code: '5001', name: 'Operating Expenses', type: 'Expense' },
    { code: '5002', name: 'Payouts & Remittances', type: 'Expense' },
    { code: '5200', name: 'Partner Commissions', type: 'Expense' }
  ];

  /* -------------------------------------------------------------- HELPERS */
  const uid = (p = 'ID') => p + '-' + Math.random().toString(36).slice(2, 7).toUpperCase() + Date.now().toString(36).slice(-4).toUpperCase();
  const ref = (p = 'GP') => p + '-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Number(n || 0);
  const round2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const money = (n, cur = 'NGN') => {
    const c = CURRENCIES[cur] || CURRENCIES.NGN;
    return c.symbol + round2(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  const fmtDate = ts => new Date(ts).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const fmtDay = ts => new Date(ts).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeAgo = ts => {
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 60) return s + 's ago';
    if (s < 3600) return Math.floor(s / 60) + 'm ago';
    if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    return Math.floor(s / 86400) + 'd ago';
  };
  const initials = n => String(n || 'GP').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const acctNo = () => String(Math.floor(1e9 + Math.random() * 9e9)).slice(0, 10);
  const mask = s => String(s || '').replace(/.(?=.{4})/g, '•');

  /* ---------------------------------------------------------------- STATE */
  let S = null;

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { console.warn('state load failed', e); }
    return null;
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
    catch (e) { console.warn('state save failed', e); }
  }
  function reset() {
    localStorage.removeItem(STORE_KEY);
    localStorage.removeItem(SESSION_KEY);
    location.reload();
  }

  /* ----------------------------------------------------------------- SEED */
  function seed() {
    const now = Date.now();
    const day = 86400000;

    const people = [
      ['Chinedu Okafor', 'chinedu.okafor@gmail.com', '08123456789', '8123456789', 4820000],
      ['Aisha Bello', 'aisha.bello@yahoo.com', '08234567890', '8234567890', 1275000],
      ['Emeka Nwosu', 'emeka.nwosu@gmail.com', '08345678901', '8345678901', 890000],
      ['Fatima Yusuf', 'fatima.yusuf@outlook.com', '08456789012', '8456789012', 2340000],
      ['Tunde Adeyemi', 'tunde.adeyemi@gmail.com', '08567890123', '8567890123', 640000],
      ['Grace Mensah', 'grace.mensah@gmail.com', '08678901234', '8678901234', 3150000]
    ];

    const users = [{
      id: OWNER.id, name: OWNER.name, email: OWNER.email, phone: OWNER.phone,
      password: OWNER.password, pin: OWNER.pin, role: 'owner',
      kyc: 'verified', kycLevel: 3, createdAt: now - day * 420,
      address: OWNER.address, country: 'Nigeria', dob: '1994-05-12',
      photo: OWNER.photo, tin: OWNER.tin, bvn: OWNER.bvn, nin: OWNER.nin,
      wallets: []
    }];

    people.forEach((p, i) => {
      users.push({
        id: 'CUS-' + String(i + 2).padStart(4, '0'),
        name: p[0], email: p[1], phone: p[2],
        password: 'Pilgrim@2026', pin: '1234', role: 'customer',
        kyc: i < 4 ? 'verified' : (i === 4 ? 'pending' : 'unverified'),
        kycLevel: i < 4 ? 3 : 1,
        createdAt: now - day * (300 - i * 30),
        address: pick(['Lagos', 'Abuja', 'Port Harcourt', 'Kano', 'Ibadan']) + ', Nigeria',
        country: 'Nigeria', dob: '199' + (i % 9) + '-0' + ((i % 9) + 1) + '-15',
        photo: null, wallets: []
      });
    });

    const accounts = [];
    const mk = (userId, number, currency, type, balance, status) => accounts.push({
      id: uid('ACC'), userId, number, currency, type, balance: round2(balance),
      status: status || 'active', openedAt: now - day * 200, bank: 'Global Pilgrim Bank'
    });

    mk(OWNER.id, '9030277275', 'NGN', 'Vault / Current', 184502500, 'active');
    mk(OWNER.id, '9030277276', 'USD', 'FX Sub-wallet', 412800.55, 'active');
    mk(OWNER.id, '9030277277', 'GBP', 'FX Sub-wallet', 96850.20, 'active');
    mk(OWNER.id, '9030277278', 'EUR', 'FX Sub-wallet', 74320.00, 'active');

    people.forEach((p, i) => {
      mk(users[i + 1].id, p[3], 'NGN', 'Current', p[4], i === 5 ? 'frozen' : 'active');
      if (i < 3) mk(users[i + 1].id, String(Number(p[3]) + 1000), 'USD', 'FX Sub-wallet', 1200 + i * 3400, 'active');
    });

    const txns = [];
    const tx = (userId, type, dir, amount, cur, status, desc, channel, ago) => txns.push({
      id: uid('TX'), userId, type, dir, amount: round2(amount), currency: cur,
      status, desc, channel, ts: now - ago, ref: ref('GP')
    });

    tx(OWNER.id, 'Deposit', 'in', 25000000, 'NGN', 'completed', 'Inbound settlement — NIBSS', 'NIBSS NIP', day * 0.2);
    tx(OWNER.id, 'Trading Profit', 'in', 4820000, 'NGN', 'completed', 'Human-Sense Robot profit sweep', 'GP Trading', day * 0.4);
    tx(OWNER.id, 'Mining Credit', 'in', 100, 'USD', 'completed', 'Wallet generation reward ×1', 'GP Mining', day * 0.6);
    tx(OWNER.id, 'Transfer', 'out', 1250000, 'NGN', 'completed', 'Payout to Chinedu Okafor', 'Internal', day * 0.9);
    tx(OWNER.id, 'Card Settlement', 'in', 3400000, 'NGN', 'completed', 'Nova Bank card acquiring', 'Card', day * 1.4);
    tx(OWNER.id, 'Withdrawal', 'out', 800000, 'NGN', 'pending', 'Bank withdrawal — GTBank', 'NIP', day * 1.8);
    tx(users[1].id, 'Deposit', 'in', 500000, 'NGN', 'completed', 'Wallet top-up', 'OPay', day * 0.3);
    tx(users[2].id, 'Transfer', 'out', 220000, 'NGN', 'completed', 'Rent payment', 'Internal', day * 0.5);
    tx(users[3].id, 'Deposit', 'in', 1500000, 'NGN', 'pending', 'Inbound — awaiting approval', 'NIBSS NIP', day * 0.1);
    tx(users[4].id, 'Trading Profit', 'in', 385000, 'NGN', 'completed', 'Robot profit sweep', 'GP Trading', day * 0.7);
    tx(users[5].id, 'Withdrawal', 'out', 120000, 'NGN', 'failed', 'Insufficient balance', 'NIP', day * 1.2);

    const journal = [];
    const post = (desc, lines, ago) => {
      const entry = {
        id: uid('JE'), ref: ref('JE'), desc, ts: now - (ago || 0),
        lines: lines.map(l => ({ acct: l[0], name: l[1], dr: round2(l[2] || 0), cr: round2(l[3] || 0) }))
      };
      journal.push(entry);
      return entry;
    };

    post('Opening share capital injection', [
      ['1001', 'Vault Cash — NGN', 500000000, 0],
      ['3001', 'Share Capital', 0, 500000000]
    ], day * 400);
    post('Opening balances — customer deposits', [
      ['1001', 'Vault Cash — NGN', 14200000, 0],
      ['2001', 'Customer Deposits — NGN', 0, 14200000]
    ], day * 380);
    post('Trading income recognised', [
      ['1001', 'Vault Cash — NGN', 4820000, 0],
      ['4001', 'Trading Income', 0, 4820000]
    ], day * 1);
    post('Transfer fees earned', [
      ['1001', 'Vault Cash — NGN', 38500, 0],
      ['4002', 'Transfer & Settlement Fees', 0, 38500]
    ], day * 2);
    post('Operating expenses — cloud & licensing', [
      ['5001', 'Operating Expenses', 1250000, 0],
      ['1001', 'Vault Cash — NGN', 0, 1250000]
    ], day * 3);

    const instruments = [
      { sym: 'EURUSD', name: 'Euro / US Dollar', px: 1.0864, base: 1.0864, cls: 'forex' },
      { sym: 'GBPUSD', name: 'Pound / US Dollar', px: 1.2712, base: 1.2712, cls: 'forex' },
      { sym: 'USDJPY', name: 'US Dollar / Yen', px: 151.42, base: 151.42, cls: 'forex' },
      { sym: 'XAUUSD', name: 'Gold Spot', px: 2384.60, base: 2384.60, cls: 'metal' },
      { sym: 'BTCUSD', name: 'Bitcoin', px: 67420.00, base: 67420.00, cls: 'crypto' },
      { sym: 'ETHUSD', name: 'Ethereum', px: 3512.80, base: 3512.80, cls: 'crypto' },
      { sym: 'US30', name: 'Dow Jones 30', px: 39420.5, base: 39420.5, cls: 'index' },
      { sym: 'NAS100', name: 'Nasdaq 100', px: 18240.2, base: 18240.2, cls: 'index' },
      { sym: 'PGCUSD', name: 'Pilgrim Coin', px: 12.48, base: 12.48, cls: 'crypto' }
    ];

    return {
      version: 1,
      createdAt: now,
      users,
      accounts,
      txns,
      journal,
      instruments,
      approvals: [
        {
          id: uid('APR'), ts: now - day * 0.1, kind: 'Inbound Credit', status: 'pending',
          userId: users[3].id, userName: users[3].name, amount: 1500000, currency: 'NGN',
          channel: 'NIBSS NIP', ref: ref('APR'), note: 'Inbound transfer from Zenith Bank — sender: A. Bello'
        },
        {
          id: uid('APR'), ts: now - day * 0.4, kind: 'KYC Verification', status: 'pending',
          userId: users[5].id, userName: users[5].name, amount: 0, currency: 'NGN',
          channel: 'Document Review', ref: ref('APR'), note: 'NIN slip + selfie submitted for level 3 upgrade'
        }
      ],
      wallets: [
        { id: uid('WLT'), userId: OWNER.id, chain: 'Ethereum', address: '0x7A3f' + '9c2B41De8aF6' + '05Bd77E1c4A9', createdAt: now - day * 12, profit: 100, folder: 'Pilgrim-Vault-01', status: 'active' },
        { id: uid('WLT'), userId: OWNER.id, chain: 'BNB Chain', address: '0x91Ce' + '4dA7b3F820' + '6Ea1C9d5B7F2', createdAt: now - day * 8, profit: 100, folder: 'Pilgrim-Vault-01', status: 'active' },
        { id: uid('WLT'), userId: OWNER.id, chain: 'Tron', address: 'TQ8vN' + '9xKpLm3RtY6' + 'Wc4ZbH2sD1', createdAt: now - day * 3, profit: 100, folder: 'Pilgrim-Vault-02', status: 'active' }
      ],
      trades: [],
      alerts: [],
      audit: [
        { id: uid('AUD'), ts: now - day * 0.2, actor: OWNER.name, action: 'Master session opened', ip: '102.89.34.117', device: 'Chrome / Android' }
      ],
      settings: {
        smsEnabled: true, emailEnabled: true,
        termiiKey: '', emailjsService: '', emailjsTemplate: '', emailjsKey: '',
        engineKey: BRAND.enginePublicKey, requireApproval: true,
        robotEnabled: false, miningEnabled: false
      }
    };
  }

  function init() {
    S = load();
    if (!S || !S.users || !S.users.length) { S = seed(); save(); }
    if (!S.settings) S.settings = {};
    if (!S.alerts) S.alerts = [];
    if (!S.audit) S.audit = [];
    if (!S.trades) S.trades = [];
    if (!S.wallets) S.wallets = [];
    return S;
  }

  /* ---------------------------------------------------------------- LEDGER */
  function account(number) {
    return S.accounts.find(a => a.number === number) || null;
  }
  function accountsOf(userId) {
    return S.accounts.filter(a => a.userId === userId);
  }
  function primaryAccount(userId, currency) {
    return S.accounts.find(a => a.userId === userId && a.currency === (currency || 'NGN')) || accountsOf(userId)[0];
  }
  function balanceOf(userId, currency) {
    const a = primaryAccount(userId, currency);
    return a ? a.balance : 0;
  }
  function newAccount(opts) {
    const a = {
      id: uid('ACC'),
      userId: opts.userId,
      number: opts.number || acctNo(),
      currency: opts.currency || 'NGN',
      type: opts.type || 'Current',
      balance: round2(opts.balance || 0),
      status: 'active',
      openedAt: Date.now(),
      bank: 'Global Pilgrim Bank'
    };
    S.accounts.push(a);
    save();
    return a;
  }

  /** Double-entry posting. lines: [{acct, name, dr, cr}] */
  function post(desc, lines, meta) {
    const dr = round2(lines.reduce((s, l) => s + num(l.dr), 0));
    const cr = round2(lines.reduce((s, l) => s + num(l.cr), 0));
    if (Math.abs(dr - cr) > 0.009) throw new Error('Unbalanced journal: DR ' + dr + ' ≠ CR ' + cr);

    const entry = {
      id: uid('JE'), ref: ref('JE'), desc, ts: Date.now(),
      meta: meta || {},
      lines: lines.map(l => ({ acct: l.acct, name: l.name, dr: round2(l.dr || 0), cr: round2(l.cr || 0) }))
    };
    S.journal.push(entry);

    // apply to customer account balances
    lines.forEach(l => {
      const a = account(l.acct);
      if (!a) return;
      if (a.currency !== (meta && meta.currency ? meta.currency : a.currency)) return;
      a.balance = round2(a.balance + num(l.cr) - num(l.dr));
    });
    save();
    return entry;
  }

  function addTxn(t) {
    const tx = Object.assign({
      id: uid('TX'), ts: Date.now(), ref: ref('GP'), status: 'completed', currency: 'NGN'
    }, t);
    S.txns.unshift(tx);
    if (S.txns.length > 400) S.txns.length = 400;
    save();
    return tx;
  }

  function audit(action, extra) {
    S.audit.unshift(Object.assign({
      id: uid('AUD'), ts: Date.now(), actor: (GP.session && GP.session.name) || 'System',
      action, ip: GP.ip || '102.89.34.117', device: GP.device || 'Browser'
    }, extra || {}));
    if (S.audit.length > 200) S.audit.length = 200;
    save();
  }

  /* ------------------------------------------------------------------ TOTP */
  function base32Decode(str) {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let bits = '';
    const clean = String(str).toUpperCase().replace(/=+$/, '').replace(/\s/g, '');
    for (const ch of clean) {
      const v = alphabet.indexOf(ch);
      if (v < 0) continue;
      bits += v.toString(2).padStart(5, '0');
    }
    const bytes = [];
    for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
    return new Uint8Array(bytes);
  }

  async function totp(secret, offset) {
    const period = 30, digits = 6;
    const counter = Math.floor(Date.now() / 1000 / period) + (offset || 0);
    const buf = new ArrayBuffer(8);
    const view = new DataView(buf);
    view.setUint32(4, counter, false);
    const key = await crypto.subtle.importKey('raw', base32Decode(secret), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
    const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, buf));
    const o = sig[19] & 0x0f;
    const code = (((sig[o] & 0x7f) << 24) | (sig[o + 1] << 16) | (sig[o + 2] << 8) | sig[o + 3]) % Math.pow(10, digits);
    return String(code).padStart(digits, '0');
  }

  async function verifyTotp(code) {
    const c = String(code || '').replace(/\s/g, '');
    if (c === BACKUP_KEY) return true;
    for (const off of [-1, 0, 1]) {
      try { if (await totp(TOTP_SECRET, off) === c) return true; } catch (e) { }
    }
    return false;
  }

  function otpauthURI() {
    return 'otpauth://totp/Global%20Pilgrim:Olawale%20Adeshina?secret=' + TOTP_SECRET +
      '&issuer=Global%20Pilgrim%20Group&algorithm=SHA1&digits=6&period=30';
  }

  /* --------------------------------------------------------------- SESSION */
  const GP = {
    OWNER, BRAND, NG_BANKS, INTL_BANKS, CURRENCIES, COA,
    TOTP_SECRET, BACKUP_KEY,
    uid, ref, esc, num, round2, money, fmtDate, fmtDay, timeAgo, initials, rand, pick, acctNo, mask,
    get state() { return S; },
    save, reset, init, seed,
    account, accountsOf, primaryAccount, balanceOf, newAccount, post, addTxn, audit,
    totp, verifyTotp, otpauthURI,
    session: null,
    ip: '102.89.34.117',
    device: 'Browser',
    /* toast */
    toast(msg, type) {
      let host = document.getElementById('toasts');
      if (!host) { host = document.createElement('div'); host.id = 'toasts'; document.body.appendChild(host); }
      const el = document.createElement('div');
      el.className = 'toast ' + (type || '');
      const icon = type === 'ok' ? '✅' : type === 'err' ? '⛔' : type === 'warn' ? '⚠️' : 'ℹ️';
      el.innerHTML = '<span>' + icon + '</span><span>' + esc(msg) + '</span>';
      host.appendChild(el);
      setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateX(30px)'; el.style.transition = '.3s'; }, 3400);
      setTimeout(() => el.remove(), 3800);
    },
    /* modal */
    modal(html, opts) {
      opts = opts || {};
      const bg = document.createElement('div');
      bg.className = 'modal-bg';
      bg.innerHTML = '<div class="modal ' + (opts.wide ? 'wide' : '') + '">' + html + '</div>';
      bg.addEventListener('click', e => { if (e.target === bg && !opts.locked) bg.remove(); });
      document.body.appendChild(bg);
      return bg;
    },
    closeModal() {
      const m = document.querySelector('.modal-bg');
      if (m) m.remove();
    },
    confirm(text, onYes, danger) {
      const bg = GP.modal(
        '<div class="modal-h"><div><h3>Confirm action</h3><p>' + esc(text) + '</p></div></div>' +
        '<div class="row" style="justify-content:flex-end;gap:10px">' +
        '<button class="btn btn-ghost" id="cf-no">Cancel</button>' +
        '<button class="btn ' + (danger ? 'btn-danger' : 'btn-gold') + '" id="cf-yes">Confirm</button></div>'
      );
      bg.querySelector('#cf-no').onclick = () => bg.remove();
      bg.querySelector('#cf-yes').onclick = () => { bg.remove(); onYes && onYes(); };
    },
    /* session */
    login(session) {
      GP.session = session;
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    },
    restore() {
      try {
        const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
        if (raw) GP.session = JSON.parse(raw);
      } catch (e) { }
      return GP.session;
    },
    logout() {
      GP.session = null;
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_KEY);
    },
    user(id) { return S.users.find(u => u.id === id) || null; },
    me() { return GP.session ? GP.user(GP.session.userId) : null; }
  };

  global.GP = GP;
  GP.init();
})(window);
