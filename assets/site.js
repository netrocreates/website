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

/* Ambient winter leaves: a fixed, click-through layer of tiny drifting leaf silhouettes (pure CSS animation). */
(function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var css =
    '.nc-leaves{position:fixed;inset:0;pointer-events:none;z-index:5;overflow:hidden;contain:strict}' +
    '.nc-leaf{position:absolute;top:0;left:0;width:var(--s);height:var(--s);opacity:0;will-change:transform,opacity;' +
      'animation:ncFall var(--d) linear var(--del) infinite}' +
    '.nc-leaf>i{display:block;width:100%;height:100%;animation:ncSway var(--sd) cubic-bezier(.37,0,.63,1) var(--del) infinite alternate}' +
    '.nc-leaf svg{display:block;width:100%;height:100%;filter:blur(var(--b));animation:ncSpin var(--d) linear var(--del) infinite}' +
    '@keyframes ncFall{0%{transform:translate3d(var(--x0),var(--y0),0);opacity:0}12%{opacity:var(--o)}85%{opacity:var(--o)}100%{transform:translate3d(var(--x1),var(--y1),0);opacity:0}}' +
    '@keyframes ncSway{0%{transform:translate3d(calc(var(--sw) * -1),0,0)}100%{transform:translate3d(var(--sw),0,0)}}' +
    '@keyframes ncSpin{0%{transform:rotate(var(--r))}100%{transform:rotate(calc(var(--r) + var(--rt)))}}' +
    '@media (prefers-reduced-motion: reduce){.nc-leaves{display:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // Muted winter palette: frosted charcoal, copper-amber, occasional deep crimson.
  var tones = ['#B9B4AD', '#A39E97', '#8E8A85', '#D08C4A', '#C27A3C', '#E0A060', '#B3262D', '#C4161C'];
  var weights = [3, 2, 2, 3, 2, 2, 1, 1];
  var pick = function () {
    var t = 0, tot = weights.reduce(function (a, b) { return a + b; }), r = Math.random() * tot;
    for (var i = 0; i < tones.length; i++) { t += weights[i]; if (r < t) return tones[i]; }
    return tones[0];
  };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var leaf = function (c) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C17 6 19 11 16.5 16 14.8 19.2 12.8 21 12 22 11.2 21 9.2 19.2 7.5 16 5 11 7 6 12 2Z" fill="' + c + '"/>' +
      '<path d="M12 4.5V21.5" stroke="rgba(0,0,0,0.35)" stroke-width=".9" fill="none"/></svg>';
  };

  // Each leaf gets its own wind path: from the top, from the left or from the right, always drifting downward.
  var path = function () {
    var r = Math.random(), x0, y0, x1, y1;
    if (r < 0.34) { x0 = rnd(0, 100); y0 = -6; x1 = x0 + rnd(-35, 35); y1 = 106; }
    else if (r < 0.67) { x0 = -6; y0 = rnd(-5, 65); x1 = 106; y1 = y0 + rnd(25, 60); }
    else { x0 = 106; y0 = rnd(-5, 65); x1 = -6; y1 = y0 + rnd(25, 60); }
    return '--x0:' + x0.toFixed(1) + 'vw;--y0:' + y0.toFixed(1) + 'vh;--x1:' + x1.toFixed(1) + 'vw;--y1:' + y1.toFixed(1) + 'vh;';
  };
  var build = function () {
    var layer = document.createElement('div');
    layer.className = 'nc-leaves'; layer.setAttribute('aria-hidden', 'true');
    var n = innerWidth <= 720 ? 12 : 18, html = '';
    for (var i = 0; i < n; i++) {
      var d = rnd(26, 42);
      html += '<span class="nc-leaf" style="' +
        path() +
        '--s:' + rnd(9, 17).toFixed(1) + 'px;' +
        '--d:' + d.toFixed(1) + 's;' +
        '--del:-' + rnd(0, d).toFixed(1) + 's;' +            // negative delay: leaves already spread across the screen on load
        '--sd:' + rnd(7, 11).toFixed(1) + 's;' +
        '--sw:' + rnd(18, 40).toFixed(0) + 'px;' +
        '--o:' + rnd(0.4, 0.75).toFixed(2) + ';' +
        '--b:' + (Math.random() < 0.7 ? 0 : rnd(0.3, 1)).toFixed(1) + 'px;' +
        '--r:' + rnd(0, 360).toFixed(0) + 'deg;' +
        '--rt:' + (Math.random() < 0.5 ? -1 : 1) * rnd(50, 140).toFixed(0) + 'deg' +
        '"><i>' + leaf(pick()) + '</i></span>';
    }
    layer.innerHTML = html;
    document.body.insertBefore(layer, document.body.firstChild);
  };
  if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);
})();
