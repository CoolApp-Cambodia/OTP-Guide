/* CoolApp OTP: code-entry component. No dependencies.
 *
 *   const otp = CoolAppOtp.mount(document.querySelector('#code'), {
 *     style: 'boxes',          // 'boxes' (default) | 'single' | 'compact'
 *     name: 'code',            // name of the hidden input posted with a <form>
 *     label: 'Six-digit code', // for screen readers
 *     onComplete(code) { ... } // called when six digits are entered
 *   });
 *   otp.value; otp.clear(); otp.focus(); otp.disable(true); otp.state('error'|'ok'|null);
 *
 * Phones can fill the code from the CoolApp notification (autocomplete="one-time-code").
 * Keep the code a string: "012345" must not become 12345.
 */
(function (global) {
  'use strict';
  var LENGTH = 6;

  function digits(text) { return String(text || '').replace(/\D/g, ''); }

  function mount(root, options) {
    var opts = options || {};
    var style = opts.style || 'boxes';
    var length = opts.length || LENGTH;
    var label = opts.label || 'Six-digit code';
    var done = typeof opts.onComplete === 'function' ? opts.onComplete : function () {};
    var inputs = [];
    var lastFired = '';

    root.innerHTML = '';
    root.classList.add('ca-otp', 'ca-otp--' + style);
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', label);

    var hidden = document.createElement('input');
    hidden.type = 'hidden';
    hidden.name = opts.name || 'code';
    root.appendChild(hidden);

    function value() { return inputs.map(function (i) { return i.value; }).join(''); }

    function sync() {
      var v = value();
      hidden.value = v;
      root.classList.remove('is-error');
      if (v.length === length && v !== lastFired) { lastFired = v; done(v); }
      if (v.length < length) lastFired = '';
    }

    function make(attrs) {
      var input = document.createElement('input');
      input.type = 'text';
      input.inputMode = 'numeric';
      input.setAttribute('pattern', '[0-9]*');
      input.spellcheck = false;
      Object.keys(attrs).forEach(function (k) { input.setAttribute(k, attrs[k]); });
      root.appendChild(input);
      return input;
    }

    if (style === 'single') {
      var one = make({ maxlength: String(length), autocomplete: 'one-time-code', 'aria-label': label, placeholder: '······' });
      inputs.push(one);
      one.addEventListener('input', function () {
        one.value = digits(one.value).slice(0, length);
        sync();
      });
    } else {
      for (var i = 0; i < length; i++) {
        if (style === 'boxes' && i === length / 2) {
          var gap = document.createElement('span');
          gap.className = 'ca-otp__gap';
          gap.setAttribute('aria-hidden', 'true');
          root.appendChild(gap);
        }
        inputs.push(make({
          maxlength: i === 0 ? String(length) : '1',
          autocomplete: i === 0 ? 'one-time-code' : 'off',
          'aria-label': label + ', digit ' + (i + 1) + ' of ' + length
        }));
      }
      inputs.forEach(function (input, index) {
        input.addEventListener('focus', function () { input.select(); });
        input.addEventListener('input', function () {
          var d = digits(input.value);
          if (d.length > 1) { spread(d, index); return; } // paste or autofill
          input.value = d;
          if (d && index < length - 1) inputs[index + 1].focus();
          sync();
        });
        input.addEventListener('keydown', function (e) {
          if (e.key === 'Backspace' && !input.value && index > 0) {
            inputs[index - 1].value = '';
            inputs[index - 1].focus();
            sync();
            e.preventDefault();
          } else if (e.key === 'ArrowLeft' && index > 0) {
            inputs[index - 1].focus(); e.preventDefault();
          } else if (e.key === 'ArrowRight' && index < length - 1) {
            inputs[index + 1].focus(); e.preventDefault();
          }
        });
        input.addEventListener('paste', function (e) {
          var text = (e.clipboardData || global.clipboardData).getData('text');
          e.preventDefault();
          spread(digits(text), index);
        });
      });
    }

    function spread(d, from) {
      var start = d.length >= length ? 0 : from;
      for (var j = 0; j < d.length && start + j < length; j++) inputs[start + j].value = d[j];
      inputs[Math.min(start + d.length, length - 1)].focus();
      sync();
    }

    return {
      get value() { return value(); },
      clear: function () { inputs.forEach(function (i) { i.value = ''; }); lastFired = ''; sync(); },
      focus: function () {
        var empty = inputs.filter(function (i) { return !i.value; })[0];
        (empty || inputs[inputs.length - 1]).focus();
      },
      disable: function (off) { inputs.forEach(function (i) { i.disabled = !!off; }); },
      state: function (s) {
        root.classList.toggle('is-error', s === 'error');
        root.classList.toggle('is-ok', s === 'ok');
      }
    };
  }

  global.CoolAppOtp = { mount: mount };
})(window);
