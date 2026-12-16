/* Andrea Robbiani · sito personale
   v15b (2026-10-29): prima schermata e progetti in una sola striscia orizzontale guidata dallo scroll verticale,
   "uguale a come era all'inizio": è la striscia della v7-v11 (_archivio-v11-2026-10-14/main.js, renderWorks), rifatta
   per la v15. La sezione .ride è alta quanto lo scroll che serve e .ride__stage resta ferma (sticky).
   - s = -PRE: si vede la prima schermata con la banda verticale "Progetti" a destra; da -PRE a 0 la striscia scorre
     fino al primo progetto; da 0 a N-1 il progetto s è aperto fino al bordo destro, a sinistra le colonne strette dei
     progetti già passati e a destra niente (Alessio, 2026-10-29: "alla destra non farmi vedere i progetti in
     verticale, solo quelli già passati"); il successivo entra da destra mentre si apre e il precedente si richiude
     (fisarmonica), con una pausa (HOLD) su ogni progetto; poi
     la striscia scopre la colonna di chiusura e la pagina riprende in verticale.
   - Telefono, tablet in verticale, "riduci movimento": niente striscia, i progetti sono una lista (works.css).
   Si aggancia a main.js con window.AR.works (landing, active, copy, layout); main.js dà AR.openSheet e AR.still.
   La versione con le schede che si impilano è in _archivio-v15a-2026-10-29/works.js. */
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = navigator.connection?.saveData === true;
  // la stessa condizione delle regole .ride.is-on in works.css (schermo largo e almeno 6:5)
  const mq = window.matchMedia('(min-width: 961px) and (min-aspect-ratio: 6/5)');
  const AR = (window.AR = window.AR || {});
  const ride = document.querySelector('[data-ride]');
  if (!ride) return;
  const stage = ride.querySelector('.ride__stage');
  const strip = ride.querySelector('.ride__strip');
  const intro = ride.querySelector('.intro');
  const works = ride.querySelector('.sec--works');
  const endCol = ride.querySelector('.works__end');
  const items = [...ride.querySelectorAll('.work')];
  const N = items.length;
  // v16 (2026-12-16): il panino è passato a sinistra e il logo a destra; la banda si centra sotto il logo
  const burger = document.querySelector('.menu__btn');
  const logo = document.querySelector('.top__brand');

  // titoli lettera per lettera (la seconda parola resta nel suo <em>); ogni parola in un .work__word, così nella
  // lista i titoli lunghi vanno a capo tra le parole e non in mezzo
  items.forEach((it) => {
    const t = it.querySelector('.work__title');
    let i = 0;
    const split = (node) => {
      if (node.nodeType !== 3) { [...node.childNodes].forEach(split); return; }
      const frag = document.createDocumentFragment();
      let word = null;
      for (const ch of node.textContent) {
        if (/\s/.test(ch)) { frag.appendChild(document.createTextNode(' ')); word = null; continue; }
        if (!word) { word = document.createElement('span'); word.className = 'work__word'; frag.appendChild(word); }
        const c = document.createElement('span'), s = document.createElement('span');
        c.className = 'c'; s.textContent = ch; s.style.setProperty('--i', i++);
        c.appendChild(s); word.appendChild(c);
      }
      node.replaceWith(frag);
    };
    if (t) [...t.childNodes].forEach(split);
    // nel titolo verticale (flex) testo ed <em> devono stare in un solo elemento: da figli separati lo spazio tra le
    // due parole sparirebbe ("Touroperator")
    const v = it.querySelector('.work__vtitle');
    if (v && !v.querySelector(':scope > span')) { const s = document.createElement('span'); s.append(...v.childNodes); v.appendChild(s); }
    const k = it.querySelector('.work__kind');
    if (k && !k.firstElementChild) { const s = document.createElement('span'); s.textContent = k.textContent; k.replaceChildren(s); }
  });

  /* ---------- Misure. La colonna chiusa è larga quanto la banda, che sta centrata sotto il panino (la sua larghezza è
     il doppio della distanza tra il centro del panino e il bordo destro). La colonna aperta prende tutto il resto meno
     quattro colonne chiuse: a progetto fermo se ne vedono sempre due intere a sinistra e due a destra (2026-10-29,
     Alessio: "due colonne a sinistra e due a destra del progetto, sennò non è bello"). La foto è 16:10 finché c'è posto
     sopra tipo, titolo e pulsante; sugli schermi bassi diventa un po' più larga e si taglia appena ai bordi. ---------- */
  const PRE = 1;                    // tratto iniziale: dalla prima schermata al primo progetto
  const HOLD = 0.2;                 // pausa: prima e dopo ogni progetto aperto la striscia sta ferma per questa frazione
  const END = 0.6 + HOLD;           // tratto finale: la striscia scopre la colonna di chiusura
  const RATIO = 1.6, INFO_MIN = 210;
  let on = false, W = 0, H = 0, wMin = 0, wMax = 0, mediaOpen = 0, unit = 0, rideTop = 0, endW = 0;
  let sNow = 0, sGoal = 0, raf = 0, last = 0;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (t) => t * t * (3 - 2 * t);
  const hold = (t) => smooth(clamp((t - HOLD) / (1 - 2 * HOLD), 0, 1));
  // posizione nella pagina senza i transform (durante il cambio di sezione .flow è spostata)
  const pageTop = (el) => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };
  const progress = (y = window.scrollY) => (unit ? clamp((y - rideTop) / unit - PRE, -PRE, N - 1 + END) : 0);
  const restY = (i) => Math.round(rideTop + (i + PRE) * unit);   // scroll a cui il progetto i è aperto e fermo
  const rideEnd = () => rideTop + ride.offsetHeight - H;

  function measure() {
    on = mq.matches && !reduce;
    ride.classList.toggle('is-on', on);
    if (!on) {
      ride.style.height = ''; strip.style.transform = '';
      items.forEach((it) => { it.style.width = ''; it.style.removeProperty('--mh'); it.style.removeProperty('--e'); it.classList.add('is-open'); });
      root.classList.remove('is-riding'); delete root.dataset.under; delete root.dataset.underMenu;
      return;
    }
    W = root.clientWidth; H = window.innerHeight;
    const b = logo?.getBoundingClientRect();
    wMin = b && b.width ? Math.round(4 * (W - (b.left + b.width / 2))) / 2 : Math.round(W * 0.08);
    wMin = clamp(wMin, 80, 160);
    // a sinistra due colonne chiuse intere (il logo, largo meno di una colonna, sta sempre sopra un colore solo), poi il
    // progetto aperto fino al bordo destro: i successivi restano fuori dallo schermo
    wMax = W - 2 * wMin;
    mediaOpen = Math.min(wMax / RATIO, H - INFO_MIN);
    unit = H * 1.5;                 // scroll verticale per ogni progetto (come nella v11)
    stage.style.setProperty('--W', W + 'px');
    stage.style.setProperty('--w-min', wMin + 'px');
    stage.style.setProperty('--w-max', wMax + 'px');
    ride.style.height = Math.round(H + (PRE + N - 1 + END) * unit + H * 0.25) + 'px';
    rideTop = pageTop(ride);
    endW = endCol?.offsetWidth || 0;
    snap();
  }

  /* ---------- Disegno: larghezza, altezza della foto e apertura (--e) di ogni colonna, posizione della striscia.
     Serve anche per la copia ferma del cambio di sezione (c = gli elementi della copia, real = false). ---------- */
  function paint(c, s, real) {
    const sp = clamp(s, 0, N - 1), k = Math.min(N - 1, Math.floor(sp)), f = hold(sp - k);
    const opens = [];
    const widths = c.items.map((it, i) => {
      let e = i === k ? 1 - f : i === k + 1 ? f : 0;
      if (e < 0.004) e = 0; else if (e > 0.996) e = 1;          // niente righine di foto mentre la planata si assesta
      const w = wMin + (wMax - wMin) * e;
      it.style.width = w.toFixed(2) + 'px';
      it.style.setProperty('--mh', (H * 0.87 + (mediaOpen - H * 0.87) * e).toFixed(1) + 'px');
      it.style.setProperty('--e', e.toFixed(3));
      const open = e > 0.55 && s > -0.35;
      if (open !== it.classList.contains('is-open')) { it.classList.toggle('is-open', open); if (real) playIf(it); }
      opens.push(e);
      return w;
    });
    // il progetto aperto comincia dopo le due colonne strette di sinistra e arriva al bordo destro; prima di s = 0 la
    // striscia ci arriva dalla prima schermata (ci arriva a s = -HOLD, così anche il primo progetto ha la sua pausa intera)
    const pre = smooth(clamp((s + PRE) / (PRE - HOLD), 0, 1));
    if (real) intro?.style.setProperty('--pre', pre.toFixed(3));   // la scheda della prima schermata si allontana (hero.css)
    const Ls = W - wMax;
    const L = W + (Ls - W) * pre;                                // W = prima schermata (W - wMin) + banda (wMin)
    const extra = smooth(clamp((s - (N - 1) - HOLD) / (END - HOLD), 0, 1)) * Math.max(0, Ls + wMax + endW - W);
    const x = L - W - wMin * (k + f) - extra;
    c.strip.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
    if (real) { under(x, widths, opens); AR.heroLogo?.(); }   // heroLogo (main.js): la scena chiara della prima schermata
  }
  // colore del logo e del panino: chiari sopra le colonne scure, scuri sopra la banda e le colonne chiare (sopra la
  // scheda ambra della prima schermata ci pensa hero.js)
  function under(x, widths, opens) {
    if (!root.classList.contains('is-riding')) { delete root.dataset.under; delete root.dataset.underMenu; return; }
    // v16: la banda è blu notte (prima era chiara); le colonne chiuse data-tone="3" sono ambra
    const seq = [[W - wMin, false], [wMin, false], ...widths.map((w, i) => [w, opens[i] < 0.3 && items[i].dataset.tone === '3']), [endW, false]];
    const lightAt = (el) => {
      const r = el?.getBoundingClientRect(); if (!r) return false;
      const lx = r.left + r.width / 2;
      let pos = x;
      for (const [w, l] of seq) { if (lx < pos + w) return l; pos += w; }
      return false;
    };
    if (lightAt(logo)) root.dataset.under = 'light'; else delete root.dataset.under;
    if (lightAt(burger)) root.dataset.underMenu = 'light'; else delete root.dataset.underMenu;
  }
  const real = { strip, items };
  function riding() {
    const y = window.scrollY;
    root.classList.toggle('is-riding', on && y >= rideTop - 1 && y < rideEnd());
  }
  function snap() {
    if (!on) return;
    cancelAnimationFrame(raf); raf = 0;
    sGoal = sNow = progress();
    riding(); paint(real, sNow, true);
  }
  // planata: la striscia insegue lo scroll con un ritardo morbido (come nella v11), uguale a ogni frequenza dello schermo
  function loop(now) {
    const dt = last ? Math.min(64, now - last) : 16.7; last = now;
    sNow += (sGoal - sNow) * (1 - Math.pow(1 - 0.075, dt / 16.7));
    if (Math.abs(sGoal - sNow) < 0.0005) sNow = sGoal;
    paint(real, sNow, true);
    raf = sNow === sGoal ? 0 : requestAnimationFrame(loop);
    if (!raf) last = 0;
  }
  function onScroll() {
    if (!on) return;
    riding();
    sGoal = progress();
    if (!raf) raf = requestAnimationFrame(loop);
  }

  /* ---------- Video: nella striscia parte quello della colonna aperta; nella lista quelli per metà nello schermo.
     Niente video con "riduci movimento", con il risparmio dati o sotto la pagina di un progetto ---------- */
  let sheetOpen = false;
  const canPlay = !reduce && !saveData;
  function playIf(it) {
    const v = it.querySelector('video'); if (!v) return;
    if (canPlay && !sheetOpen && (on ? it.classList.contains('is-open') : v.inView)) v.play().catch(() => {}); else v.pause();
  }
  const listIO = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => entries.forEach((en) => {
    en.target.inView = en.isIntersecting;
    if (!on) playIf(en.target.closest('.work'));
  }), { threshold: 0.5 }) : null;
  items.forEach((it) => { const v = it.querySelector('video'); if (v) listIO?.observe(v); });
  let lastCard = null;
  document.addEventListener('ar:sheet', (e) => {
    sheetOpen = !!e.detail?.open;
    if (sheetOpen) { lastCard = document.activeElement?.closest?.('.work__card') || lastCard; items.forEach((it) => it.querySelector('video')?.pause()); }
    else {
      items.forEach(playIf);
      // chiusa la pagina del progetto, il focus torna sulla colonna da cui era partito
      if (lastCard) { const c = lastCard; lastCard = null; setTimeout(() => c.focus({ preventScroll: true }), 0); }
    }
  });

  /* ---------- Clic: sulla colonna aperta si apre la pagina del progetto, su una chiusa la striscia ci arriva.
     Con la tastiera il progetto che prende il focus viene aperto subito ---------- */
  items.forEach((it, i) => {
    const card = it.querySelector('.work__card');
    card.addEventListener('click', () => {
      if (!on || it.classList.contains('is-open')) { lastCard = card; AR.openSheet?.(card.dataset.project); return; }
      window.scrollTo({ top: restY(i), behavior: 'smooth' });
    });
    card.addEventListener('focus', () => {
      if (!on || !card.matches(':focus-visible') || it.classList.contains('is-open')) return;
      window.scrollTo({ top: restY(i), behavior: 'instant' }); snap();
    });
  });

  /* ---------- Ganci per main.js ---------- */
  AR.works = {
    // dove arrivare: la prima schermata in cima alla striscia, i progetti con il primo aperto e fermo
    landing(id) {
      if (!on) return id === intro.id ? 0 : null;
      if (id === intro.id) return rideTop;
      if (id === works.id) return restY(0);
      return null;
    },
    // sezione che si vede dentro la striscia (per il menu e il cambio di lingua)
    active() {
      if (!on) return null;
      const y = window.scrollY;
      if (y < rideTop - 1 || y >= rideEnd()) return null;
      return progress(y) < -0.5 ? intro.id : works.id;
    },
    // copia ferma della scena come sarà allo scroll y (la "pagina" che entra nel cambio di sezione)
    copy(y) {
      if (!on || !AR.still || y < rideTop - 1 || y >= rideEnd()) return null;
      const wrap = document.createElement('div');
      wrap.className = 'ride is-on is-still';
      wrap.style.cssText = `position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px;`;
      const copy = AR.still(stage);
      wrap.appendChild(copy);
      paint({ strip: copy.querySelector('.ride__strip'), items: [...copy.querySelectorAll('.work')] }, progress(y), false);
      return wrap;
    },
    // dopo un salto (cambio di sezione, indirizzo con la sezione): misure nuove e niente planata
    layout() { measure(); },
  };

  // il link "Vai ai contenuti" porta al primo progetto aperto, non dentro la scena ferma
  document.querySelector('.skip')?.addEventListener('click', (e) => {
    if (!on) return;
    e.preventDefault();
    window.scrollTo({ top: restY(0), behavior: 'instant' }); snap();
    items[0]?.querySelector('.work__card')?.focus({ preventScroll: true });
  });

  let rq = 0;
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { cancelAnimationFrame(rq); rq = requestAnimationFrame(measure); });
  mq.addEventListener?.('change', measure);
  window.addEventListener('load', measure);
  if (document.fonts) document.fonts.ready.then(measure);
  measure();
})();
