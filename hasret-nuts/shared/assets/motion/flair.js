/* ==========================================================================
   Hasret Nuts – Feinschliff der Bewegung (Progressive Enhancement)
   Styles und Übersicht: flair.css · Doku: docs/LOGO-UND-INTRO.md
   Verborgen wird nur, was unterhalb des Bildschirms liegt und dieses Skript selbst
   wieder zeigt. Bei reduzierter Bewegung beendet sich das Skript sofort.
   window.HNFlair (für shop.js und die Einzeldatei-Vorschau):
     swap(fn)           Ansicht mit Überblendung wechseln
     picture(from)      Bild-URL des Produkts zu einem Kauf-Knopf ('' = keins)
     landed(el)         Ring am Warenkorb nach dem Flug
   ========================================================================== */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var api = { swap: function (fn) { fn(); }, picture: function () { return ''; }, landed: function () {} };
  window.HNFlair = api;
  if (reduce) return;

  function $$(s, el) { return Array.prototype.slice.call((el || doc).querySelectorAll(s)); }
  function shown(el) { return el.getClientRects().length > 0; }
  function vh() { return window.innerHeight || root.clientHeight; }
  var canAnimate = typeof Element.prototype.animate === 'function';

  /* Wörter eines Elements einzeln verpacken (Text und <em> bleiben, Leerzeichen auch) */
  function splitWords(el, make) {
    var n = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 1) { walk(c); return; }
        if (c.nodeType !== 3 || !c.nodeValue.trim()) return;
        var frag = doc.createDocumentFragment();
        c.nodeValue.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          frag.appendChild(/^\s+$/.test(part) ? doc.createTextNode(part) : make(part, n++));
        });
        node.replaceChild(frag, c);
      });
    })(el);
    return n;
  }

  /* ---------------- 2) Titel */
  function introRunning() {
    return /(^|\s)hn-intro-on(\s|$)/.test(root.className) && !/hn-intro-(skip|done)/.test(root.className) && !!doc.querySelector('[data-hn-intro]');
  }
  function title(delay) {
    var h = $$('main h1').filter(shown)[0];
    if (!h) return;
    if (!h._flSplit) {
      h._flSplit = true;
      splitWords(h, function (word, i) {
        var o = doc.createElement('span'), s = doc.createElement('span');
        o.className = 'fl-w'; s.textContent = word; s.style.setProperty('--w', String(Math.min(i, 9)));
        o.appendChild(s); return o;
      });
    }
    h.style.setProperty('--fl-delay', delay + 's');
    /* erneut abspielen, wenn die Ansicht wieder geöffnet wird */
    $$('.fl-w > span', h).forEach(function (s) { s.style.animation = 'none'; });
    void h.offsetWidth;
    $$('.fl-w > span', h).forEach(function (s) { s.style.animation = ''; });
  }

  /* ---------------- 4) Bild-Vorhang */
  var VEIL = '.tile__media .photo--img, .story .photo--img, .promo__media.photo--img, .page-banner, .zoom > .photo--img, .band--pearl .photo--img, .split .photo--img, .timeline__photo, .messe-teaser .photo--img, .gallery-sec .photo--img';
  var veilIO = 'IntersectionObserver' in window ? new IntersectionObserver(function (list) {
    var i = 0;
    list.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.style.setProperty('--fl-stagger', Math.min(i++, 4) * 90 + 'ms');
      e.target.classList.remove('is-veiled');
      veilIO.unobserve(e.target);
    });
  }, { threshold: 0.12 }) : null;
  function veil() {
    if (!veilIO) return;
    $$(VEIL).forEach(function (f) {
      if (f._flVeil || !shown(f)) return;
      f._flVeil = true;
      if (f.getBoundingClientRect().top < vh()) return;
      f.classList.add('is-veiled');
      void f.offsetWidth;
      f.classList.add('fl-veil');
      veilIO.observe(f);
    });
  }

  /* ---------------- 1), 3), 5) alles, was am Scrollen hängt: ein gemeinsamer Takt */
  var bar = doc.createElement('div');
  bar.className = 'fl-progress'; bar.setAttribute('aria-hidden', 'true');
  doc.body.appendChild(bar);
  var bands = $$('.wordband__row');
  var lit = $$('.promise__quote').map(function (q) {
    var words = [];
    splitWords(q, function (word) { var s = doc.createElement('span'); s.className = 'fl-lit'; s.textContent = word; words.push(s); return s; });
    return { el: q, words: words };
  });
  var ticking = false;
  function frame() {
    ticking = false;
    var h = vh(), max = root.scrollHeight - h;
    bar.style.transform = 'scaleX(' + (max > 80 ? Math.min(1, Math.max(0, window.pageYOffset / max)) : 0).toFixed(4) + ')';
    bands.forEach(function (b) {
      if (!shown(b)) return;
      var r = b.parentNode.getBoundingClientRect();
      if (r.bottom < -80 || r.top > h + 80) return;
      b.style.setProperty('--band', ((h - r.top) / (h + r.height)).toFixed(4));
    });
    lit.forEach(function (q) {
      if (!shown(q.el)) return;
      var r = q.el.getBoundingClientRect();
      /* beginnt, wenn der Text hereinkommt, und ist fertig, bevor er die Bildschirmmitte verlässt */
      var p = (h * 0.86 - r.top) / (h * 0.42 + r.height * 0.35), n = q.words.length;
      q.words.forEach(function (w, i) { w.style.setProperty('--lit', Math.min(1, Math.max(0, p * (n + 4) - i) / 4).toFixed(2)); });
    });
  }
  function tick() { if (!ticking) { ticking = true; window.requestAnimationFrame(frame); } }
  window.addEventListener('scroll', tick, { passive: true });
  window.addEventListener('resize', tick);

  /* ---------------- 6) Seitenwechsel */
  function enter(delay) { title(delay); veil(); frame(); }
  /* Angetippte Produktkarte merken: ihr Bild wandert auf die Produktseite */
  doc.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('.card a[href]') : null;
    $$('.card .photo').forEach(function (f) { if (f.style.viewTransitionName) f.style.viewTransitionName = ''; });
    if (!a) return;
    var card = a.closest('.card'), pic = card.querySelector(card.classList.contains('show-b') ? '.ib' : '.ia');
    if (pic) pic.style.viewTransitionName = 'hn-product';
  }, true);
  /* Während der Überblendung liegt ein Standbild über der Seite. Wer in diesem Moment tippt,
     soll trotzdem treffen: Überblendung sofort beenden und das Tippen weiterreichen. */
  var running = null, skipped = 0;
  function track(t) {
    if (!t) return;
    running = t;
    function end() { if (running === t) running = null; }
    [t.ready, t.updateCallbackDone].forEach(function (p) { if (p && p.catch) p.catch(function () {}); });
    if (t.finished && t.finished.then) t.finished.then(end, end);
  }
  window.addEventListener('pagereveal', function (e) { track(e.viewTransition); });
  if (doc.activeViewTransition) track(doc.activeViewTransition);
  window.addEventListener('pointerdown', function () {
    if (!running) return;
    skipped = Date.now();
    running.skipTransition();
  }, true);
  window.addEventListener('click', function (e) {
    if (!e.isTrusted || e.target !== root || Date.now() - skipped > 700) return;
    skipped = 0;
    var hit = doc.elementFromPoint(e.clientX, e.clientY);
    var el = hit && hit.closest ? hit.closest('a,button,input,select,textarea,label,summary') : null;
    if (el) { if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) el.focus(); el.click(); }
  });
  api.swap = function (fn) {
    if (typeof doc.startViewTransition !== 'function') { fn(); enter(0.05); return; }
    var ran = false;
    function run() {
      if (ran) return;
      ran = true;
      $$('.card .photo').forEach(function (f) { if (f.style.viewTransitionName) f.style.viewTransitionName = ''; });
      fn(); enter(0.12);
    }
    try {
      track(doc.startViewTransition(run));
    } catch (err) { run(); }
  };

  /* ---------------- 7) Warenkorb-Flug */
  api.picture = function (from) {
    var box = from && from.closest ? from.closest('.card, .pdp, [data-pdp], main') : null;
    var img = box && (box.querySelector('.ia img') && box.classList.contains('card') ? box.querySelector('.ia img') : box.querySelector('.gallery__img.is-active img'));
    return img ? img.currentSrc || img.src : '';
  };
  api.landed = function (el) {
    if (!el || !canAnimate) return;
    var r = el.getBoundingClientRect(), ring = doc.createElement('i');
    if (!r.width) return;
    ring.className = 'fl-ring'; ring.setAttribute('aria-hidden', 'true');
    ring.style.left = r.left + r.width / 2 + 'px'; ring.style.top = r.top + r.height / 2 + 'px';
    doc.body.appendChild(ring);
    ring.animate([{ transform: 'scale(.5)', opacity: 1 }, { transform: 'scale(1.9)', opacity: 0 }], { duration: 620, easing: 'ease-out' }).onfinish = function () { ring.remove(); };
  };

  /* ---------------- 8) Nüsse antippen: Treffer per Abstand, damit die Nüsse keine Klicks abfangen */
  var field = doc.querySelector('[data-nut-field]');
  if (field && canAnimate) doc.addEventListener('click', function (e) {
    if (!e.isTrusted || !shown(field) || (e.target.closest && e.target.closest('a,button,input,label,select,textarea'))) return;
    $$('.nut', field).some(function (nut) {
      var svg = nut.querySelector('svg'), use = svg && svg.querySelector('use'), r = nut.getBoundingClientRect();
      if (!use || !r.width) return false;
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      if (Math.abs(e.clientX - cx) > r.width / 2 + 12 || Math.abs(e.clientY - cy) > r.height / 2 + 12) return false;
      svg.animate([{ transform: 'none' }, { transform: 'translateY(-34px) rotate(200deg) scale(1.18)', offset: 0.4 }, { transform: 'translateY(0) rotate(360deg)', offset: 0.8 }, { transform: 'translateY(-5px) rotate(360deg)', offset: 0.9 }, { transform: 'rotate(360deg)' }], { duration: 900, easing: 'ease-out' });
      for (var i = 0; i < 8; i++) crumb(svg, cx, cy, i);
      return true;
    });
  });
  function crumb(svg, x, y, i) {
    var c = doc.createElement('i'), a = (i / 8) * Math.PI * 2, d = 46 + (i % 3) * 22;
    c.className = 'fl-crumb'; c.setAttribute('aria-hidden', 'true');
    c.style.left = x + 'px'; c.style.top = y + 'px';
    c.appendChild(svg.cloneNode(true));
    doc.body.appendChild(c);
    var dx = Math.cos(a) * d, dy = Math.sin(a) * d - 30;
    c.animate([{ transform: 'scale(.4)', opacity: 1 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1) rotate(' + (i % 2 ? 160 : -160) + 'deg)', opacity: 1, offset: 0.45, easing: 'ease-in' }, { transform: 'translate(' + dx * 1.35 + 'px,' + (dy + 130) + 'px) scale(.7) rotate(' + (i % 2 ? 380 : -380) + 'deg)', opacity: 0 }], { duration: 950, easing: 'ease-out' }).onfinish = function () { c.remove(); };
  }

  /* ---------------- Start: der Titel beginnt, wenn sich die Türen der Eröffnung öffnen */
  enter(introRunning() ? 1.15 : 0.1);
})();
