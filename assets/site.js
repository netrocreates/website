/* Netro Creates — site settings, featured work, form sending and the video player. */
(function () {
  'use strict';
  var FORM_TO = 'info@netrocreates.com';

  function getJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }

  window.NC_SITE = {};
  window.NC_WORK = [];
  window.NC_READY = Promise.all([getJSON('/content/site.json'), getJSON('/content/work.json')]).then(function (res) {
    window.NC_SITE = res[0] || {};
    var w = res[1];
    window.NC_WORK = (w && (w.items || w)) || [];
    if (!Array.isArray(window.NC_WORK)) window.NC_WORK = [];
  });

  /* Fill the details set in the admin panel into the page. */
  function fill() {
    var s = window.NC_SITE || {};
    var reg = [];
    if (s.kvk) reg.push('KvK ' + s.kvk);
    if (s.btw) reg.push('BTW ' + s.btw);
    Array.prototype.forEach.call(document.querySelectorAll('[data-site="reg"]'), function (el) {
      el.textContent = reg.length ? ' · ' + reg.join(' · ') : '';
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-site="waDisplay"]'), function (el) {
      el.textContent = s.whatsapp ? s.whatsapp : 'WhatsApp';
    });
  }
  document.addEventListener('dc:rendered', fill);

  /* Forms: every form on the site is emailed to info@netrocreates.com. */
  var LANG_NAMES = { en: 'English', nl: 'Dutch', de: 'German', fr: 'French', es: 'Spanish' };
  window.NC_SEND = function (form) {
    if (!form || !form.elements) return;
    var data = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.disabled) return;
      if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
      data[el.name] = el.type === 'checkbox' ? 'yes' : el.value;
    });
    var page = (location.pathname.replace(/\//g, '') || 'home').replace('.html', '');
    if (!data.email && /@/.test(data.contact || '')) data.email = String(data.contact).trim();
    if (page === 'audit' && window.__dc && window.__dc.state) {
      var ans = window.__dc.state.ans || [], words = ['No', 'Sometimes', 'Yes'], sc = 0;
      for (var i = 0; i < 6; i++) { sc += (ans[i] || 0); data['question_' + (i + 1)] = words[ans[i] || 0]; }
      data.score = sc + ' / 12';
    }
    var lang = (document.documentElement.lang || 'en').slice(0, 2);
    data._subject = 'New ' + (page === 'audit' ? 'free audit request' : 'website message') + (data.name ? ' from ' + data.name : '');
    data._template = 'table';
    data._captcha = 'false';
    data.page = page;
    data.language = LANG_NAMES[lang] || lang;
    if (data.email) {
      data._replyto = data.email;
      data._autoresponse = AUTO[lang] || AUTO.en;
    }
    fetch('https://formsubmit.co/ajax/' + FORM_TO, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data)
    }).catch(function () {});
  };
  var AUTO = {
    en: 'Thank you for contacting Netro Creates. We have received your message and will reply personally within one working day. — Netro Creates, Rotterdam',
    nl: 'Bedankt voor je bericht aan Netro Creates. We hebben het ontvangen en reageren binnen één werkdag persoonlijk. — Netro Creates, Rotterdam',
    de: 'Vielen Dank für Ihre Nachricht an Netro Creates. Wir haben sie erhalten und antworten innerhalb eines Werktages persönlich. — Netro Creates, Rotterdam',
    fr: 'Merci d’avoir contacté Netro Creates. Nous avons bien reçu votre message et vous répondrons personnellement sous un jour ouvré. — Netro Creates, Rotterdam',
    es: 'Gracias por contactar con Netro Creates. Hemos recibido tu mensaje y te responderemos personalmente en un día laborable. — Netro Creates, Rotterdam'
  };

  /* Featured work: clicking the front video opens it in a player. */
  function openPlayer(id) {
    var box = document.createElement('div');
    box.className = 'nc-player';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.innerHTML = '<button type="button" class="nc-player-x" aria-label="Close">×</button>' +
      '<div class="nc-player-frame"><iframe src="https://www.youtube-nocookie.com/embed/' + id +
      '?autoplay=1&rel=0&playsinline=1" title="Video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>';
    var close = function () { if (box.parentNode) box.parentNode.removeChild(box); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('.nc-player-x')) close(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(box);
    box.querySelector('.nc-player-x').focus();
  }
  document.addEventListener('click', function (e) {
    var fig = e.target && e.target.closest ? e.target.closest('.wk-item.pos-0') : null;
    var id = fig && fig.getAttribute('data-yt');
    if (id) { e.preventDefault(); openPlayer(id); }
  });

  var css = document.createElement('style');
  css.textContent =
    '.wk-item.pos-0[data-yt]:not([data-yt=""]){cursor:pointer}' +
    '.nc-player{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.88);display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box}' +
    '.nc-player-frame{width:min(100%,calc((100vh - 96px)*16/9),1200px);aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#000;box-shadow:0 30px 90px rgba(0,0,0,.6)}' +
    '.nc-player-frame iframe{width:100%;height:100%;border:0;display:block}' +
    '.nc-player-x{position:absolute;top:16px;right:20px;width:48px;height:48px;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(20,20,20,.7);color:#fff;font-size:28px;line-height:1;cursor:pointer}';
  document.head.appendChild(css);
})();

/* Lite mode for phones and touch screens: same design, fewer expensive effects. */
(function () {
  try {
    var mq = window.matchMedia;
    var lite = (mq && (mq('(max-width: 900px)').matches || mq('(pointer: coarse)').matches));
    if (lite) document.documentElement.classList.add('nc-lite');
  } catch (e) {}
  var css = document.createElement('style');
  css.textContent =
    '.nc-lite .cine-grain,.nc-lite .cine-vignette,.nc-lite .cine-cursor,.nc-lite svg.grain{display:none!important}' +
    '.nc-lite .svc-img::after,.nc-lite .wk-tile::after,.nc-lite .jr-back::before{display:none!important}' +
    '.nc-lite .rec-hud,.nc-lite .wk-arrow,.nc-lite .nc-wa,.nc-lite [class*="lang"],.nc-lite .mob-bar{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}' +
    '.nc-lite .rec-hud{background:rgba(5,5,5,0.7)!important}' +
    '.nc-lite .nc3d-l,.nc-lite .end-bg{will-change:auto!important}' +
    '.nc-lite .nc3d-sub{filter:none!important}' +
    '.nc-lite .nc3d-shine,.nc-lite .nc-float-shine{display:none!important}' +
    '.nc-lite .blob-a,.nc-lite .blob-b,.nc-lite .blob-c{animation-duration:30s!important}';
  (document.head || document.documentElement).appendChild(css);
})();
(function () {
  var css = document.createElement('style');
  css.textContent = '@media (max-width: 520px){.nav-word{display:none}}';
  (document.head || document.documentElement).appendChild(css);
})();
