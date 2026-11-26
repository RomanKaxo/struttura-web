/* STRUTTURA – chování stránky. Bez knihoven. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var klid = window.matchMedia('(prefers-reduced-motion: reduce)');
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---------- hlavička a mobilní menu ---------- */
  var hlava = $('#hlava'), burger = $('.burger');
  function zavriMenu() { hlava.classList.remove('je-otevrena'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Otevřít menu'); }
  burger.addEventListener('click', function () {
    var o = hlava.classList.toggle('je-otevrena');
    burger.setAttribute('aria-expanded', String(o));
    burger.setAttribute('aria-label', o ? 'Zavřít menu' : 'Otevřít menu');
  });
  $$('.menu a').forEach(function (a) { a.addEventListener('click', zavriMenu); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && hlava.classList.contains('je-otevrena')) { zavriMenu(); burger.focus(); }
  });

  /* ---------- úvod: litá podlaha, varianta A (interiér) nebo B (shora, ?hero=b) ---------- */
  var ODSTINY = {
    grafit: { a: '#19161a', b: '#c6c5c9', tint: 0.72 },
    perla: { a: '#a9a5a2', b: '#ebe7e1', tint: 0.94 },
    kour: { a: '#3b3132', b: '#b3a39c', tint: 0 }       // ve variantě A je to přirozená barva fotky
  };
  var varianta = document.documentElement.dataset.hero === 'b' ? 'b' : 'a';
  var canvas = $('#podlaha'), scena = $('.uvod'), uvod = null;
  var uvodVidet = true, bezi = false, posledni = 0, mysX = 0, liti = null, zaklad = 0;

  function rozmer() {
    if (!uvod) return;
    var r = canvas.getBoundingClientRect(), s = uvod.state, b = varianta === 'b';
    var dpr = Math.min(window.devicePixelRatio || 1, b ? 1.25 : 1.5);
    var w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    var max = b ? 1600 : 1920; if (w > max) { h = Math.round(h * max / w); w = max; }
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    var naVysku = r.height > r.width;
    s.obzor = parseFloat(getComputedStyle(scena).getPropertyValue('--obzor')) || 0.62;
    s.dir = naVysku ? 1 : 0;
    s.focus = naVysku ? 0.68 : 0.62;            // světelná nika ve zdi zůstane v záběru a mimo vzorky
    s.front = naVysku ? 1 - s.obzor - 0.05 : 0.47;
    zaklad = b ? 0.62 : 0;
    if (!bezi) { s.light = cilSvetla(); uvod.draw(); }
  }
  function cilSvetla() {
    var sc = clamp(window.scrollY / Math.max(1, scena.offsetHeight), 0, 1);
    return varianta === 'b' ? zaklad + mysX * 0.22 - sc * 0.3 : mysX * 0.1 - sc * 0.14;
  }

  function nalij(ms) {
    // nová vrstva se rozlije přes předchozí
    if (klid.matches) { uvod.state.pour = 1; uvod.draw(); return; }
    liti = { od: performance.now(), ms: ms };
    uvod.state.pour = 0;
    spust();
  }

  function snimek(ted) {
    if (!bezi) return;
    var s = uvod.state, dt = Math.min(0.05, (ted - posledni) / 1000); posledni = ted;
    s.t += dt;
    if (liti) {
      var k = clamp((ted - liti.od) / liti.ms, 0, 1);
      s.pour = k; if (k >= 1) liti = null;
    }
    // světlo se plynule dotahuje za myší a scrollem (tlumená pružina místo skoku)
    var cil = cilSvetla();
    s.light += (cil - s.light) * Math.min(1, dt * 3.2);
    uvod.draw();
    // ve variantě A se nic samo nehýbe: jakmile světlo dojede, smyčka se zastaví
    if (varianta === 'a' && !liti && Math.abs(cil - s.light) < 0.0004) { bezi = false; return; }
    requestAnimationFrame(snimek);
  }
  function spust() {
    if (bezi || !uvod || !uvodVidet || document.hidden || (klid.matches && !liti)) return;
    bezi = true; posledni = performance.now(); requestAnimationFrame(snimek);
  }
  function stuj() { bezi = false; }

  function bezWebGL() { if (canvas) canvas.remove(); var f = $('#odstin'); if (f) f.hidden = true; uvod = null; }
  if (canvas && window.STRUTTURA_uvod) {
    var prvni = ODSTINY.grafit;
    uvod = window.STRUTTURA_uvod.create(canvas, { varianta: varianta, foto: 'assets/img/hero-interier.webp', a: prvni.a, b: prvni.b, tint: prvni.tint, bare: 1, pour: 0 });
    if (uvod) {
      uvod.hotovo.then(function () {
        rozmer();
        window.addEventListener('resize', rozmer);
        new IntersectionObserver(function (e) { uvodVidet = e[0].isIntersecting; uvodVidet ? spust() : stuj(); }).observe(scena);
        document.addEventListener('visibilitychange', function () { document.hidden ? stuj() : spust(); });
        scena.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { mysX = e.clientX / window.innerWidth - 0.5; spust(); } });
        window.addEventListener('scroll', spust, { passive: true });
        nalij(3200);
        $('#odstin').addEventListener('change', function (e) {
          var o = ODSTINY[e.target.value]; if (!o) return;
          var s = uvod.state;
          s.pa = s.a; s.pb = s.b; s.tintPrev = s.tint; s.seedPrev = s.seed; s.bare = 0;
          s.a = o.a; s.b = o.b; s.tint = o.tint; s.seed = (s.seed + 1) % 7;
          nalij(2400);
        });
        klid.addEventListener('change', function () { klid.matches ? (stuj(), liti = null, uvod.state.pour = 1, uvod.draw()) : spust(); });
      }, bezWebGL);
    } else bezWebGL();
  }

  /* ---------- skladba: jádrový vývrt, vrstvy se pokládají při scrollu ---------- */
  var vyvrt = $('#vyvrt'), vv = null;
  if (vyvrt && $('svg', vyvrt) && !klid.matches && window.CSS && CSS.supports('position', 'sticky')) {
    vv = {
      g: [1, 2, 3, 4, 5].map(function (n) { return $('.vr[data-vrstva="' + n + '"]', vyvrt); }),
      li: [1, 2, 3, 4, 5].map(function (n) { return $('.vrstvy li[data-vrstva="' + n + '"]', vyvrt); }),
      rozliti: $('.vv-rozliti', vyvrt), lesk: $('.vv-lesk', vyvrt), p: -1, on: -1
    };
    vyvrt.classList.add('vyvrt--zivy');
  }
  var ven3 = function (t) { return 1 - Math.pow(1 - t, 3); };
  function kresliVyvrt(p) {                      // p: 0 (jen beton) až 4 (hotová podlaha)
    if (Math.abs(p - vv.p) < 0.002) return; vv.p = p;
    for (var i = 1; i < 5; i++) {
      var t = clamp(p - (i - 1), 0, 1), g = vv.g[i];
      g.style.opacity = clamp(t * 3.5, 0, 1).toFixed(3);
      if (i < 3) g.style.transform = 'translateY(' + (-(1 - ven3(t)) * 64).toFixed(1) + 'px)';
      if (i === 3) {                              // metalika: vrstva dosedne a kresba se rozlije od středu
        g.style.transform = 'translateY(' + (-(1 - ven3(clamp(t * 2.5, 0, 1))) * 40).toFixed(1) + 'px)';
        var e = ven3(clamp((t - 0.2) / 0.8, 0, 1));
        vv.rozliti.setAttribute('transform', 'translate(280 304) scale(' + e.toFixed(3) + ') translate(-280 -304)');
      }
      if (i === 4) vv.lesk.setAttribute('transform', 'translate(' + (-300 + t * 860).toFixed(1) + ' 0) skewX(-28)');   // lak: přejede po něm odlesk
    }
    var on = Math.min(4, Math.floor(p + 0.85));   // popis se přepne, jakmile vrstva začne dosedat
    if (on !== vv.on) { vv.on = on; vv.li.forEach(function (li, n) { li.classList.toggle('je-on', n === on); }); }
  }

  /* ---------- scroll: lesk na obrázcích, skládání řezu, postup ---------- */
  var lesky = $$('[data-lesk]').map(function (o) { return { o: o, l: $('.lesk', o) }; });
  var tok = $('#tok'), kroky = $('.kroky');
  var ceka = false;
  function naScroll() {
    ceka = false;
    var vh = window.innerHeight;
    hlava.classList.toggle('je-dole', window.scrollY > 24);
    if (klid.matches) return;
    lesky.forEach(function (x) {
      var r = x.o.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      var k = (r.top + r.height / 2) / vh;           // 1 dole, 0 nahoře
      x.l.style.transform = 'translateX(' + ((1 - k) * 420 - 130).toFixed(1) + '%) skewX(-12deg)';
    });
    if (vv) {
      var vr = vyvrt.getBoundingClientRect(), hv = hlava.offsetHeight;
      kresliVyvrt(clamp((hv - vr.top) / Math.max(1, vr.height - (vh - hv)), 0, 1) * 4);
    }
    if (tok && kroky) {
      var kr = kroky.getBoundingClientRect();
      var p = clamp((vh * 0.9 - kr.top) / (vh * 0.55), 0, 1);
      tok.style.transform = 'scaleX(' + p.toFixed(3) + ')';
    }
  }
  function zadejScroll() { if (!ceka) { ceka = true; requestAnimationFrame(naScroll); } }
  window.addEventListener('scroll', zadejScroll, { passive: true });
  window.addEventListener('resize', zadejScroll);
  naScroll();

  /* ---------- nástup obsahu ---------- */
  if ('IntersectionObserver' in window && !klid.matches) {
    var skupiny = ['.uvod__text > *', '.zahlavi > *', '.typ > :not(.obr)', '.pripravujeme', '.fakta p', '.kroky li', '.ukazka figcaption', '.poptavka__uvod > *', '.formular > :not(.stav)', '.pata__sloupce > div', '.pata__znacka'];
    skupiny.forEach(function (s) {
      $$(s).forEach(function (e) {
        var i = Array.prototype.indexOf.call(e.parentNode.children, e);
        e.setAttribute('data-nastup', ''); e.style.setProperty('--i', Math.min(i, 6));
      });
    });
    $$('.typ .obr, .ukazka .obr').forEach(function (e, i) { e.setAttribute('data-odkryt', ''); e.style.setProperty('--i', i % 3); });
    var io = new IntersectionObserver(function (zaznamy) {
      zaznamy.forEach(function (z) { if (z.isIntersecting) { z.target.classList.add('je-videt'); io.unobserve(z.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('[data-nastup], [data-odkryt]').forEach(function (e) { io.observe(e); });
  }

  /* ---------- formulář (prototyp: nic se neodesílá) ---------- */
  var form = $('#formular');
  if (form) {
    var fotky = $('#f-fotky'), fotkyText = $('#fotky-text'), stav = $('#stav');
    fotky.addEventListener('change', function () {
      var n = fotky.files.length;
      fotkyText.textContent = n === 0 ? 'Přiložit fotky podkladu' : n === 1 ? 'Přiložena 1 fotka: ' + fotky.files[0].name : n < 5 ? 'Přiloženy ' + n + ' fotky' : 'Přiloženo ' + n + ' fotek';
    });
    var over = function (id, ok) {
      var i = $('#f-' + id), e = $('#e-' + id);
      i.setAttribute('aria-invalid', String(!ok)); e.hidden = ok;
      if (!ok) i.setAttribute('aria-describedby', 'e-' + id); else i.removeAttribute('aria-describedby');
      return ok;
    };
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var mail = $('#f-mail').value.trim();
      var a = over('jmeno', $('#f-jmeno').value.trim().length > 1);
      var b = over('tel', $('#f-tel').value.replace(/\D/g, '').length >= 9);
      var c = over('mail', mail === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail));
      if (!(a && b && c)) { stav.textContent = ''; var bad = $('[aria-invalid="true"]', form); if (bad) bad.focus(); return; }
      stav.textContent = 'Prototyp: údaje jsou v pořádku, ale formulář zatím nikam neodesílá. Odeslání se napojí před spuštěním webu.';
    });
  }
})();
