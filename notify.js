/* ==========================================================================
   GLOBAL PILGRIM GROUP — ALERT ENGINE
   Termii SMS (DND channel) + EmailJS browser email + in-app alert centre.
   Keys are entered by the owner at runtime and stored locally only.
   ========================================================================== */
(function (global) {
  'use strict';
  const GP = global.GP;
  const Notify = {};

  function cfg() { return GP.state.settings || {}; }

  function log(alert) {
    const a = Object.assign({
      id: GP.uid('AL'), ts: Date.now(), read: false, channel: 'in-app'
    }, alert);
    GP.state.alerts.unshift(a);
    if (GP.state.alerts.length > 120) GP.state.alerts.length = 120;
    GP.save();
    return a;
  }

  function smsText(type, amount, currency, acct, desc, ref, bal) {
    return 'Global Pilgrim ' + type + ' Alert: ' + GP.money(amount, currency) +
      ' on Acct ' + acct + '. Desc: ' + desc + '. Ref: ' + ref +
      '. Avail Bal: ' + GP.money(bal, currency) + '. ' + GP.fmtDate(Date.now());
  }

  Notify.sendSMS = async function (phone, message) {
    const c = cfg();
    log({ channel: 'sms', to: phone, message, status: c.termiiKey ? 'sent' : 'simulated' });
    if (!c.smsEnabled) return { ok: false, reason: 'SMS disabled' };
    if (!c.termiiKey) {
      console.info('[SMS simulated → ' + phone + ']\n' + message);
      return { ok: true, simulated: true };
    }
    try {
      const res = await fetch('https://api.ng.termii.com/api/sms/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: String(phone).replace(/^\+/, '').replace(/^0/, '234'),
          from: 'GlobalPilgm',
          sms: message,
          type: 'plain',
          channel: 'dnd',
          api_key: c.termiiKey
        })
      });
      const data = await res.json();
      return { ok: res.ok, data };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  };

  Notify.sendEmail = async function (to, subject, body) {
    const c = cfg();
    log({ channel: 'email', to, subject, message: body, status: c.emailjsKey ? 'sent' : 'simulated' });
    if (!c.emailEnabled) return { ok: false, reason: 'Email disabled' };
    if (!c.emailjsKey || !c.emailjsService || !c.emailjsTemplate) {
      console.info('[EMAIL simulated → ' + to + '] ' + subject + '\n' + body);
      return { ok: true, simulated: true };
    }
    try {
      const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: c.emailjsService,
          template_id: c.emailjsTemplate,
          user_id: c.emailjsKey,
          template_params: {
            to_email: to,
            subject: subject,
            message: body,
            from_name: 'Global Pilgrim Bank',
            reply_to: GP.BRAND.support
          }
        })
      });
      return { ok: res.ok };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  };

  /** Fire both channels for a money event. */
  Notify.txnAlert = function (opts) {
    const u = GP.user(opts.userId);
    if (!u) return;
    const acct = opts.acct || (GP.primaryAccount(u.id, opts.currency) || {}).number || '—';
    const bal = opts.bal != null ? opts.bal : GP.balanceOf(u.id, opts.currency);
    const sms = smsText(opts.type, opts.amount, opts.currency || 'NGN', acct, opts.desc, opts.ref, bal);
    const html = '<div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:auto;background:#061a30;color:#e9f0fa;padding:26px;border-radius:14px">' +
      '<h2 style="color:#d9ad50;margin:0 0 4px">GLOBAL PILGRIM BANK PLC</h2>' +
      '<p style="font-size:11px;letter-spacing:2px;color:#8fa6c4;margin:0 0 20px">SECURE TRANSACTION NOTICE</p>' +
      '<h3 style="margin:0 0 12px">' + opts.type + ' Notification</h3>' +
      '<table style="width:100%;font-size:13px;border-collapse:collapse">' +
      '<tr><td style="padding:7px 0;color:#8fa6c4">Amount</td><td style="text-align:right;font-weight:700">' + GP.money(opts.amount, opts.currency) + '</td></tr>' +
      '<tr><td style="padding:7px 0;color:#8fa6c4">Account</td><td style="text-align:right">' + acct + '</td></tr>' +
      '<tr><td style="padding:7px 0;color:#8fa6c4">Description</td><td style="text-align:right">' + GP.esc(opts.desc) + '</td></tr>' +
      '<tr><td style="padding:7px 0;color:#8fa6c4">Reference</td><td style="text-align:right">' + opts.ref + '</td></tr>' +
      '<tr><td style="padding:7px 0;color:#8fa6c4">Available balance</td><td style="text-align:right;font-weight:700">' + GP.money(bal, opts.currency) + '</td></tr>' +
      '</table>' +
      '<p style="font-size:11px;color:#6b83a3;margin-top:22px">If you did not authorise this transaction call +234 903 027 7275 immediately.<br>Global Pilgrim Bank Plc · RC 999 · ' + GP.fmtDate(Date.now()) + '</p></div>';

    Notify.sendSMS(u.phone, sms);
    Notify.sendEmail(u.email, 'Global Pilgrim — ' + opts.type + ' of ' + GP.money(opts.amount, opts.currency), html);
    log({ channel: 'in-app', userId: u.id, type: opts.type, amount: opts.amount, currency: opts.currency, message: sms, status: 'delivered' });
  };

  Notify.unread = function () { return (GP.state.alerts || []).filter(a => !a.read).length; };

  global.Notify = Notify;
})(window);
