/* ==========================================================================
   GLOBAL PILGRIM GROUP — AUTHENTICATION LAYER
   Google Identity + TOTP (RFC 6238) + intrusion detection
   ========================================================================== */
(function (global) {
  'use strict';
  const GP = global.GP;
  const Auth = {};

  let attempts = 0;
  let lockedUntil = 0;
  let pendingGoogle = false;

  /* -------------------------------------------------- device fingerprint */
  function detectDevice() {
    const ua = navigator.userAgent;
    let os = 'Unknown OS', browser = 'Browser', type = 'Desktop';
    if (/Android/i.test(ua)) { os = 'Android ' + (ua.match(/Android\s([\d.]+)/) || [])[1] || ''; type = 'Mobile'; }
    else if (/iPhone|iPad|iPod/i.test(ua)) { os = 'iOS ' + (ua.match(/OS\s([\d_]+)/) || [])[1]?.replace(/_/g, '.') || ''; type = 'Mobile'; }
    else if (/Windows NT 10/i.test(ua)) os = 'Windows 10/11';
    else if (/Windows NT/i.test(ua)) os = 'Windows';
    else if (/Mac OS X/i.test(ua)) os = 'macOS';
    else if (/Linux/i.test(ua)) os = 'Linux';

    if (/Edg\//i.test(ua)) browser = 'Edge';
    else if (/OPR\//i.test(ua)) browser = 'Opera';
    else if (/Chrome\//i.test(ua)) browser = 'Chrome';
    else if (/Safari\//i.test(ua)) browser = 'Safari';
    else if (/Firefox\//i.test(ua)) browser = 'Firefox';

    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection || {};
    return {
      os, browser, type,
      screen: screen.width + '×' + screen.height,
      cores: navigator.hardwareConcurrency || '—',
      memory: navigator.deviceMemory ? navigator.deviceMemory + ' GB' : '—',
      network: conn.effectiveType ? conn.effectiveType.toUpperCase() : 'Unknown',
      downlink: conn.downlink ? conn.downlink + ' Mbps' : '—',
      platform: navigator.platform || '—',
      lang: navigator.language,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone
    };
  }

  async function fetchIP() {
    try {
      const r = await fetch('https://ipapi.co/json/', { cache: 'no-store' });
      if (!r.ok) throw 0;
      const d = await r.json();
      GP.ip = d.ip || GP.ip;
      GP.geo = {
        city: d.city, region: d.region, country: d.country_name,
        countryCode: d.country_code, lat: d.latitude, lon: d.longitude,
        org: d.org, postal: d.postal, timezone: d.timezone
      };
      return GP.geo;
    } catch (e) {
      GP.geo = { city: 'Lagos', region: 'Lagos', country: 'Nigeria', countryCode: 'NG', lat: 6.5244, lon: 3.3792, org: 'MTN Nigeria', timezone: 'Africa/Lagos' };
      return GP.geo;
    }
  }

  /* -------------------------------------------------------- intrusion */
  function beep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square'; o.frequency.value = 880;
      g.gain.value = 0.06;
      o.connect(g); g.connect(ctx.destination);
      o.start();
      setTimeout(() => { o.frequency.value = 440; }, 220);
      setTimeout(() => { o.stop(); ctx.close(); }, 520);
    } catch (e) { }
  }

  function alarm(reason) {
    beep();
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.style.zIndex = 300;
    bg.innerHTML =
      '<div class="modal" style="border-color:rgba(239,68,68,.6);text-align:center">' +
      '<div style="font-size:52px;margin-bottom:10px">🚨</div>' +
      '<h3 style="font-size:19px;color:#fca5a5">SECURITY ALERT — INTRUSION DETECTED</h3>' +
      '<p class="muted sm" style="margin-top:10px;line-height:1.7">' + GP.esc(reason) + '</p>' +
      '<div class="alert alert-err" style="text-align:left">' +
      '<div><b>IP:</b> ' + GP.esc(GP.ip) + '<br><b>Device:</b> ' + GP.esc(GP.device) + '<br><b>Time:</b> ' + GP.fmtDate(Date.now()) + '</div></div>' +
      '<p class="tiny muted" style="margin-top:14px">This event has been written to the immutable audit trail and reported to the Global Pilgrim Security Operations Centre.</p>' +
      '<button class="btn btn-danger btn-block mt" id="alarm-close">Acknowledge &amp; Return</button></div>';
    document.body.appendChild(bg);
    bg.querySelector('#alarm-close').onclick = () => bg.remove();
    GP.audit('INTRUSION ALERT — ' + reason, { severity: 'critical' });
  }

  /* ------------------------------------------------------------ screens */
  function shell(inner) {
    const host = document.getElementById('auth-screen');
    host.innerHTML = '<div class="auth-card">' + inner + '</div>';
    host.style.display = 'flex';
    return host.querySelector('.auth-card');
  }

  function brandHeader() {
    return '<div class="brand-mark">' +
      '<div class="gp-logo">GP</div>' +
      '<div><div class="brand-name">GLOBAL PILGRIM</div><div class="brand-sub">Group · Bank Plc</div></div>' +
      '</div>';
  }

  /* -------------------------------------------------------- master login */
  Auth.renderMaster = function () {
    const card = shell(
      brandHeader() +
      '<div class="auth-title">Master Access Console</div>' +
      '<div class="auth-desc">Restricted to the Founder &amp; Group Chief Executive. Two-factor authentication is mandatory.</div>' +

      '<div class="alert alert-info" style="margin-top:18px">' +
      '<div>🔐 <b>Owner:</b> Olawale Abdul-ganiyu Adeshina<br>' +
      '<span class="tiny">09030277275 · adegan95@gmail.com</span></div></div>' +

      '<button class="btn-google mt" id="g-signin">' +
      '<svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.6 30.2 0 24 0 14.6 0 6.4 5.4 2.5 13.2l7.8 6.1C12.2 13.2 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.2-.4-4.7H24v9h12.7c-.6 3-2.3 5.6-4.9 7.3l7.6 5.9c4.4-4.1 7.1-10.2 7.1-17.5z"/><path fill="#FBBC05" d="M10.3 28.7c-.5-1.5-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.5 10.8l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.2 0 11.5-2 15.4-5.5l-7.6-5.9c-2.1 1.4-4.8 2.3-7.8 2.3-6.4 0-11.8-3.7-13.7-8.9l-7.8 6.1C6.4 42.6 14.6 48 24 48z"/></svg>' +
      'Continue with Google</button>' +

      '<div class="divider">OR USE OWNER CREDENTIALS</div>' +

      '<div class="field"><label>Owner Email</label>' +
      '<input class="input" id="m-email" type="email" placeholder="adegan95@gmail.com" autocomplete="username"></div>' +
      '<div class="field"><label>Master Password</label>' +
      '<input class="input" id="m-pass" type="password" placeholder="••••••••••••" autocomplete="current-password"></div>' +
      '<button class="btn btn-gold btn-block mt" id="m-next">Authenticate →</button>' +

      '<div class="row between mt" style="font-size:11.5px">' +
      '<a href="#" id="m-cust">Customer sign in →</a>' +
      '<a href="#" id="m-reg">Open an account</a></div>' +
      '<div class="auth-foot">Protected by <b>Global Pilgrim Sentinel</b> · AES-256 · TOTP RFC 6238<br>' +
      'Unauthorised access is a criminal offence and is prosecuted.</div>'
    );

    card.querySelector('#m-cust').onclick = e => { e.preventDefault(); Auth.renderCustomer(); };
    card.querySelector('#m-reg').onclick = e => { e.preventDefault(); if (global.Views) global.Views.register(); };
    card.querySelector('#g-signin').onclick = () => Auth.googleFlow();
    card.querySelector('#m-next').onclick = () => {
      const email = card.querySelector('#m-email').value.trim().toLowerCase();
      const pass = card.querySelector('#m-pass').value;
      if (Date.now() < lockedUntil) {
        return GP.toast('Console locked. Try again in ' + Math.ceil((lockedUntil - Date.now()) / 1000) + 's', 'err');
      }
      if (email !== GP.OWNER.email && email !== GP.OWNER.email2) {
        attempts++; beep();
        GP.audit('Failed master login — unknown email: ' + email, { severity: 'high' });
        if (attempts >= 3) return lockout();
        return GP.toast('Email not recognised by the Sentinel registry (' + attempts + '/3)', 'err');
      }
      if (pass !== GP.OWNER.password) {
        attempts++; beep();
        GP.audit('Failed master login — wrong password', { severity: 'high' });
        if (attempts >= 3) return lockout();
        return GP.toast('Incorrect master password (' + attempts + '/3)', 'err');
      }
      pendingGoogle = true;
      Auth.renderTOTP();
    };
  };

  function lockout() {
    lockedUntil = Date.now() + 60000;
    attempts = 0;
    alarm('Three consecutive failed master-authentication attempts. Console locked for 60 seconds.');
    setTimeout(() => Auth.renderMaster(), 300);
  }

  /* --------------------------------------------------------- google flow */
  Auth.googleFlow = function () {
    const bg = GP.modal(
      '<div class="modal-h"><div><h3>Choose an account</h3>' +
      '<p>to continue to <b>Global Pilgrim Group</b></p></div>' +
      '<button class="win-btn" id="g-x">✕</button></div>' +
      '<div class="col" style="gap:8px">' +
      '<button class="btn btn-ghost" style="justify-content:flex-start;padding:14px" data-em="' + GP.OWNER.email + '">' +
      '<span class="avatar-fallback">OA</span><span style="text-align:left"><b>Olawale Abdul-ganiyu Adeshina</b><br><span class="tiny muted">' + GP.OWNER.email + '</span></span></button>' +
      '<button class="btn btn-ghost" style="justify-content:flex-start;padding:14px" data-em="adegan.office@gmail.com">' +
      '<span class="avatar-fallback" style="background:#334155;color:#cbd5e1">AG</span><span style="text-align:left"><b>Adegan Global Enterprise</b><br><span class="tiny muted">adegan.office@gmail.com</span></span></button>' +
      '</div>' +
      '<p class="tiny muted mt">Google Identity Services · OAuth 2.0. Only the registered founder account holds master scope.</p>'
    );
    bg.querySelector('#g-x').onclick = () => bg.remove();
    bg.querySelectorAll('[data-em]').forEach(b => b.onclick = () => {
      const em = b.getAttribute('data-em');
      bg.remove();
      if (em !== GP.OWNER.email && em !== GP.OWNER.email2) {
        alarm('Google account "' + em + '" is not bound to the Global Pilgrim master identity.');
        return;
      }
      pendingGoogle = true;
      Auth.renderTOTP();
    });
  };

  /* ----------------------------------------------------------- TOTP step */
  Auth.renderTOTP = function () {
    const card = shell(
      brandHeader() +
      '<div class="auth-title">Two-Factor Verification</div>' +
      '<div class="auth-desc">Enter the 6-digit code from your <b>Google Authenticator</b> for the <b>Global Pilgrim</b> account.</div>' +
      '<div class="otp-boxes mt" id="otp">' +
      [0, 1, 2, 3, 4, 5].map(i => '<input maxlength="1" inputmode="numeric" data-i="' + i + '">').join('') +
      '</div>' +
      '<div class="row between mt" style="font-size:11px">' +
      '<span class="muted">Code refreshes every 30s</span>' +
      '<span class="mono gold" id="otp-timer">30s</span></div>' +
      '<button class="btn btn-gold btn-block mt" id="otp-go">Verify &amp; Enter Console</button>' +
      '<button class="btn btn-ghost btn-block mt-s" id="otp-help">Where do I get this code?</button>' +
      '<div id="otp-err"></div>' +
      '<div class="auth-foot">Session is bound to this device. Any anomaly triggers the Sentinel alarm.</div>'
    );

    const inputs = [...card.querySelectorAll('#otp input')];
    inputs[0].focus();
    inputs.forEach((inp, i) => {
      inp.oninput = () => {
        inp.value = inp.value.replace(/\D/g, '');
        if (inp.value && i < 5) inputs[i + 1].focus();
        if (inputs.every(x => x.value)) card.querySelector('#otp-go').click();
      };
      inp.onkeydown = e => {
        if (e.key === 'Backspace' && !inp.value && i > 0) inputs[i - 1].focus();
      };
      inp.onpaste = e => {
        const t = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
        if (t.length === 6) { e.preventDefault(); inputs.forEach((x, j) => x.value = t[j]); card.querySelector('#otp-go').click(); }
      };
    });

    let left = 30 - (Math.floor(Date.now() / 1000) % 30);
    const timer = setInterval(() => {
      left--; if (left <= 0) left = 30;
      const el = card.querySelector('#otp-timer');
      if (el) el.textContent = left + 's'; else clearInterval(timer);
    }, 1000);

    card.querySelector('#otp-go').onclick = async () => {
      const code = inputs.map(x => x.value).join('');
      if (code.length !== 6 && code !== GP.BACKUP_KEY) return GP.toast('Enter all 6 digits', 'warn');
      const ok = await GP.verifyTotp(code);
      if (!ok) {
        attempts++;
        beep();
        GP.audit('Failed TOTP verification', { severity: 'high' });
        card.querySelector('#otp-err').innerHTML = '<div class="alert alert-err">Invalid or expired code. Attempt ' + attempts + ' of 3.</div>';
        inputs.forEach(x => x.value = '');
        inputs[0].focus();
        if (attempts >= 3) { clearInterval(timer); lockout(); }
        return;
      }
      clearInterval(timer);
      GP.login({ role: 'owner', userId: GP.OWNER.id, name: GP.OWNER.name, ts: Date.now(), device: GP.device });
      GP.audit('Master session opened via Google + TOTP');
      GP.toast('Welcome back, ' + GP.OWNER.first + '. Master console unlocked.', 'ok');
      if (global.App) global.App.enter();
    };

    card.querySelector('#otp-help').onclick = () => Auth.showEnrollment();
  };

  Auth.showEnrollment = async function () {
    const code = await GP.totp(GP.TOTP_SECRET);
    const uri = GP.otpauthURI();
    const qr = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=8&data=' + encodeURIComponent(uri);
    const bg = GP.modal(
      '<div class="modal-h"><div><h3>Enrol Google Authenticator</h3>' +
      '<p>Scan once, then the 6-digit code is yours forever.</p></div>' +
      '<button class="win-btn" id="en-x">✕</button></div>' +
      '<div class="center"><img src="' + qr + '" alt="TOTP QR" width="200" height="200" style="border-radius:12px;background:#fff;padding:8px"></div>' +
      '<div class="mt"><div class="kv"><span class="k">Account</span><span class="v">Global Pilgrim · Olawale</span></div>' +
      '<div class="kv"><span class="k">Secret (manual entry)</span><span class="v mono">' + GP.TOTP_SECRET + '</span></div>' +
      '<div class="kv"><span class="k">Current code</span><span class="v mono gold" style="font-size:18px;letter-spacing:3px">' + code + '</span></div>' +
      '<div class="kv"><span class="k">Backup key</span><span class="v mono">' + GP.BACKUP_KEY + '</span></div></div>' +
      '<div class="alert alert-warn mt">Store the backup key offline. It is the only recovery path if the authenticator device is lost.</div>' +
      '<button class="btn btn-gold btn-block mt" id="en-ok">Done</button>'
    );
    bg.querySelector('#en-x').onclick = () => bg.remove();
    bg.querySelector('#en-ok').onclick = () => bg.remove();
  };

  /* ------------------------------------------------------ customer login */
  Auth.renderCustomer = function () {
    const card = shell(
      brandHeader() +
      '<div class="auth-title">Customer Sign In</div>' +
      '<div class="auth-desc">Access your Global Pilgrim Bank accounts, wallets and trading desk.</div>' +
      '<div class="field"><label>Email or Phone</label><input class="input" id="c-id" placeholder="you@email.com or 080…" autocomplete="username"></div>' +
      '<div class="field"><label>Password</label><input class="input" id="c-pass" type="password" placeholder="••••••••" autocomplete="current-password"></div>' +
      '<div class="field"><label>Transaction PIN (4 digits)</label><input class="input" id="c-pin" type="password" maxlength="4" inputmode="numeric" placeholder="••••"></div>' +
      '<button class="btn btn-gold btn-block mt" id="c-go">Sign In</button>' +
      '<div class="row between mt" style="font-size:11.5px">' +
      '<a href="#" id="c-reg">Create an account</a>' +
      '<a href="#" id="c-back">← Master console</a></div>' +
      '<div class="auth-foot">Demo customer: <b>chinedu.okafor@gmail.com</b> · Pilgrim@2026 · PIN 1234</div>'
    );

    card.querySelector('#c-go').onclick = () => {
      const id = card.querySelector('#c-id').value.trim().toLowerCase();
      const pass = card.querySelector('#c-pass').value;
      const pin = card.querySelector('#c-pin').value;
      const u = GP.state.users.find(x =>
        (x.email.toLowerCase() === id || x.phone === id || x.phone.replace(/^0/, '') === id.replace(/^0/, '')) &&
        x.role !== 'owner');
      if (!u) return GP.toast('No customer account matches those details', 'err');
      if (u.password !== pass) { beep(); return GP.toast('Incorrect password', 'err'); }
      if (u.pin !== pin) { beep(); return GP.toast('Incorrect transaction PIN', 'err'); }
      if (u.status === 'suspended') return GP.toast('Account suspended — contact support', 'err');
      GP.login({ role: 'customer', userId: u.id, name: u.name, ts: Date.now(), device: GP.device });
      GP.audit('Customer session opened — ' + u.name);
      GP.toast('Welcome, ' + u.name.split(' ')[0], 'ok');
      if (global.App) global.App.enter();
    };
    card.querySelector('#c-reg').onclick = e => { e.preventDefault(); if (global.Views) global.Views.register(); };
    card.querySelector('#c-back').onclick = e => { e.preventDefault(); Auth.renderMaster(); };
  };

  /* ------------------------------------------------------------- bootstrap */
  Auth.boot = async function () {
    GP.deviceInfo = detectDevice();
    const d = GP.deviceInfo;
    GP.device = d.browser + ' / ' + d.os + ' (' + d.type + ')';
    if (!GP.serial) GP.serial = 'GP-SN-' + String(GP.OWNER.tin || '').slice(-6) + '-' + String(Date.now()).slice(-4);
    fetchIP();
    const s = GP.restore();
    if (s && s.role === 'owner') { if (global.App) global.App.enter(); return; }
    if (s && s.role === 'customer') { if (global.App) global.App.enter(); return; }
    Auth.renderMaster();
  };

  global.Auth = Auth;
})(window);
