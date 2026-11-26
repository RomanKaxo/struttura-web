/* STRUTTURA – chování stránky, třetí kolo. Bez knihoven.
   Všechno, co se hýbe se scrollem, počítá jedna smyčka (naScroll) v requestAnimationFrame. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var klid = window.matchMedia('(prefers-reduced-motion: reduce)');
  var siroky = window.matchMedia('(min-width: 861px)');
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var koren = document.documentElement;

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

  /* ---------- střídání obrázků v rámu (typy podlah, postup): nový se nalije přes starý ---------- */
  function ram(obrazky) {
    var z = 1, on = 0;
    return function (n) {
      if (n === on || !obrazky[n]) return;
      var stary = obrazky[on], novy = obrazky[n]; on = n;
      novy.style.zIndex = ++z; novy.classList.add('je-on');
      setTimeout(function () { if (stary !== obrazky[on]) stary.classList.remove('je-on'); }, klid.matches ? 0 : 950);
    };
  }

  /* ---------- typy podlah ---------- */
  var typy = $('#typy'), typyLi = $$('.typ', typy), typOn = 0, typyZamek = -1e9;
  var typyRam = ram($$('.typy__nahled img', typy));
  function zvolTyp(n) {
    if (n === typOn) return; typOn = n;
    typyLi.forEach(function (li, i) { li.classList.toggle('je-on', i === n); });
    typyRam(n);
  }
  if (typy) {
    typy.classList.add('typy--zive');
    typyLi.forEach(function (li, i) {
      li.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && siroky.matches) { typyZamek = window.scrollY; zvolTyp(i); } });
    });
  }

  /* ---------- postup ---------- */
  var postup = $('.postup'), kroky = $$('.kroky li'), krokOn = 0, tok = $('#tok');
  var postupRam = ram($$('.postup__obr img'));
  if (postup) postup.classList.add('postup--zivy');
  function zvolKrok(n) {
    if (n === krokOn) return; krokOn = n;
    kroky.forEach(function (li, i) { li.classList.toggle('je-on', i === n); });
    postupRam(n);
  }
  function nejblizsi(prvky, cara) {
    var nej = 0, d = Infinity;
    prvky.forEach(function (e, i) { var r = e.getBoundingClientRect(), v = Math.abs(r.top + r.height / 2 - cara); if (v < d) { d = v; nej = i; } });
    return nej;
  }

  /* ---------- výrok: věta se plní inkoustem v tempu čtení ---------- */
  var veta = $('[data-inkoust]'), slova = [];
  if (veta && !klid.matches) {
    var casti = veta.textContent.trim().split(/ +/);
    veta.setAttribute('aria-label', veta.textContent.trim());
    veta.textContent = '';
    casti.forEach(function (c, i) {
      var s = document.createElement('span'); s.className = 's'; s.setAttribute('aria-hidden', 'true'); s.textContent = c; s.style.opacity = '.2';
      veta.appendChild(s); if (i < casti.length - 1) veta.appendChild(document.createTextNode(' ')); slova.push(s);
    });
  }

  /* ---------- vzorník: litá plocha ve WebGL, vytvoří se až těsně před příjezdem ---------- */
  var ODSTINY = {
    grafit: { a: '#19161a', b: '#c6c5c9' },
    perla: { a: '#a9a5a2', b: '#ebe7e1' },
    kour: { a: '#3b3132', b: '#b3a39c' }
  };
  var vzornik = $('#vzornik'), canvas = $('#plocha'), plocha = null;
  var vidim = false, bezi = false, posledni = 0, mysX = 0, liti = null, nalito = false;

  function rozmer() {
    if (!plocha) return;
    var r = canvas.getBoundingClientRect(), s = plocha.state;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    var w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (w > 1600) { h = Math.round(h * 1600 / w); w = 1600; }
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    var naVysku = r.height > r.width;
    s.dir = naVysku ? 1 : 0;                 // na šířku se lije zprava, na výšku zdola
    s.front = naVysku ? 0.34 : 0.5;
    if (!bezi) { s.light = cilSvetla(); plocha.draw(); }
  }
  function cilSvetla() {
    var r = vzornik.getBoundingClientRect();
    var sc = clamp(-r.top / Math.max(1, r.height), -1, 1);
    return 0.62 + mysX * 0.24 - sc * 0.3;
  }
  function nalij(ms) {
    if (klid.matches) { plocha.state.pour = 1; plocha.draw(); return; }
    liti = { od: performance.now(), ms: ms };
    plocha.state.pour = 0;
    spust();
  }
  function snimek(ted) {
    if (!bezi) return;
    var s = plocha.state, dt = Math.min(0.05, (ted - posledni) / 1000); posledni = ted;
    s.t += dt;
    if (liti) { var k = clamp((ted - liti.od) / liti.ms, 0, 1); s.pour = k; if (k >= 1) liti = null; }
    var cil = cilSvetla();
    s.light += (cil - s.light) * Math.min(1, dt * 3.2);     // světlo se za kurzorem dotahuje, neskáče
    plocha.draw();
    if (!liti && Math.abs(cil - s.light) < 0.0004) { bezi = false; return; }   // nic se neděje: smyčka stojí
    requestAnimationFrame(snimek);
  }
  function spust() {
    if (bezi || !plocha || !vidim || document.hidden || (klid.matches && !liti)) return;
    bezi = true; posledni = performance.now(); requestAnimationFrame(snimek);
  }
  function bezWebGL() { if (canvas) canvas.remove(); var f = $('#odstin'); if (f) f.hidden = true; plocha = null; }
  function zalozPlochu() {
    if (plocha || !canvas || !window.STRUTTURA_uvod) return;
    var o = ODSTINY.grafit;
    plocha = window.STRUTTURA_uvod.create(canvas, { varianta: 'b', a: o.a, b: o.b, bare: 1, pour: 0 });
    if (!plocha) { bezWebGL(); return; }
    rozmer();
    window.addEventListener('resize', rozmer);
    document.addEventListener('visibilitychange', function () { document.hidden ? (bezi = false) : spust(); });
    vzornik.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { mysX = e.clientX / window.innerWidth - 0.5; spust(); } });
    $('#odstin').addEventListener('change', function (e) {
      var n = ODSTINY[e.target.value]; if (!n) return;
      var s = plocha.state;
      s.pa = s.a; s.pb = s.b; s.seedPrev = s.seed; s.bare = 0;
      s.a = n.a; s.b = n.b; s.seed = (s.seed + 1) % 7;
      nalij(2400);
    });
    klid.addEventListener('change', function () { if (klid.matches) { bezi = false; liti = null; plocha.state.pour = 1; plocha.draw(); } else spust(); });
  }
  if (vzornik && canvas && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (z) { if (z[0].isIntersecting) zalozPlochu(); }, { rootMargin: '900px 0px' }).observe(vzornik);
    new IntersectionObserver(function (z) {
      vidim = z[0].isIntersecting; if (!vidim) { bezi = false; return; }
      if (plocha && !nalito && z[0].intersectionRatio > 0.3) { nalito = true; nalij(3400); } else spust();
    }, { threshold: [0, 0.3, 0.6] }).observe(vzornik);
  } else bezWebGL();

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

  /* ---------- scroll ---------- */
  var uvod = $('.uvod'), uvodFoto = $('.uvod__foto'), uvodStin = $('.uvod__stin');
  var hrany = $$('.hrana').map(function (svg) { return { svg: svg, cesta: $('path', svg), kde: svg.parentNode, a: -1 }; });
  var posuny = $$('[data-posun]').map(function (o) { return { o: o, img: $('img', o), k: parseFloat(o.getAttribute('data-posun')) || 0.08 }; });
  var lista = $('#lista'), kontakt = $('#kontakt');
  var minuleY = window.scrollY, ceka = false;

  function naScroll() {
    ceka = false;
    var y = window.scrollY, vh = window.innerHeight;
    /* hlavička: dolů se schová, nahoru se vrátí */
    hlava.classList.toggle('je-dole', y > 24);
    if (y > minuleY + 4 && y > vh * 0.7) hlava.classList.add('je-schovana');
    else if (y < minuleY - 4 || y < vh * 0.7) hlava.classList.remove('je-schovana');
    minuleY = y;
    if (lista && kontakt) lista.classList.toggle('je-videt', y > vh * 0.8 && kontakt.getBoundingClientRect().top > vh * 0.75);

    /* typy a postup: aktivní je položka u středu obrazovky */
    if (typy && siroky.matches && Math.abs(y - typyZamek) > 60) { var tr = typy.getBoundingClientRect(); if (tr.top < vh && tr.bottom > 0) zvolTyp(nejblizsi(typyLi, vh * 0.46)); }
    if (postup && siroky.matches) {
      var pr = postup.getBoundingClientRect();
      if (pr.top < vh && pr.bottom > 0) {
        zvolKrok(nejblizsi(kroky, vh * 0.52));
        if (tok && !klid.matches) {
          var k0 = kroky[0].getBoundingClientRect(), kn = kroky[kroky.length - 1].getBoundingClientRect();
          tok.style.transform = 'scaleY(' + clamp((vh * 0.52 - k0.top) / Math.max(1, kn.top + kn.height / 2 - k0.top), 0, 1).toFixed(4) + ')';
        }
      }
    }
    if (klid.matches) return;

    /* úvod ustupuje pod přitékající plochu */
    if (uvod && y < uvod.offsetHeight * 1.3) {
      var p = clamp(y / uvod.offsetHeight, 0, 1);
      uvodFoto.style.transform = 'scale(' + (1 + p * 0.07).toFixed(4) + ')';
      uvodStin.style.opacity = (p * 0.6).toFixed(3);
    }
    /* hrany ploch: čím výš plocha je, tím je hrana rovnější */
    hrany.forEach(function (h) {
      var top = h.kde.getBoundingClientRect().top;
      if (top > vh + 40 || top < -40) return;
      var pp = clamp((vh - top) / (vh * 0.86), 0, 1);
      var a = Math.min(1, pp / 0.14) * Math.pow(1 - pp, 1.5);       // v klidu rovná, při příjezdu se vzedme a pak se srovná
      a = Math.round(a * 500) / 500; if (a === h.a) return; h.a = a;
      var f = function (v) { return (100 - 100 * a * v).toFixed(2); };
      h.cesta.setAttribute('d', 'M0 100V' + f(0.3) + 'C28 ' + f(0.12) + ' 58 ' + f(1.3) + ' 100 ' + f(0.72) + 'V100Z');
    });
    /* věta se plní inkoustem */
    if (slova.length) {
      var vr = veta.getBoundingClientRect();
      if (vr.top < vh && vr.bottom > 0) {
        var kolik = clamp((vh * 0.86 - vr.top) / (vh * 0.42), 0, 1) * (slova.length + 1);
        slova.forEach(function (s, i) { s.style.opacity = (0.2 + 0.8 * clamp(kolik - i, 0, 1)).toFixed(2); });
      }
    }
    /* fotky se v rámu posouvají pomaleji než stránka */
    posuny.forEach(function (x) {
      var r = x.o.getBoundingClientRect();
      if (r.bottom < -80 || r.top > vh + 80) return;
      var off = clamp((r.top + r.height / 2 - vh / 2) / vh, -0.8, 0.8);
      x.img.style.transform = 'translate3d(0,' + (-off * x.k * 100).toFixed(2) + '%,0) scale(' + (1 + x.k * 1.7).toFixed(3) + ')';
    });
    if (vv) {
      var r2 = vyvrt.getBoundingClientRect();
      kresliVyvrt(clamp(-r2.top / Math.max(1, r2.height - vh), 0, 1) * 4);
    }
    if (plocha && vidim) spust();
  }
  function zadejScroll() { if (!ceka) { ceka = true; requestAnimationFrame(naScroll); } }
  window.addEventListener('scroll', zadejScroll, { passive: true });
  window.addEventListener('resize', zadejScroll);
  naScroll();

  /* ---------- nástup obsahu ---------- */
  if ('IntersectionObserver' in window && !klid.matches) {
    var skupiny = ['.zahlavi > p', '.vyrok__obr figcaption', '.typ > :not(.typ__obr):not(h3)', '.typ > h3', '.pripravujeme', '.vzornik__text > p', '.odstin', '.fakta p', '.postup__zahlavi > p', '.ukazka figcaption', '.ukazky__pozn', '.poptavka__uvod > *', '.formular > :not(.stav)', '.pata__sloupce > div', '.pata__znacka'];
    skupiny.forEach(function (s) {
      $$(s).forEach(function (e) {
        var i = Array.prototype.indexOf.call(e.parentNode.children, e);
        e.setAttribute('data-nastup', ''); e.style.setProperty('--i', Math.min(i, 6));
      });
    });
    koren.classList.add('anim');
    var io = new IntersectionObserver(function (zaznamy) {
      zaznamy.forEach(function (z) { if (z.isIntersecting) { z.target.classList.add('je-videt'); io.unobserve(z.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    $$('h2, [data-nastup], [data-odkryt]').forEach(function (e) { io.observe(e); });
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
