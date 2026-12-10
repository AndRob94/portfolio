/* Andrea Robbiani · sito personale
   v15 (2026-10-29): intestazione con solo logo e panino (menu piccolo), titoli che salgono lettera per lettera,
   pagina del progetto e cambio di sezione. La striscia orizzontale dei progetti è in works.js, che si aggancia qui
   attraverso window.AR (vedi "Ganci" sotto). La v14 è in _archivio-v14-2026-10-29/main.js. */
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // i testi creati da qui seguono <html lang> (index.html in italiano, en/index.html in inglese)
  const I18N = {
    it: { claimsPause: 'Ferma le frasi', claimsPlay: 'Fai ripartire le frasi', menu: 'Menu', menuClose: 'Chiudi il menu', project: 'Progetto', close: 'Chiudi', role: 'Ruolo', client: 'Cliente', stack: 'Stack', status: 'Stato', open: 'Apri il sito', prev: '← Precedente', next: 'Successivo →', note: 'Esc per chiudere · ← → per cambiare progetto', sheet: 'progetto-', works: 'progetti' },
    en: { claimsPause: 'Pause the rotating lines', claimsPlay: 'Resume the rotating lines', menu: 'Menu', menuClose: 'Close the menu', project: 'Project', close: 'Close', role: 'Role', client: 'Client', stack: 'Stack', status: 'Status', open: 'Visit the site', prev: '← Previous', next: 'Next →', note: 'Esc to close · ← → to switch project', sheet: 'project-', works: 'works' },
  };
  const L = I18N[root.lang] || I18N.it;
  const panels = [...document.querySelectorAll('[data-panel]')];
  const firstId = panels[0]?.id || '';

  /* ---------- Ganci con works.js (caricato prima di questo file). works.js può definire window.AR.works con:
     landing(id) → scroll a cui arrivare per quella sezione (o null), active() → id della sezione che si vede dentro
     la striscia (o null fuori), copy(y) → copia ferma di quello che si vede allo scroll y (o null), layout() → si
     rimette a posto dopo un salto. Da qui escono AR.openSheet(key), AR.still(nodo) e l'evento "ar:sheet". ---------- */
  const AR = (window.AR = window.AR || {});
  const W = () => AR.works || {};

  /* ---------- Intestazione: logo e panino sempre in alto; scorrendo compare il fondo ---------- */
  const top = document.querySelector('.top');
  const flow = document.querySelector('.flow');
  function onHeader() { top?.classList.toggle('is-scrolled', window.scrollY > 8); }

  /* ---------- Menu: il panino apre il menu piccolo; chiuso è "inert" ---------- */
  const menu = document.querySelector('.menu');
  const menuBtn = menu?.querySelector('.menu__btn');
  const menuPanel = document.getElementById('menu-panel');
  const setMenu = (open) => {
    if (!menu) return;
    const was = menu.classList.contains('is-open');
    menu.classList.toggle('is-open', open);
    menuBtn?.setAttribute('aria-expanded', String(open));
    menuBtn?.setAttribute('aria-label', open ? L.menuClose : L.menu);
    if (menuPanel) menuPanel.inert = !open;
    if (was && !open && menuPanel?.contains(document.activeElement)) menuBtn?.focus({ preventScroll: true });
  };
  menuPanel?.querySelectorAll('.nav__link').forEach((el, i) => el.style.setProperty('--i', i));
  menuBtn?.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  document.addEventListener('click', (e) => { if (menu?.classList.contains('is-open') && !menu.contains(e.target)) setMenu(false); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Sezione attiva: la voce del menu della sezione che si vede ---------- */
  const menuLinks = [...document.querySelectorAll('.menu__nav .nav__link')];
  let activeId = '';
  function currentPanel() {
    const inRide = W().active?.();
    if (inRide && document.getElementById(inRide)) return document.getElementById(inRide);
    const line = window.innerHeight * 0.35;
    let cur = panels[0];
    for (const p of panels) if (p.getBoundingClientRect().top <= line) cur = p;
    return cur;
  }
  function onActive() {
    const cur = currentPanel();
    if (!cur || cur.id === activeId) return;
    activeId = cur.id;
    menuLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + cur.id));
  }

  /* ---------- Titoli enormi: lettere in maschera che salgono una dopo l'altra ---------- */
  document.querySelectorAll('[data-split]').forEach((el) => {
    const label = el.textContent.replace(/\s+/g, ' ').trim();
    const pop = el.hasAttribute('data-pop');
    const wrap = document.createElement('span');
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.display = 'contents';
    let i = 0;
    [...el.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        for (const ch of n.textContent) {
          const s = document.createElement('span');
          s.className = ch === ' ' ? 'ch ch--sp' : 'ch';
          s.textContent = ch === ' ' ? ' ' : ch;
          // data-pop (titolo dei contatti): la lettera ha un'ombra fissa (::before) e un livello sopra che salta al passaggio
          if (pop && ch !== ' ') { s.dataset.l = ch; const f = document.createElement('span'); f.className = 'ch__pop'; f.textContent = ch; s.replaceChildren(f); }
          s.style.setProperty('--i', i++);
          wrap.appendChild(s);
        }
      } else if (n.nodeType === 1) {
        const s = document.createElement('span');
        s.className = 'ch';
        s.style.setProperty('--i', i + 2);
        n.replaceWith(s); s.appendChild(n);
        wrap.appendChild(s);
      }
    });
    el.textContent = '';
    el.appendChild(wrap);
    el.setAttribute('aria-label', label);
  });
  // anche il contatore sale dalla sua maschera, subito dopo il titolo
  document.querySelectorAll('.head__count').forEach((el) => {
    const s = document.createElement('span');
    s.className = 'ch';
    s.style.setProperty('--i', 4);
    s.textContent = el.textContent.trim();
    el.replaceChildren(s);
  });

  /* ---------- Contatori: da 0 al numero (gli anni partono da poco prima) ---------- */
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  function finishCount(el) {
    const n = parseInt(el.dataset.count, 10);
    if (!Number.isFinite(n)) return;
    el.dataset.done = '1';
    const out = el.querySelector('.ch') || el;
    out.textContent = String(n).padStart(out.textContent.trim().length, '0');
  }
  function countUp(el) {
    const n = parseInt(el.dataset.count, 10);
    if (!Number.isFinite(n) || el.dataset.done) return;
    el.dataset.done = '1';
    const out = el.querySelector('.ch') || el;
    const pad = out.textContent.trim().length, from = n >= 1000 ? n - 40 : 0, dur = 1500, t0 = performance.now();
    const fmt = (v) => String(v).padStart(pad, '0');
    if (reduce) { out.textContent = fmt(n); return; }
    (function step(now) {
      const p = Math.min(1, (now - t0) / dur);
      out.textContent = fmt(Math.round(from + (n - from) * easeOut(p)));
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- Prima schermata: la ruota delle scene (2026-12-03) ----------
     Riferimento di Alessio: "Lena Varga Hero" di motionsites.ai. Ogni scena (l'h1 e i .intro__alt) è uno spicchio di una
     ruota enorme con il perno fuori dallo schermo: le lettere escono, la linea fra i due colori entra dall'angolo dove
     andrà il testo nuovo e attraversa lo schermo fino all'angolo opposto, i due mondi girano con lei e si assestano. Il
     perno cambia a ogni giro (way), così la linea non fa mai due volte di fila la stessa strada. Il disegno è di dune.js
     (duneWheel). Va da sola; si ferma con la pausa, fuori dallo schermo e con la scheda in secondo piano; con "riduci
     movimento" resta la scena di apertura. */
  const claims = document.querySelector('[data-claims]');
  if (claims) {
    const FIRST = 4200, REST = 3000, OUT = 460, TURN = 2100;   // ms: prima attesa, lettura, uscita delle lettere, giro
    const intro = claims.closest('.intro'), side = intro.querySelector('.intro__side'), btn = intro.querySelector('.intro__pause');
    const cv = intro.querySelector('.stage__fx'), logo = document.querySelector('.top__mark'), h1 = claims.querySelector('h1');
    const RAD = Math.PI / 180;
    // at = angolo del testo; cut = taglio della linea, che entra sempre dalla parte del testo. Obliquo con il perno oltre
    // l'angolo di fianco (h) o quello sopra/sotto (v); quasi verticale, perno sopra o sotto (x); quasi orizzontale, perno a
    // destra o a sinistra (y). A ogni giro completo h e v, x e y si scambiano: dieci cambi tutti diversi
    const scenes = [h1, ...intro.querySelectorAll('.intro__alt')].map((el, i) => ({ el, tone: el.dataset.tone, at: el.dataset.at || 'tl', cut: 'vhxvy'[i % 5] }));
    let lap = 0;
    intro.dataset.tone = scenes[0].tone;

    /* lettere: ogni parola resta intera, ogni lettera ha il suo ritardo (--i) */
    function letters(el) {
      let i = 0;
      const walk = (node) => {
        if (node.nodeType !== 3) { [...node.childNodes].forEach(walk); return; }
        const frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (/^\s/.test(w)) { frag.append(' '); return; }
          const word = document.createElement('span'); word.className = 'nobr';
          for (const c of w) { const ch = document.createElement('span'); ch.className = 'ch'; ch.style.setProperty('--i', i++); ch.textContent = c; word.append(ch); }
          frag.append(word);
        });
        node.replaceWith(frag);
      };
      walk(el);
      el.style.setProperty('--n', i);
      el.classList.add('is-split');
    }
    scenes.slice(1).forEach((s) => letters(s.el));
    // l'h1 non si spezza in lettere (lo leggono Google e gli screen reader): le lettere sono di una copia con le stesse righe
    let copy = null;
    function h1Copy() {
      const state = copy?.classList.contains('is-in');
      copy?.remove();
      copy = document.createElement('p');
      copy.className = 'intro__claim intro__alt'; copy.dataset.tone = '0'; copy.setAttribute('aria-hidden', 'true');
      const lines = [];
      const walk = (node, em) => {
        if (node.nodeType !== 3) { if (!node.classList?.contains('sr-only')) node.childNodes.forEach((n) => walk(n, em || node.nodeName === 'EM')); return; }
        for (const w of node.textContent.matchAll(/\S+/g)) {
          const r = document.createRange(); r.setStart(node, w.index); r.setEnd(node, w.index + w[0].length);
          const y = r.getBoundingClientRect().top, last = lines[lines.length - 1];
          if (last && Math.abs(last.y - y) < 8) last.words.push([w[0], em]);
          else lines.push({ y, words: [[w[0], em]] });
        }
      };
      walk(h1, false);
      lines.forEach((l) => {
        const row = document.createElement('span');
        l.words.forEach(([w, em], k) => {
          if (k && !/^[,.;:]/.test(w)) row.append(' ');
          const n = em ? document.createElement('em') : document.createTextNode(w);
          if (em) n.textContent = w;
          row.append(n);
        });
        copy.append(row);
      });
      letters(copy);
      if (state) copy.classList.add('is-in');
      claims.append(copy);
    }
    const textOf = (i) => (i ? scenes[i].el : copy);

    /* ---------- misure: posto dei testi e strada della linea ---------- */
    let box = null, place = null;
    const turned = (s) => [s.at[1] === 'r' ? -1 : 1, s.at[0] === 'b' ? -1 : 1];
    // rettangoli del testo che si vede (l'h1 comincia con un .sr-only, che non conta)
    const inked = (el) => [...el.children].filter((n) => !n.classList.contains('sr-only')).flatMap((n) => [...n.getClientRects()]);
    function layout() {
      const W = intro.clientWidth, H = intro.clientHeight; if (!W || !H) return;
      const a = intro.getBoundingClientRect(), sd = side.getBoundingClientRect(), l = logo.getBoundingClientRect();
      const rel = (r) => [r.left - a.left, r.top - a.top, r.right - a.left, r.bottom - a.top];
      const line = side.offsetTop, words = Math.max(...[...side.querySelectorAll('p > *, .btns > *')].map((n) => n.getBoundingClientRect().right));
      intro.style.setProperty('--low', H - line + 'px');
      scenes.forEach((s) => {
        // in basso a destra sta accanto alla riga e ai pulsanti; se non ci sta, sale sopra
        if (s.at === 'br') { s.el.classList.remove('is-up'); s.el.classList.toggle('is-up', Math.min(...inked(s.el).map((c) => c.left)) < words + 40); }
        const t = inked(s.el).map(rel);
        s.box = [Math.min(...t.map((c) => c[0])), Math.min(...t.map((c) => c[1])), Math.max(...t.map((c) => c[2])), Math.max(...t.map((c) => c[3]))];
        s.look = [...turned(s), s.at[0] === 'b' ? 1 - s.box[1] / H : s.box[3] / H];
      });
      const mid = (r) => { const [x, y, x2, y2] = rel(r); return [(x + x2) / 2, (y + y2) / 2]; };
      box = { W, H, side: mid({ left: sd.left, right: words, top: sd.top, bottom: sd.bottom }), logo: mid(l), btn: btn && !btn.hidden ? mid(btn.getBoundingClientRect()) : [W - 40, H - 40] };
      place = { open: 0.74 * Math.min(1, Math.max(0, (scenes[0].box[2] / W - 0.7) / 0.1)), line: line / H };   // open: fin dove arriva il titolo
      const now = scenes[cur];
      window.duneWheel?.(cv, { ...place, a: now.tone, b: now.tone, ta: now.look, tb: now.look, ra: 0, rb: 0, edge: 9 });
    }
    // strada della linea verso la scena s: il perno, e gli angoli misurati dall'asse perno → centro dello schermo, positivi
    // dalla parte da cui entra la scena nuova
    function way(s) {
      const { W, H } = box, [tx, ty] = turned(s).map((k) => -k), far = 0.95 * Math.hypot(W, H);   // testo: 1 = a destra, in basso
      const cut = lap % 2 ? { h: 'v', v: 'h', x: 'y', y: 'x' }[s.cut] : s.cut;
      const [x, y, entry] = {
        h: [W / 2 - tx * W * 0.95, H / 2 + ty * H * 0.95, [tx, ty]], v: [W / 2 + tx * W * 0.95, H / 2 - ty * H * 0.95, [tx, ty]],
        x: [W / 2, H / 2 - ty * far, [tx, 0]], y: [W / 2 - tx * far, H / 2, [0, ty]],
      }[cut];
      const n = Math.hypot(W / 2 - x, H / 2 - y), ax = (W / 2 - x) / n, ay = (H / 2 - y) / n;
      const raw = ([u, v]) => Math.atan2(ax * (v - y) - ay * (u - x), ax * (u - x) + ay * (v - y));
      const dir = raw([W / 2 * (1 + entry[0]), H / 2 * (1 + entry[1])]) > 0 ? 1 : -1, ang = (p) => dir * raw(p);
      const all = [[0, 0], [W, 0], [0, H], [W, H]].map(ang), from = Math.max(...all) + 2.5 * RAD, arc = from - Math.min(...all) + 2.5 * RAD;
      const [l, t, r, b] = s.box;
      return { x, y, ax, ay, dir, from, arc, side: ang(box.side), logo: ang(box.logo), btn: ang(box.btn), text: Math.min(...[[l, t], [r, t], [l, b], [r, b]].map(ang)) };
    }

    /* ---------- logo, panino e velo dello scroll seguono la scena chiara che hanno sotto (html[data-hero] = il suo tono) ---------- */
    let tone = '';
    const lightTone = (t) => (t === '0' || t === '1' ? '' : t);
    function header() {
      const a = intro.getBoundingClientRect(), l = logo.getBoundingClientRect(), x = l.left + l.width / 2, y = l.top + l.height / 2;
      const over = x > a.left && x < a.right && y > a.top && y < a.bottom;
      if (tone && over) root.dataset.hero = tone; else delete root.dataset.hero;
    }
    window.addEventListener('scroll', header, { passive: true });
    AR.heroLogo = header;   // la striscia (works.js) continua a scivolare dopo l'ultimo evento di scroll

    /* ---------- il giro ---------- */
    let cur = 0, to = 0, go = null, clock = 0, wait = FIRST, on = false, seen = false, paused = false, raf = 0, last = 0, timer = 0;
    // parte piano, corre, supera di poco l'arrivo e si assesta
    const wave = (u) => 1 - Math.exp(-6 * u) * Math.cos(6 * u), swing = (x) => wave(x * x * (3 - 2 * x)) / wave(1);
    function begin() {
      if (!cur) { if (!copy) h1Copy(); copy.classList.add('is-in'); h1.classList.add('is-ghost'); void copy.offsetWidth; }
      to = (cur + 1) % scenes.length; on = true; clock = 0;
      if (!to && !copy) h1Copy();
      go = way(scenes[to]);
      textOf(cur).classList.add('is-out');
    }
    function step() {
      if (clock < OUT) return;
      const s = swing(Math.min(1, (clock - OUT) / TURN)), A = scenes[cur], B = scenes[to];
      const edge = go.from - go.arc * s, { x, y, ax, ay, dir } = go;
      window.duneWheel?.(cv, { ...place, x, y, ax, ay, dir, a: A.tone, b: B.tone, ta: A.look, tb: B.look, ra: -dir * go.arc * s, rb: dir * go.arc * (1 - s), edge, live: true });
      if (edge < go.side) intro.dataset.tone = B.tone;
      if (btn && edge < go.btn) btn.dataset.tone = B.tone;
      const t = lightTone(edge < go.logo ? B.tone : A.tone);
      if (t !== tone) { tone = t; header(); }
      // le lettere entrano appena la linea ha liberato il loro posto
      if (edge < go.text) { textOf(cur).classList.remove('is-in', 'is-out'); textOf(to).classList.add('is-in'); }
    }
    function end() {
      const B = scenes[to];
      textOf(cur).classList.remove('is-in', 'is-out'); textOf(to).classList.add('is-in');
      intro.dataset.tone = B.tone; if (btn) btn.dataset.tone = B.tone;
      tone = lightTone(B.tone); header();
      window.duneWheel?.(cv, { a: B.tone, b: B.tone, ta: B.look, tb: B.look, ra: 0, rb: 0, edge: 9, live: false });
      cur = to; on = false; clock = 0; wait = REST;
      if (!cur) lap++;
    }
    // fra un giro e l'altro non si disegna niente: si aspetta con un timer. La pausa lascia finire il giro in corso
    function tick(now) {
      raf = 0;
      if (!seen || document.hidden) return;
      clock += Math.max(0, Math.min(64, now - last)); last = now;
      if (clock >= OUT + TURN) { end(); run(); return; }
      step();
      raf = requestAnimationFrame(tick);
    }
    function run() {
      clearTimeout(timer);
      if (!seen || document.hidden || raf || (paused && !on)) return;
      const start = () => { last = performance.now(); raf = requestAnimationFrame(tick); };
      if (on) { start(); return; }
      timer = setTimeout(() => { if (!box) { wait = 300; run(); return; } begin(); start(); }, wait);
    }
    function relayout() {
      if (on) { cancelAnimationFrame(raf); raf = 0; end(); }
      layout();
      if (copy) { copy.classList.remove('is-out'); h1Copy(); }
      run();
    }
    layout();
    document.fonts?.ready.then(relayout);
    if ('ResizeObserver' in window) { let w = 0, h = 0; new ResizeObserver(() => { if (intro.clientWidth !== w || intro.clientHeight !== h) { w = intro.clientWidth; h = intro.clientHeight; relayout(); } }).observe(intro); }
    if (!reduce && 'IntersectionObserver' in window) {
      new IntersectionObserver((en) => { seen = en[en.length - 1].isIntersecting; run(); }, { threshold: 0.4 }).observe(intro);
      document.addEventListener('visibilitychange', run);
      if (btn) {
        btn.hidden = false;
        const label = () => { btn.classList.toggle('is-paused', paused); btn.setAttribute('aria-label', paused ? L.claimsPlay : L.claimsPause); };
        btn.addEventListener('click', () => { paused = !paused; label(); run(); });
        label();
      }
    }
  }

  /* ---------- Ingressi: titoli, blocchi [data-reveal], contatori ---------- */
  const revealTargets = [...document.querySelectorAll('.head, [data-reveal]')];
  const onIn = (el) => {
    el.classList.add('is-in');
    el.querySelectorAll('[data-count]').forEach(countUp);
  };
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      onIn(en.target);
      io.unobserve(en.target);
    }), { rootMargin: '0px 0px -6% 0px', threshold: 0.15 });
    revealTargets.forEach((el) => io.observe(el));
  } else revealTargets.forEach((el) => { el.classList.add('is-in'); });

  /* ---------- Pagina del progetto: testo, dati e galleria; ha un indirizzo proprio (#progetto-01) ---------- */
  const sheet = document.getElementById('sheet');
  const PROJECTS = (() => { try { return JSON.parse(document.getElementById('projects-data').textContent); } catch { return {}; } })();
  // numeri e precedente / successivo seguono l'ordine delle schede nella pagina (per importanza), non quello del JSON
  const shown = [...new Set([...document.querySelectorAll('[data-project]')].map((c) => c.dataset.project))].filter((k) => PROJECTS[k]);
  const projectKeys = [...shown, ...Object.keys(PROJECTS).filter((k) => !shown.includes(k))];
  let sheetKey = null, sheetTimer = 0;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function renderSheet(key) {
    const p = PROJECTS[key]; if (!p) return;
    const i = projectKeys.indexOf(key), n = projectKeys.length;
    const prev = PROJECTS[projectKeys[(i - 1 + n) % n]], next = PROJECTS[projectKeys[(i + 1) % n]];
    const plain = (t) => t.replace(/<[^>]+>/g, '');
    const links = p.links || (p.link ? [[p.link, L.open]] : []);
    let k = 0;
    const row = (dt, dd) => dd ? `<div class="sh" style="--i:${k++}"><dt>${esc(dt)}</dt><dd>${esc(dd)}</dd></div>` : '';
    sheet.innerHTML = `
      <div class="sheet__info">
        <div class="sheet__top sh" style="--i:0"><span>${L.project} ${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}</span><button class="sheet__close" type="button" data-sheet="close" aria-label="${L.close}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>
        <span class="sheet__chip sh" style="--i:1">${esc(p.chip)}</span>
        <h2 class="sheet__title sh" style="--i:2">${p.title}</h2>
        <p class="sheet__lead sh" style="--i:3">${esc(p.lead)}</p>
        <dl class="sheet__meta">${(k = 4, row(L.role, p.role) + row(L.client, p.client) + row(L.stack, p.stack) + row(L.status, p.status))}</dl>
        <ul class="sheet__feats sh" style="--i:${k++}">${(p.feats || []).map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
        ${links.length ? `<div class="sheet__links sh" style="--i:${k++}">${links.map(([href, label]) => `<a class="sheet__link" href="${esc(href)}" target="_blank" rel="noopener">${esc(label)} <span aria-hidden="true">↗</span></a>`).join('')}</div>` : ''}
        <div class="sheet__nav sh" style="--i:${k++}">
          <button class="sheet__btn sheet__btn--prev" type="button" data-sheet="prev"><small>${L.prev}</small><b>${plain(prev.title)}</b></button>
          <button class="sheet__btn sheet__btn--next" type="button" data-sheet="next"><small>${L.next}</small><b>${plain(next.title)}</b></button>
        </div>
      </div>
      <div class="sheet__gallery">
        ${p.imgs.map(([src, cap, kind], j) => `<figure class="sheet__fig${kind ? ' sheet__fig--' + kind : ''}" style="--i:${j}">${kind === 'video'
          ? `<video src="/assets/video/${src}.mp4" poster="/assets/video/${src}.webp" muted loop playsinline preload="none" width="1280" height="800" aria-label="${esc(plain(p.title))} · ${esc(cap)}"></video>`
          : kind === 'phone'
          ? `<img src="/assets/img/${src}.webp" alt="${esc(plain(p.title))} · ${esc(cap)}" width="852" height="1760" loading="lazy">`
          : `<img src="/assets/img/${src}.webp" alt="${esc(plain(p.title))} · ${esc(cap)}" width="1280" height="800" loading="${j ? 'lazy' : 'eager'}">`}<figcaption><span>${kind === 'video' ? '▶ ' : ''}${esc(cap)}</span><span>${String(j + 1).padStart(2, '0')} / ${String(p.imgs.length).padStart(2, '0')}</span></figcaption></figure>`).join('')}
        <p class="sheet__note">${L.note}</p>
      </div>`;
  }
  const sheetVideos = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((en) => { const v = en.target; if (en.isIntersecting) v.play().catch(() => {}); else v.pause(); });
  }, { root: sheet, threshold: 0.35 }) : null;
  function watchSheetVideos() {
    sheetVideos?.disconnect();
    sheet.querySelectorAll('video').forEach((v) => { if (sheetVideos && !reduce) sheetVideos.observe(v); else v.controls = true; });
  }
  function openSheet(key, fromHistory) {
    if (!sheet || !PROJECTS[key]) return;
    if (!fromHistory) history.pushState({ sheet: key }, '', '#' + L.sheet + key);
    clearTimeout(sheetTimer);
    renderSheet(key); sheetKey = key; watchSheetVideos();
    // tornando indietro per chiudere, la pagina sotto deve restare dov'è (non alla posizione salvata dal browser)
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    document.dispatchEvent(new CustomEvent('ar:sheet', { detail: { open: true } }));
    setMenu(false);
    sheet.hidden = false; sheet.scrollTop = 0;
    document.body.classList.add('is-sheet');
    requestAnimationFrame(() => requestAnimationFrame(() => { sheet.classList.add('is-open'); sheet.focus({ preventScroll: true }); }));
  }
  function closeSheet(fromHistory) {
    if (!sheet || sheet.hidden) return;
    if (!fromHistory && history.state?.sheet) { history.back(); return; }   // il popstate richiama closeSheet(true)
    if (!fromHistory && location.hash.startsWith('#' + L.sheet)) history.replaceState(null, '', '#' + L.works);
    sheet.classList.remove('is-open', 'is-swap');
    document.body.classList.remove('is-sheet');
    clearTimeout(sheetTimer);
    sheetVideos?.disconnect();
    document.dispatchEvent(new CustomEvent('ar:sheet', { detail: { open: false } }));
    sheetTimer = setTimeout(() => { sheet.hidden = true; sheet.innerHTML = ''; sheetKey = null; if ('scrollRestoration' in history) history.scrollRestoration = 'auto'; }, reduce ? 0 : 850);
  }
  function stepSheet(d) {
    if (!sheetKey) return;
    const key = projectKeys[(projectKeys.indexOf(sheetKey) + d + projectKeys.length) % projectKeys.length];
    history.replaceState({ sheet: key }, '', '#' + L.sheet + key);
    if (reduce) { renderSheet(key); sheetKey = key; sheet.scrollTop = 0; watchSheetVideos(); return; }
    sheet.classList.add('is-swap');
    clearTimeout(sheetTimer);
    sheetTimer = setTimeout(() => { renderSheet(key); sheetKey = key; sheet.scrollTop = 0; watchSheetVideos(); sheet.classList.remove('is-swap'); }, 320);
  }
  // le schede dei progetti (works.js) decidono loro quando aprire la pagina: AR.openSheet(key)
  AR.openSheet = (key) => openSheet(key);
  sheet?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sheet]'); if (!b) return;
    const a = b.dataset.sheet;
    if (a === 'close') closeSheet(); else if (a === 'prev') stepSheet(-1); else if (a === 'next') stepSheet(1);
  });
  window.addEventListener('popstate', (e) => {
    const k = e.state?.sheet;
    if (k && PROJECTS[k]) { if (sheet.hidden || !sheet.classList.contains('is-open')) openSheet(k, true); }
    else if (sheet && !sheet.hidden) closeSheet(true);
  });
  // indirizzo di un progetto incollato o scritto a mano mentre la pagina è già aperta
  window.addEventListener('hashchange', () => {
    const h = location.hash.slice(1), k = h.startsWith(L.sheet) ? h.slice(L.sheet.length) : '';
    if (k && PROJECTS[k] && k !== sheetKey) openSheet(k, true);
  });
  window.addEventListener('keydown', (e) => {
    if (!sheet || sheet.hidden) return;
    if (e.key === 'Escape') { e.preventDefault(); closeSheet(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); stepSheet(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); stepSheet(-1); }
  }, true);

  /* ---------- Lingua: passando all'altra versione si resta sulla stessa sezione o sullo stesso progetto.
     Ogni sezione ha in data-alt il suo id nell'altra lingua (#progetto-01 ↔ #project-01 per i progetti) ---------- */
  document.querySelectorAll('[data-lang-switch]').forEach((a) => a.addEventListener('click', (e) => {
    let hash = '';
    if (sheetKey) hash = (a.dataset.altSheet || '') + sheetKey;
    else {
      const cur = currentPanel();
      if (cur && cur !== panels[0]) hash = cur.dataset.alt || '';
    }
    if (!hash) return;
    e.preventDefault();
    location.href = a.getAttribute('href') + '#' + hash;
  }));

  /* ---------- Cambio di sezione come il cambio di pagina di karta.framer.website (2026-10-27). Dal video di
     riferimento, misurato fotogramma per fotogramma: al clic la pagina sale del 18% dell'altezza dello schermo in
     300 ms; 30 ms dopo entra da sotto la "pagina" della voce scelta e copre lo schermo in 300 ms (ease-out quadratica:
     veloce subito, poi rallenta); il suo contenuto parte a metà opacità e diventa pieno in circa 150 ms. La "pagina"
     che entra è una copia di quello che si vedrà all'arrivo: alla fine la pagina vera è già lì e la copia si toglie
     senza scatti. Dalla v15 l'intestazione (logo e panino) resta ferma sopra a tutto. ---------- */
  const PT = { shift: 0.18, leave: 300, delay: 30, enter: 300, fade: 150, ease: 'cubic-bezier(.25, .46, .45, .94)' };
  let ptBusy = false;
  const sectionOf = (el) => el.closest('.flow > section') || el;
  const docTop = (n) => n.getBoundingClientRect().top + window.scrollY;
  // scroll di arrivo: la striscia dei progetti decide per le sue sezioni, le altre cominciano in cima allo schermo
  function landingTop(el) {
    const w = W().landing?.(el.id);
    if (Number.isFinite(w)) return Math.max(0, Math.round(w));
    return el.id === firstId ? 0 : Math.max(0, Math.round(docTop(el)));
  }
  // la destinazione è già "entrata": titoli, testi e contatori fermi, come nella copia che sale
  function settle(el) {
    const sec = sectionOf(el);
    root.classList.add('pt-still');
    sec.querySelectorAll('.head, [data-reveal]').forEach((x) => x.classList.add('is-in'));
    sec.querySelectorAll('[data-count]').forEach(finishCount);
    void root.offsetWidth;
    root.classList.remove('pt-still');
  }
  function land(el) {
    window.scrollTo({ top: landingTop(el), behavior: 'instant' });
    W().layout?.();
    onHeader(); onActive();
  }
  // copia di un pezzo di pagina: i video e i fondi WebGL restano fermi sul fotogramma di adesso
  function still(orig) {
    const copy = orig.cloneNode(true);
    const real = [...orig.querySelectorAll('video, canvas[data-dune]')];
    [...copy.querySelectorAll('video, canvas[data-dune]')].forEach((n, i) => {
      const r = real[i];
      if (n.tagName === 'VIDEO') {
        let s = null;
        if (r && r.readyState >= 2 && r.videoWidth) {
          s = document.createElement('canvas'); s.width = r.videoWidth; s.height = r.videoHeight;
          try { s.getContext('2d').drawImage(r, 0, 0); } catch { s = null; }
        }
        if (!s) { s = document.createElement('img'); s.src = n.getAttribute('poster') || ''; s.alt = ''; }
        s.className = n.className;
        if (n.getAttribute('style')) s.setAttribute('style', n.getAttribute('style'));
        n.replaceWith(s);
      } else {
        const snap = r && window.duneSnapshot?.(r);
        if (snap) n.style.background = `url("${snap}") center / 100% 100% no-repeat`;
      }
    });
    copy.removeAttribute('id');
    copy.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
    return copy;
  }
  AR.still = still;
  function pageCopy(el) {
    const y = landingTop(el);
    const layer = document.createElement('div');
    layer.className = 'pt';
    layer.setAttribute('aria-hidden', 'true');
    layer.inert = true;
    const page = document.createElement('div');
    page.className = 'pt__page';
    // dentro la striscia dei progetti la copia la prepara works.js; altrove si copiano le sezioni che si vedranno
    const ride = W().copy?.(y);
    if (ride) page.appendChild(ride);
    else {
      const body = document.createElement('div');
      let first = null;
      for (const n of flow.children) {
        const t = docTop(n), b = t + n.offsetHeight;
        if (b <= y || t >= y + window.innerHeight) continue;
        if (first === null) first = t;
        body.appendChild(still(n));
      }
      body.style.marginTop = (first ?? y) - y + 'px';
      page.appendChild(body);
    }
    layer.appendChild(page);
    return layer;
  }
  function goTo(id) {
    const el = document.getElementById(id);
    if (!el || ptBusy) return;
    history.replaceState(null, '', id === firstId ? location.pathname + location.search : '#' + id);
    settle(el);
    setMenu(false);
    if (reduce) { land(el); return; }
    ptBusy = true;
    // la pagina attuale sale subito (l'intestazione resta ferma)
    const shift = -Math.round(window.innerHeight * PT.shift);
    flow.style.transition = `transform ${PT.leave}ms ${PT.ease}`;
    flow.style.transform = `translate3d(0, ${shift}px, 0)`;
    const t0 = performance.now();
    // la copia si prepara al fotogramma dopo (costa qualche decina di ms) ed entra 30 ms dopo la partenza
    requestAnimationFrame(() => {
      const layer = pageCopy(el);
      document.body.appendChild(layer);
      void layer.offsetHeight;
      setTimeout(() => {
        layer.style.transition = `transform ${PT.enter}ms ${PT.ease}`;
        layer.style.transform = 'none';
        layer.firstChild.style.transition = `opacity ${PT.fade}ms ${PT.ease}`;
        layer.firstChild.style.opacity = '1';
        setTimeout(() => requestAnimationFrame(() => finish(layer)), PT.enter + 20);
      }, Math.max(0, PT.delay - (performance.now() - t0)));
    });
    const finish = (layer) => {
      // sotto la copia: la pagina vera torna ferma e si va alla sezione; poi via la copia
      root.classList.add('pt-still');
      flow.style.transition = 'none'; flow.style.transform = '';
      land(el);
      layer.remove();
      void root.offsetWidth;
      root.classList.remove('pt-still');
      requestAnimationFrame(() => { flow.style.transition = ''; ptBusy = false; });
    };
  }
  document.querySelectorAll('[data-nav]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href').slice(1);
    if (!document.getElementById(id)) return;
    e.preventDefault();
    goTo(id);
  }));
  AR.goTo = goTo;

  /* ---------- Avvio ---------- */
  function layout() { onHeader(); onActive(); }
  window.addEventListener('scroll', layout, { passive: true });
  window.addEventListener('resize', layout);
  layout();
  // con un indirizzo che punta a una sezione si arriva come dopo un clic
  // (si aspetta i caratteri, che cambiano l'altezza delle sezioni; sotto la pagina di un progetto ci sono i progetti)
  const startId = location.hash.slice(1);
  const startEl = startId.startsWith(L.sheet) ? document.getElementById(L.works) : startId && startId !== firstId ? document.getElementById(startId) : null;
  const arrive = () => { if (startEl) { settle(startEl); land(startEl); } else layout(); };
  // works.js misura la striscia quando i caratteri sono pronti: si arriva dopo, al fotogramma seguente
  if (document.fonts) document.fonts.ready.then(() => requestAnimationFrame(arrive)); else arrive();
  // si arriva da un link diretto a un progetto: "indietro" chiude la pagina restando sul sito
  const pk = startId.startsWith(L.sheet) ? startId.slice(L.sheet.length) : '';
  if (pk && PROJECTS[pk]) {
    history.replaceState(null, '', '#' + L.works);
    openSheet(pk);
  }
})();
