/* ============================================================
   Comportamiento del sitio: cabecera, menú móvil, idioma,
   FAQ, modal legal, datos de contacto y formulario de demo.
   Depende de: assets/config.js, assets/i18n.js
   ============================================================ */
(function () {
  'use strict';

  var CFG = window.SITE_CONFIG || {};
  var FLAGS = { es: '🇪🇸', en: '🇬🇧' };
  /* Páginas como /gracias o /thank-you existen en un solo idioma y lo
     fijan con <body data-lang-lock="es|en">; el resto recuerda la
     elección del visitante. */
  var langLock = document.body.getAttribute('data-lang-lock');
  var langAlt = document.body.getAttribute('data-lang-alt');
  var currentLang = langLock || localStorage.getItem('tdc_lang') || (navigator.language || 'es').slice(0, 2);
  if (!I18N[currentLang]) currentLang = 'es';

  function t(key) {
    var dict = I18N[currentLang] || I18N.es;
    return dict[key] !== undefined ? dict[key] : (I18N.es[key] !== undefined ? I18N.es[key] : key);
  }

  /* ---------- Año en el pie ---------- */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Cabecera y botón "arriba" ---------- */
  var header = document.getElementById('site-header');
  var toTop = document.getElementById('toTop');
  window.addEventListener('scroll', function () {
    if (header) header.classList.toggle('scrolled', window.scrollY > 40);
    if (toTop) toTop.classList.toggle('show', window.scrollY > 600);
  }, { passive: true });
  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- Menú móvil ---------- */
  var burger = document.getElementById('burgerBtn');
  var navLinks = document.getElementById('navLinks');
  if (burger && navLinks) {
    burger.addEventListener('click', function () {
      var open = navLinks.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    navLinks.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        navLinks.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- Pestañas (Qué es) ---------- */
  document.querySelectorAll('[role="tablist"]').forEach(function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
        else if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') next = tabs[0];
        else if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });
  });

  /* ---------- FAQ (acordeón) ---------- */
  document.querySelectorAll('.faq-item').forEach(function (item) {
    var q = item.querySelector('.faq-q');
    if (!q) return;
    q.addEventListener('click', function () {
      var isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach(function (other) {
        other.classList.remove('open');
        var oq = other.querySelector('.faq-q');
        if (oq) oq.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        item.classList.add('open');
        q.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ---------- Modal legal ---------- */
  var legalModal = document.getElementById('legalModal');
  if (legalModal) {
    var panels = {
      aviso: document.getElementById('legalPanelAviso'),
      privacidad: document.getElementById('legalPanelPrivacidad'),
      cookies: document.getElementById('legalPanelCookies'),
    };
    var closeBtn = document.getElementById('legalClose');
    /* Al abrir, el foco entra en el modal; al cerrar, vuelve al botón
       que lo abrió. */
    var lastFocus = null;
    var openLegal = function (tab) {
      if (!legalModal.classList.contains('open')) lastFocus = document.activeElement;
      legalModal.classList.add('open');
      document.querySelectorAll('.legal-tab').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-legal-panel') === tab);
      });
      Object.keys(panels).forEach(function (key) {
        if (panels[key]) panels[key].classList.toggle('active', key === tab);
      });
      if (closeBtn) closeBtn.focus();
    };
    var closeLegal = function () {
      if (!legalModal.classList.contains('open')) return;
      legalModal.classList.remove('open');
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };
    document.querySelectorAll('[data-legal-tab]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        openLegal(btn.getAttribute('data-legal-tab'));
      });
    });
    document.querySelectorAll('.legal-tab').forEach(function (btn) {
      btn.addEventListener('click', function () { openLegal(btn.getAttribute('data-legal-panel')); });
    });
    if (closeBtn) closeBtn.addEventListener('click', closeLegal);
    legalModal.addEventListener('click', function (e) {
      if (e.target === legalModal) closeLegal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeLegal();
      /* Mientras está abierto, el tabulador no sale del modal. */
      if (e.key === 'Tab' && legalModal.classList.contains('open')) {
        var f = legalModal.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- Datos de contacto desde config.js ---------- */
  function applyContactData() {
    document.querySelectorAll('[data-cfg-phone]').forEach(function (el) {
      el.textContent = CFG.phone || '';
      if (el.tagName === 'A') el.href = 'tel:' + (CFG.phoneHref || '');
    });
    document.querySelectorAll('[data-cfg-tel]').forEach(function (el) {
      el.href = 'tel:' + (CFG.phoneHref || '');
    });
    document.querySelectorAll('[data-cfg-wa]').forEach(function (el) {
      el.href = 'https://wa.me/' + (CFG.whatsapp || '');
    });
    document.querySelectorAll('[data-cfg-email]').forEach(function (el) {
      el.textContent = CFG.email || '';
      el.href = 'mailto:' + (CFG.email || '');
    });
    document.querySelectorAll('[data-cfg-address]').forEach(function (el) {
      el.textContent = CFG.address || '';
    });
    document.querySelectorAll('[data-cfg-social]').forEach(function (el) {
      var key = el.getAttribute('data-cfg-social');
      if (CFG[key]) { el.href = CFG[key]; } else { el.style.display = 'none'; }
    });
  }

  /* ---------- Idioma ---------- */
  function applyTranslations(lang) {
    var dict = I18N[lang] || I18N.es;
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (dict[key] !== undefined) el.textContent = dict[key];
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-ph');
      if (dict[key] !== undefined) el.setAttribute('placeholder', dict[key]);
    });
    document.querySelectorAll('[data-i18n-alt]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-alt');
      if (dict[key] !== undefined) el.setAttribute('alt', dict[key]);
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-aria');
      if (dict[key] !== undefined) el.setAttribute('aria-label', dict[key]);
    });
    document.documentElement.lang = lang;
    var flag = document.getElementById('langFlag');
    var code = document.getElementById('langCode');
    if (flag) flag.textContent = FLAGS[lang] || '';
    if (code) code.textContent = lang.toUpperCase();
    document.querySelectorAll('.lang-menu button').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-lang') === lang);
    });
  }

  function setLanguage(lang) {
    currentLang = lang;
    if (!langLock) localStorage.setItem('tdc_lang', lang);
    applyTranslations(lang);
    applyContactData();
  }

  var langSwitch = document.getElementById('langSwitch');
  var langBtn = document.getElementById('langBtn');
  if (langSwitch && langBtn) {
    var setLangOpen = function (open) {
      langSwitch.classList.toggle('open', open);
      langBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    langBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      setLangOpen(!langSwitch.classList.contains('open'));
    });
    document.querySelectorAll('.lang-menu button').forEach(function (b) {
      b.addEventListener('click', function () {
        var lang = b.getAttribute('data-lang');
        /* En una página de un solo idioma, cambiar de idioma es ir a su
           equivalente, no traducir la página a medias. */
        if (langLock && langAlt && lang !== langLock) {
          localStorage.setItem('tdc_lang', lang);
          location.href = langAlt;
          return;
        }
        setLanguage(lang);
        setLangOpen(false);
      });
    });
    document.addEventListener('click', function (e) {
      if (!langSwitch.contains(e.target)) setLangOpen(false);
    });
  }

  /* ---------- Noticias: filtro por tema ---------- */
  var chips = document.querySelectorAll('.blog-filters .chip');
  var blogCount = document.getElementById('blogCount');
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var f = chip.getAttribute('data-filter');
      chips.forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
      var n = 0;
      document.querySelectorAll('#postGrid .post-card').forEach(function (card) {
        var show = f === 'all' || card.getAttribute('data-cat') === f;
        card.hidden = !show;
        if (show) n++;
      });
      if (blogCount) blogCount.textContent = document.documentElement.lang === 'en' ? n + (n === 1 ? ' article' : ' articles') : n + (n === 1 ? ' artículo' : ' artículos');
    });
  });

  /* ---------- Validación del formulario ---------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
  var PHONE_RE = /^[0-9]{6,15}$/;

  function showFieldError(el, msg) {
    el.classList.add('invalid');
    el.setAttribute('aria-invalid', 'true');
    var err = document.getElementById(el.id + '_err');
    if (err) { err.textContent = msg; err.classList.add('show'); }
  }
  function clearFieldError(el) {
    el.classList.remove('invalid');
    el.removeAttribute('aria-invalid');
    var err = document.getElementById(el.id + '_err');
    if (err) err.classList.remove('show');
  }
  function validateField(def) {
    var el = def.el;
    var value = (el.value || '').trim();
    clearFieldError(el);
    if (!value) { showFieldError(el, t('err_required')); return false; }
    if (def.type === 'email' && !EMAIL_RE.test(value)) { showFieldError(el, t('err_email')); return false; }
    if (def.type === 'phone' && !PHONE_RE.test(value.replace(/[\s.\-()]/g, ''))) { showFieldError(el, t('err_phone')); return false; }
    return true;
  }

  function setStatus(el, kind, html) {
    if (!el) return;
    el.className = 'form-status show ' + kind;
    el.innerHTML = html;
  }
  function clearStatus(el) {
    if (!el) return;
    el.className = 'form-status';
    el.innerHTML = '';
  }
  function errorStatusHTML() {
    return '<span>' + t('status_error_intro') + ' ' +
      '<a href="tel:' + (CFG.phoneHref || '') + '">' + t('status_error_call') + '</a> · ' +
      '<a href="https://wa.me/' + (CFG.whatsapp || '') + '" target="_blank" rel="noopener">' + t('status_error_wa') + '</a> · ' +
      t('status_error_email') + ' <a href="mailto:' + (CFG.email || '') + '">' + (CFG.email || '') + '</a></span>';
  }

  /* ---------- Envío del formulario ----------
     Va al CRM: POST multipart a <base><id>/submit con los nombres de
     campo que define el propio formulario del CRM. El id depende del
     tipo de formulario y del idioma activo.                          */
  function endpointFor(kind) {
    var f = CFG.form || {};
    var ids = (f.ids || {})[kind] || {};
    var id = ids[currentLang] || ids.es;
    return (f.mode === 'endpoint' && f.base && id) ? f.base + id + '/submit' : null;
  }

  function sendForm(kind, data) {
    var url = endpointFor(kind);
    if (!url) return Promise.reject(new Error('form-not-configured'));

    var map = (CFG.form || {}).fieldMap || {};
    var fd = new FormData();
    fd.append('formId', url.split('/form/')[1].replace('/submit', ''));
    Object.keys(data).forEach(function (k) {
      fd.append(map[k] || k, data[k]);
    });
    fd.append('browser', JSON.stringify({
      userAgent: navigator.userAgent,
      language: navigator.language,
      platform: navigator.platform,
      origin: location.origin,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    }));
    fd.append('location', location.href);

    return fetch(url, { method: 'POST', body: fd, headers: { Accept: 'application/json' } })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res;
      });
  }

  var form = document.getElementById('demoForm');
  if (form) {
    var statusEl = document.getElementById('d_status');
    var captchaInput = document.getElementById('d_captcha');
    var captchaMsg = document.getElementById('d_captcha_msg');
    var consent = document.getElementById('d_consent');
    var consentErr = document.getElementById('d_consent_err');
    var submitBtn = form.querySelector('button[type="submit"]');

    var fieldDefs = [
      { id: 'd_name', type: 'text' },
      { id: 'd_shop', type: 'text' },
      { id: 'd_email', type: 'email' },
      { id: 'd_phone', type: 'phone' },
      { id: 'd_size', type: 'text' },
    ].map(function (f) { return { el: document.getElementById(f.id), type: f.type }; })
     .filter(function (f) { return f.el; });

    fieldDefs.forEach(function (def) {
      def.el.addEventListener('input', function () { clearFieldError(def.el); });
      def.el.addEventListener('change', function () { clearFieldError(def.el); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearStatus(statusEl);
      if (captchaMsg) captchaMsg.classList.remove('show');
      if (consentErr) consentErr.classList.remove('show');

      var fieldsOk = fieldDefs.map(validateField).every(Boolean);
      var answer = (captchaInput ? captchaInput.value : '').trim().toLowerCase();
      var captchaOk = (CFG.captchaAnswers || []).indexOf(answer) !== -1;
      var consentOk = consent ? consent.checked : true;

      if (captchaInput) captchaInput.setAttribute('aria-invalid', captchaOk ? 'false' : 'true');
      if (!captchaOk && captchaMsg) captchaMsg.classList.add('show');
      if (consent) consent.setAttribute('aria-invalid', consentOk ? 'false' : 'true');
      if (!consentOk && consentErr) { consentErr.textContent = t('err_consent'); consentErr.classList.add('show'); }
      /* Lleva el foco al primer campo con error para que se anuncie. */
      var firstBad = form.querySelector('[aria-invalid="true"]');
      if (firstBad) firstBad.focus();
      if (!fieldsOk || !captchaOk || !consentOk) return;

      var get = function (id) { var el = document.getElementById(id); return el ? el.value : ''; };
      /* El desplegable manda el texto que ve el visitante, que es
         exactamente una de las opciones definidas en el CRM. */
      var sizeSel = document.getElementById('d_size');
      var data = {
        name:    get('d_name'),
        shop:    get('d_shop'),
        email:   get('d_email'),
        phone:   get('d_phone'),
        size:    sizeSel && sizeSel.selectedIndex > 0 ? sizeSel.options[sizeSel.selectedIndex].textContent.trim() : '',
        message: get('d_message'),
        consent: consent && consent.checked ? '1' : '',
      };

      setStatus(statusEl, 'sending', t('status_sending'));
      if (submitBtn) submitBtn.disabled = true;

      sendForm(form.getAttribute('data-form-kind') || 'demo', data)
        .then(function () {
          /* La página de agradecimiento de cada idioma es además la URL
             de conversión. La declara cada página con <body data-thanks>. */
          var thanks = document.body.getAttribute('data-thanks');
          if (thanks) { location.href = thanks; return; }
          if (submitBtn) submitBtn.disabled = false;
          setStatus(statusEl, 'success', t('status_success'));
          form.reset();
        })
        .catch(function (err) {
          if (submitBtn) submitBtn.disabled = false;
          setStatus(statusEl, 'error', errorStatusHTML());
          if (err && err.message === 'form-not-configured') {
            console.warn('[Taller de Chapa y Pintura] Envío del formulario sin configurar: revisa form.mode en assets/config.js');
          } else {
            console.error('[Taller de Chapa y Pintura] Error al enviar el formulario:', err);
          }
        });
    });
  }


  /* ---------- Compartir ----------
     Cualquier <div class="share" data-share data-share-title="..."></div>
     se rellena con los botones. En móvil, donde el navegador ofrece el
     menú nativo de compartir, se muestra además un botón que lo abre. */
  var ICONOS = {
    nativo:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.5 2 2 6.5 2 12c0 1.8.5 3.5 1.4 5L2 22l5.2-1.4c1.4.8 3.1 1.2 4.8 1.2 5.5 0 10-4.5 10-10S17.5 2 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3.1.8.8-3-.2-.3C4 14 3.5 13 3.5 12c0-4.7 3.8-8.5 8.5-8.5s8.5 3.8 8.5 8.5-3.8 8.5-8.5 8.5z"/><path d="M17.1 14.4c-.3-.1-1.6-.8-1.9-.9-.2-.1-.4-.1-.6.1-.2.3-.7.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.6-2.1-.2-.3 0-.5.1-.6.1-.1.3-.4.4-.5.1-.2.2-.3.2-.5.1-.2 0-.4 0-.5-.1-.1-.6-1.5-.9-2.1-.2-.5-.5-.5-.6-.5h-.6c-.2 0-.5.1-.7.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2.1 3.3 5.2 4.6.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.6-.7 1.9-1.3.2-.6.2-1.2.2-1.3-.1-.1-.3-.2-.6-.4z"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.05c.53-1 1.83-2.05 3.76-2.05C20.5 8.65 21 11 21 14.1V21h-4v-6.1c0-1.45-.03-3.32-2.02-3.32-2.02 0-2.33 1.58-2.33 3.21V21H9z"/></svg>',
    x:        '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.9 2H22l-7.6 8.7L23.3 22h-6.9l-5.4-6.9L4.8 22H1.7l8.1-9.3L1 2h7l4.9 6.3L18.9 2zm-1.2 18h1.9L7.4 4H5.4l12.3 16z"/></svg>',
    email:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 7 10 6 10-6"/></svg>',
    enlace:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.5-1.5"/></svg>',
    ok:       '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l5 5L20 6"/></svg>',
  };

  function montarCompartir(caja) {
    var url = location.href.split('#')[0];
    var titulo = caja.getAttribute('data-share-title') || document.title;
    var u = encodeURIComponent(url), ti = encodeURIComponent(titulo);

    var enlaces = [
      { k: 'whatsapp', label: 'WhatsApp', href: 'https://wa.me/?text=' + ti + '%20' + u },
      { k: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/sharing/share-offsite/?url=' + u },
      { k: 'x',        label: 'X',        href: 'https://twitter.com/intent/tweet?url=' + u + '&text=' + ti },
      { k: 'email',    label: 'Email',    href: 'mailto:?subject=' + ti + '&body=' + u },
    ];

    var html = '<span class="share-label">' + t('share_label') + '</span><div class="share-btns">';
    if (navigator.share) {
      html += '<button type="button" class="share-b share-native" aria-label="' + t('share_native') + '">' +
              ICONOS.nativo + '<span>' + t('share_native') + '</span></button>';
    }
    html += enlaces.map(function (l) {
      return '<a class="share-b" href="' + l.href + '" target="_blank" rel="noopener noreferrer" aria-label="' +
             t('share_on') + ' ' + l.label + '">' + ICONOS[l.k] + '</a>';
    }).join('');
    html += '<button type="button" class="share-b share-copy" aria-label="' + t('share_copy') + '">' +
            ICONOS.enlace + '</button></div>' +
            '<span class="share-done" role="status" aria-live="polite"></span>';
    caja.innerHTML = html;

    var aviso = caja.querySelector('.share-done');
    var copiar = caja.querySelector('.share-copy');
    copiar.addEventListener('click', function () {
      var hecho = function () {
        copiar.innerHTML = ICONOS.ok;
        copiar.classList.add('ok');
        aviso.textContent = t('share_copied');
        setTimeout(function () {
          copiar.innerHTML = ICONOS.enlace;
          copiar.classList.remove('ok');
          aviso.textContent = '';
        }, 2200);
      };
      /* Respaldo sin prompt(): algunos navegadores niegan el
         portapapeles si la pestaña no tiene el foco. */
      var aLaAntigua = function () {
        var ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:-100px;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        document.body.removeChild(ta);
        if (ok) { hecho(); } else { aviso.textContent = url; }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(hecho, aLaAntigua);
      } else {
        aLaAntigua();
      }
    });

    var nativo = caja.querySelector('.share-native');
    if (nativo) {
      nativo.addEventListener('click', function () {
        navigator.share({ title: titulo, url: url }).catch(function () {});
      });
    }
  }

  document.querySelectorAll('[data-share]').forEach(montarCompartir);

  /* ---------- Arranque ---------- */
  setLanguage(currentLang);
})();
