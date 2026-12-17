/* Andrea Robbiani · sito personale
   v15 (2026-10-29): intestazione con solo logo e panino (menu piccolo), titoli che salgono lettera per lettera,
   pagina del progetto e cambio di sezione. La striscia orizzontale dei progetti è in works.js, che si aggancia qui
   attraverso window.AR (vedi "Ganci" sotto). La v14 è in _archivio-v14-2026-10-29/main.js. */
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // i testi creati da qui seguono <html lang> (index.html in italiano, en/index.html in inglese)
  const I18N = {
    it: { menu: 'Menu', menuClose: 'Chiudi il menu', project: 'Progetto', close: 'Chiudi', role: 'Ruolo', client: 'Cliente', stack: 'Stack', status: 'Stato', open: 'Apri il sito', prev: '← Precedente', next: 'Successivo →', note: 'Esc per chiudere · ← → per cambiare progetto', sheet: 'progetto-', works: 'progetti' },
    en: { menu: 'Menu', menuClose: 'Close the menu', project: 'Project', close: 'Close', role: 'Role', client: 'Client', stack: 'Stack', status: 'Status', open: 'Visit the site', prev: '← Previous', next: 'Next →', note: 'Esc to close · ← → to switch project', sheet: 'project-', works: 'works' },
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
  // 2026-12-17: mentre la X torna panino (0,6 s) il passaggio del mouse non allunga le linee, così la chiusura è
  // l'apertura al contrario anche col puntatore ancora sul bottone
  let menuSettle;
  const setMenu = (open) => {
    if (!menu) return;
    const was = menu.classList.contains('is-open');
    menu.classList.toggle('is-open', open);
    if (was !== open) {
      clearTimeout(menuSettle);
      menu.classList.toggle('is-settling', !open);
      if (!open) menuSettle = setTimeout(() => menu.classList.remove('is-settling'), 650);
    }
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

  /* ---------- Prima schermata: dal 2026-12-16 (v16) è la scheda ambra di hero.js e hero.css; la ruota delle scene
     (2026-12-03) e le sue frasi sono state tolte. ---------- */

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
  // a capo: le parole corte restano attaccate alla successiva (.nobr e non &nbsp;, vedi styles.css)
  const SHORT = /^(il|lo|la|i|gli|le|un|uno|una|di|a|da|in|con|su|per|tra|fra|e|o|ma|se|che|non|ci|si|al|del|dal|nel|sul|col|ai|dei|nei|sui|dai|alla|alle|allo|agli|della|delle|dello|degli|nella|nelle|negli|sulla|sulle|dalla|dalle|the|an|of|to|on|at|for|and|or|but)$/i;
  const glue = (t) => {
    const w = String(t).split(/\s+/), out = [];
    for (let i = 0; i < w.length; i++) {
      let j = i; while (j < w.length - 1 && SHORT.test(w[j])) j++;
      const grp = w.slice(i, j + 1).join(' ');
      out.push(j > i || /\S-\S/.test(grp) ? `<span class="nobr">${esc(grp)}</span>` : esc(grp)); // anche le parole col trattino
      i = j;
    }
    return out.join(' ');
  };
  // valori "a · b · c": ogni voce resta intera e si va a capo solo dopo il punto
  const fmt = (t) => t.includes(' · ') ? t.split(' · ').map((x, j, all) => `<span class="nobr">${esc(x)}${j < all.length - 1 ? ' ·' : ''}</span>`).join(' ') : glue(t);
  function renderSheet(key) {
    const p = PROJECTS[key]; if (!p) return;
    const i = projectKeys.indexOf(key), n = projectKeys.length;
    const prev = PROJECTS[projectKeys[(i - 1 + n) % n]], next = PROJECTS[projectKeys[(i + 1) % n]];
    const plain = (t) => t.replace(/<[^>]+>/g, '');
    const links = p.links || (p.link ? [[p.link, L.open]] : []);
    let k = 0;
    const row = (dt, dd) => dd ? `<div class="sh" style="--i:${k++}"><dt>${esc(dt)}</dt><dd>${fmt(dd)}</dd></div>` : '';
    sheet.innerHTML = `
      <div class="sheet__info">
        <div class="sheet__top sh" style="--i:0"><span>${L.project} ${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}</span><button class="sheet__close" type="button" data-sheet="close" aria-label="${L.close}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>
        <div class="sheet__chips sh" style="--i:1">${[].concat(p.chip).map((c) => `<span class="sheet__chip">${esc(c)}</span>`).join('')}</div>
        <h2 class="sheet__title sh" style="--i:2">${p.title}</h2>
        <p class="sheet__lead sh" style="--i:3">${glue(p.lead)}</p>
        <dl class="sheet__meta">${(k = 4, row(L.role, p.role) + row(p.clientLabel || L.client, p.client) + row(L.stack, p.stack) + row(L.status, p.status))}</dl>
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
