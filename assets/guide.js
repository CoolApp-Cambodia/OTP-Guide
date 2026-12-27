/* CoolApp OTP developer guide: theme, navigation, code tabs and live demos.
   The demos use a local simulator. They never call the CoolApp API. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- Theme ---------- */
  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem('ca-guide-theme'); } catch (e) {}
  if (saved) root.dataset.theme = saved;
  else if (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) root.dataset.theme = 'dark';
  $('#theme').addEventListener('click', function () {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('ca-guide-theme', root.dataset.theme); } catch (e) {}
  });

  /* ---------- Mobile menu ---------- */
  var side = $('.side');
  $('#menu').addEventListener('click', function () { side.classList.toggle('is-open'); });
  $$('.side a').forEach(function (a) { a.addEventListener('click', function () { side.classList.remove('is-open'); }); });

  /* ---------- Current section in the sidebar ---------- */
  var links = {};
  $$('.side a[href^="#"]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting || !links[e.target.id]) return;
        $$('.side a.is-active').forEach(function (a) { a.classList.remove('is-active'); });
        links[e.target.id].classList.add('is-active');
      });
    }, { rootMargin: '-70px 0px -70% 0px' });
    $$('[id]').forEach(function (el) { if (links[el.id]) io.observe(el); });
  }

  /* ---------- Code blocks: tabs, copy, light highlighting ---------- */
  function highlight(pre) {
    var html = pre.innerHTML;
    // Comments, and strings on lines that aren't comments. Code blocks hold text only, no tags.
    html = html.split('\n').map(function (line) {
      var m = line.match(/^(\s*)(\/\/|#(?!\[)|--|\*|\/\*)(.*)$/);
      if (m) return m[1] + '<span class="tok-c">' + m[2] + m[3] + '</span>';
      return line.replace(/("[^"\n<]*"|'[^'\n<]*')/g, '<span class="tok-s">$1</span>');
    }).join('\n');
    pre.innerHTML = html;
  }
  $$('.code').forEach(function (block) {
    var tabs = $$('.tab', block);
    var panes = $$('pre', block);
    panes.forEach(function (p) { highlight(p.querySelector('code') || p); });
    tabs.forEach(function (tab, i) {
      tab.setAttribute('role', 'tab');
      tab.addEventListener('click', function () {
        var lang = tab.dataset.lang;
        // Switch every block on the page that has this language, so readers stay in one language.
        $$('.code').forEach(function (b) {
          var t = $$('.tab', b), ps = $$('pre', b);
          var j = t.map(function (x) { return x.dataset.lang; }).indexOf(lang);
          if (j < 0) return;
          t.forEach(function (x, k) { x.setAttribute('aria-selected', String(k === j)); });
          ps.forEach(function (p, k) { p.hidden = k !== j; });
        });
      });
      tab.setAttribute('aria-selected', String(i === 0));
    });
    panes.forEach(function (p, i) { p.hidden = i !== 0; });
    var copy = $('.copy', block);
    if (copy) copy.addEventListener('click', function () {
      var visible = panes.filter(function (p) { return !p.hidden; })[0];
      navigator.clipboard.writeText(visible.innerText).then(function () {
        copy.textContent = 'Copied';
        setTimeout(function () { copy.textContent = 'Copy'; }, 1400);
      });
    });
  });

  /* ---------- Simulator ---------- */
  function Simulator() { this.reset(); }
  Simulator.prototype.reset = function () { this.left = 5; this.status = null; };
  Simulator.prototype.start = function (phone) {
    var self = this;
    return delay(500).then(function () {
      var d = String(phone || '').replace(/\D/g, '');
      if (d.length < 8) return { ok: false, error: 'invalid_phone' };
      self.left = 5; self.status = 'pending';
      var tail = d.slice(-3);
      return { ok: true, to: '+855 ' + d.replace(/^855|^0/, '').slice(0, 2) + ' *** ' + tail, expiresAt: Date.now() + 5 * 60 * 1000 };
    });
  };
  Simulator.prototype.check = function (code) {
    var self = this;
    return delay(450).then(function () {
      if (self.status !== 'pending') return { status: self.status || 'expired' };
      if (code === '000000') { self.status = 'approved'; return { status: 'approved' }; }
      self.left -= 1;
      if (self.left <= 0) { self.status = 'max_attempts_reached'; return { status: self.status }; }
      return { status: 'pending', attemptsLeft: self.left };
    });
  };
  function delay(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ---------- Text ---------- */
  var TEXT = {
    en: {
      signin: 'Sign in', intro: "We'll send a six-digit code to your CoolApp.", phone: 'Phone number', send: 'Send code',
      badge: 'Code sent in CoolApp', enter: 'Enter the code', open: 'Open CoolApp and enter the code we sent to',
      verify: 'Verify', resend: 'Resend code', resendIn: 'Resend in {s}s', change: 'Change number', expires: 'Expires in {t}',
      wrong: 'That code is not right. {n} tries left.', locked: 'Too many wrong tries. Ask for a new code.',
      ok: 'Verified. Signing you in…', invalid_phone: 'Enter a phone number such as 012 345 678.', again: 'Try again'
    },
    km: {
      signin: 'ចូលគណនី', intro: 'យើងនឹងផ្ញើលេខកូដ ៦ ខ្ទង់ ទៅកាន់ CoolApp របស់អ្នក។', phone: 'លេខទូរស័ព្ទ', send: 'ផ្ញើលេខកូដ',
      badge: 'លេខកូដត្រូវបានផ្ញើតាម CoolApp', enter: 'បញ្ចូលលេខកូដ', open: 'សូមបើក CoolApp ហើយបញ្ចូលលេខកូដដែលយើងបានផ្ញើទៅ',
      verify: 'ផ្ទៀងផ្ទាត់', resend: 'ផ្ញើលេខកូដម្តងទៀត', resendIn: 'ផ្ញើម្តងទៀតក្នុង {s} វិនាទី', change: 'ប្តូរលេខទូរស័ព្ទ', expires: 'ផុតកំណត់ក្នុង {t}',
      wrong: 'លេខកូដមិនត្រឹមត្រូវ។ នៅសល់ {n} ដងទៀត។', locked: 'បញ្ចូលខុសច្រើនដងពេក។ សូមស្នើលេខកូដថ្មី។',
      ok: 'បានផ្ទៀងផ្ទាត់។ កំពុងចូលគណនី…', invalid_phone: 'សូមបញ្ចូលលេខទូរស័ព្ទ ដូចជា 012 345 678។', again: 'សាកម្តងទៀត'
    }
  };
  function fmt(s, v) { Object.keys(v || {}).forEach(function (k) { s = s.replace('{' + k + '}', v[k]); }); return s; }

  var MARK = '<svg viewBox="0 0 300 300" aria-hidden="true"><g transform="translate(0 300) scale(.1 -.1)"><path fill="#1750C5" d="M1314 2606 c-350 -57 -652 -272 -822 -586 -141 -260 -171 -602 -76 -886 27 -82 82 -199 115 -246 11 -14 19 -33 19 -43 0 -9 -19 -81 -41 -160 -66 -228 -59 -235 182 -175 l168 42 30 -21 c17 -12 72 -42 123 -66 368 -174 825 -128 1151 116 94 70 228 216 286 311 234 379 226 854 -21 1228 -146 223 -420 410 -686 471 -113 26 -320 33 -428 15z"/><path fill="#fff" d="M1560 2268 c0 -7 -29 -29 -63 -48 -88 -49 -223 -187 -269 -275 -63 -122 -83 -203 -83 -340 1 -138 17 -211 71 -321 93 -189 260 -321 474 -375 116 -29 270 -23 383 15 91 30 87 30 87 12 0 -21 -104 -100 -191 -146 -124 -65 -211 -85 -369 -84 -124 0 -143 3 -230 32 -218 72 -380 215 -476 417 -54 116 -74 207 -74 343 0 374 254 686 625 767 78 17 115 18 115 3z"/></g></svg>';

  /* A two-step card: phone, then code. Used by most demos. */
  function cardDemo(stage, o) {
    var L = TEXT[o.lang || 'en'];
    var sim = new Simulator();
    var timer = null, expires = 0, resendAt = 0;
    stage.innerHTML =
      '<div class="ca-card" lang="' + (o.lang || 'en') + '"' + (o.dark ? ' data-theme="dark"' : '') + '>' +
      '<form class="s1">' +
        '<h3>' + L.signin + '</h3><p>' + L.intro + '</p>' +
        '<label class="ca-field-label">' + L.phone + '</label>' +
        '<input class="ca-text" type="tel" inputmode="tel" autocomplete="tel" value="012 345 678">' +
        '<div style="height:14px"></div><button class="ca-btn ca-btn--block" type="submit">' + L.send + '</button>' +
        '<div class="ca-msg" role="alert"></div>' +
      '</form>' +
      '<form class="s2" hidden>' +
        '<span class="ca-badge">' + MARK + '<span>' + L.badge + '</span></span>' +
        '<h3>' + L.enter + '</h3><p>' + L.open + ' <b class="to"></b>.</p>' +
        '<div class="otp"></div>' +
        (o.button ? '<div style="height:14px"></div><button class="ca-btn ca-btn--block verify" type="submit" disabled>' + L.verify + '</button>' : '') +
        '<div class="ca-msg" role="alert"></div>' +
        '<div class="ca-meta"><span class="exp" aria-live="polite"></span><button class="ca-link resend" type="button"></button></div>' +
        '<div class="ca-meta"><button class="ca-link change" type="button">' + L.change + '</button></div>' +
      '</form></div>';
    var card = $('.ca-card', stage), s1 = $('.s1', card), s2 = $('.s2', card);
    var msg1 = $('.ca-msg', s1), msg2 = $('.ca-msg', s2), verifyBtn = $('.verify', s2);
    function tick() {
      var left = Math.max(0, Math.round((expires - Date.now()) / 1000));
      $('.exp', s2).textContent = fmt(L.expires, { t: Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0') });
      var wait = Math.max(0, Math.round((resendAt - Date.now()) / 1000));
      var r = $('.resend', s2);
      r.disabled = wait > 0;
      r.textContent = wait > 0 ? fmt(L.resendIn, { s: wait }) : L.resend;
    }
    function begin() {
      msg1.textContent = '';
      sim.start($('input', s1).value).then(function (r) {
        if (!r.ok) { msg1.textContent = L[r.error]; msg1.className = 'ca-msg is-error'; return; }
        $('.to', s2).textContent = r.to;
        expires = r.expiresAt; resendAt = Date.now() + 30000;
        s1.hidden = true; s2.hidden = false;
        $$('.ca-meta', s2).forEach(function (m) { m.hidden = false; });
        otp.clear(); otp.disable(false); otp.state(null); msg2.textContent = ''; otp.focus();
        clearInterval(timer); timer = setInterval(tick, 1000); tick();
      });
    }
    function check(code) {
      otp.disable(true);
      sim.check(code).then(function (r) {
        if (r.status === 'approved') {
          otp.state('ok'); msg2.textContent = L.ok; msg2.className = 'ca-msg is-ok'; clearInterval(timer);
          $$('.ca-meta', s2).forEach(function (m) { m.hidden = true; });
          if (verifyBtn) verifyBtn.disabled = true;
        } else if (r.status === 'pending') {
          otp.state('error'); otp.disable(false); otp.clear(); otp.focus();
          msg2.textContent = fmt(L.wrong, { n: r.attemptsLeft }); msg2.className = 'ca-msg is-error';
        } else {
          otp.state('error'); msg2.textContent = L.locked; msg2.className = 'ca-msg is-error'; resendAt = 0; tick();
        }
      });
    }
    var otp = CoolAppOtp.mount($('.otp', s2), {
      style: o.style || 'boxes',
      onComplete: function (code) { if (verifyBtn) verifyBtn.disabled = false; else check(code); }
    });
    if (verifyBtn) {
      $('.otp', s2).addEventListener('input', function () { verifyBtn.disabled = otp.value.length !== 6; });
      s2.addEventListener('submit', function (e) { e.preventDefault(); check(otp.value); });
    } else {
      s2.addEventListener('submit', function (e) { e.preventDefault(); });
    }
    s1.addEventListener('submit', function (e) { e.preventDefault(); begin(); });
    $('.resend', s2).addEventListener('click', begin);
    $('.change', s2).addEventListener('click', function () { clearInterval(timer); s2.hidden = true; s1.hidden = false; });
    return function () { clearInterval(timer); };
  }

  function inlineDemo(stage) {
    var sim = new Simulator();
    stage.innerHTML =
      '<div class="ca-card checkout">' +
        '<h3>Checkout</h3>' +
        '<div class="order"><span>2 × Iced latte</span><b>$5.00</b></div>' +
        '<label class="ca-field-label">Phone number for your receipt</label>' +
        '<div class="inline-row"><input class="ca-text" type="tel" value="097 765 4321"><button class="ca-btn send" type="button">Send code</button></div>' +
        '<div class="code-row" hidden style="margin-top:14px">' +
          '<label class="ca-field-label">Code from CoolApp</label>' +
          '<div class="inline-row"><div class="otp"></div><span class="state muted" style="font-size:13px"></span></div>' +
        '</div>' +
        '<div class="ca-msg" role="alert"></div>' +
        '<div style="height:6px"></div><button class="ca-btn ca-btn--block pay" type="button" disabled>Pay $5.00</button>' +
      '</div>';
    var c = $('.ca-card', stage), msg = $('.ca-msg', c), pay = $('.pay', c), send = $('.send', c);
    var otp = CoolAppOtp.mount($('.otp', c), {
      style: 'compact',
      onComplete: function (code) {
        otp.disable(true);
        sim.check(code).then(function (r) {
          if (r.status === 'approved') { otp.state('ok'); $('.state', c).textContent = '✓ Verified'; pay.disabled = false; msg.textContent = ''; }
          else if (r.status === 'pending') { otp.state('error'); otp.disable(false); otp.clear(); otp.focus(); msg.className = 'ca-msg is-error'; msg.textContent = 'Wrong code. ' + r.attemptsLeft + ' tries left.'; }
          else { otp.state('error'); msg.className = 'ca-msg is-error'; msg.textContent = 'Too many tries. Send a new code.'; send.disabled = false; }
        });
      }
    });
    send.addEventListener('click', function () {
      send.disabled = true;
      sim.start($('input', c).value).then(function (r) {
        if (!r.ok) { send.disabled = false; msg.className = 'ca-msg is-error'; msg.textContent = TEXT.en.invalid_phone; return; }
        $('.code-row', c).hidden = false; otp.clear(); otp.disable(false); otp.state(null); otp.focus();
        send.textContent = 'Sent'; setTimeout(function () { send.textContent = 'Resend'; send.disabled = false; }, 30000);
      });
    });
    pay.addEventListener('click', function () { msg.className = 'ca-msg is-ok'; msg.textContent = 'Paid. Receipt sent to your CoolApp.'; pay.disabled = true; });
  }

  function modalDemo(stage) {
    var sim = new Simulator();
    stage.innerHTML =
      '<div class="modal-host">' +
        '<div class="bank">' +
          '<div class="bal">Available balance</div><div class="amt">$1,240.50</div>' +
          '<div class="row"><span>To</span><b>Sok Dara · 012 *** 678</b></div>' +
          '<div class="row"><span>Amount</span><b>$250.00</b></div>' +
          '<div style="height:12px"></div><button class="ca-btn ca-btn--block go" type="button">Transfer $250.00</button>' +
          '<div class="ca-msg done" role="status"></div>' +
        '</div>' +
      '</div>';
    var host = $('.modal-host', stage), done = $('.done', host);
    $('.go', host).addEventListener('click', function () {
      var btn = this; btn.disabled = true;
      sim.start('012345678').then(function (r) {
        var scrim = document.createElement('div');
        scrim.className = 'scrim';
        scrim.innerHTML =
          '<div class="sheet" role="dialog" aria-modal="true" aria-label="Confirm transfer">' +
            '<span class="ca-badge">' + MARK + '<span>Code sent in CoolApp</span></span>' +
            '<h3>Confirm this transfer</h3>' +
            '<p>Enter the code we sent to ' + r.to + ' to send <b>$250.00</b> to Sok Dara.</p>' +
            '<div class="otp"></div><div class="ca-msg" role="alert"></div>' +
            '<div class="ca-meta"><button class="ca-link cancel" type="button">Cancel</button></div>' +
          '</div>';
        host.appendChild(scrim);
        var msg = $('.ca-msg', scrim);
        var otp = CoolAppOtp.mount($('.otp', scrim), {
          style: 'boxes',
          onComplete: function (code) {
            otp.disable(true);
            sim.check(code).then(function (res) {
              if (res.status === 'approved') {
                otp.state('ok');
                setTimeout(function () { scrim.remove(); done.className = 'ca-msg is-ok'; done.textContent = '✓ $250.00 sent to Sok Dara.'; }, 500);
              } else if (res.status === 'pending') {
                otp.state('error'); otp.disable(false); otp.clear(); otp.focus(); msg.className = 'ca-msg is-error'; msg.textContent = 'Wrong code. ' + res.attemptsLeft + ' tries left.';
              } else { msg.className = 'ca-msg is-error'; msg.textContent = 'Too many tries. The transfer was not sent.'; }
            });
          }
        });
        otp.focus();
        $('.cancel', scrim).addEventListener('click', function () { scrim.remove(); btn.disabled = false; });
      });
    });
  }

  var NOTES = {
    boxes: '<h4>Six boxes</h4><p>The most familiar style. Each digit has its own box and the code is checked as soon as the sixth digit is typed.</p><ul><li>Best for sign-in and sign-up pages</li><li>Paste and phone autofill fill all six boxes</li><li>No Verify button needed</li></ul>',
    single: '<h4>One field</h4><p>A single wide field with a Verify button. Simplest for screen readers, password managers and older phones.</p><ul><li>Best when accessibility matters most</li><li>Good inside long forms</li><li>The button gives people a moment to check</li></ul>',
    inline: '<h4>Inline</h4><p>The code sits right under the phone field, inside a bigger form such as checkout or a delivery address.</p><ul><li>Confirms a number without leaving the page</li><li>Small boxes fit beside other fields</li><li>Keep the main button off until approved</li></ul>',
    modal: '<h4>Step-up sheet</h4><p>Ask for a code just before a risky action: a transfer, a password change, a new phone number.</p><ul><li>The person is already signed in</li><li>Name the action and amount in the sheet</li><li>Bind the code to that one action on your server</li></ul>',
    dark: '<h4>Dark theme</h4><p>The same component in dark mode. Put <code>data-theme="dark"</code> on any parent element.</p><ul><li>Lighter indigo keeps contrast</li><li>Works with your own colors via <code>--ca-*</code> variables</li></ul>',
    khmer: '<h4>ភាសាខ្មែរ · Khmer</h4><p>Set <code>lang="km"</code>. Body text uses Khmer OS Siemreap, titles use Khmer OS Muol Light, with Noto Sans Khmer as the fallback.</p><ul><li>Leave the code digits in Latin numbers</li><li>Give Khmer text more line height</li><li>Offer a language switch on the page</li></ul>'
  };
  var stop = null;
  function show(kind) {
    var stage = $('#demo-stage');
    if (stop) { stop(); stop = null; }
    stage.classList.toggle('is-dark', kind === 'dark');
    if (kind === 'inline') inlineDemo(stage);
    else if (kind === 'modal') modalDemo(stage);
    else stop = cardDemo(stage, { style: kind === 'single' ? 'single' : 'boxes', button: kind === 'single', dark: kind === 'dark', lang: kind === 'khmer' ? 'km' : 'en' });
    $('#demo-notes-body').innerHTML = NOTES[kind];
    $$('.demo-tabs button').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.demo === kind)); });
  }
  $$('.demo-tabs button').forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.demo); }); });
  if ($('#demo-stage')) show('boxes');

  /* Buttons and icons: show the loading state */
  var busy = $('#kit-busy');
  if (busy) busy.addEventListener('click', function () {
    busy.setAttribute('aria-busy', 'true'); busy.disabled = true;
    setTimeout(function () { busy.removeAttribute('aria-busy'); busy.disabled = false; }, 1500);
  });
})();
