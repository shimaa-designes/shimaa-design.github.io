/* Shared behaviour: language (remembered), mobile menu, reveal, case-study role tabs,
   service pre-selection on the contact form, and the Web3Forms inquiry form. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Year in footer */
  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* Language: EN is the default, AR switches to RTL. Choice is kept across pages. */
  function setLang(lang) {
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('.lang-btn').forEach(function (b) {
      b.textContent = lang === 'ar' ? 'English' : 'عربي';
      b.setAttribute('aria-label', lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
    });
    try { localStorage.setItem('shimaa-lang', lang); } catch (e) {}
  }
  var saved = null;
  try { saved = localStorage.getItem('shimaa-lang'); } catch (e) {}
  setLang(saved === 'ar' ? 'ar' : 'en');
  document.querySelectorAll('.lang-btn').forEach(function (b) {
    b.addEventListener('click', function () { setLang(root.lang === 'ar' ? 'en' : 'ar'); });
  });

  /* Mobile menu, closes with Escape and on link click */
  var menuBtn = document.getElementById('menuBtn');
  var links = document.getElementById('navLinks');
  function setMenu(open) {
    if (!links || !menuBtn) return;
    links.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { setMenu(!links.classList.contains('open')); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  if (links) links.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

  /* Reveal on scroll */
  var items = document.querySelectorAll('.reveal, .draw');
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('visible'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* Case study: role tabs (Customer, Courier, Merchant, Admin). Keeps the hash in sync. */
  var tabs = document.querySelectorAll('.role-tab');
  if (tabs.length) {
    var roles = Array.prototype.map.call(tabs, function (t) { return t.getAttribute('data-role'); });
    function showRole(role, push) {
      if (roles.indexOf(role) === -1) role = roles[0];
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-role') === role;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      document.querySelectorAll('.role-panel').forEach(function (p) {
        p.hidden = p.getAttribute('data-role') !== role;
      });
      if (push && history.replaceState) history.replaceState(null, '', '#' + role);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { showRole(t.getAttribute('data-role'), true); });
      t.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var next = (i + (e.key === 'ArrowRight' ? 1 : roles.length - 1)) % roles.length;
        tabs[next].focus();
        showRole(roles[next], true);
      });
    });
    showRole(location.hash.replace('#', ''), false);
    window.addEventListener('hashchange', function () { showRole(location.hash.replace('#', ''), false); });
  }

  /* Contact form */
  var form = document.getElementById('inquiryForm');
  if (!form) return;

  /* Pre-select a service when the link came from a service card: contact.html?service=ux-research */
  var SERVICE_VALUES = {
    'website': 'Website Design',
    'mobile-app': 'Mobile App Design',
    'ux-research': 'UX Research',
    'prototype': 'Wireframes and Prototypes',
    'redesign': 'UI Redesign'
  };
  var wanted = SERVICE_VALUES[new URLSearchParams(location.search).get('service')];
  if (wanted) {
    var radio = form.querySelector('input[name="service"][value="' + wanted + '"]');
    if (radio) radio.checked = true;
  }

  var MSG = {
    required: ['هذا الحقل مطلوب.', 'This field is required.'],
    email: ['أدخل بريداً إلكترونياً صحيحاً.', 'Enter a valid email address.'],
    sending: ['جارٍ الإرسال...', 'Sending...'],
    ok: ['تم إرسال رسالتك. سأرد عليك خلال يومي عمل.', 'Your message was sent. I will reply within two working days.'],
    err: ['تعذّر الإرسال. حاول مرة أخرى، أو راسلني مباشرة عبر البريد.', 'Could not send. Please try again, or email me directly.']
  };
  function t(k) { return MSG[k][root.lang === 'ar' ? 0 : 1]; }

  function setError(input, key) {
    var field = input.closest('.field');
    var box = field.querySelector('.error');
    field.classList.toggle('invalid', !!key);
    input.setAttribute('aria-invalid', String(!!key));
    box.textContent = key ? t(key) : '';
  }
  function validate(input) {
    if (input.required && !input.value.trim()) return 'required';
    if (input.type === 'email' && input.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value)) return 'email';
    return '';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var first = null;
    form.querySelectorAll('input[required], textarea[required]').forEach(function (input) {
      var key = validate(input);
      setError(input, key);
      if (key && !first) first = input;
    });
    var status = document.getElementById('formStatus');
    if (first) { first.focus(); status.className = 'status'; status.textContent = ''; return; }

    var btn = document.getElementById('submitBtn');
    btn.disabled = true;
    status.className = 'status';
    status.textContent = t('sending');

    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Accept': 'application/json' },
      body: new FormData(form)
    }).then(function (res) { return res.json(); })
      .then(function (data) {
        if (!data.success) throw new Error(data.message || 'failed');
        form.reset();
        status.className = 'status ok';
        status.textContent = t('ok');
      })
      .catch(function () {
        status.className = 'status err';
        status.textContent = t('err');
      })
      .finally(function () { btn.disabled = false; });
  });

  form.querySelectorAll('input[required], textarea[required]').forEach(function (input) {
    input.addEventListener('blur', function () { setError(input, validate(input)); });
  });
})();
