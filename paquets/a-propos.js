/* Le site 2 de Bemyia, version 6 : la barre et l'apparition des sections. Le reste vit dans le script de chaque section (js/<nom>.js). */
(() => {
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---- la barre : une seule pastille dès qu'on défile ; le menu sur téléphone
  const barre = $('[data-barre]');
  if (barre) {
    // le verre se teinte quand la barre passe sur une section noire. Rien n'est mesuré au défilement (30/11) : une ligne d'un pixel, à la
    // hauteur du milieu de la barre, est surveillée par un IntersectionObserver (le navigateur dit quand une section noire la couvre) ;
    // au défilement, on ne lit que scrollY (aucune mise en page) et on n'écrit qu'un changement.
    // (le bloc d'appel noir du bas de page compte aussi : la barre ne passe plus en verre clair, gris sur noir, au-dessus de lui)
    const noires = $$('.noire, [data-fond="noir"], [data-cta-boite]');
    const dessous = new Set();
    let io = null, attente = 0, hautVu = -1;
    const surveiller = () => {
      const r = barre.getBoundingClientRect(), milieu = Math.round(r.top + r.height / 2);
      if (milieu === hautVu && io) return; hautVu = milieu;
      if (io) io.disconnect(); dessous.clear();
      if (!noires.length || !('IntersectionObserver' in window)) return;
      io = new IntersectionObserver(es => {
        es.forEach(x => { if (x.isIntersecting) dessous.add(x.target); else dessous.delete(x.target); });
        barre.classList.toggle('sur-noir', dessous.size > 0);
      }, { rootMargin: `${-milieu}px 0px ${-(Math.max(1, innerHeight - milieu - 1))}px 0px` });
      noires.forEach(n => io.observe(n));
    };
    const maj = () => { attente = 0; barre.classList.toggle('defile', scrollY > 24); };          // tout se rapproche dans une seule pastille
    const bientot = () => { if (!attente) attente = requestAnimationFrame(maj); };
    addEventListener('scroll', bientot, { passive: true });
    let tr = 0; addEventListener('resize', () => { clearTimeout(tr); tr = setTimeout(() => { hautVu = -1; surveiller(); }, 100); bientot(); });
    surveiller(); maj();
    const menu = $('.b-menu', barre);
    const liens = $('.b-liens', barre);
    if (liens && !liens.id) liens.id = 'b-liens';
    if (liens) menu.setAttribute('aria-controls', liens.id);
    const fermerMenu = rendre => {
      if (!barre.classList.contains('ouvert')) return;
      barre.classList.toggle('ouvert', false); menu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-label', 'Ouvrir le menu');
      if (rendre) menu.focus();
    };
    let auClavier = false;
    menu.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') auClavier = true; });
    menu.addEventListener('click', ev => {
      const o = barre.classList.toggle('ouvert'); menu.setAttribute('aria-expanded', o); menu.setAttribute('aria-label', o ? 'Fermer le menu' : 'Ouvrir le menu');
      const clavier = ev.detail === 0 || auClavier; auClavier = false;
      if (o && clavier && liens) {                                     // ouvert au clavier : le focus va au premier lien (et encore un peu après, s'il paraissait)
        const l = liens.querySelector('a');
        if (l) { l.focus(); [60, 300].forEach(t => setTimeout(() => { if (barre.classList.contains('ouvert') && !liens.contains(document.activeElement)) l.focus(); }, t)); }
      }
    });
    $$('.b-liens a', barre).forEach(a => a.addEventListener('click', () => fermerMenu(false)));
    // le menu du téléphone : Échap le ferme et rend le focus au bouton ; un clic ailleurs le ferme
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && barre.classList.contains('ouvert')) fermerMenu(true); });
    document.addEventListener('click', ev => { if (barre.classList.contains('ouvert') && !barre.contains(ev.target)) fermerMenu(false); });
  }

  // ---- l'apparition : une section se montre quand elle entre dans l'écran
  const sections = $$('.anime');
  if (calme || !('IntersectionObserver' in window)) sections.forEach(s => s.classList.add('vu'));
  else {
    // bien avant l'écran (60 % d'un écran plus bas, 30/11 : à la molette rapide, la méthode restait vide une seconde) ; une section qui arrive
    // déjà à l'écran (un saut, une ancre) paraît vite, sans les retards en cascade : jamais un vide qui attend
    const io = new IntersectionObserver(es => es.forEach(x => {
      if (!x.isIntersecting) return;
      if (x.boundingClientRect.top < innerHeight * .9) x.target.classList.add('vu-vite');
      x.target.classList.add('vu'); io.unobserve(x.target);
    }), { threshold: 0, rootMargin: '0px 0px 60% 0px' });
    sections.forEach(s => io.observe(s));
  }
})();

/* Le câble des pages « L'accompagnement » et « À propos » (note 154 : « on peut garder l'idée des câbles, c'est important […] il faut garder
   la même DA un peu sur les autres pages »). Le moteur de la vraie tresse (js/cable-tresse.js) ; ce script ne fait que la géométrie.

   Un conteneur [data-acfil] porte des points [data-fil-p], lus dans l'ordre de la page (ceux qui sont cachés sont sautés) :
     amont   le début (sur le câble d'une photo : le câble dessiné le prend en fondu) ;
     depart  la reprise : data-fil-dir = sa direction en degrés (90 = vers le bas) ;
     entre   une prise en haut d'un carré : le câble y arrive par le haut ; jusqu'à la prise « sort » suivante, il passe derrière le carré ;
     sort    une prise en bas d'un carré ;
     passe   un point de passage (à droite d'un texte, au téléphone) ;
     fin     la dernière prise (data-acfil-fin="<sélecteur>" sur le conteneur, si elle est hors de lui).
   data-fil-wr : la largeur du câble, en part de la largeur du parent (le câble de la photo) ; il s'affine ensuite jusqu'à --fil.
   data-fil-bout="fiche" sur le premier ou le dernier point : la vraie fiche à ce bout.
   Les toiles : dans chaque [data-acfil-zone] du conteneur, des tranches de 1 100 px de haut, chacune à la largeur du câble qu'elle porte
   (la mémoire tenue). Tout est mesuré une seule fois, puis à chaque changement de taille ; rien n'est lu ni dessiné au défilement. */
(() => {
  const racines = [...document.querySelectorAll('[data-acfil]')];
  const erreurs = [];
  if (/[?&]debord\b/.test(location.search)) { addEventListener('error', e => erreurs.push(e.message)); addEventListener('unhandledrejection', e => erreurs.push(String(e.reason))); }
  if (/[?&]debord\b/.test(location.search)) addEventListener('load', () => setTimeout(() => {   // les captures : la page défile-t-elle de côté ? (et ce qui dépasse)
    const W = document.documentElement.clientWidth, trop = [...document.querySelectorAll('main *')].filter(el => { const r = el.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1) && getComputedStyle(el).position !== 'fixed'; })
      .filter(el => { let p = el.parentElement; while (p) { const o = getComputedStyle(p); if (/hidden|clip|auto|scroll/.test(o.overflowX)) return false; p = p.parentElement; } return true; });
    const d = document.createElement('pre'); d.style.cssText = 'position:fixed;z-index:99999;left:0;top:0;background:#ff0;font:11px monospace;margin:0;white-space:pre-wrap;max-width:100%';
    d.textContent = `largeur ${W} défilement ${document.documentElement.scrollWidth} erreurs ${erreurs.length} ${erreurs.join(' | ')}\n` + trop.slice(0, 8).map(el => el.tagName + '.' + el.className + ' ' + Math.round(el.getBoundingClientRect().right)).join('\n'); document.body.appendChild(d);
  }, 2500));
  const ecran = /[?&]ecran=(\d+)/.exec(location.search);                // les captures : la hauteur d'un écran simulée (la fenêtre de capture est très haute)
  if (ecran) document.documentElement.style.setProperty('--ac2-ecran', ecran[1] + 'px');
  if (!racines.length || /[?&]sansfil\b/.test(location.search)) return;   // ?sansfil : la page sans le câble (les captures au téléphone, dans un cadre)
  const NS = 'http://www.w3.org/2000/svg', TRANCHE = 1100, f = v => v.toFixed(1);
  const visible = el => el.getClientRects().length > 0;

  function fil(racine, C) {
    const zones = [...racine.querySelectorAll('[data-acfil-zone]')];
    let segs = null, w0 = 0, base = 16, bout = 'net', bout0 = '', WP = [], E1 = null, S1 = null, embout = false;

    function mesurer() {
      const R = racine.getBoundingClientRect();
      base = parseFloat(getComputedStyle(racine).getPropertyValue('--fil')) || 16;
      const els = [...racine.querySelectorAll('[data-fil-p]')].filter(visible);
      const fin = racine.dataset.acfilFin ? document.querySelector(racine.dataset.acfilFin) : null;
      if (fin && visible(fin)) els.push(fin);
      // (1/12, note 161, point 29) la place d'un point SANS le décalage d'une apparition en cours ou à venir : un parent qui anime son
      // transform (la carte de la puce monte de 24 px à l'arrivée) finit toujours à « transform: none » ; son décalage du moment est
      // retiré (mesuré pendant l'apparition, la fiche restait 24 px sous la prise de la carte). Un décalage fixe, sans transition, reste.
      const sansApparition = el => {
        const r = el.getBoundingClientRect(); let dx = 0, dy = 0;
        for (let a = el.parentElement; a && a !== racine; a = a.parentElement) {
          const st = getComputedStyle(a);
          if (st.transform === 'none' || !/transform|all/.test(st.transitionProperty)) continue;
          const m = new DOMMatrixReadOnly(st.transform);
          if (m.a === 1 && m.b === 0 && m.c === 0 && m.d === 1) { dx += m.e; dy += m.f; }
        }
        return { left: r.left - dx, top: r.top - dy, width: r.width, height: r.height };
      };
      const P = els.map(el => {
        const r = sansApparition(el);
        const t = el.dataset.filP || 'fin', a = (el.dataset.filDir ? +el.dataset.filDir : 90) * Math.PI / 180;
        const w = el.dataset.filWr ? +el.dataset.filWr * el.parentElement.getBoundingClientRect().width : 0;
        return { x: r.left + r.width / 2 - R.left, y: r.top + r.height / 2 - R.top, t, a, w, k: el.dataset.filK ? +el.dataset.filK : 0, bout: el.dataset.filBout, embout: el.dataset.filEmbout };
      });
      if (P.length < 2) { segs = null; return; }
      w0 = P[0].w; bout = P[P.length - 1].bout || 'net'; bout0 = P[0].bout || ''; embout = P[P.length - 1].embout === 'cache';
      WP = P.filter(p => p.w > 0).map(p => ({ x: p.x, y: p.y, w: p.w, s: -1 }));     // les largeurs relevées sur la photo, le long de son câble
      const i1 = P.findIndex(p => p.t === 'entre'), e1 = i1 >= 0 ? P[i1] : null, s1 = e1 && P[i1 + 1] && P[i1 + 1].t === 'sort' ? P[i1 + 1] : null;
      E1 = e1 ? { x: e1.x, y: e1.y, s: -1, el: els[i1] } : null;                     // la première prise
      S1 = s1 ? { x: s1.x, y: s1.y, s: -1 } : null;                                  // sa sortie (en bas du même carré)
      // les morceaux : [type, points…] en coordonnées du conteneur
      segs = [['M', P[0].x, P[0].y]];
      for (let i = 1; i < P.length; i++) {
        const A = P[i - 1], B = P[i];
        if (A.t === 'amont' || (A.t === 'entre' && B.t === 'sort')) { segs.push(['L', B.x, B.y]); continue; }
        const dy = Math.abs(B.y - A.y), dist = Math.hypot(B.x - A.x, B.y - A.y);
        const k1 = A.t === 'depart' ? (A.k ? A.k * A.w : Math.min(dist * .5, 240)) : Math.max(36, Math.min(dist * .5, dy * .62));   // data-fil-k : la reprise tourne court (en largeurs de câble)
        const k2 = Math.max(36, Math.min(dist * .5, dy * .62));
        segs.push(['C', A.x + Math.cos(A.a) * k1, A.y + Math.sin(A.a) * k1, B.x - Math.cos(B.a) * k2, B.y - Math.sin(B.a) * k2, B.x, B.y]);
      }
      // des segments courts (100 px de haut au plus) : chaque toile ne reçoit que ce qui la touche (l'ombre du moteur est tracée loin
      // au-dessus de la toile ; un point trop bas la ferait reparaître dedans)
      const courts = [segs[0]];
      let p0 = [segs[0][1], segs[0][2]];
      const couper = (a, c1, c2, b) => {
        const ys = [a[1], c1[1], c2[1], b[1]], h = Math.max(...ys) - Math.min(...ys);
        if (h <= 100) { courts.push(['C', c1[0], c1[1], c2[0], c2[1], b[0], b[1]]); return; }
        const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        const ab = m(a, c1), bc = m(c1, c2), cd = m(c2, b), abc = m(ab, bc), bcd = m(bc, cd), mil = m(abc, bcd);
        couper(a, ab, abc, mil); couper(mil, bcd, cd, b);
      };
      for (let k = 1; k < segs.length; k++) {
        const g = segs[k];
        if (g[0] === 'L') {
          const n = Math.max(1, Math.ceil(Math.abs(g[2] - p0[1]) / 100));
          for (let q = 1; q <= n; q++) courts.push(['L', p0[0] + (g[1] - p0[0]) * q / n, p0[1] + (g[2] - p0[1]) * q / n]);
          p0 = [g[1], g[2]];
        } else { couper(p0, [g[1], g[2]], [g[3], g[4]], [g[5], g[6]]); p0 = [g[5], g[6]]; }
      }
      segs = courts;
    }
    // un morceau du chemin (les segments i à j), décalé de (dx, dy)
    const chemin = (i, j, dx, dy) => {
      const d0 = segs[i].a;
      let d = `M ${f(d0[0] + dx)} ${f(d0[1] + dy)}`;
      for (let k = i; k <= j; k++) d += ' ' + segs[k][0] + ' ' + segs[k].slice(1).filter(v => typeof v === 'number').map((v, n) => f(v + (n % 2 ? dy : dx))).join(' ');
      return d;
    };

    function dessiner(TEX) {
      if (!segs || !C.ok) return;
      const R = racine.getBoundingClientRect();
      let LT = 520;                                                    // la longueur sur laquelle le câble s'affine (raccourcie plus bas : fini avant la première prise)
      // la largeur : celle du câble de la photo, point par point (data-fil-wr), tant qu'il le recouvre. (1/12, note 161, point 25 : « le
      // câble qui sort de l'image, qui se rétrécit énormément ») Ensuite il GARDE cette épaisseur jusqu'à la première prise, où il entre ;
      // il passe derrière le premier carré et n'en ressort, par la prise du bas, qu'à sa largeur de page (--fil) : le changement est caché.
      let garde = -1;                                                  // l'abscisse curviligne où la largeur passe à --fil (derrière le carré)
      const W = s => {
        const Q = WP.filter(q => q.s >= 0);
        if (!Q.length) { if (!w0) return base; const t = Math.min(1, s / LT), e = t * t * (3 - 2 * t); return w0 + (base - w0) * e; }
        const z = Q[Q.length - 1];
        if (garde >= 0 && s >= z.s) return s < garde ? z.w : base;
        if (s >= z.s) { const t = Math.min(1, (s - z.s) / LT), e = t * t * (3 - 2 * t); return z.w + (base - z.w) * e; }
        for (let i = 1; i < Q.length; i++) if (s <= Q[i].s) { const a = Q[i - 1], b = Q[i], t = (s - a.s) / Math.max(1e-6, b.s - a.s); return a.w + (b.w - a.w) * t; }
        return Q[0].w;
      };
      // les segments : leur point de départ, leur longueur, leur boîte, l'abscisse curviligne et la phase de la tresse à leur début
      // (chaque toile ne reçoit que les segments qui la touchent : l'ombre du moteur est tracée hors de la toile, un segment trop loin la ferait reparaître)
      let s = 0, u = 0, prec = [segs[0][1], segs[0][2]];
      WP.forEach(q => { q.s = -1; }); if (E1) E1.s = -1; if (S1) S1.s = -1;
      if (WP.length && Math.hypot(WP[0].x - prec[0], WP[0].y - prec[1]) < .5) WP[0].s = 0;
      const th = TEX ? TEX.naturalHeight : 1, tw = TEX ? TEX.naturalWidth : 1;
      const liste = [];
      for (let k = 1; k < segs.length; k++) {
        const g = segs[k]; g.a = prec;
        const ys = [prec[1]], xs = [prec[0]];
        for (let n = 1; n < g.length; n += 2) { xs.push(g[n]); ys.push(g[n + 1]); }
        const L = C.echantillonner(`M ${f(prec[0])} ${f(prec[1])} ${g[0]} ${g.slice(1).map(f).join(' ')}`, 2).L;
        liste.push({ k, s, u: 0, L, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) });
        s += L; prec = [g[g.length - 2], g[g.length - 1]];
        WP.forEach(q => { if (q.s < 0 && Math.hypot(q.x - prec[0], q.y - prec[1]) < .5) q.s = s; });
        if (E1 && E1.s < 0 && Math.hypot(E1.x - prec[0], E1.y - prec[1]) < .5) E1.s = s;
        else if (S1 && E1 && E1.s >= 0 && S1.s < 0 && Math.hypot(S1.x - prec[0], S1.y - prec[1]) < .5) S1.s = s;
      }
      const zw = WP.filter(q => q.s >= 0).pop();
      if (zw && E1 && E1.s > zw.s) LT = Math.max(160, Math.min(520, (E1.s - zw.s) * .8));
      // l'épaisseur gardée : le changement se fait au milieu du trajet caché derrière le premier carré ; la première prise est à sa mesure
      if (E1 && E1.el) { E1.el.classList.remove('ac2-port-gros'); E1.el.style.removeProperty('--fil'); }
      if (zw && E1 && S1 && S1.s > E1.s && E1.s > zw.s) {
        garde = (E1.s + S1.s) / 2;
        if (E1.el && zw.w > base + 1) { E1.el.classList.add('ac2-port-gros'); E1.el.style.setProperty('--fil', zw.w.toFixed(1) + 'px'); }
      }
      // la phase de la tresse au début de chaque segment (une fois toutes les largeurs placées : les toiles se raccordent sans couture)
      liste.forEach(g => { g.u = u; const pasU = 24; for (let q = 0; q < g.L; q += pasU) u = (u + Math.min(pasU, g.L - q) * th / W(g.s + q)) % tw; });
      const marge = Math.max(w0, base, ...WP.map(q => q.w)) + 40, HORS = 120;
      zones.forEach(z => {
        const Z = z.getBoundingClientRect(), zx = Z.left - R.left, zy = Z.top - R.top;
        const n = Math.max(1, Math.ceil(Z.height / TRANCHE));
        const toiles = [...z.querySelectorAll(':scope > canvas')];
        for (let i = 0; i < n; i++) {
          const y0 = zy + i * TRANCHE, y1 = Math.min(zy + Z.height, y0 + TRANCHE);
          const touche = liste.filter(g => g.y1 >= y0 - HORS && g.y0 <= y1 + HORS);
          let cv = toiles[i];
          if (!cv) { cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:absolute;display:block;pointer-events:none;max-width:none'; z.appendChild(cv); toiles[i] = cv; }
          if (!touche.length) { cv.style.display = 'none'; continue; }
          const l = Math.max(zx, Math.floor(Math.min(...touche.map(g => g.x0)) - marge)), r = Math.min(zx + Z.width, Math.ceil(Math.max(...touche.map(g => g.x1)) + marge));
          if (r - l < 2) { cv.style.display = 'none'; continue; }
          cv.style.display = 'block';
          cv.style.left = (l - zx) + 'px'; cv.style.top = (y0 - zy) + 'px'; cv.style.width = (r - l) + 'px'; cv.style.height = (y1 - y0) + 'px';
          const a = touche[0], b = touche[touche.length - 1], dernier = b.k === segs.length - 1;
          const sc = C.preparer(cv);
          C.tracer(sc, chemin(a.k, b.k, -l, -y0), { largeur: p => W(a.s + p.s), phase: a.u, debut: a.s === 0 ? (bout0 || (w0 ? 'fondu' : 'net')) : 'net', fondu: 40,
            fin: dernier ? bout : 'net', pas: 2, ombre: { y: 6, flou: 9, opacite: .17 } });
          if (dernier && bout === 'fiche' && embout) cacherEmbout(sc, -l, -y0, W(s));
        }
        toiles.slice(n).forEach(cv => { cv.style.display = 'none'; });
      });
    }

    // (1/12, note 161, point 31 : « le câble n'est pas bien branché ») data-fil-embout="cache" sur la dernière prise : l'embout de métal de la
    // fiche est effacé de la toile, au-delà du bout du corps de la fiche ; la prise de l'image, dessous, se voit à sa place : la fiche y entre.
    // (La direction : celle de la fin du chemin, comme la fiche du moteur ; une fois par dessin, jamais au défilement.)
    function cacherEmbout(sc, dx, dy, w) {
      const g = segs[segs.length - 1], n = g.length, ex = g[n - 2], ey = g[n - 1];
      const ax = g[0] === 'C' ? g[3] : (segs[segs.length - 2] ? segs[segs.length - 2][segs[segs.length - 2].length - 2] : ex - 1);
      const ay = g[0] === 'C' ? g[4] : (segs[segs.length - 2] ? segs[segs.length - 2][segs[segs.length - 2].length - 1] : ey);
      const a = Math.atan2(ey - ay, ex - ax), c = Math.cos(a), si = Math.sin(a), corps = C.longueurFiche(w);
      const fx = ex + dx + c * corps, fy = ey + dy + si * corps, h = w * 1.7, D = w * 2.4;
      const { ctx, dpr } = sc;
      ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.moveTo(fx - si * h, fy + c * h); ctx.lineTo(fx - si * h + c * D, fy + c * h + si * D);
      ctx.lineTo(fx + si * h + c * D, fy - c * h + si * D); ctx.lineTo(fx + si * h, fy - c * h); ctx.closePath(); ctx.fill(); ctx.restore();
    }

    let attente = 0, TEX = null;
    const refaire = () => { if (!attente) attente = requestAnimationFrame(() => { attente = 0; mesurer(); dessiner(TEX); }); };
    C.pret.then(() => C.charger(C.TEXTURE)).then(t => { TEX = t; return document.fonts ? document.fonts.ready : 0; }).then(() => {
      refaire();
      // redessiner seulement si la taille a vraiment changé (jamais une boucle de redessins)
      let taille = '';
      const siChange = () => { const r = racine.getBoundingClientRect(), t = Math.round(r.width) + 'x' + Math.round(r.height) + 'x' + innerWidth; if (t !== taille) { taille = t; refaire(); } };
      if ('ResizeObserver' in window) new ResizeObserver(siChange).observe(racine);
      addEventListener('resize', siChange, { passive: true });
      addEventListener('load', refaire, { once: true });
    });
  }

  // le moteur du câble est écrit plus loin dans la même feuille de script (js/cable-tresse.js) : on attend qu'il soit là
  const partir = () => { const C = window.BemyiaCable; if (C && C.pret) racines.forEach(r => fil(r, C)); };
  setTimeout(partir, 0);
})();

/* « À propos », le coffret (note 154) : à l'arrivée à l'écran, la puce s'élève du coffret ouvert (css/ap_pourquoi.css).
   Une seule fois. ?fixe et « réduire les animations » : la puce déjà en l'air, d'emblée. */
(() => {
  const tous = [...document.querySelectorAll('[data-ap2-coffret]')];
  if (!tous.length) return;
  const calme = /[?&]fixe\b/.test(location.search) || matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calme || !('IntersectionObserver' in window)) return;
  tous.forEach(cf => {
    cf.classList.add('ap2-c-pret');
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting || e.boundingClientRect.top < 0) { cf.classList.add('ap2-c-joue'); io.disconnect(); }
    }), { rootMargin: '0px 0px -22% 0px', threshold: .3 });
    io.observe(cf);
  });
})();

/* « À propos », le déploiement en cours (note 154), comme la section des unités de l'accueil (js/s4_b.js) : à l'arrivée à l'écran, deux
   câbles en vraie tresse (js/cable-tresse.js) partent de la puce et se branchent dans les deux prises « avec » ; chaque prise s'allume et
   son compteur roule (css/ap_preuve.css). La prise « sans » reste débranchée. Une seule fois ; la toile n'est redessinée que pendant le
   tracé, ou quand la taille change (mesurée une fois). ?fixe et « réduire les animations » : tout est branché d'emblée. */
(() => {
  const sec = document.querySelector('[data-ap3]');
  if (!sec) return;
  const calme = /[?&]fixe\b/.test(location.search) || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = sec.querySelector('.ap3-scene'), toile = sec.querySelector('.ap3-toile'), puce = sec.querySelector('.ap3-puce');
  const U = [...sec.querySelectorAll('[data-ap3-unite]')];
  if (!scene || !toile || !puce || U.length !== 3) return;
  const avec = [U[1], U[2]];
  const k = [calme ? 1 : 0, calme ? 1 : 0];
  let geo = null, C = null, vu = calme;
  if (!calme) sec.classList.add('ap3-pret');
  const f = v => v.toFixed(1);

  function mesurer() {
    const T = toile.getBoundingClientRect(), P = puce.getBoundingClientRect();
    if (!T.width || !P.width) { geo = null; return; }
    const w = Math.max(5, P.width * .085), F = (193 - C.FICHE.attache) * w / C.FICHE.cable;
    const x0 = P.left - T.left, x1 = P.right - T.left, y1 = P.bottom - T.top, cx = x0 + P.width * .497, cy = P.top - T.top + P.height * .49;
    const ports = avec.map(u => { const r = u.querySelector('.ap3-port').getBoundingClientRect(); return { x: r.left + r.width / 2 - T.left, y: r.top - T.top + 1 }; });
    let d;
    if (innerWidth > 760) {
      const a = ports[0], b = ports[1];
      d = [Math.abs(a.x - cx) < 2 ? `M ${f(cx)} ${f(y1 - 1 + F)} L ${f(a.x)} ${f(a.y - F)}`
             : `M ${f(cx)} ${f(y1 - 1 + F)} C ${f(cx)} ${f((y1 + a.y) / 2)}, ${f(a.x)} ${f((y1 + a.y) / 2)}, ${f(a.x)} ${f(a.y - F)}`,
           `M ${f(x1 - 1 + F)} ${f(cy)} C ${f(b.x - (b.x - x1) * .42)} ${f(cy)}, ${f(b.x)} ${f(cy + (b.y - F - cy) * .42)}, ${f(b.x)} ${f(b.y - F)}`];
    } else {
      // au téléphone : chaque câble longe un bord de l'écran, puis revient dans sa prise par le haut
      const longe = (e, cote) => {
        const ecart = Math.max(w / 2 + 5, 11), bord = cote < 0 ? ecart : T.width - ecart;
        const xs = cote < 0 ? x0 + 1 - F : x1 - 1 + F, r = 26, Y = e.y - F - 34, s = cote;
        return `M ${f(xs)} ${f(cy)} L ${f(bord - s * r)} ${f(cy)} Q ${f(bord)} ${f(cy)} ${f(bord)} ${f(cy + r)} L ${f(bord)} ${f(Y - r)} Q ${f(bord)} ${f(Y)} ${f(bord - s * r)} ${f(Y)}`
          + ` L ${f(e.x + s * r)} ${f(Y)} Q ${f(e.x)} ${f(Y)} ${f(e.x)} ${f(Y + 30)} L ${f(e.x)} ${f(e.y - F)}`;
      };
      d = [longe(ports[0], -1), longe(ports[1], 1)];
    }
    geo = { w, d };
  }
  function dessiner() {
    if (!geo || !C || !C.ok) return;
    const sc = C.preparer(toile);
    geo.d.forEach((d, i) => { if (k[i] > 0) C.tracer(sc, d, { largeur: geo.w, debut: 'fiche', fin: 'fiche', jusqua: k[i], ombre: { y: 5, flou: 8, opacite: .5 } }); });
  }
  function jouer() {
    // (30/11) plus tôt et plus vif : le premier câble part à 120 ms, le second 450 ms après ; chacun met 900 ms
    avec.forEach((u, i) => C.animer(900, 120 + i * 450, v => { k[i] = v; dessiner(); }).then(() => u.classList.add('ap3-allume')));
  }
  let attente = 0;
  const refaire = () => { if (!attente) attente = requestAnimationFrame(() => { attente = 0; mesurer(); dessiner(); }); };
  setTimeout(() => {
    C = window.BemyiaCable;
    if (!C || !C.pret) { avec.forEach(u => u.classList.add('ap3-allume')); return; }
    C.pret.then(() => {
      refaire();
      addEventListener('resize', refaire, { passive: true });
      if ('ResizeObserver' in window) new ResizeObserver(refaire).observe(scene);
      if (calme || !('IntersectionObserver' in window)) { k[0] = k[1] = 1; avec.forEach(u => u.classList.add('ap3-allume')); refaire(); return; }
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (vu) return;
        if (e.isIntersecting) { vu = true; io.disconnect(); mesurer(); jouer(); }
        else if (e.boundingClientRect.top < 0) { vu = true; io.disconnect(); k[0] = k[1] = 1; avec.forEach(u => u.classList.add('ap3-allume')); refaire(); }
      }), { rootMargin: '0px 0px -12% 0px', threshold: 0 });   // (30/11) dès que le haut de la scène passe sous les 88 % de l'écran
      io.observe(scene);
    });
  }, 0);
})();

/* --- « Une question ? » (groupe C) : le chatbot. Il répond avec sa base (sections/assistant_base.py) et les questions de la page ; la réponse
       s'écrit après trois points d'attente (note 161) ; quand il ne sait pas, il le dit, propose le rendez-vous et l'adresse de contact. Il s'ouvre par son bouton, par le champ « Votre question » de la section 8 (événement « bemyia:chat »),
       et par les liens « Une question ? ».
       Une vraie IA (data-ia, réglée par CHAT_IA_URL dans sections/assistant.py) : la question et les derniers échanges partent en POST JSON
       vers cette adresse, et rien d'autre (ni cookie, ni adresse de la page) ; la réponse s'affiche ; sans réponse en 8 secondes ou en cas
       d'erreur, le chatbot répond avec la page. Vide (aujourd'hui) : rien ne part nulle part.
       Ce fichier tient aussi la profondeur du paysage du pied de page. */
(() => {
  const fixe = /[?&]fixe\b/.test(location.search);                                        // ?fixe : tout en place, pour les captures
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches || fixe;
  if (fixe) document.documentElement.classList.add('fixe-c');
  const tel = () => innerWidth <= 700;
  const ch = document.querySelector('[data-chat]');
  if (ch) {
    const bt = ch.querySelector('.ch-bt'), pan = ch.querySelector('.ch-p'), fil = ch.querySelector('.ch-fil'), form = ch.querySelector('.ch-champ'), champ = form.querySelector('input');
    const voile = ch.querySelector('[data-chat-voile]');
    const donnees = JSON.parse(document.getElementById('ch-faq')?.textContent || '[]');
    const faq = Array.isArray(donnees) ? donnees : (donnees.faq || []);
    const phraseRdv = (!Array.isArray(donnees) && donnees.rdv) || 'Un rendez-vous, en visio ou par téléphone : vous nous parlez de votre entreprise, nous vous présentons le système';
    const base = (!Array.isArray(donnees) && donnees.base) || [];
    const MAIL = (!Array.isArray(donnees) && donnees.mail) || '';
    // l'essai d'une vraie IA sur le Mac de Tom (refonte/essai-ia/) : seulement sur l'adresse locale, avec « ?ia » dans l'adresse
    const IA_LOCALE = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]ia\b/.test(location.search) ? location.origin + '/api/assistant' : '';
    const IA = IA_LOCALE || (/^https:\/\//.test(ch.dataset.ia || '') ? ch.dataset.ia : '');
    const ATTENTE_IA = IA_LOCALE ? 20000 : 8000;                                           // l'essai local laisse plus de temps au modèle
    const echanges = [];                                                                   // les derniers échanges (pour l'IA seulement : six au plus)
    const rdv = /rendez-vous(\.html)?$/.test(location.pathname) ? '#rendez-vous' : '/rendez-vous';   // point 35 : toujours la page des rendez-vous (sur elle, ses créneaux)
    let commence = false, ouvert = false, t1, attend = false;

    const bas = () => { fil.scrollTop = fil.scrollHeight; };
    const annonce = ch.querySelector('.ch-annonce');                                        // les lecteurs d'écran entendent la réponse une fois, entière
    const propre = t => t.replace(/rendez-vous/g, 'rendez‑vous').replace(/ ([:;?!»])/g, ' $1');   // « rendez-vous » ne se coupe pas
    const dire = (texte, qui, rappel) => {
      const m = document.createElement('div'); m.className = 'ch-m' + (qui === 'moi' ? ' moi' : '');
      if (rappel) { const r = document.createElement('b'); r.className = 'ch-rappel'; r.textContent = rappel; m.appendChild(r); }   // la question à laquelle la réponse répond
      m.appendChild(document.createTextNode(propre(texte))); fil.appendChild(m); bas();
      if (qui !== 'moi' && annonce) annonce.textContent = (rappel ? rappel + ' ' : '') + texte;
      echanges.push({ role: qui === 'moi' ? 'visiteur' : 'bemyia', texte }); if (echanges.length > 6) echanges.shift();
      return m;
    };
    // « … » pendant que la réponse se prépare (trois points, rien qui brille)
    const ecrit = () => { const m = document.createElement('div'); m.className = 'ch-m ch-ecrit'; m.setAttribute('aria-hidden', 'true'); m.innerHTML = '<i></i><i></i><i></i>'; fil.appendChild(m); bas(); return m; };
    const sansChoix = () => fil.querySelectorAll('.ch-choix').forEach(c => c.remove());
    const choix = liste => {
      const c = document.createElement('div'); c.className = 'ch-choix';
      liste.forEach(([t, action, cls]) => {
        const b = document.createElement(typeof action === 'string' ? 'a' : 'button'); b.textContent = t; if (cls) b.className = cls;
        if (typeof action === 'string') { b.href = action; if (!action.startsWith('mailto:')) b.addEventListener('click', () => fermer()); }
        else { b.type = 'button'; b.addEventListener('click', () => { c.remove(); action(); }); }
        c.appendChild(b);
      });
      fil.appendChild(c); bas();
    };

    // ---- la réponse qui s'écrit (note 161 : « que ça mouline un petit peu comme si c'était en train de réfléchir […] et qu'ensuite, ça
    //      s'écrive comme un texte […] qui s'écrit en même temps ») : les trois points, puis le texte par petits groupes de lettres, en
    //      2,4 secondes au plus. Un clic sur la réponse l'achève ; une nouvelle question aussi. Mouvement réduit, ?fixe : tout d'un coup.
    let enCours = null;                                                                      // la réponse en train de s'écrire : sa fonction pour l'achever
    const achever = () => { if (enCours) enCours(); };
    function ecrire(texte, { rappel = null, lien = null, attente = true, apres = null } = {}) {
      achever();
      const finir = m => {
        if (lien) { m.appendChild(document.createTextNode(' ')); const a = document.createElement('a'); a.href = lien.href; a.textContent = lien.texte; a.className = 'ch-lien'; m.appendChild(a); }
        if (apres) apres(); bas();
      };
      if (calme) { const m = dire(texte, null, rappel); finir(m); return; }
      attend = true; form.classList.add('ch-attend');
      const points = attente ? ecrit() : null;
      let t = 0, fini = false, m = null, txt = null, n = 0;
      const plein = propre(texte);
      const pas = Math.max(2, Math.ceil(plein.length / 150));                                // ~150 images de 16 ms au plus : 2,4 s
      const terminer = () => {
        if (fini) return; fini = true; clearTimeout(t); enCours = null;
        if (points) points.remove();
        if (!m) m = dire(texte, null, rappel); else { txt.data = plein; m.classList.remove('ch-ecrit-en-cours'); }
        attend = false; form.classList.remove('ch-attend'); finir(m);
      };
      enCours = terminer;
      const tic = () => {
        n = Math.min(plein.length, n + pas); txt.data = plein.slice(0, n); bas();
        if (n >= plein.length) terminer(); else t = setTimeout(tic, 16);
      };
      t = setTimeout(() => {
        if (fini) return;
        if (points) points.remove();
        m = document.createElement('div'); m.className = 'ch-m ch-ecrit-en-cours';
        if (rappel) { const r = document.createElement('b'); r.className = 'ch-rappel'; r.textContent = rappel; m.appendChild(r); }
        txt = document.createTextNode(''); m.appendChild(txt); fil.appendChild(m);
        m.addEventListener('click', terminer);
        if (annonce) annonce.textContent = (rappel ? rappel + ' ' : '') + texte;
        echanges.push({ role: 'bemyia', texte }); if (echanges.length > 6) echanges.shift();
        tic();
      }, attente ? 650 + Math.round(Math.random() * 350) : 0);
    }

    const suggestions = () => choix(faq.map(x => [x.q, () => { sansChoix(); dire(x.q, 'moi'); ecrire(x.r, { apres: suite }); }]));
    const suite = () => choix([['Une autre question', suggestions], ['Prendre rendez-vous', rdv, 'ch-rdv']]);

    // ---- trouver la réponse : la base (sections/assistant_base.py) et les six questions de la page. Chaque entrée a ses mots, « ! » devant
    //      un mot le rend fort (trois points), « a+b » demande les deux mots ; au-dessus de trois points, la meilleure entrée répond.
    const VIDES = new Set(('je tu il elle on nous vous ils elles me te se mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs le la les un une des du de '
      + 'au aux et ou en a y ce cet cette ces qui que qu est c d l j n s m t pour par avec sans sur sous chez dans ne pas plus tres bien aussi mais donc alors '
      + 'etre avoir ai as avez avons ont sont suis es fait faire faites peux peut pouvez veux voudrais voulez svp stp merci bonjour').split(' '));
    const racine = m => (m.length > 4 && m.endsWith('ez') ? m.slice(0, -2) + 'er' : m.length > 3 && /[sx]$/.test(m) ? m.slice(0, -1) : m);   // « formez » → « former », « tâches » → « tache »
    const mots = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’]/g, ' ').split(/[^a-z0-9]+/).filter(Boolean).map(m => (/^\d+$/.test(m) ? 'nombre' : racine(m)));   // un nombre devient « nombre »
    const cles = txt => txt.split(/\s+/).filter(Boolean).map(k => {
      const fort = k.startsWith('!'); const parts = (fort ? k.slice(1) : k).split('+').map(p => racine(p));
      return { parts, poids: fort || parts.length > 1 ? 3 : 1 };
    });
    const ENTREES = [...faq.map(x => ({ q: x.q, r: x.r, k: cles(x.m || '') })), ...base.map(x => ({ q: x.q, r: x.r, k: cles(x.m || '') }))];
    function trouver(q) {
      const tous = new Set(mots(q)), utiles = new Set([...tous].filter(m => !VIDES.has(m)));
      let mieux = null, meilleur = 0;
      ENTREES.forEach(x => {
        let s = 0; const vus = new Set();
        x.k.forEach(({ parts, poids }) => { const cle = parts.join('+'); if (!vus.has(cle) && parts.every(p => tous.has(p))) { vus.add(cle); s += poids; } });
        mots(x.q).forEach(m => { if (utiles.has(m) && m.length > 3) s += 0.5; });          // un mot de la question elle-même : un demi-point
        if (s > meilleur) { meilleur = s; mieux = x; }
      });
      return meilleur >= 3 ? { x: mieux, score: meilleur } : null;
    }
    // quelques intentions simples : le rendez-vous, la politesse
    const INTENTIONS = {
      rdv: 'rendez rdv appel appeler rappeler reserver reservation creneau disponibilite dispo contact contacter joindre telephone visio demo parler humain quelqu',
      mail: 'mail email adresse ecrire',
      salut: 'bonjour salut hello coucou bonsoir',
      merci: 'merci thank parfait super genial top',
    };
    const intention = q => { const m = new Set(mots(q)); return Object.keys(INTENTIONS).filter(k => INTENTIONS[k].split(' ').some(x => m.has(racine(x)))); };
    // ce que le chatbot répond, sans IA : { type, texte, rappel } (aussi pour le test : ?test, window.bemyiaChatTest)
    function analyser(q) {
      const t = trouver(q), k = intention(q), n = q.trim().split(/\s+/).length;
      if (k.includes('rdv') && (!t || t.score < 6)) return { type: 'rdv', texte: phraseRdv };
      if (k.includes('mail') && MAIL && (!t || t.score < 6)) return { type: 'mail', texte: 'Vous pouvez nous écrire à tout moment :' };
      if (t) return { type: 'base', texte: t.x.r, rappel: t.x.q };
      if (k.includes('salut') && n <= 4) return { type: 'salut', texte: 'Bonjour. Quelle est votre question ?' };
      if (k.includes('merci') && n <= 5) return { type: 'merci', texte: 'Avec plaisir' };
      return { type: 'inconnu', texte: MAIL ? "Je n'ai pas de réponse préparée à cette question. Le plus simple : en parler au rendez-vous, ou nous écrire :" : "Je n'ai pas de réponse préparée à cette question. Le plus simple : en parler au rendez-vous, où nous répondons de vive voix" };
    }
    if (/[?&]test\b/.test(location.search)) window.bemyiaChatTest = q => analyser(q);
    const lienMail = MAIL ? { href: 'mailto:' + MAIL, texte: MAIL } : null;
    // avec une IA branchée : la question et les derniers échanges partent, la réponse s'écrit ; sinon, ou en cas de souci, la base répond
    function repondre(q) {
      if (!IA || !window.fetch) { repondreLocal(q); return; }
      achever(); attend = true; form.classList.add('ch-attend');
      const point = ecrit(), historique = echanges.slice(0, -1);                           // la question vient d'être dite : elle part à part
      const ac = 'AbortController' in window ? new AbortController() : null;
      const delai = setTimeout(() => ac && ac.abort(), ATTENTE_IA);
      const fin = () => { clearTimeout(delai); point.remove(); attend = false; form.classList.remove('ch-attend'); };
      Promise.race([
        fetch(IA, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
          signal: ac ? ac.signal : undefined, body: JSON.stringify({ question: q.slice(0, 500), historique }) })
          .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }),
        new Promise((_, non) => setTimeout(() => non(new Error('trop long')), ATTENTE_IA)),
      ]).then(j => {
        const texte = j && typeof j.reponse === 'string' ? j.reponse.trim().slice(0, 1200) : '';
        if (!texte) throw new Error('vide');
        fin();
        ecrire(texte, { attente: false, apres: j.rendez_vous ? () => choix([['Prendre rendez-vous', rdv, 'ch-rdv'], ['Une autre question', suggestions]]) : suite });
      }).catch(() => { fin(); repondreLocal(q); });
    }
    function repondreLocal(q) {
      const r = analyser(q);
      const versRdv = () => choix([['Prendre rendez-vous', rdv, 'ch-rdv'], ['Une autre question', suggestions]]);
      if (r.type === 'base') ecrire(r.texte, { apres: suite });                              // sans rappeler la question reconnue : le visiteur vient de taper la sienne
      else if (r.type === 'rdv') ecrire(r.texte, { apres: versRdv });
      else if (r.type === 'mail') ecrire(r.texte, { lien: lienMail, apres: versRdv });
      else if (r.type === 'salut') ecrire(r.texte, { apres: suggestions });
      else if (r.type === 'merci') ecrire(r.texte, { apres: suite });
      else ecrire(r.texte, { lien: lienMail, apres: versRdv });                               // il ne sait pas : il le dit, propose le rendez-vous et l'adresse
    }
    function ouvrir(focus) {
      clearTimeout(t1);
      if (!ouvert) {
        ouvert = true; pan.hidden = false; if (voile) voile.hidden = false;
        void pan.offsetWidth; ch.classList.add('ch-ouvert', 'ch-montre'); bt.setAttribute('aria-expanded', 'true'); bt.setAttribute('aria-label', 'Fermer');
        if (!commence) { commence = true; dire('Bonjour. Quelle est votre question ?'); suggestions(); }
      }
      if (focus) setTimeout(() => champ.focus({ preventScroll: true }), 60);           // seulement au clavier, ou quand le visiteur tapait déjà
    }
    function fermer() {
      if (!ouvert) return;
      ouvert = false; ch.classList.remove('ch-ouvert'); bt.setAttribute('aria-expanded', 'false'); bt.removeAttribute('aria-label'); ch.style.removeProperty('--ch-tire');
      t1 = setTimeout(() => { pan.hidden = true; if (voile) voile.hidden = true; }, calme ? 0 : 240);
    }
    bt.addEventListener('click', ev => (ouvert ? fermer() : ouvrir(ev.detail === 0)));     // ev.detail = 0 : activé au clavier
    ch.querySelector('.ch-x').addEventListener('click', () => { fermer(); bt.focus({ preventScroll: true }); });
    if (voile) voile.addEventListener('click', fermer);
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && ouvert) { fermer(); bt.focus({ preventScroll: true }); } });
    // le focus reste dans le chatbot ouvert (30/11, l'accessibilité) : Tab et Maj+Tab tournent entre ses éléments et son bouton
    document.addEventListener('keydown', ev => {
      if (ev.key !== 'Tab' || !ouvert) return;
      const liste = [...pan.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(el => el.getClientRects().length).concat(bt);
      const i = liste.indexOf(document.activeElement);
      if (i === -1) { ev.preventDefault(); liste[0].focus(); return; }
      if (ev.shiftKey && i === 0) { ev.preventDefault(); liste[liste.length - 1].focus(); }
      else if (!ev.shiftKey && i === liste.length - 1) { ev.preventDefault(); liste[0].focus(); }
    });
    form.addEventListener('submit', ev => { ev.preventDefault(); const q = champ.value.trim(); if (!q) return; achever(); if (attend) return; champ.value = ''; sansChoix(); dire(q, 'moi'); repondre(q); });
    document.querySelectorAll('[data-chat-ouvrir], [data-question]').forEach(a => a.addEventListener('click', ev => { ev.preventDefault(); ouvrir(ev.detail === 0); }));
    // le champ de la section 8 : le texte déjà tapé passe dans le chatbot
    document.addEventListener('bemyia:chat', ev => {
      const { texte = '', envoyer = false } = ev.detail || {};
      ouvrir(true);
      if (envoyer && texte.trim()) { sansChoix(); dire(texte.trim(), 'moi'); repondre(texte.trim()); }
      else if (texte) champ.value += texte;
    });
    // l'anneau de focus des champs : seulement quand on navigue au clavier (classe posée sur la page, lue par css/s8.css et css/assistant.css)
    addEventListener('keydown', ev => { if (ev.key === 'Tab') document.documentElement.classList.add('c-clavier'); });
    addEventListener('pointerdown', () => document.documentElement.classList.remove('c-clavier'));

    // le tiroir du téléphone se tire vers le bas pour se fermer
    let y0 = null;
    pan.querySelectorAll('.ch-poignee, .ch-tete').forEach(z => {
      z.addEventListener('pointerdown', ev => { if (!tel() || ev.target.closest('.ch-x')) return; y0 = ev.clientY; ch.classList.add('ch-tire'); z.setPointerCapture(ev.pointerId); });
      z.addEventListener('pointermove', ev => { if (y0 === null) return; ch.style.setProperty('--ch-tire', Math.max(0, ev.clientY - y0) + 'px'); });
      const fin = ev => { if (y0 === null) return; const d = ev.clientY - y0; y0 = null; ch.classList.remove('ch-tire'); if (d > 90) fermer(); else ch.style.removeProperty('--ch-tire'); };
      z.addEventListener('pointerup', fin); z.addEventListener('pointercancel', fin);
    });

    // le bouton paraît après le haut de page (passé 60 % de sa hauteur) ; sur téléphone, il se cache quand le pied de page entre à l'écran
    const haut = document.querySelector('[data-haut]') || document.querySelector('main > section');
    const pied = document.querySelector('[data-pd]');
    let img = 0, avant = scrollY, repos = 0, seuil = 200;
    // rien n'est mesuré au défilement (30/11) : le seuil (60 % du haut de page) est mesuré à l'ouverture et quand la page change de taille ;
    // l'arrivée du pied de page est dite par un IntersectionObserver
    const mesurer = () => { seuil = haut ? haut.getBoundingClientRect().top + scrollY + haut.offsetHeight * 0.6 : 200; };
    mesurer();
    if ('ResizeObserver' in window) new ResizeObserver(() => { mesurer(); regarder(); }).observe(document.documentElement);
    if (pied && 'IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(x => ch.classList.toggle('ch-pied', x.isIntersecting)), { rootMargin: '0px 0px -40px 0px' }).observe(pied);
    const regarder = () => {
      img = 0;
      ch.classList.toggle('ch-montre', scrollY > seuil || ouvert);
      // au téléphone, il s'efface pendant qu'on descend (il ne recouvre pas ce qu'on lit) et revient quand on remonte ou qu'on s'arrête
      const dy = scrollY - avant; avant = scrollY;
      if (tel() && !ouvert && dy > 4) { ch.classList.add('ch-cache'); clearTimeout(repos); repos = setTimeout(() => ch.classList.remove('ch-cache'), 1000); }
      else if (dy < -4) ch.classList.remove('ch-cache');
    };
    addEventListener('scroll', () => { if (!img) img = requestAnimationFrame(regarder); }, { passive: true });
    addEventListener('resize', () => { mesurer(); regarder(); }); regarder();
    if (fixe && /[?&]chat\b/.test(location.search)) { ouvrir(); sansChoix(); dire('Mes données vont où ?', 'moi'); repondre('Mes données vont où ?'); dire('Vous travaillez avec quelles banques ?', 'moi'); repondre('Vous travaillez avec quelles banques ?'); }   // ?fixe&chat : le chatbot ouvert, pour les captures
  }

  // ---- le pied de page : la vallée monte à 0,7 fois la vitesse de la page, le mot à 0,85, la mousse à 1 (au repos tout en bas de la page)
  const pd = document.querySelector('[data-pd]');
  if (pd) {
    const scene = pd.querySelector('[data-pd-scene]');
    if (scene && !calme) {
      // la place du paysage dans la page est mesurée à l'ouverture et quand la page change de taille (30/11) ; au défilement, on ne lit que
      // scrollY et on n'écrit que si la valeur change : aucune mise en page forcée
      let img = 0, haut0 = 0, h0 = 0, dPrec = null;
      const mesurerPd = () => { let y = 0, el = scene; while (el) { y += el.offsetTop; el = el.offsetParent; } haut0 = y; h0 = scene.offsetHeight; };   // sans les transformations (l'apparition)
      const prof = () => {
        img = 0; const top = haut0 - scrollY;
        if (top > innerHeight) return;
        const d = Math.max(0, Math.min(133, top + h0 - innerHeight));          // ce qu'il reste à défiler avant que le paysage soit entier
        if (d === dPrec) return; dPrec = d;
        scene.style.setProperty('--pd-df', (-0.3 * d).toFixed(1) + 'px');
        scene.style.setProperty('--pd-dm', (-0.15 * d).toFixed(1) + 'px');
      };
      const remesurer = () => { mesurerPd(); dPrec = null; prof(); };
      addEventListener('scroll', () => { if (!img) img = requestAnimationFrame(prof); }, { passive: true }); addEventListener('resize', remesurer);
      if ('ResizeObserver' in window) new ResizeObserver(remesurer).observe(document.documentElement);
      remesurer();
    }
  }
})();

/* Le moteur de câble tressé de Bemyia (groupe A ; générique, pour toutes les sections qui le voudront).

   Il dessine un câble sur un <canvas> en posant, le long d'une courbe (un chemin SVG « d » : droites, courbes de Bézier…),
   de fines tranches de la VRAIE texture du câble photographié (/img/a-cable-tresse.webp?v=89000c1d, préparée par images/groupe_a.py :
   un tronçon droit de SALVE-9/detoures/05, coupé sur un raccord exact de sa tresse), chacune tournée selon la tangente :
   la tresse suit la courbe, comme un vrai câble. Dessous, une ombre portée basse et douce (jamais une lueur).
   Aux deux bouts : « net », « fondu » (le câble s'efface sur quelques pixels) ou « fiche » (la vraie fiche USB-C de
   SALVE-9/detoures/06, /img/a-fiche.webp?v=72d95410, dans l'axe du câble). Le canvas est dessiné à devicePixelRatio (net sur Retina).

   Utilisation :
     BemyiaCable.pret.then(() => {
       const scene = BemyiaCable.preparer(canvas);            // le canvas prend la taille de sa boîte × devicePixelRatio, et se vide
       BemyiaCable.tracer(scene, 'M 10 0 C 10 200, 300 100, 300 400', {
         largeur: 12,                                         // un nombre, ou une fonction (point, t) => px (t de 0 à 1 le long du câble)
         debut: 'fondu', fin: 'fiche',                        // 'net' | 'fondu' | 'fiche'
         fondu: 30,                                           // la longueur des fondus, en px
         jusqua: 1,                                           // la part du câble dessinée (0 à 1) : pour le faire « se tracer »
         ombre: { y: 6, flou: 9, opacite: .16, si: p => 0..1 },  // ou false ; si : l'ombre point par point (facultatif)
         opacite: 1,                                          // ou une fonction (point, t) => 0..1
       });
     });
     BemyiaCable.longueurFiche(12)  → la longueur de la fiche (corps et embout) au-delà du bout du câble, en px
     BemyiaCable.echantillonner(d, pas) → { pts, L } : les points d'un chemin, calculés une fois (à passer en o.points)
     BemyiaCable.animer(ms, delai, k => …)                   → appelle k de 0 à 1 à chaque image ; tout de suite 1 si les animations sont réduites
*/
(() => {
  const C = window.BemyiaCable = window.BemyiaCable || {};
  const NS = 'http://www.w3.org/2000/svg';
  C.calme = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]fixe\b/.test(location.search);

  // ---- les images : la texture (le câble couché à l'horizontale, qui se répète sans couture) et la fiche
  // La fiche (243 × 103) : câble à gauche (effacé), corps, embout à droite. Mesuré par images/groupe_a.py :
  // le câble y fait 51 px de haut, centré à 51,5 ; on l'accroche au bout du câble dessiné à x = 46 ; le corps finit à x = 205.
  C.FICHE = { src: '/img/a-fiche.webp?v=72d95410', cable: 51, centre: 51.5, attache: 46, corps: 205 };
  C.TEXTURE = '/img/a-cable-tresse.webp?v=89000c1d';
  const cache = {};
  C.charger = src => cache[src] || (cache[src] = new Promise((ok, ko) => { const i = new Image(); i.decoding = 'sync'; i.onload = () => ok(i); i.onerror = ko; i.src = src; }));
  let TEX = null, FIC = null;
  C.ok = false;                                                    // vrai dès que la texture et la fiche sont là : on peut tracer tout de suite, sans attendre
  C.pret = Promise.all([C.charger(C.TEXTURE), C.charger(C.FICHE.src)]).then(([t, f]) => { TEX = t; FIC = f; C.ok = true; });
  C.longueurFiche = w => (C.FICHE.corps - C.FICHE.attache) * w / C.FICHE.cable;

  // ---- la mesure d'un chemin SVG : un point tous les `pas` px, avec sa direction.
  // Le chemin est lu et aplati EN SCRIPT (droites, courbes de Bézier cubiques et quadratiques, en absolu ou en relatif ; un arc passe par
  // l'ancienne mesure du navigateur) : plus aucun appel à getPointAtLength, qui coûtait l'essentiel de chaque tracé (220 ms pour le fil
  // de l'accueil sur un portable, mesuré le 30/11). Les mêmes points à un centième de pixel près. Un chemin déjà mesuré est gardé
  // (les 40 derniers) : un câble qui « se trace » (jusqua de 0 à 1) ne mesure plus sa courbe à chaque image.
  const NOMBRE = /[MmLlHhVvCcSsQqTtZzAa]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g;
  function aplatir(d) {
    const t = d.match(NOMBRE) || [], X = [], Y = [];
    let i = 0, cmd = '', x = 0, y = 0, x0 = 0, y0 = 0, cx = 0, cy = 0, qx = 0, qy = 0, prec = '';
    const num = () => +t[i++];
    const pousser = (a, b) => { X.push(a); Y.push(b); };
    const cubique = (x1, y1, x2, y2, x3, y3) => {
      const lc = Math.hypot(x1 - x, y1 - y) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(x3 - x2, y3 - y2);
      const n = Math.max(8, Math.ceil(lc / .35));
      for (let k = 1; k <= n; k++) { const s = k / n, u = 1 - s, a = u * u * u, b = 3 * u * u * s, c = 3 * u * s * s, e = s * s * s;
        pousser(a * x + b * x1 + c * x2 + e * x3, a * y + b * y1 + c * y2 + e * y3); }
    };
    const quad = (x1, y1, x2, y2) => {
      const lc = Math.hypot(x1 - x, y1 - y) + Math.hypot(x2 - x1, y2 - y1), n = Math.max(8, Math.ceil(lc / .35));
      for (let k = 1; k <= n; k++) { const s = k / n, u = 1 - s; pousser(u * u * x + 2 * u * s * x1 + s * s * x2, u * u * y + 2 * u * s * y1 + s * s * y2); }
    };
    while (i < t.length) {
      if (/[a-zA-Z]/.test(t[i])) cmd = t[i++];
      const r = cmd === cmd.toLowerCase(), C = cmd.toUpperCase(), ox = r ? x : 0, oy = r ? y : 0;
      if (C === 'Z') { pousser(x0, y0); x = x0; y = y0; prec = 'Z'; continue; }
      if (C === 'A') return null;                                   // un arc : on laisse le navigateur le mesurer
      if (C === 'M') { x = ox + num(); y = oy + num(); x0 = x; y0 = y; pousser(x, y); cmd = r ? 'l' : 'L'; prec = 'M'; continue; }
      if (C === 'L') { x = ox + num(); y = oy + num(); pousser(x, y); }
      else if (C === 'H') { x = ox + num(); pousser(x, y); }
      else if (C === 'V') { y = (r ? y : 0) + num(); pousser(x, y); }
      else if (C === 'C') { const x1 = ox + num(), y1 = oy + num(), x2 = ox + num(), y2 = oy + num(), x3 = ox + num(), y3 = oy + num(); cubique(x1, y1, x2, y2, x3, y3); cx = x2; cy = y2; x = x3; y = y3; }
      else if (C === 'S') { const x1 = 'CS'.includes(prec) ? 2 * x - cx : x, y1 = 'CS'.includes(prec) ? 2 * y - cy : y, x2 = ox + num(), y2 = oy + num(), x3 = ox + num(), y3 = oy + num(); cubique(x1, y1, x2, y2, x3, y3); cx = x2; cy = y2; x = x3; y = y3; }
      else if (C === 'Q') { const x1 = ox + num(), y1 = oy + num(), x2 = ox + num(), y2 = oy + num(); quad(x1, y1, x2, y2); qx = x1; qy = y1; x = x2; y = y2; }
      else if (C === 'T') { const x1 = 'QT'.includes(prec) ? 2 * x - qx : x, y1 = 'QT'.includes(prec) ? 2 * y - qy : y, x2 = ox + num(), y2 = oy + num(); quad(x1, y1, x2, y2); qx = x1; qy = y1; x = x2; y = y2; }
      else return null;                                             // une commande inconnue : le navigateur s'en charge
      if (Number.isNaN(x) || Number.isNaN(y)) return null;
      prec = C;
    }
    return X.length > 1 ? { X, Y } : null;
  }
  // les points à pas réguliers le long de la ligne aplatie (comme getPointAtLength), puis la direction de chacun
  function repartir(X, Y, pas) {
    const m = X.length, S = new Float64Array(m);
    for (let k = 1; k < m; k++) S[k] = S[k - 1] + Math.hypot(X[k] - X[k - 1], Y[k] - Y[k - 1]);
    const L = S[m - 1], n = Math.max(2, Math.ceil(L / pas)), pts = [];
    for (let i = 0, j = 0; i <= n; i++) {
      const s = L * i / n; while (j < m - 2 && S[j + 1] < s) j++;
      const dl = S[j + 1] - S[j], f = dl > 0 ? Math.max(0, Math.min(1, (s - S[j]) / dl)) : 0;
      pts.push({ x: X[j] + (X[j + 1] - X[j]) * f, y: Y[j] + (Y[j + 1] - Y[j]) * f, s });
    }
    return { pts, L, n };
  }
  let svg = null;
  function parLeNavigateur(d, pas) {
    if (!svg) { svg = document.createElementNS(NS, 'svg'); svg.setAttribute('aria-hidden', 'true'); svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none'; document.body.appendChild(svg); }
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); svg.appendChild(p);
    const L = p.getTotalLength(), n = Math.max(2, Math.ceil(L / pas)), pts = [];
    for (let i = 0; i <= n; i++) { const s = L * i / n, q = p.getPointAtLength(s); pts.push({ x: q.x, y: q.y, s }); }
    p.remove(); return { pts, L, n };
  }
  const memoire = new Map();
  function echantillonner(d, pas) {
    const cle = pas + '|' + d, deja = memoire.get(cle);
    if (deja) { memoire.delete(cle); memoire.set(cle, deja); return deja; }
    const a = aplatir(d), r = a ? repartir(a.X, a.Y, pas) : parLeNavigateur(d, pas), { pts, n } = r;
    for (let i = 0; i <= n; i++) { const p = pts[Math.max(0, i - 1)], q = pts[Math.min(n, i + 1)]; pts[i].a = Math.atan2(q.y - p.y, q.x - p.x); }
    const res = { pts, L: r.L };
    memoire.set(cle, res); if (memoire.size > 40) memoire.delete(memoire.keys().next().value);
    return res;
  }
  C.echantillonner = (d, pas = 1) => echantillonner(d, pas);        // pour une section qui veut ses points d'avance (o.points dans C.tracer)

  // ---- le canvas : à la taille de sa boîte, × devicePixelRatio ; vidé
  C.preparer = canvas => {
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;   // 2 au plus : net, et la mémoire tenue
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    const ctx = canvas.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    return { canvas, ctx, dpr, w, h };
  };

  const fonction = v => typeof v === 'function' ? v : () => v;

  // ---- un câble
  C.tracer = (scene, d, o = {}) => {
    if (!TEX) return;
    const { ctx, dpr } = scene;
    const larg = fonction(o.largeur ?? 12), opa = fonction(o.opacite ?? 1);
    const fondu = o.fondu ?? 24, jusqua = Math.max(0, Math.min(1, o.jusqua ?? 1));
    const { pts, L } = o.points || echantillonner(d, o.pas ?? 1);   // o.points : les points déjà calculés (C.echantillonner), d est alors ignoré
    const fin = L * jusqua; if (fin <= 0) return;
    const n = pts.length - 1, W = [], A = [];
    for (let i = 0; i <= n; i++) {
      const p = pts[i], t = p.s / L; W[i] = Math.max(.5, larg(p, t));
      let a = opa(p, t);
      if (o.debut === 'fondu') a *= Math.min(1, p.s / fondu);
      if (o.fin === 'fondu' && jusqua >= 1) a *= Math.min(1, (L - p.s) / fondu);
      A[i] = Math.max(0, Math.min(1, a));
    }
    // 1. l'ombre portée : la silhouette du câble, dessinée hors de l'écran, dont seule l'ombre (basse, floue, légère) retombe dessous
    const om = o.ombre === false ? null : Object.assign({ y: 6, flou: 9, opacite: .16 }, o.ombre || {});
    if (om) {
      const loin = scene.canvas.height + 400;
      ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.shadowColor = `rgba(0,0,0,${om.opacite})`; ctx.shadowBlur = om.flou * dpr; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = (loin + om.y) * dpr;
      ctx.lineCap = 'round'; ctx.strokeStyle = '#000';
      for (let i = 0; i < n && pts[i].s < fin; i += 3) {
        const j = Math.min(n, i + 3); ctx.globalAlpha = A[i] * (om.si ? Math.max(0, Math.min(1, om.si(pts[i]))) : 1); ctx.lineWidth = W[i] * .9;
        ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y - loin); ctx.lineTo(pts[j].x, pts[j].y - loin); ctx.stroke();
      }
      ctx.restore();
    }
    // 2. la tresse : une fine tranche de texture à chaque pas, tournée selon la tangente ; la texture avance avec la longueur
    const tw = TEX.naturalWidth, th = TEX.naturalHeight;
    let u = o.phase ?? 0;
    ctx.save();
    for (let i = 0; i < n && pts[i].s < fin; i++) {
      const p = pts[i], q = pts[i + 1], len = q.s - p.s, w = W[i], k = w / th, sw = Math.min(tw - 1, len / k);
      if (A[i] > 0.002) {
        const c = Math.cos(p.a), s = Math.sin(p.a);
        ctx.setTransform(dpr * c, dpr * s, -dpr * s, dpr * c, dpr * p.x, dpr * p.y);
        ctx.globalAlpha = A[i];
        const u0 = Math.min(u, tw - sw);
        ctx.drawImage(TEX, u0, 0, sw, th, -.35, -w / 2, len + .7, w);
      }
      u += sw; if (u >= tw) u -= tw;
    }
    ctx.restore();
    // 3. les fiches
    const ficher = (p, a, w) => {
      if (!FIC) return;
      const F = C.FICHE, sc = w / F.cable, c = Math.cos(a), s = Math.sin(a);
      ctx.save(); ctx.setTransform(dpr * c, dpr * s, -dpr * s, dpr * c, dpr * p.x, dpr * p.y);
      ctx.shadowColor = 'rgba(0,0,0,.2)'; ctx.shadowBlur = 6 * dpr; ctx.shadowOffsetX = -s * 4 * dpr * 0; ctx.shadowOffsetY = 4 * dpr;
      ctx.drawImage(FIC, -F.attache * sc, -F.centre * sc, FIC.naturalWidth * sc, FIC.naturalHeight * sc);
      ctx.restore();
    };
    if (o.fin === 'fiche' && jusqua >= 1) ficher(pts[n], pts[n].a, W[n]);
    if (o.debut === 'fiche') ficher(pts[0], pts[0].a + Math.PI, W[0]);
  };

  // ---- une animation (de 0 à 1), pour faire « se tracer » un câble ; tout de suite 1 si les animations sont réduites
  C.animer = (ms, delai, f) => new Promise(fini => {
    if (C.calme) { f(1); fini(); return; }
    setTimeout(() => {
      const t0 = performance.now();
      const pas = t => { const x = Math.min(1, (t - t0) / ms), k = x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; f(k); if (x < 1) requestAnimationFrame(pas); else fini(); };
      requestAnimationFrame(pas);
    }, delai);
  });
})();

/* Les quatre autres pages (groupe D). Une fonction fermée, sans rien de js/base.js.
   ?fixe (les captures) ou « réduire les animations » : tout est en place, rien ne bouge.  */
(() => {
  const Q = new URLSearchParams(location.search);
  const fixe = Q.has('fixe');
  const calme = fixe || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // une page sans bloc de rendez-vous (les pages légales) : le bouton de la barre mène à la page « Prendre rendez-vous »
  // (en attendant que fabriquer.py écrive ce lien selon la page)
  if (!document.getElementById('rendez-vous')) $$('a[href="#rendez-vous"]').forEach(a => { a.href = '/rendez-vous'; });
  if (!$('.pg-anime, [data-rv]')) return;            // pas une des quatre pages
  if (fixe) document.documentElement.classList.add('pg-fixe');           // les captures : la scène collante est posée à plat
  if (fixe && Q.has('seul')) {                                            // ?seul=<sélecteur> : seulement ce bloc (une capture courte peint toutes ses images)
    const garde = $(Q.get('seul'));
    if (garde) [...document.querySelectorAll('main > *, main > div > *, footer, .as')].forEach(el => { if (!el.contains(garde) && !garde.contains(el)) el.style.display = 'none'; });
  }
  if (Q.has('mesure')) addEventListener('load', () => {                   // un relevé pour les captures : la place et l'état des éléments demandés
    const d = document.createElement('pre'); d.style.cssText = 'position:absolute;z-index:999;left:0;top:0;margin:0;padding:8px;background:#ff0;color:#000;font:11px/1.3 monospace;white-space:pre-wrap;max-width:100%';
    d.textContent = Q.get('mesure').split(',').map(s => $$(s).map(el => { const r = el.getBoundingClientRect(), c = getComputedStyle(el); const dessus = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return `${s} x${r.left|0} y${(r.top+scrollY)|0} w${r.width|0} h${r.height|0} op${c.opacity} vis${c.visibility} ${el.currentSrc ? 'src:' + el.complete + '/' + el.naturalWidth : ''} dessus:${dessus ? dessus.tagName + '.' + dessus.className : '-'}`; }).join('\n')).join('\n');
    document.body.appendChild(d);
  });
  const vu = (el, fn, marge = '0px 0px -12% 0px', seuil = 0.08) => {
    if (!('IntersectionObserver' in window)) return fn();
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { io.disconnect(); fn(); } }), { rootMargin: marge, threshold: seuil });
    io.observe(el);
  };
  const visible = (el, fn) => {                                            // fn(true|false) quand le bloc entre ou sort de l'écran
    if (!('IntersectionObserver' in window)) return fn(true);
    new IntersectionObserver(es => es.forEach(x => fn(x.isIntersecting)), { threshold: 0 }).observe(el);
  };

  // ---- l'apparition des blocs
  if (!calme) {
    document.documentElement.classList.add('pg-pret');
    $$('.pg-anime').forEach(b => vu(b, () => b.classList.add('pg-vu'), '60% 0px 60% 0px', 0));   // bien avant l'écran, dans les deux sens : jamais un vide qui attend
    // les animations de détail (1/12, note 161, point 36) : les 500 tâches qui s'allument (Le système), les points, les années et les tâches
    // de chaque fait de l'origine (À propos), la fenêtre et le téléphone de « Votre espace » (L'accompagnement) partent quand leur dessin est
    // vraiment à l'écran (.pg-joue), plus avec l'apparition du bloc, 60 % d'un écran plus tôt : mesuré, elles se jouaient toutes sous l'écran.
    // (Les écrans de l'espace : leur boîte commune, car la fenêtre est cachée au téléphone.)
    [['.syt-500', '.syt'], ['.ap2-origine .ap2-fait', '.ap2-fait'], ['.ac-ecrans', '.ac-espace']].forEach(([quoi, bloc]) => $$(quoi).forEach(el => {
      const b = el.closest(bloc); if (b) vu(el, () => b.classList.add('pg-joue'), '0px 0px -10% 0px', 0);
    }));
  }

  // ---- la profondeur : l'image monte un peu moins vite que la page (au plus 40 px)
  const prof = $$('[data-pg-profondeur]');
  if (prof.length && !calme) {
    let img = 0;
    const maj = () => { img = 0; prof.forEach(el => {
      const r = el.getBoundingClientRect(); if (r.bottom < -100 || r.top > innerHeight + 100) return;
      const k = parseFloat(el.dataset.pgProfondeur) || .15;
      el.style.setProperty('--pg-dy', Math.max(-40, Math.min(40, -r.top * k)).toFixed(1) + 'px');
    }); };
    addEventListener('scroll', () => { if (!img) img = requestAnimationFrame(maj); }, { passive: true }); maj();
  }

  // ================================================================ Le système : ses scripts sont dans js/sy_*.js (note 154)

  // ================================================================ L'accompagnement (le haut, le câble et les étapes : js/ac_*.js, note 154 ; le sommaire collant est retiré)
  // ---- l'espace : un chantier passe de « à valider » à « livré », une fois
  const bascule = $('.ac-bascule');
  if (bascule && !calme) vu(bascule.closest('.ac-espace'), () => setTimeout(() => {
    bascule.textContent = 'livré'; bascule.classList.remove('valider'); bascule.classList.add('livre', 'ac-livre-anim');
  }, 1900), '0px 0px -30% 0px');

  // ================================================================ Prendre rendez-vous
  // ---- les créneaux : une heure choisie s'enclenche (la fiche se branche dans la prise du jour, js/rdv.js), « Réserver » s'active
  //      Trois jours d'abord (« Voir plus de jours » pour la suite), quatre heures par jour au plus (« + 3 » pour les autres) : note 154.
  const rv = $('[data-rv]');
  if (rv) {
    const res = $('[data-rv-reserver]', rv), choix = $('[data-rv-choix]', rv), zone = $('[data-rv-jours]', rv);
    const plusJours = $('[data-rv-plus-jours]', rv), note = $('[data-rv-note]', rv);
    const calendrier = res.getAttribute('href');                            // le calendrier complet de Cal.com (le lien des exemples)
    const VISIBLES = 3, PAR_JOUR = 4;
    let jour = null;
    const brancher = l => l && l.dispatchEvent(new Event('focus'));          // js/rdv.js vise la ligne qui reçoit le focus
    const choisir = b => {
      $$('.rv-h:not(.rv-plus)', rv).forEach(x => { x.classList.toggle('choisi', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      jour = b.closest('[data-rdv-ligne]'); brancher(jour);
      choix.textContent = b.dataset.rvH;
      res.removeAttribute('aria-disabled'); res.href = b.dataset.rvLien || calendrier;
      rv.classList.add('rv-a-choisi');
    };
    const montrerJours = () => { $$('.rv-jour', zone).forEach(r => { if (!r.dataset.vide) r.hidden = false; }); plusJours.hidden = true; };
    const majPlusJours = () => { plusJours.hidden = !$$('.rv-jour', zone).some(r => r.hidden && !r.dataset.vide); };
    rv.addEventListener('click', ev => {
      const b = ev.target.closest('.rv-h'); if (!b) return;
      if (b.classList.contains('rv-plus')) {                                 // « + 3 » : les autres heures du jour
        const rang = b.closest('.rv-jour'); $$('.rv-h[hidden]', rang).forEach(x => { x.hidden = false; }); b.remove();
        const suivante = $('.rv-h:not(.rv-plus)[data-n="' + PAR_JOUR + '"]', rang) || $$('.rv-h', rang)[PAR_JOUR]; if (suivante) suivante.focus({ preventScroll: true });
        return;
      }
      choisir(b);
    });
    plusJours.addEventListener('click', () => { const premier = $$('.rv-jour', zone).find(r => r.hidden && !r.dataset.vide); montrerJours(); if (premier) premier.querySelector('.rv-h')?.focus({ preventScroll: true }); });
    rv.addEventListener('pointerleave', () => brancher(jour));              // la souris s'en va : la fiche revient dans le jour choisi
    res.addEventListener('click', ev => { if (res.getAttribute('aria-disabled') === 'true') ev.preventDefault(); });
    // au téléphone, une heure choisie : « Réserver » reste en bas de l'écran tant que le pied de la carte n'est pas visible
    const carte = $('[data-rdv-carte]', rv);
    let imgBas = 0;
    const bas = () => {
      imgBas = 0;
      const r = carte.getBoundingClientRect();                               // (en mode « dans », la carte a 132 px de plus en bas : on les retire)
      const dans = innerWidth <= 700 && rv.classList.contains('rv-a-choisi') && r.top < innerHeight - 120 && r.bottom - (rv.classList.contains('rv-dans') ? 132 : 0) > innerHeight - 8;
      if (dans !== rv.classList.contains('rv-dans')) rv.classList.toggle('rv-dans', dans);
    };
    addEventListener('scroll', () => { if (!imgBas) imgBas = requestAnimationFrame(bas); }, { passive: true }); addEventListener('resize', bas); rv.addEventListener('click', () => setTimeout(bas, 0));
    if (fixe && Q.has('choix')) setTimeout(() => { const b = $$('.rv-h:not(.rv-plus)', rv)[+Q.get('choix')]; if (b) { b.click(); if (Q.has('bas')) { rv.classList.add('rv-dans'); } } }, 600);   // une capture d'un créneau choisi (&bas : la barre du téléphone)
    if (fixe && Q.has('plus')) montrerJours();

    // les vrais créneaux (data-cal) : l'API publique de Cal.com, sans clé, en lecture seule (comme l'ancien site) ; rien d'autre n'est envoyé.
    // 2 secondes au plus : sinon les exemples restent, et la ligne sous la carte le dit.
    const cal = (rv.dataset.cal || '').split('/');
    if (cal.length === 2 && cal[0] && cal[1] && !fixe && window.fetch) {
      const TZ = 'Europe/Paris';
      const jourP = d => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);
      const nomF = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ });
      const heureF = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
      const joli = d => { const [h, m] = heureF.format(d).split(':'); return `${Number(h)} h ${m === '00' ? '' : m}`.trim(); };
      const lien = d => `https://cal.com/${cal[0]}/${cal[1]}?date=${jourP(d)}&month=${jourP(d).slice(0, 7)}&slot=${encodeURIComponent(d.toISOString())}`;
      const e = s => String(s).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
      const ac = 'AbortController' in window ? new AbortController() : null;
      const debut = jourP(new Date()), fin = jourP(new Date(Date.now() + 15 * 864e5));
      rv.classList.add('rv-charge'); if (note) note.hidden = true;
      const req = fetch(`https://api.cal.com/v2/slots?eventTypeSlug=${encodeURIComponent(cal[1])}&username=${encodeURIComponent(cal[0])}&start=${debut}&end=${fin}&timeZone=${TZ}`,
        { headers: { 'cal-api-version': '2024-09-04' }, credentials: 'omit', referrerPolicy: 'no-referrer', signal: ac ? ac.signal : undefined })
        .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
      const delai = new Promise((_, non) => setTimeout(() => { if (ac) ac.abort(); non(new Error('trop long')); }, 2000));
      Promise.race([req, delai]).then(j => {
        const demain = jourP(new Date(Date.now() + 864e5));
        const rangs = $$('.rv-jour', zone);
        const jours = Object.entries(j.data || {}).filter(([k, v]) => k >= demain && (v || []).length).sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(0, rangs.length);
        if (!jours.length) throw new Error('vide');
        // les rangées restent les mêmes éléments (js/rdv.js les garde en mémoire) : on change leur jour et leurs heures, on cache celles en trop
        rangs.forEach((rang, i) => {
          if (!jours[i]) { rang.hidden = true; rang.dataset.vide = '1'; return; }
          const ds = jours[i][1].map(s => new Date(s.start || s.time || s)).filter(d => !isNaN(d)).sort((a, b) => a - b);
          const nom = nomF.format(ds[0]).replace(/(^|\s)1(\s)/, '$11er$2'), N = nom.charAt(0).toUpperCase() + nom.slice(1);   // « mardi 1er décembre »
          rang.setAttribute('aria-label', N); $('.rv-nom', rang).innerHTML = `<b>${e(N)}</b>`;
          const reste = ds.length - PAR_JOUR;
          $('.rv-heures', rang).innerHTML = ds.map((d, k) => `<button type="button" class="rv-h" data-n="${k}" data-rv-h="${e(N)} · ${e(joli(d))}" data-rv-lien="${e(lien(d))}"${k >= PAR_JOUR ? ' hidden' : ''}>${e(joli(d))}</button>`).join('')
            + (reste > 0 ? `<button type="button" class="rv-h rv-plus" aria-label="Voir les ${reste} autres heures">+ ${reste}</button>` : '');
          if (i >= VISIBLES && plusJours.hidden) rang.hidden = false; else if (i >= VISIBLES) rang.hidden = true;
        });
        majPlusJours();
        jour = null; choix.textContent = ''; res.setAttribute('aria-disabled', 'true'); res.href = calendrier; rv.classList.remove('rv-a-choisi', 'rv-dans');   // un choix fait pendant l'attente portait sur un exemple
        $('.rv-carte-tete b', rv).textContent = 'Les prochains créneaux libres';
        rv.classList.remove('rv-charge');
        dispatchEvent(new Event('resize'));                                // le câble se recale sur les nouvelles rangées
      }).catch(() => { rv.classList.remove('rv-charge'); if (note) note.hidden = false; });
    } else rv.classList.remove('rv-charge');                               // pas de lecture (?fixe, sans fetch) : les exemples, tout de suite
  }
  // ---- pendant le rendez-vous : chaque bulle arrive après son « en train d'écrire »
  const bulles = $('[data-rv-bulles]');
  if (bulles && !calme) {
    const bs = $$('.rv-b', bulles);
    bulles.classList.add('rv-pret-b');
    vu(bulles, () => {
      let t = 200;
      bs.forEach(b => { setTimeout(() => b.classList.add('ecrit'), t); t += 700; setTimeout(() => { b.classList.remove('ecrit'); b.classList.add('dit'); }, t); t += 400; });
    }, '0px 0px -25% 0px', .3);
  }

})();

/* --- 10. Le bloc d'appel à l'action : sur ordinateur (plus de 980 px), le câble du site arrive du bord gauche de l'écran, monte en une courbe
       douce et se branche dans la prise du bord du conteneur noir ; ses contacts passent au vert. Dessiné par le moteur commun (js/cable-tresse.js),
       une fois à l'entrée (il se déroule en 0,9 s), puis seulement si la taille change : rien ne tourne en continu, rien au défilement. */
(() => {
  const sec = document.querySelector('[data-cta]'), C = window.BemyiaCable;
  if (!sec || !C) return;
  const boite = sec.querySelector('[data-cta-boite]'), port = sec.querySelector('.cta-port'), toile = sec.querySelector('.cta-toile');
  if (!boite || !port || !toile) return;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]fixe\b/.test(location.search);
  let jusqua = calme ? 1 : 0, vu = false, G = null;

  function mesurer() {
    if (innerWidth <= 980) { G = null; return; }
    const s = sec.getBoundingClientRect(), p = port.getBoundingClientRect();
    const w = Math.max(12, Math.min(18, p.height * .5));                                    // l'épaisseur du câble : celle du rendez-vous
    G = { w, tx: p.left - s.left + 6, ty: p.top - s.top + p.height / 2 };                   // l'embout entre de 6 px dans la prise
    G.haut = Math.max(0, Math.round(G.ty - 60)); G.larg = Math.round(G.tx + 4); G.h = 200;
    Object.assign(toile.style, { top: G.haut + 'px', width: G.larg + 'px', height: G.h + 'px' });
  }
  function dessiner() {
    if (!G) { sec.classList.remove('cta-branche'); return; }
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(G.larg * dpr), H = Math.round(G.h * dpr);
    if (toile.width !== W || toile.height !== H) { toile.width = W; toile.height = H; }
    const ctx = toile.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    const scene = { canvas: toile, ctx, dpr, w: G.larg, h: G.h };
    const ex = G.tx - C.longueurFiche(G.w), y = G.ty - G.haut, y0 = y + 70, x0 = -2 * G.w;
    const k = Math.max(40, ex - x0);
    C.tracer(scene, `M ${x0} ${y0} C ${x0 + k * .55} ${y0}, ${ex - k * .5} ${y}, ${ex} ${y}`, { largeur: G.w, debut: 'net', fin: 'fiche', jusqua, ombre: { y: 6, flou: 9, opacite: .16 } });
    sec.classList.toggle('cta-branche', jusqua >= 1);
  }
  C.pret.then(() => {
    mesurer(); dessiner();
    const entrer = () => { vu = true; mesurer(); if (calme) { jusqua = 1; dessiner(); } else C.animer(900, 150, k => { jusqua = k; dessiner(); }); };
    if (calme || !('IntersectionObserver' in window)) { jusqua = 1; entrer(); }
    else { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); entrer(); } }, { rootMargin: '0px 0px -15% 0px' }); io.observe(boite); }
    let t0; const refaire = () => { clearTimeout(t0); t0 = setTimeout(() => { mesurer(); if (vu) dessiner(); }, 120); };
    addEventListener('resize', refaire);
    if ('ResizeObserver' in window) new ResizeObserver(refaire).observe(boite);
  });
})();

/* --- 9. Le rendez-vous (groupe C) : le dernier câble, dessiné par le moteur commun (js/cable-tresse.js : la vraie tresse, une vraie fiche).
       Il passe derrière le feuillage de gauche, sur la ligne et à l'épaisseur du câble de l'image 35, en sort à l'horizontale, puis
       une seule courbe souple le mène à la prise du créneau choisi. Sa fiche suit la souris (ressort 0.12, amorti 0.72), est attirée
       par la prise la plus proche (moins de 110 px) ou par la ligne survolée ; au clavier, elle suit le focus.
       Au téléphone : la fiche est simplement branchée sur le créneau choisi, avec un bout de câble court venu du bord de l'écran.

       La fluidité (note 154 : « ça bugue un petit peu […] un peu de latence quand j'arrive ici ») : les places de la carte, des lignes et
       du feuillage sont mesurées une fois (à l'arrivée, au redimensionnement, quand la souris entre), jamais pendant le mouvement ; un seul
       requestAnimationFrame, qui ne tourne que tant que la fiche bouge ; la toile n'est redessinée que quand la fiche ou le câble bougent
       (plus au défilement : le feuillage ne glisse plus) ; pendant le mouvement, le câble est échantillonné tous les 2 px, puis redessiné
       net au repos ; tout s'arrête hors écran.

       Les vrais créneaux (data-cal) : l'API publique de Cal.com, sans clé, en lecture seule (comme l'ancien site, bemyia/sources/rendez-vous.js).
       Rien d'autre n'est envoyé (ni cookie, ni adresse de la page). Sans réponse en 2 secondes, les exemples restent, dits comme tels.
       Un clic sur un vrai créneau ouvre Cal.com sur ce créneau, dans un nouvel onglet : rien n'est réservé ici. */
(() => {
  const fixe = /[?&]fixe\b/.test(location.search);                                        // ?fixe : tout en place, pour les captures
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches || fixe;
  if (fixe) document.documentElement.classList.add('fixe-c');
  const C = window.BemyiaCable;

  // ================================================================ les vrais créneaux : la lecture (sans clé, en lecture seule)
  const TZ = 'Europe/Paris';
  const jourP = d => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);          // AAAA-MM-JJ, à l'heure de Paris
  const longF = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ });
  const courtF = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'short', timeZone: TZ });
  const heureF = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
  const partiesF = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: TZ });
  const heureParis = d => { const p = partiesF.formatToParts(d); return Number(p.find(x => x.type === 'hour').value) + Number(p.find(x => x.type === 'minute').value) / 60; };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const joli = d => { const [h, m] = heureF.format(d).split(':'); return `${Number(h)} h ${m === '00' ? '' : m}`.trim(); };
  const esc = s => String(s).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));

  function lire(cal, ms) {
    const [u, ev] = cal.split('/');
    const ac = 'AbortController' in window ? new AbortController() : null;
    const debut = jourP(new Date()), fin = jourP(new Date(Date.now() + 15 * 864e5));
    const url = `https://api.cal.com/v2/slots?eventTypeSlug=${encodeURIComponent(ev)}&username=${encodeURIComponent(u)}&start=${debut}&end=${fin}&timeZone=${TZ}`;
    const req = fetch(url, { headers: { 'cal-api-version': '2024-09-04' }, credentials: 'omit', referrerPolicy: 'no-referrer', signal: ac ? ac.signal : undefined })
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(j => Object.entries(j.data || {}).map(([k, v]) => [k, (v || []).map(s => new Date(s.start || s.time || s)).filter(d => !isNaN(d))]).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
    const delai = new Promise((_, non) => setTimeout(() => { if (ac) ac.abort(); non(new Error('trop long')); }, ms));
    return Promise.race([req, delai]);
  }
  // trois créneaux proches, pas forcément les trois premiers (l'ancien site, note 19 de Tom) : le matin et l'après-midi du prochain jour libre, puis un autre jour
  function choisir(jours) {
    const demain = jourP(new Date(Date.now() + 864e5));
    const futurs = jours.filter(([j, c]) => j >= demain && c.length);
    if (!futurs.length) return [];
    const proche = (c, h) => c.slice().sort((a, b) => Math.abs(heureParis(a) - h) - Math.abs(heureParis(b) - h))[0];
    const matin = c => c.filter(d => heureParis(d) < 12), aprem = c => c.filter(d => heureParis(d) >= 13);
    const pris = [], [, c1] = futurs[0];
    if (matin(c1).length) pris.push(proche(matin(c1), 10));
    if (aprem(c1).length) pris.push(proche(aprem(c1), 14.5));
    for (let i = 1; pris.length < 3 && i < futurs.length; i++) { const c = futurs[i][1], m = matin(c); pris.push(m.length ? proche(m, 10) : proche(c, 14.5)); }
    if (pris.length < 3) c1.forEach(d => { if (pris.length < 3 && !pris.includes(d)) pris.push(d); });
    return pris.sort((a, b) => a - b).slice(0, 3);
  }
  const lienCal = (cal, d) => `https://cal.com/${cal}?date=${jourP(d)}&month=${jourP(d).slice(0, 7)}&slot=${encodeURIComponent(d.toISOString())}`;

  // le bloc de l'accueil (et de la fin des autres pages) : ses trois créneaux deviennent les vrais, quand le bloc approche de l'écran
  document.querySelectorAll('[data-rdv-c][data-cal]').forEach(sec => {
    const cal = sec.dataset.cal, lignes = [...sec.querySelectorAll('.rdv-creneau')], note = sec.querySelector('[data-rdv-exemples]');
    if (!cal || fixe || !lignes.length || !window.fetch) return;
    const go = () => lire(cal, 2000).then(jours => {
      const pris = choisir(jours);
      if (!pris.length) return;                                                            // aucun créneau libre : les exemples restent, dits comme tels
      lignes.forEach((l, i) => {
        const d = pris[i], item = l.closest('[role="listitem"]') || l;
        if (!d) { item.hidden = true; return; }
        const premier = s => s.replace(/(^|\s)1(\s)/, '$11er$2');                               // en français : « mardi 1er décembre »
        const long = cap(premier(longF.format(d))), court = cap(premier(courtF.format(d))), h = joli(d);
        l.querySelector('.rdv-jour').innerHTML = `<span class="rdv-j-l">${esc(long)}</span><span class="rdv-j-c">${esc(court)}</span>`;
        l.querySelector('.rdv-heure').textContent = h;
        l.href = lienCal(cal, d); l.target = '_blank'; l.rel = 'noopener';
        l.setAttribute('aria-label', `${long}, ${h} : réserver ce créneau sur Cal.com (nouvel onglet)`);
      });
      if (note) note.hidden = true;
      const liste = sec.querySelector('[data-rdv-carte]'); if (liste) liste.setAttribute('aria-label', 'Les prochains créneaux libres');
      sec.dispatchEvent(new Event('rdv:change'));
    }).catch(err => { if (/[?&]debug\b/.test(location.search)) console.warn('créneaux :', err); /* trop long ou en panne : les exemples restent, avec leur ligne */ });
    if (!('IntersectionObserver' in window)) { go(); return; }
    const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: '1200px 0px' });
    io.observe(sec);
  });

  // ================================================================ le câble, tracé sans mesurer de chemin SVG
  // Le moteur commun (C.tracer) mesure sa courbe avec getPointAtLength, un appel par point : c'était l'essentiel du coût de chaque
  // image quand la fiche suit la souris (relevé du 30/11 : plus d'une seconde sur un mouvement de deux secondes). Ici la courbe est
  // connue (une droite, puis une courbe de Bézier) : ses points se calculent directement. Le dessin, lui, est celui du moteur, à l'identique
  // (la même texture, la même ombre, la même fiche, chargées par lui : C.charger rend ses images déjà en mémoire).
  const OMBRE = .6;                                                                         // l'opacité de l'ombre d'un seul trait (le moteur en superpose plusieurs)
  let TEX = null, FIC = null;
  if (C && C.charger) Promise.all([C.charger(C.TEXTURE), C.charger(C.FICHE.src)]).then(([t, f]) => { TEX = t; FIC = f; }).catch(() => {});
  const bez = (p, t) => { const u = 1 - t; return { x: u * u * u * p[0] + 3 * u * u * t * p[2] + 3 * u * t * t * p[4] + t * t * t * p[6], y: u * u * u * p[1] + 3 * u * u * t * p[3] + 3 * u * t * t * p[5] + t * t * t * p[7] }; };
  // morceaux : [x0, y0, x1, y1] (une droite) ou [x0, y0, c1x, c1y, c2x, c2y, x1, y1] (une courbe) ; un point tous les `pas` px, avec sa direction
  function echantillons(morceaux, pas) {
    const fin = [];
    morceaux.forEach((m, k) => {
      const N = m.length === 8 ? 80 : 1;
      for (let i = k ? 1 : 0; i <= N; i++) { const t = i / N; fin.push(m.length === 8 ? bez(m, t) : { x: m[0] + (m[2] - m[0]) * t, y: m[1] + (m[3] - m[1]) * t }); }
    });
    const cum = [0]; for (let i = 1; i < fin.length; i++) cum[i] = cum[i - 1] + Math.hypot(fin[i].x - fin[i - 1].x, fin[i].y - fin[i - 1].y);
    const L = cum[cum.length - 1], n = Math.max(2, Math.ceil(L / pas)), pts = [];
    for (let i = 0, j = 0; i <= n; i++) {
      const s = L * i / n; while (j < fin.length - 2 && cum[j + 1] < s) j++;
      const d = cum[j + 1] - cum[j] || 1, f = Math.max(0, Math.min(1, (s - cum[j]) / d));
      pts.push({ x: fin[j].x + (fin[j + 1].x - fin[j].x) * f, y: fin[j].y + (fin[j + 1].y - fin[j].y) * f, s });
    }
    for (let i = 0; i <= n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)]; pts[i].a = Math.atan2(b.y - a.y, b.x - a.x); }
    return { pts, L };
  }
  // le dessin du moteur (js/cable-tresse.js, C.tracer), repris pour des points déjà calculés : début net, fin à fiche
  function tracer(scene, morceaux, o) {
    if (!TEX) return false;
    const { ctx, dpr } = scene, w = o.largeur, jusqua = Math.max(0, Math.min(1, o.jusqua));
    const { pts, L } = echantillons(morceaux, o.pas), fin = L * jusqua;
    if (fin <= 0) return true;
    const n = pts.length - 1, om = o.ombre;
    // 1. l'ombre portée : la silhouette du câble, dessinée hors de l'écran, dont seule l'ombre (basse, floue, légère) retombe dessous
    const loin = scene.canvas.height + 400;
    ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.shadowColor = `rgba(0,0,0,${om.opacite})`; ctx.shadowBlur = om.flou * dpr; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = (loin + om.y) * dpr;
    ctx.lineCap = 'round'; ctx.strokeStyle = '#000'; ctx.lineWidth = w * .9; ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y - loin);
    for (let i = 3; i < n && pts[i].s < fin; i += 3) ctx.lineTo(pts[i].x, pts[i].y - loin);
    ctx.stroke(); ctx.restore();
    // 2. la tresse : une fine tranche de texture à chaque pas, tournée selon la tangente ; la texture avance avec la longueur
    const tw = TEX.naturalWidth, th = TEX.naturalHeight, k = w / th;
    let u = 0;
    ctx.save();
    for (let i = 0; i < n && pts[i].s < fin; i++) {
      const p = pts[i], q = pts[i + 1], len = q.s - p.s, sw = Math.min(tw - 1, len / k), c = Math.cos(p.a), s = Math.sin(p.a);
      ctx.setTransform(dpr * c, dpr * s, -dpr * s, dpr * c, dpr * p.x, dpr * p.y);
      ctx.drawImage(TEX, Math.min(u, tw - sw), 0, sw, th, -.35, -w / 2, len + .7, w);
      u += sw; if (u >= tw) u -= tw;
    }
    ctx.restore();
    // 3. la fiche, dans l'axe du câble
    if (jusqua >= 1 && FIC) {
      const F = C.FICHE, sc = w / F.cable, p = pts[n], c = Math.cos(p.a), s = Math.sin(p.a);
      ctx.save(); ctx.setTransform(dpr * c, dpr * s, -dpr * s, dpr * c, dpr * p.x, dpr * p.y);
      ctx.shadowColor = 'rgba(0,0,0,.2)'; ctx.shadowBlur = 6 * dpr; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 4 * dpr;
      ctx.drawImage(FIC, -F.attache * sc, -F.centre * sc, FIC.naturalWidth * sc, FIC.naturalHeight * sc);
      ctx.restore();
    }
    return true;
  }

  document.querySelectorAll('[data-rdv-c]').forEach(sec => {
    const carte = sec.querySelector('[data-rdv-carte]'), fg = sec.querySelector('.rdv-fg');
    if (!carte || !fg || !C) return;
    // une section qui reprend l'ancien balisage (un câble SVG et une image de fiche) : la toile est créée ici, l'ancien câble est masqué
    let toile = sec.querySelector('.rdv-toile');
    if (!toile) { toile = document.createElement('canvas'); toile.className = 'rdv-toile'; toile.setAttribute('aria-hidden', 'true'); sec.insertBefore(toile, sec.firstChild); }
    sec.querySelectorAll('svg.rdv-cable, img.rdv-fiche').forEach(x => { x.hidden = true; x.style.display = 'none'; });
    const tous = [...sec.querySelectorAll('[data-rdv-ligne]')];
    if (!tous.length) return;
    const [X0, X1, YL, EL] = (fg.dataset.ligne || '0.371 0.605 0.5296 0.0439').split(' ').map(Number);
    const FICHE_LARGEUR = 243;                                                               // /img/a-fiche.webp?v=72d95410 : 243 px de large (voir C.FICHE)
    const pos = { x: 0, y: 0 }, vit = { x: 0, y: 0 }, cible = { x: 0, y: 0 };
    let G = null, vEl = null, boite = null, pret = false, jusqua = 1, visible = true;
    let raf = 0, ressort = false, entree = 0, chocT0 = 0, choc = 0, allerA = null;

    // ---- les mesures : une seule lecture de la page, gardée (jamais pendant le mouvement)
    function mesurer() {
      const s = sec.getBoundingClientRect();
      const rect = el => { const b = el.getBoundingClientRect(); return { x: b.left - s.left, y: b.top - s.top, w: b.width, h: b.height }; };
      const ls = tous.filter(l => l.getClientRects().length);
      G = { sx: s.left + scrollX, sy: s.top + scrollY, tel: innerWidth <= 700, carte: rect(carte),
            fg: { x: fg.offsetLeft, y: fg.offsetTop, w: fg.offsetWidth, h: fg.offsetHeight },      // sans le glissement de l'entrée
            lignes: ls.map(el => { const r = rect(el), p = el.querySelector('.rdv-prise'), q = p ? rect(p) : { x: r.x - 20, y: r.y + r.h / 2 - 15, w: 16, h: 30 };
              return { el, r, prise: { x: q.x + 4, y: q.y + q.h / 2 } }; }) };      // l'embout entre de 4 px dans la prise
      G.bas = Math.max(G.carte.y + G.carte.h, ...G.lignes.map(o => o.r.y + o.r.h));
      G.gauche = Math.min(G.carte.x, ...G.lignes.map(o => o.prise.x + 16));
    }
    const geo = el => G && G.lignes.find(o => o.el === el);
    const premiere = () => (G && G.lignes[0] ? G.lignes[0].el : tous[0]);
    const epaisseur = () => (G.tel ? 9 : EL * G.fg.w);                                       // celle du câble de l'image 35, à l'écran
    const bout = w => (FICHE_LARGEUR - C.FICHE.attache) * w / C.FICHE.cable;               // de la fin du câble au bout de l'embout
    const ligne = () => { const f = G.fg; return { ax: f.x + X0 * f.w, bx: f.x + X1 * f.w, y: f.y + YL * f.h }; };

    function viser(el) {
      vEl = el; const o = geo(el);
      if (o) { cible.x = o.prise.x; cible.y = o.prise.y; }
      tous.forEach(x => x.classList.toggle('rdv-visee', x === el));
    }
    // la toile ne couvre que la zone utile : du bord gauche à la carte, de la sortie du câble au bas des lignes
    function cadrer() {
      const L = ligne(), haut = Math.max(0, Math.min(G.tel ? G.carte.y : L.y, G.carte.y) - 70);
      const b = { y: Math.round(haut), w: Math.max(1, Math.round(G.gauche + 2)), h: Math.round(G.bas + 70 - haut) };
      if (!boite || b.y !== boite.y || b.w !== boite.w || b.h !== boite.h) {
        Object.assign(toile.style, { left: '0px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' }); boite = b;
      }
    }
    // la scène du moteur, sans relire la taille de la toile (elle est connue)
    function scene() {
      const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(boite.w * dpr), H = Math.round(boite.h * dpr);
      if (toile.width !== W || toile.height !== H) { toile.width = W; toile.height = H; }
      const ctx = toile.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
      return { canvas: toile, ctx, dpr, w: boite.w, h: boite.h };
    }
    function dessiner(leger) {
      if (!G) mesurer();
      cadrer();
      const w = epaisseur(), tx = pos.x + choc, ty = pos.y, ex = tx - bout(w), oy = boite.y;
      const branchee = vEl && Math.abs(pos.x - cible.x) < 1.5 && Math.abs(pos.y - cible.y) < 1.5 && jusqua >= 1;
      tous.forEach(o => o.classList.toggle('rdv-branche', !!branchee && o === vEl));
      let m;
      if (G.tel) m = [[-3 * w, ty - oy, ex, ty - oy]];                                        // un bout de câble court, venu du bord de l'écran
      else {
        // une seule courbe souple, horizontale à ses deux bouts ; si la prise est loin en hauteur, la courbe commence plus tôt, encore derrière les feuilles
        const L = ligne(), dy = Math.abs(ty - L.y), bx = Math.max(L.ax + 20, Math.min(L.bx, ex - 30, ex - 3.2 * dy)), k = Math.max(60, ex - bx), y0 = L.y - oy;
        m = [[L.ax, y0, bx, y0], [bx, y0, bx + k * 0.5, y0, ex - k * 0.45, ty - oy, ex, ty - oy]];
      }
      const o = { largeur: w, jusqua, pas: leger ? 2 : 1, ombre: { y: 6, flou: 9, opacite: OMBRE } };
      if (!tracer(scene(), m, o)) {                                                          // la texture pas encore là : le moteur commun
        const d = m.map((x, i) => (i ? '' : `M ${x[0]} ${x[1]} `) + (x.length === 8 ? `C ${x[2]} ${x[3]}, ${x[4]} ${x[5]}, ${x[6]} ${x[7]}` : `L ${x[2]} ${x[3]}`)).join(' ');
        C.tracer(scene(), d, { largeur: w, debut: 'net', fin: 'fiche', jusqua, pas: o.pas, ombre: { y: 6, flou: 9, opacite: .16 } });
      }
    }

    // ---- une seule boucle : elle ne tourne que tant que quelque chose bouge (l'entrée, le ressort, le petit choc du clic)
    function image(t) {
      raf = 0;
      let encore = false;
      if (entree) {
        const x = Math.max(0, Math.min(1, (t - entree) / 700));
        jusqua = x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
        if (x < 1) encore = true; else entree = 0;
      }
      if (ressort) {
        vit.x = (vit.x + (cible.x - pos.x) * 0.12) * 0.72; vit.y = (vit.y + (cible.y - pos.y) * 0.12) * 0.72;
        pos.x += vit.x; pos.y += vit.y;
        if (vEl && pos.x > cible.x) { pos.x = cible.x; vit.x = Math.min(0, vit.x); }       // la fiche ne dépasse jamais sa prise (elle ne passe pas sur les mots)
        if (Math.abs(vit.x) + Math.abs(vit.y) + Math.abs(cible.x - pos.x) + Math.abs(cible.y - pos.y) > 0.15) encore = true;
        else { pos.x = cible.x; pos.y = cible.y; ressort = false; }
      }
      if (chocT0) {
        const k = Math.min(1, (t - chocT0) / 120); choc = Math.sin(k * Math.PI) * 2;
        if (k < 1) encore = true; else { chocT0 = 0; choc = 0; if (allerA) { const h = allerA; allerA = null; location.href = h; } }
      }
      if (encore && !visible) { entree = 0; jusqua = 1; ressort = false; pos.x = cible.x; pos.y = cible.y; encore = false; }   // hors écran : tout est posé à sa fin
      dessiner(encore);                                                                    // léger pendant le mouvement, net au repos
      if (encore) raf = requestAnimationFrame(image);
    }
    const demander = () => { if (!raf) raf = requestAnimationFrame(image); };
    const lancer = () => { if (calme) { pos.x = cible.x; pos.y = cible.y; } else ressort = true; demander(); };

    // ---- la souris : la fiche suit le pointeur à gauche de la carte ; ailleurs, elle se branche sur la ligne la plus proche
    sec.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') mesurer(); });      // une lecture, à l'entrée de la souris
    sec.addEventListener('pointermove', ev => {
      if (ev.pointerType !== 'mouse' || !pret) return;
      if (!G) mesurer();
      if (G.tel) return;
      const mx = ev.pageX - G.sx, my = ev.pageY - G.sy, c = G.carte;
      let mieux = null, dm = 110;
      G.lignes.forEach(o => {
        let dd = Math.hypot(o.prise.x - mx, o.prise.y - my);
        if (my >= o.r.y - 1 && my <= o.r.y + o.r.h + 1 && mx > o.r.x - 70 && mx < o.r.x + o.r.w) dd = 0;   // la ligne survolée
        if (dd < dm) { dm = dd; mieux = o; }
      });
      if (mieux) { if (mieux.el !== vEl) viser(mieux.el); }
      else if (mx < c.x - 30 && my > c.y - 40 && my < G.bas + 40) {                          // la zone libre, à gauche de la carte
        if (vEl) { vEl = null; tous.forEach(o => o.classList.remove('rdv-visee')); }
        cible.x = Math.max(ligne().bx + 60 + bout(epaisseur()), mx); cible.y = my;          // jamais dans le feuillage
      } else return;
      lancer();
    }, { passive: true });
    sec.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse' && G && !G.tel) { viser(vEl || premiere()); lancer(); } });
    tous.forEach(l => {
      l.addEventListener('focus', () => { if (!G) mesurer(); viser(l); lancer(); });
      l.addEventListener('mouseenter', () => { if (G && !G.tel) { viser(l); lancer(); } });
      l.addEventListener('click', ev => {
        if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button) return;
        if (!G) mesurer();
        const href = l.getAttribute('href');
        // au toucher, le premier toucher branche le créneau (le bouton « Réserver » paraît), le second l'ouvre
        if (G.tel && vEl !== l && l.classList.contains('rdv-creneau')) { if (href) ev.preventDefault(); viser(l); lancer(); return; }
        if (!href || href.startsWith('#')) return;
        viser(l); pos.x = cible.x; pos.y = cible.y; ressort = false;
        if (calme) return;
        chocT0 = performance.now(); demander();                                            // la fiche s'enclenche (un petit choc de 2 px)
        if (l.target !== '_blank') { ev.preventDefault(); allerA = href; }                  // puis le lien s'ouvre ; un vrai créneau s'ouvre tout de suite, dans un nouvel onglet
      });
    });

    // ---- la mise en place : la fiche sur le premier créneau ; à l'entrée, le câble se déroule depuis le feuillage jusqu'à la première prise
    function poser() { mesurer(); viser(vEl && geo(vEl) ? vEl : premiere()); if (!ressort) { pos.x = cible.x; pos.y = cible.y; } demander(); }
    function entrer() {
      pret = true; sec.classList.add('rdv-joue'); poser();
      if (!calme) { jusqua = 0; entree = performance.now() + 120; demander(); }
      setTimeout(poser, 900);                                                               // après le glissement du feuillage et des lignes : les places exactes
    }
    C.pret.then(() => {
      if (calme || !('IntersectionObserver' in window)) { pret = true; jusqua = 1; poser(); return; }
      sec.classList.add('rdv-pret'); jusqua = 0; mesurer(); viser(premiere());
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); entrer(); } }, { rootMargin: '0px 0px -12% 0px' });
      io.observe(sec);
      new IntersectionObserver(es => { visible = es.some(e => e.isIntersecting); if (visible && pret) demander(); }, { rootMargin: '120px 0px' }).observe(sec);
    });
    let t0; const refaire = () => { clearTimeout(t0); t0 = setTimeout(() => { if (C.ok) poser(); }, 120); };
    addEventListener('resize', refaire); addEventListener('load', refaire); sec.addEventListener('rdv:change', refaire);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refaire);
    if ('ResizeObserver' in window) new ResizeObserver(refaire).observe(sec);
  });
})();

/* --- 6 · Pourquoi nous, en place depuis la note 154 (.s6v2-) : aucun script à elle. Les apparitions sont celles de la base (.anime, .monte) ;
       le carrousel des logos a son script commun (js/s6_commun.js). L'ancienne version et son script : sections/s6_b.py, js/s6_b.js. */

/* --- 6 · Pourquoi nous : le carrousel des logos (commun aux versions refaites après la note 154).
       La vitesse est réglée sur la largeur d'une moitié (environ 34 px par seconde, lent) ; il ne tourne que quand il est à l'écran.
       ?fixe et animations réduites : il reste immobile (la rangée fixe vient du CSS). */
(() => {
  const tous = [...document.querySelectorAll('[data-pq-defile]')];
  if (!tous.length) return;
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]fixe\b/.test(location.search);
  if (calme || !('IntersectionObserver' in window)) return;
  // la durée d'un tour, et l'écart des logos : un tour de la liste (les six projets) est toujours plus long que la fenêtre, pour qu'un
  // logo ne se voie jamais deux fois en même temps (jugement 3 : LYNEWED deux fois à 1 440). Seulement à l'ouverture et quand la taille
  // change, jamais au défilement.
  const regler = d => {
    const m = d.querySelector('.pq-moitie'), fen = d.querySelector('.pq-fenetre'); if (!m || !fen) return;
    d.style.removeProperty('--pq-pad');
    const lis = [...m.children], n = lis.length / 2;     // une moitié = la liste deux fois
    if (!n) return;
    const F = fen.getBoundingClientRect().width, base = parseFloat(getComputedStyle(lis[0]).paddingLeft) || 0;
    let images = 0, plusLarge = 0;
    for (let i = 0; i < n; i++) { const im = lis[i].querySelector('img'), l = im ? im.getBoundingClientRect().width : 0; images += l; plusLarge = Math.max(plusLarge, l); }
    const pad = (F + plusLarge + 16 - images) / (2 * n);   // un tour = la fenêtre et le plus large logo, au moins : jamais deux fois le même, même à moitié
    if (pad > base) d.style.setProperty('--pq-pad', pad.toFixed(1) + 'px');
    const w = m.getBoundingClientRect().width;
    if (w > 0) d.style.setProperty('--pq-duree', (w / 34).toFixed(1) + 's');
  };
  const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('pq-joue', e.isIntersecting)), { rootMargin: '80px 0px' });
  tous.forEach(d => { regler(d); io.observe(d); });
  // l'arrêt (30/11, l'accessibilité : un mouvement de plus de 5 secondes doit pouvoir s'arrêter). Rien ne change à l'écran : le survol l'arrête
  // déjà ; un toucher ou un clic sur les logos l'arrête ou le relance ; au clavier, un bouton invisible (« Arrêter le défilement des logos »)
  // le fait, et la fenêtre des logos montre alors l'anneau de focus.
  tous.forEach(d => {
    const fen = d.querySelector('.pq-fenetre'); if (!fen) return;
    const bt = document.createElement('button');
    bt.type = 'button'; bt.className = 'sr pq-arret-bt'; bt.setAttribute('aria-pressed', 'false'); bt.textContent = 'Arrêter le défilement des logos';
    fen.before(bt);
    const basculer = () => { const a = d.classList.toggle('pq-arret'); bt.setAttribute('aria-pressed', a ? 'true' : 'false'); bt.textContent = a ? 'Relancer le défilement des logos' : 'Arrêter le défilement des logos'; };
    bt.addEventListener('click', basculer);
    fen.addEventListener('click', basculer);
  });
  addEventListener('load', () => tous.forEach(regler), { once: true });   // les logos chargés : leur vraie largeur
  let t = 0; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => tous.forEach(regler), 200); }, { passive: true });
})();
