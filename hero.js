/* Andrea Robbiani · sito personale
   v16 (2026-12-16): apertura e prima schermata (hero.css).
   In <head> uno script mette html.hero-pre (contenuti della scheda pronti a entrare) e, alla prima visita della
   sessione e senza "riduci movimento", html.is-intro (si vede il caricamento). Da qui:
   1. il nome si divide in lettere, che salgono dalla loro maschera;
   2. con is-intro: la percentuale va da 0 a 100 mentre la linea ambra si riempie, poi html.is-rise fa salire la scheda
      e uscire in alto il caricamento; alla fine si tolgono is-intro e is-rise;
   3. si toglie hero-pre: lettere, foto, frase e dettagli entrano;
   4. l'ora di Roma nella colonna e sotto la foto si aggiorna ogni minuto;
   5. sopra la scheda ambra logo e panino passano ai toni scuri (html[data-hero], come prima con le scene chiare). */
(() => {
  const root = document.documentElement;
  const AR = (window.AR = window.AR || {});
  const intro = document.querySelector('.intro');
  const hero = intro?.querySelector('.hero');
  window.__hero = true;   // lo script in <head> sa che questo file è partito
  if (!hero) { root.classList.remove('is-intro', 'hero-pre'); return; }

  /* ---------- 1. il nome lettera per lettera (ogni riga ha la sua maschera) ---------- */
  const name = hero.querySelector('.hero__name');
  let n = 0;
  name?.querySelectorAll('.hero__line').forEach((line) => {
    const t = line.textContent;
    line.textContent = '';
    for (const ch of t) {
      const s = document.createElement('span');
      s.className = 'hero__ch'; s.textContent = ch; s.style.setProperty('--i', n++);
      line.appendChild(s);
    }
  });
  name?.classList.add('is-split');
  hero.querySelectorAll('[data-in]').forEach((el, i) => el.style.setProperty('--d', el.dataset.in || i));

  /* ---------- 4. ora di Roma: "(GMT+1) 22:14" ---------- */
  const clocks = [...document.querySelectorAll('[data-clock]')];
  function tick() {
    let txt = '';
    try {
      const parts = new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'shortOffset' }).formatToParts(new Date());
      const get = (t) => parts.find((p) => p.type === t)?.value || '';
      txt = `(${get('timeZoneName')}) ${get('hour')}:${get('minute')}`;
    } catch { txt = ''; }
    if (txt) clocks.forEach((c) => { c.textContent = txt; });
    setTimeout(tick, 60000 - (Date.now() % 60000) + 50);
  }
  if (clocks.length) tick();

  /* ---------- 5. logo (a destra) e panino (a sinistra) sopra la scheda ambra ---------- */
  const logo = document.querySelector('.top__mark');
  const burger = document.querySelector('.menu__btn');
  function over(el, r) {
    if (!el) return false;
    const l = el.getBoundingClientRect(), x = l.left + l.width / 2, y = l.top + l.height / 2;
    return x > r.left && x < r.right && y > r.top && y < r.bottom;
  }
  // le schede ambra: la prima schermata e, dal 2026-12-16, i Contatti
  const amber = [hero, document.querySelector('.sec--contact')].filter(Boolean);
  function header() {
    const rs = amber.map((el) => el.getBoundingClientRect());
    if (rs.some((r) => over(logo, r))) root.dataset.hero = 'amber'; else delete root.dataset.hero;
    if (rs.some((r) => over(burger, r))) root.dataset.menuOn = 'amber'; else delete root.dataset.menuOn;
  }
  AR.heroLogo = header;   // la striscia (works.js) lo chiama a ogni passo, anche dopo l'ultimo evento di scroll
  window.addEventListener('scroll', header, { passive: true });
  window.addEventListener('resize', header);

  /* ---------- 2 e 3. apertura e ingresso ---------- */
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // due fotogrammi (lo stato di partenza è disegnato); in una scheda in secondo piano i fotogrammi non arrivano: lì basta un attimo
  const frame = () => Promise.race([new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), wait(120)]);
  function reveal() {
    root.classList.remove('hero-pre');
    header();
  }
  async function opening() {
    const loader = document.querySelector('[data-loader]');
    const fill = loader?.querySelector('.loader__line');
    const count = loader?.querySelector('.loader__count');
    const dur = 1700;
    // si parte quando ci sono i caratteri (al massimo 900 ms di attesa), così il nome non cambia misura entrando
    await Promise.race([document.fonts?.ready || Promise.resolve(), wait(900)]);
    window.scrollTo(0, 0);
    const t0 = performance.now();
    await new Promise((done) => {
      (function step(now) {
        const p = Math.min(1, (now - t0) / dur);
        const e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;   // lenta, veloce, lenta
        fill?.style.setProperty('--p', e.toFixed(4));
        if (count) count.textContent = Math.round(e * 100) + '%';
        if (p < 1) requestAnimationFrame(step); else done();
      })(t0);
    });
    await wait(220);
    root.classList.add('is-rise');
    await wait(1080);
    root.classList.remove('is-intro', 'is-rise');
    if ('scrollRestoration' in history) history.scrollRestoration = 'auto';   // in head era 'manual' per partire dall'inizio
    AR.works?.layout?.();                       // la striscia si rimisura con lo scroll di nuovo attivo
    try { sessionStorage.setItem('ar-intro', '1'); } catch {}
  }

  (async () => {
    if (root.classList.contains('is-intro')) {
      await opening();
      reveal();
    } else if (root.classList.contains('hero-pre')) {
      await frame();
      reveal();
    } else header();
  })();
})();
