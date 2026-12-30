/* Shared behaviour for every page: language, navigation, reveal, filters, contact form. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ----- Language (EN left-to-right, AR right-to-left), remembered across pages ----- */
  var saved = null;
  try { saved = localStorage.getItem('lang'); } catch (e) {}
  function setLang(lang) {
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('.lang-btn').forEach(function (b) {
      b.textContent = lang === 'ar' ? 'English' : 'عربي';
      b.setAttribute('aria-label', lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
    });
    try { localStorage.setItem('lang', lang); } catch (e) {}
  }
  setLang(saved === 'ar' ? 'ar' : 'en');
  document.querySelectorAll('.lang-btn').forEach(function (b) {
    b.addEventListener('click', function () { setLang(root.lang === 'ar' ? 'en' : 'ar'); });
  });

  /* ----- Mobile menu ----- */
  var menuBtn = document.getElementById('menuBtn');
  var links = document.getElementById('navLinks');
  if (menuBtn && links) {
    menuBtn.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
  }

  /* ----- Reveal on scroll ----- */
  var items = document.querySelectorAll('.reveal, .draw-path');
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('visible'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); }
      });
    }, { threshold: 0.15 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ----- Portfolio filters ----- */
  var filterBtns = document.querySelectorAll('.filter');
  var cards = document.querySelectorAll('.work[data-kind]');
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.getAttribute('data-filter');
      filterBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      cards.forEach(function (c) {
        var kinds = c.getAttribute('data-kind').split(' ');
        c.hidden = !(f === 'all' || kinds.indexOf(f) !== -1);
      });
    });
  });

  /* ----- Contact form: validation, loading, success and error states ----- */
  var form = document.getElementById('inquiryForm');
  if (!form) return;

  var MSG = {
    required: ['هذا الحقل مطلوب.', 'This field is required.'],
    email: ['أدخل بريداً إلكترونياً صحيحاً.', 'Enter a valid email address.'],
    sending: ['جارٍ الإرسال...', 'Sending...'],
    ok: ['تم إرسال استفسارك بنجاح. سأرد عليك خلال يومي عمل.', 'Your inquiry was sent. I will reply within two working days.'],
    err: ['تعذّر الإرسال. حاول مرة أخرى، أو راسلني مباشرة عبر البريد.', 'Could not send. Please try again, or email me directly.']
  };
  var t = function (k) { return MSG[k][root.lang === 'ar' ? 0 : 1]; };

  function fieldOf(input) { return input.closest('.field'); }
  function setError(input, key) {
    var field = fieldOf(input);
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
