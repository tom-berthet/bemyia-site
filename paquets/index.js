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

/* Groupe A · le haut de page : les outils communs aux sections 1, 2 et 3 (A.jonction, A.coudes…), le fil (le câble qui part du manchon
   de la photo et traverse les sections 1, 2 et 3 jusqu'à la section noire), et le vol de la puce (VOL, éteint).
   La mise en page du haut de page est toute en CSS (note 154 : plus de délai ni de bande blanche au redimensionnement) ; seul le tracé
   du câble est en script : il se refait dans la même image que le changement de taille (ResizeObserver, sans attente). */
(() => {
  const A = window.bemyiaA = window.bemyiaA || {};
  const q = new URLSearchParams(location.search);
  A.calme = matchMedia('(prefers-reduced-motion: reduce)').matches || q.has('fixe');   // ?fixe : tout en place (les captures)
  A.ordi = () => innerWidth >= 1100;                                                       // le grand tracé du câble (l'ordinateur) ; en dessous, le tracé de la tablette et du téléphone
  const NS = 'http://www.w3.org/2000/svg';
  A.el = (nom, attrs = {}) => { const n = document.createElementNS(NS, nom); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
  A.page = el => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height, cx: r.left + scrollX + r.width / 2, cy: r.top + scrollY + r.height / 2 }; };
  A.dans = (el, ref) => { const a = el.getBoundingClientRect(), b = ref.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height, r: a.right - b.left, b: a.bottom - b.top, cx: a.left - b.left + a.width / 2, cy: a.top - b.top + a.height / 2 }; };
  // la jonction : là où le câble dessiné prend le relais du câble unique de la photo (dans la page) ; son diamètre à cet endroit
  const tel = () => innerWidth <= 700;
  A.jonction = () => {
    const sc = document.querySelector('[data-a-scene]'), h = document.querySelector('[data-a-haut]'); if (!sc || !h) return null;
    const r = sc.getBoundingClientRect(), t = tel(), D = h.dataset;
    return { x: r.left + scrollX + r.width * parseFloat(t ? D.cxTel : D.cx) / 100, y: r.top + scrollY + r.height * parseFloat(t ? D.brumeTel : D.brume) / 100,
             w: r.width * parseFloat(t ? D.cdTel : D.cd) / 100, fin: parseFloat(D.fin || 12) };
  };
  A.diametre = () => { const j = A.jonction(); return j ? j.w : 12; };
  A.cableX = () => { const j = A.jonction(); return j ? j.x : innerWidth / 2; };
  A.toile = el => el && window.BemyiaCable ? BemyiaCable.preparer(el) : null;

  // un coude arrondi : une suite de points reliés par des droites, chaque angle arrondi d'un rayon r
  A.coudes = (pts, r) => {
    let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const l1 = Math.hypot(x1 - x0, y1 - y0), l2 = Math.hypot(x2 - x1, y2 - y1), k = Math.min(r, l1 / 2, l2 / 2);
      if (k < .5) { d += ` L ${x1.toFixed(1)} ${y1.toFixed(1)}`; continue; }
      const a = [x1 - (x1 - x0) / l1 * k, y1 - (y1 - y0) / l1 * k], b = [x1 + (x2 - x1) / l2 * k, y1 + (y2 - y1) / l2 * k];
      d += ` L ${a[0].toFixed(1)} ${a[1].toFixed(1)} Q ${x1.toFixed(1)} ${y1.toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
    }
    const z = pts[pts.length - 1]; return d + ` L ${z[0].toFixed(1)} ${z[1].toFixed(1)}`;
  };
  // la même chose, avec un rayon pour chaque coude (rs[i] : le coude du point i + 1), arrondi en courbe cubique (comme le grand tracé)
  A.coudesR = (pts, rs) => {
    const f = n => n.toFixed(1);
    let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const l1 = Math.hypot(x1 - x0, y1 - y0), l2 = Math.hypot(x2 - x1, y2 - y1), k = Math.min(rs[i - 1], l1 / 2, l2 / 2);
      if (k < .5) { d += ` L ${f(x1)} ${f(y1)}`; continue; }
      const a = [x1 - (x1 - x0) / l1 * k, y1 - (y1 - y0) / l1 * k], b = [x1 + (x2 - x1) / l2 * k, y1 + (y2 - y1) / l2 * k];
      const ca = [a[0] + (x1 - a[0]) * .58, a[1] + (y1 - a[1]) * .58], cb = [b[0] + (x1 - b[0]) * .58, b[1] + (y1 - b[1]) * .58];
      d += ` L ${f(a[0])} ${f(a[1])} C ${f(ca[0])} ${f(ca[1])}, ${f(cb[0])} ${f(cb[1])}, ${f(b[0])} ${f(b[1])}`;
    }
    const z = pts[pts.length - 1]; return d + ` L ${f(z[0])} ${f(z[1])}`;
  };

  // ---- les traceurs de chaque section s'inscrivent ici. On les refait quand une taille change, tout de suite, dans la même image
  //      (le rappel d'un ResizeObserver arrive après la mise en page et avant l'affichage) : jamais un câble en retard sur la page.
  const C = window.BemyiaCable;
  A.traceurs = A.traceurs || [];
  A.retracer = () => { if (!C || !C.ok) return; for (const f of A.traceurs) f(); };
  if (C) C.pret.then(A.retracer);
  const suivis = () => ['[data-a-ecran]', '[data-a2]', '[data-a3]'].map(s => document.querySelector(s)).filter(Boolean);
  if ('ResizeObserver' in window) { const ro = new ResizeObserver(A.retracer); ro.observe(document.documentElement); suivis().forEach(el => ro.observe(el)); }
  else addEventListener('resize', A.retracer);
  addEventListener('load', A.retracer);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(A.retracer);

  const haut = document.querySelector('[data-a-haut]'); if (!haut) return;
  // ?defile=N : la page s'ouvre défilée de N px (pour regarder sur une capture la suite d'un premier écran)
  if (q.has('defile') && haut.dataset.vol !== '1') {
    history.scrollRestoration = 'manual';
    const aller = () => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, +q.get('defile')); };
    aller(); setTimeout(aller, 300); setTimeout(aller, 900); addEventListener('load', () => setTimeout(aller, 200));
  }

  // ---- LE FIL : un seul câble tressé, dessiné en deux toiles (chacune juste autour de son tronçon : jamais une toile géante).
  //  1. du manchon de la photo jusqu'à la puce de la section 2 : il commence sur le câble de la photo, juste sous le manchon (même
  //     abscisse, même largeur, même tresse ; fondu sur ses 6 premiers pixels), passe PAR-DESSUS la brume (note 154 : « un câble qui
  //     ne fade pas dans le blanc »), s'affine, suit un intervalle de la grille et entre par une fiche dans le port du haut de la puce ;
  //  2. (à toutes les largeurs depuis le 30/11 au soir ; la tablette et le téléphone ont leur tracé, plus bas) du port du bas de la puce : il descend, passe derrière la masse de feuilles du pan de droite, descend, passe
  //     derrière le plateau du bureau de la femme, derrière les deux personnes (caché ; rien n'est dessiné dans le jour entre les deux
  //     dossiers de chaise), ressort au coin du bureau de l'homme, à gauche, et plonge dans le haut de la section noire, où il s'efface
  //     (note 154 : « le câble qui plonge après dans la section noire »).
  //     Aucune fin de câble ne se voit sur un portable (« le passer derrière l'ordi »).
  const toiles = [haut.querySelector('[data-a-fil]'), haut.querySelector('[data-a-fil-bas]')];
  const f1 = n => n.toFixed(1);
  const vider = cv => { cv.style.width = '0px'; cv.style.height = '0px'; if (C) C.preparer(cv); cles[toiles.indexOf(cv)] = ''; };
  // ce que chaque toile a déjà dessiné (la géométrie exacte) : une toile n'est redessinée que si son câble a changé. Le fil se retrace
  // à chaque changement de taille de la page (une image qui arrive, une question qui s'ouvre) : sans ce relevé, chaque image chargée
  // au défilement redessinait les deux câbles (mesuré le 30/11 : jusqu'à 250 ms par image sur un portable).
  const cles = ['', ''];
  // place une toile autour d'une liste de points (en coordonnées de la page), au pixel entier ; rend la scène et le décalage des chemins
  const placer = (cv, pts, M, H) => {
    const W = document.documentElement.clientWidth, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const bx = Math.floor(Math.max(0, Math.min(...xs) - M)), by = Math.floor(Math.min(...ys) - M);
    const bw = Math.ceil(Math.min(W, Math.max(...xs) + M) - bx), bh = Math.ceil(Math.max(...ys) + M - by);
    Object.assign(cv.style, { left: (bx - H.x) + 'px', top: (by - H.y) + 'px', width: bw + 'px', height: bh + 'px' });
    const sc = C.preparer(cv), dec = d => d.replace(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g, (m, a, b) => `${f1(+a - bx)} ${f1(+b - by)}`);
    return { sc, dec, bx, by };
  };
  const dessinerFil = () => {
    const j = A.jonction(); if (!j || !C) return;
    const s2 = document.querySelector('[data-a2]'), grille = s2 && s2.querySelector('[data-a2-grille]'), tuile = s2 && s2.querySelector('[data-a2-tuile]');
    const s3 = document.querySelector('[data-a3]'), gens = s3 && s3.querySelector('[data-a3-gens]'), pan = s3 && s3.querySelector('[data-a3-feuillage]');
    if (!tuile || !tuile.offsetWidth) { toiles.forEach(vider); return; }
    const ordi = A.ordi(), telph = innerWidth < 600, H = A.page(haut);
    const T = A.page(tuile), G = A.page(grille), S2 = A.page(s2);
    const st = getComputedStyle(s2), p = parseFloat(st.getPropertyValue('--p')), g = parseFloat(st.getPropertyValue('--g'));
    const wFin = ordi ? j.fin : (telph ? 8 : 10), lf = C.longueurFiche(wFin);
    const bord = Math.max(1.5, T.w * .012);                                       // la fiche entre de quelques pixels sous le bord de la puce
    const largeur = y => { const x = Math.max(0, Math.min(1, (y - j.y - 30) / (ordi ? 230 : 110))), k = x * x * (3 - 2 * x); return j.w + (wFin - j.w) * k; };
    const x2 = T.cx, yPort = T.y - lf + bord;
    // ---- tronçon 1 : du manchon à la puce
    let dA, ptsA;
    if (ordi) {
      const R = Math.min(56, p * .45), yHaut = G.y + p - g / 2;                    // l'intervalle entre les deux premières rangées de la grille
      dA = A.coudes([[j.x, j.y], [j.x, yHaut], [x2, yHaut], [x2, yPort]], R); ptsA = [[j.x, j.y], [x2, yHaut], [x2, yPort]];
    } else {                                                                       // tablette et téléphone : la puce est juste sous le manchon
      const ym = (j.y + yPort) / 2;
      dA = Math.abs(x2 - j.x) < .75 ? `M ${f1(j.x)} ${f1(j.y)} L ${f1(j.x)} ${f1(yPort)}`
        : `M ${f1(j.x)} ${f1(j.y)} L ${f1(j.x)} ${f1(ym - 40)} C ${f1(j.x)} ${f1(ym + 10)}, ${f1(x2)} ${f1(ym - 10)}, ${f1(x2)} ${f1(ym + 40)} L ${f1(x2)} ${f1(yPort)}`;
      ptsA = [[j.x, j.y], [x2, yPort]];
    }
    const W0 = document.documentElement.clientWidth, dpr = window.devicePixelRatio || 1;
    const cleA = [W0, dpr, H.x, H.y, dA, j.w, j.y, wFin, ordi].join('|');
    if (cleA !== cles[0]) { cles[0] = cleA;
    const { sc, dec, by } = placer(toiles[0], ptsA, 60, H);
      C.tracer(sc, dec(dA), { largeur: q => largeur(q.y + by), debut: 'fondu', fondu: 6, fin: 'fiche', ombre: { y: 7, flou: 10, opacite: .14 } }); }
    // ---- tronçon 2 : de la puce, derrière le feuillage et les personnes, jusque dans la section noire (à toutes les largeurs, depuis
    //      le jugement 3 du 30/11 : « Faudra que ça marche partout même sur tel », note 149)
    if (!gens || !gens.offsetWidth) { if (cles[1] || A.fil !== null) { vider(toiles[1]); A.fil = null; document.dispatchEvent(new CustomEvent('a-fil')); } return; }
    const F = pan && pan.offsetWidth ? A.page(pan) : null, D3 = s3.dataset;
    // les personnes, d'après leur place sans l'animation d'apparition (elles peuvent être encore décalées de 12 px)
    const sce = A.page(gens.closest('.a3-scene')), P = { x: sce.cx - gens.offsetWidth / 2, w: gens.offsetWidth, h: gens.offsetHeight, y: sce.y + sce.h - gens.offsetHeight };
    const pas = (D3.passage || '76,28,90').split(',').map(Number);
    const ligne = parseFloat(D3.ligne || .489), sortie = parseFloat(D3.sortie || .014), entree = parseFloat(D3.entree || .985);
    const jour = (D3.jour || '').split(',').map(Number);                          // le jour entre les deux dossiers de chaise (fraction de la largeur)
    const yS2 = S2.y + S2.h, yd = T.y + T.h + lf - bord;
    const yb = P.y + P.h * ligne;                                                  // derrière les deux plateaux de bureau
    const S3 = A.page(s3), suite = s3.nextElementSibling, yN = suite ? A.page(suite).y : S3.y + S3.h, yFin = yN + 96;
    let dB, ptsB, xc, xl;
    if (ordi) {
      xc = F ? F.x + F.w * pas[0] / 100 : W0 - 60;
      const yE = F ? F.y + F.h * pas[1] / 100 : S2.y + S2.h + 120;
      const Rb = Math.min(150, (yb - yE) * .4), Rl = Math.max(18, Math.min(44, (yN - yb) * .45));
      xl = P.x + P.w * sortie - Rl - 14;                                           // ressort à gauche du portable de l'homme, puis plonge
      dB = `M ${f1(x2)} ${f1(yd)} L ${f1(x2)} ${f1(yS2 - 30)} C ${f1(x2)} ${f1(yS2 + 70)}, ${f1(xc)} ${f1(yE - 150)}, ${f1(xc)} ${f1(yE)}` +
        ` L ${f1(xc)} ${f1(yb - Rb)} C ${f1(xc)} ${f1(yb - Rb * .42)}, ${f1(xc - Rb * .42)} ${f1(yb)}, ${f1(xc - Rb)} ${f1(yb)}` +
        ` L ${f1(xl + Rl)} ${f1(yb)} C ${f1(xl + Rl * .42)} ${f1(yb)}, ${f1(xl)} ${f1(yb + Rl * .42)}, ${f1(xl)} ${f1(yb + Rl)} L ${f1(xl)} ${f1(yFin)}`;
      ptsB = [[x2, yd], [x2, yS2 + 70], [xc, yE - 150], [xc, yE], [xc, yb], [xl, yb], [xl, yFin]];
    } else {
      // tablette et téléphone : le texte de la section 2 est sous la grille, à gauche. Le câble descend de la puce dans l'intervalle
      // de la grille, tourne dans la bande blanche sous la dernière rangée de cases (au-dessus du texte), file vers la droite et
      // descend le long du bord droit (à la tablette : derrière le pan de feuillage de la section 3, comme à l'ordinateur ; au
      // téléphone, sans feuillage : à 10 px du bord), passe derrière les deux bureaux, ressort au coin de celui de l'homme et plonge
      // dans la section noire le long du bord gauche. Il ne passe jamais devant un texte ni sur une image (css/s2.css et s3.css
      // gardent la place : le texte et les personnes un peu plus étroits au téléphone).
      const champ = s2.querySelector('.a2-champ'), C2 = champ ? A.page(champ) : S2;
      const k = parseFloat(st.getPropertyValue('--k')), bas5 = G.y + 5 * p + k;  // le bas de la dernière rangée de cases visible (r5)
      const yBand = Math.round((bas5 + C2.y + C2.h) / 2), r1 = Math.max(6, yBand - bas5);
      const bordD = telph ? 10 : 16;
      xc = F ? F.x + F.w * pas[0] / 100 : W0 - bordD;
      const deskD = P.x + P.w * entree, sx = P.x + P.w * sortie;
      const Rb = Math.max(8, Math.min(60, xc - deskD - 8, (yb - yBand) * .3));
      let Rl = Math.max(18, Math.min(44, (yN - yb) * .45)); xl = sx - Rl - 14;
      const bordG = telph ? 10 : 16;
      if (xl < bordG) { Rl = Math.max(8, Math.min(Rl, sx - bordG - 4)); xl = Math.max(bordG, sx - Rl - 4); }
      const r2 = Math.min(40, (xc - x2) / 2);
      ptsB = [[x2, yd], [x2, yBand], [xc, yBand], [xc, yb], [xl, yb], [xl, yFin]];
      dB = A.coudesR(ptsB, [r1, r2, Rb, Rl]);
    }
    // derrière les personnes, l'ombre du câble est éteinte : elle se verrait dans les jours de l'image (le câble, lui, est caché)
    const xg = P.x + P.w * sortie + 24, xd = P.x + P.w * entree - 24;
    // dans le jour entre les deux dossiers de chaise, le câble n'est pas dessiné du tout : on n'y voit que le blanc du fond
    const j0 = jour.length === 2 ? P.x + P.w * jour[0] : 0, j1 = jour.length === 2 ? P.x + P.w * jour[1] : 0;
    const cleB = [W0, dpr, H.x, H.y, dB, wFin, xg, xd, j0, j1].join('|');
    if (cleB === cles[1]) return;                                                  // le même câble : rien à redessiner
    cles[1] = cleB;
    { const { sc, dec, bx, by } = placer(toiles[1], ptsB, 50, H);
      const si = q => { const x = q.x + bx, y = q.y + by; if (Math.abs(y - yb) > 3) return 1; return Math.max(0, Math.min(1, Math.max(xg - x, x - xd) / 20 + 1)) ; };
      const op = q => { const x = q.x + bx, y = q.y + by; return (j1 > j0 && Math.abs(y - yb) <= 3 && x > j0 && x < j1) ? 0 : 1; };
      C.tracer(sc, dec(dB), { largeur: wFin, debut: 'fiche', fin: 'fondu', fondu: 80, opacite: op, ombre: { y: 6, flou: 9, opacite: .13, si } }); }
    A.fil = { xc, yb, xl, yN };
    document.dispatchEvent(new CustomEvent('a-fil'));
  };
  A.traceurs.push(dessinerFil);
  if (C && C.ok) dessinerFil();
  // seules les images des sections 1 à 3 peuvent déplacer le fil (celles d'en dessous ne changent ni sa place ni sa forme)
  document.querySelectorAll('[data-a-haut] img, [data-a2] img, [data-a3] img').forEach(im => { if (!im.complete) im.addEventListener('load', A.retracer, { once: true }); });

  // ---- la boucle de 8 s (A5, à la fin) : elle remplace l'image fixe une fois prête, sauf avec les animations réduites
  const video = haut.querySelector('[data-a-video]');
  if (video && !A.calme) { video.preload = 'auto'; video.addEventListener('playing', () => video.classList.add('a-joue')); video.play().catch(() => {}); }

  // ---- le vol de la puce (VOL, éteint depuis le 30/11 : la puce reste sur l'arche ; la section 2 la montre vue de dessus)
  const depart = haut.querySelector('[data-a-puce]'), img = depart && depart.querySelector('img'), contact = depart && depart.querySelector('.a-haut-contact');
  const plaque = haut.querySelector('[data-a-plaque]');
  const tuile = document.querySelector('[data-a2-tuile]'), arrivee = document.querySelector('[data-a2-puce]');
  if (!img || !arrivee || A.calme || haut.dataset.vol !== '1') { A.vol = null; return; }
  const clone = img.cloneNode(); clone.alt = ''; clone.setAttribute('aria-hidden', 'true'); clone.removeAttribute('width'); clone.removeAttribute('height'); clone.decoding = 'sync';
  Object.assign(clone.style, { position: 'absolute', left: '0', top: '0', height: 'auto', maxWidth: 'none', zIndex: '40', pointerEvents: 'none', transformOrigin: '50% 50%', display: 'none' });
  document.body.appendChild(clone);
  const lisse = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
  let pose = null;
  function poser() {
    if (!A.ordi()) { clone.style.display = 'none'; img.style.opacity = ''; arrivee.style.opacity = ''; return; }
    const a = A.page(img), b = A.page(arrivee);
    const fin = Math.max(1, b.cy - innerHeight * .52), t = Math.max(0, Math.min(1, scrollY / fin)), k1 = lisse(0, .08, t);
    if (plaque) plaque.style.opacity = k1;
    if (contact) contact.style.opacity = 1 - k1;
    if (t <= 0 || t >= 1) { clone.style.display = 'none'; img.style.opacity = t >= 1 ? '0' : ''; arrivee.style.opacity = t >= 1 ? '' : '0';
      const p = t >= 1; if (pose !== p) { pose = p; document.dispatchEvent(new CustomEvent(p ? 'a-pose' : 'a-envole')); } return; }
    img.style.opacity = '0'; arrivee.style.opacity = '0';
    const s = 1 + (b.w / a.w - 1) * lisse(.05, 1, t), cx = a.cx + (b.cx - a.cx) * lisse(0, 1, t), cy = a.cy + (b.cy - a.cy) * lisse(0, 1, t);
    clone.style.width = a.w + 'px'; clone.style.display = '';
    clone.style.transform = `translate(${(cx - a.w / 2).toFixed(2)}px, ${(cy - a.h / 2).toFixed(2)}px) scale(${s.toFixed(4)})`;
  }
  let image = 0; const suivre = () => { cancelAnimationFrame(image); image = requestAnimationFrame(poser); };
  A.vol = { poser };
  const pret = () => { poser(); addEventListener('scroll', suivre, { passive: true }); addEventListener('resize', suivre); };
  if (document.readyState === 'complete') pret(); else addEventListener('load', pret);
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

/* Groupe A · 2 · « C'est quoi, le système ? » : la vague des cases depuis la puce, puis les logos.
   (Le gros câble qui arrive du haut de page dans le port du haut de la puce et repart de son port du bas est LE FIL : js/haut.js.)
   Les trois fils fins (FILS dans sections/s2.py) sont retirés : sans eux, cette section ne dessine rien et n'a pas de toile. */
(() => {
  const A = window.bemyiaA, C = window.BemyiaCable; const sec = document.querySelector('[data-a2]'); if (!A || !C || !sec) return;
  const grille = sec.querySelector('[data-a2-grille]'), toile = sec.querySelector('[data-a-toile="s2"]');
  const tel = () => innerWidth < 600;
  let branche = false;
  const prog = { fils: [0, 0, 0] };

  // ---- les fils fins (seulement avec FILS) : sortent de sous la puce, suivent l'intervalle, s'arrêtent net au bord de la tuile visée
  function dessiner() {
    if (!toile || sec.dataset.fils !== '1') return;
    const sc = C.preparer(toile), tuile = sec.querySelector('[data-a2-tuile]');
    const st = getComputedStyle(sec), k = parseFloat(st.getPropertyValue('--k')), g = parseFloat(st.getPropertyValue('--g'));
    const P = { x: tuile.offsetLeft, y: tuile.offsetTop, w: tuile.offsetWidth, h: tuile.offsetHeight };
    let i = 0;
    grille.querySelectorAll('[data-a2-fil]').forEach(t => {
      if (getComputedStyle(t).display === 'none') return;
      if (tel() && t.dataset.a2Fil !== 'haut') return;
      const T = { x: t.offsetLeft, y: t.offsetTop, cx: t.offsetLeft + k / 2 }, cote = t.dataset.a2Fil;
      let pts;
      if (cote === 'haut') { const ym = P.y - g / 2; pts = [[P.x + k / 2, P.y + 14], [P.x + k / 2, ym], [T.cx, ym], [T.cx, T.y + k - 1]]; }
      else { const ym = P.y + P.h + g / 2, sx = cote === 'bas-gauche' ? P.x + k / 2 : P.x + P.w - k / 2; pts = [[sx, P.y + P.h - 14], [sx, ym], [T.cx, ym], [T.cx, T.y + 1]]; }
      C.tracer(sc, A.coudes(pts, g / 2), { largeur: Math.max(5, g * .55), jusqua: prog.fils[i++] ?? 1, ombre: { y: 2, flou: 3, opacite: .14 } });
    });
  }
  if (toile) A.traceurs.push(dessiner);

  // ---- l'apparition : la vague des cases et le texte quand la section entre dans l'écran ; puis les logos
  function brancher() {
    if (branche) return; branche = true;
    sec.classList.add('a2-branche');
    const n = grille.querySelectorAll('.a2-logo').length;
    if (toile) prog.fils.forEach((_, i) => C.animer(700, 420 + i * 120, x => { prog.fils[i] = x; if (C.ok) dessiner(); }));
    setTimeout(() => sec.classList.remove('a2-pret', 'a2-vu', 'a2-branche'), 2600 + n * 20);
  }
  if (A.calme || !('IntersectionObserver' in window)) { branche = true; prog.fils = [1, 1, 1]; return; }
  sec.classList.add('a2-pret');
  const vol = () => A.ordi() && A.vol;
  const io = new IntersectionObserver(es => es.forEach(x => {
    if (!x.isIntersecting) return;
    sec.classList.add('a2-vu'); io.disconnect();
    if (!vol()) setTimeout(brancher, 650);
  }), { threshold: 0, rootMargin: '0px 0px 10% 0px' });   // dès l'entrée à l'écran (30/11 : jamais une section vide en défilant vite)
  io.observe(sec);
  document.addEventListener('a-pose', () => { sec.classList.add('a2-vu'); brancher(); });
})();

/* Groupe A · 3 · le cercle vertueux : les moitiés du titre arrivent de chaque côté, les personnes montent, le panneau monte derrière elles
   et ses cinq interrupteurs s'allument l'un après l'autre. Le câble (LE FIL, js/haut.js) est dessiné sous les personnes : il passe
   derrière leurs deux bureaux, sans aucune fiche posée dessus (note 154). Ce script ne dessine aucun câble. */
(() => {
  const A = window.bemyiaA; const sec = document.querySelector('[data-a3]'); if (!A || !sec) return;
  if (A.calme || !('IntersectionObserver' in window)) return;                   // tout en place, interrupteurs allumés
  sec.classList.add('a3-pret');
  const inters = [...sec.querySelectorAll('.a3-inter')];
  // trois départs, chacun quand SON bloc entre vraiment à l'écran (1/12, note 161, point 36) : le petit titre, le panneau (puis ses
  // interrupteurs), le grand titre et ses deux phrases. Avant, tout partait quand le haut de la section arrivait : à l'ordinateur, le grand
  // titre est une demi-hauteur d'écran plus bas, ses deux moitiés glissaient sous l'écran (mesuré : parties à 164 % de la hauteur de l'écran,
  // finies encore dessous). Le dessin final ne change pas.
  const blocs = [[sec.querySelector('.a3-tete'), 'a3-vu', 800], [sec.querySelector('.a3-panneau'), 'a3-vu-panneau', 1800], [sec.querySelector('.a3-mots'), 'a3-vu-mots', 800]]
    .filter(b => b[0]);
  let reste = blocs.length, fin = 0;
  const io = new IntersectionObserver(es => es.forEach(x => {
    if (!x.isIntersecting) return; io.unobserve(x.target);
    const b = blocs.find(b => b[0] === x.target); if (!b) return;
    sec.classList.add(b[1]);
    if (b[1] === 'a3-vu-panneau') inters.forEach((t, k) => setTimeout(() => t.classList.add('a3-on'), 1000 + k * 140));    // la production se branche
    fin = Math.max(fin, performance.now() + b[2]);
    if (--reste === 0) setTimeout(() => sec.classList.remove('a3-pret', 'a3-vu', 'a3-vu-panneau', 'a3-vu-mots'), Math.max(0, fin - performance.now()));
  }), { threshold: 0, rootMargin: '0px 0px -10% 0px' });   // le bloc est entré d'un dixième d'écran : on le voit partir
  blocs.forEach(b => io.observe(b[0]));
})();

/* Groupe B : le « i » des sources (sections 4, 5 et 6), et la section 4 (l'image monte, les unités arrivent, les nombres comptent). */
(() => {
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]fixe\b/.test(location.search);   // ?fixe : tout en place, pour les captures

  // ---- le « i » : la bulle s'ouvre au survol et au focus (CSS), au toucher ou au clic (ici) ; elle reste dans l'écran
  const tous = [...document.querySelectorAll('.gb-i')];
  const caler = b => {
    const bulle = b.querySelector('.gb-i-bulle'); if (!bulle) return;
    b.style.setProperty('--dx', '0px');
    const r = bulle.getBoundingClientRect(), m = 12, w = document.documentElement.clientWidth;
    const x0 = r.left, x1 = r.right; let dx = 0;
    if (x0 < m) dx = m - x0; else if (x1 > w - m) dx = w - m - x1;
    b.style.setProperty('--dx', Math.round(dx) + 'px');
  };
  const fermer = sauf => tous.forEach(b => { if (b !== sauf) b.setAttribute('aria-expanded', 'false'); });
  tous.forEach(b => {
    b.addEventListener('pointerenter', () => caler(b));
    b.addEventListener('focus', () => caler(b));
    b.addEventListener('click', ev => { ev.stopPropagation(); const o = b.getAttribute('aria-expanded') !== 'true'; fermer(b); b.setAttribute('aria-expanded', String(o)); if (o) caler(b); });
  });
  document.addEventListener('click', () => fermer());
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape') fermer(); });

  // ---- la section 4
  const sec = document.querySelector('[data-s4b]');
  if (!sec) return;

  // les versions à comparer : ?unites=0 (sans), 1 (avec un pan de feuillage à gauche, pour habiller ; aucun câble)
  const q = new URLSearchParams(location.search).get('unites');
  if (q !== null && /^[01]$/.test(q)) sec.dataset.unites = q;

  if (calme || !('IntersectionObserver' in window)) return;   // tout reste affiché, rien ne bouge
  sec.classList.add('s4b-pret');
  // les nombres comptent de 0 à leur valeur en 700 ms, au moment où leur unité apparaît ; ils finissent toujours sur la valeur exacte
  const nombres = [...sec.querySelectorAll('[data-compte]')];
  const compter = el => {
    const fin = parseInt(el.dataset.compte, 10); if (!fin) return;
    const duree = 700; let t0 = null;
    const pas = t => {
      if (t0 === null) t0 = t;
      const p = Math.max(0, Math.min(1, (t - t0) / duree)), k = 1 - Math.pow(1 - p, 3);
      el.textContent = p >= 1 ? el.dataset.compte : String(Math.round(fin * k));
      if (p < 1) requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  };
  const voir = () => {
    nombres.forEach(el => { el.textContent = '0'; });                              // à l'arrivée de la section, les nombres partent de 0
    sec.classList.add('s4b-vu');
    nombres.forEach((el, k) => setTimeout(() => compter(el), 450 + k * 120));     // même retard que l'apparition de leur unité
    setTimeout(() => { sec.classList.remove('s4b-pret', 's4b-vu'); nombres.forEach(el => { el.textContent = el.dataset.compte; }); }, 1800);
  };
  const io = new IntersectionObserver(es => es.forEach(x => {
    if (x.isIntersecting && (x.intersectionRatio >= 0.3 || x.intersectionRect.height >= innerHeight * 0.45)) { voir(); io.disconnect(); }
  }), { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5] });
  io.observe(sec);
})();

/* Section 4, version B (.s4v2-) : « Trois prises ». Les câbles en vraie tresse (js/cable-tresse.js) partent des ports de la puce et se
   branchent l'un après l'autre dans les prises des unités ; la prise s'allume, le chiffre roule de l'avant vers l'après.

   Trois façons de jouer, choisies à l'ouverture et à chaque changement de taille :
   - « piste » (820 px de large et 700 px de haut au moins, sans animations réduites) : la section se fixe (position: sticky) dans une piste
     haute ; on lit seulement la position de la piste au défilement (un écouteur passif, actif seulement près de la section, une seule
     lecture par image) ; trois seuils donnent l'étape (0 à 3). Aucune molette détournée : on défile librement, dans les deux sens.
   - « entree » (plus étroit) : aucune piste ; chaque unité s'allume quand elle entre à l'écran.
   - « fige » (?fixe, ?etape=0..3, animations réduites) : un état posé d'emblée (?fixe et animations réduites : l'état final).
   La toile n'est redessinée que pendant une transition, ou quand la taille change. */
(() => {
  const sec = document.querySelector('[data-s4v2]');
  if (!sec) return;
  const C = window.BemyiaCable;
  const q = new URLSearchParams(location.search);
  const lu = q.get('lueur'); if (lu === '0' || lu === '1') sec.dataset.lueur = lu;
  const eq = q.get('etape');
  const forcee = eq !== null && /^[0-3]$/.test(eq) ? +eq : (q.has('fixe') ? 3 : null);
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const piste = sec.querySelector('.s4v2-piste'), scene = sec.querySelector('.s4v2-scene'), toile = sec.querySelector('.s4v2-toile'), puce = sec.querySelector('.s4v2-puce');
  const U = [...sec.querySelectorAll('[data-unite]')].map(el => ({ el, port: el.querySelector('.s4v2-port'), t: 1, cible: 1, actif: true }));
  if (!piste || !scene || !toile || !puce || U.length !== 3) return;

  const SEUIL = .62, DUREE = 1000, BOUT = 30;          // t de 0 à 1 : la fiche voyage jusqu'à .6, la prise s'allume à .62 ; un bout de câble de 30 px au repos
  const SEUILS = [.1, .4, .7];                           // les trois seuils de la piste (part de la course défilée)
  let mode = null, geo = null, anim = 0, tPrec = 0, ecoute = false, io = null, ios = [];
  let dehors = false, aDessiner = false;                 // (mode « entree ») la section hors de l'écran : rien ne s'anime ni ne se dessine
  sec.classList.add('s4v2-js');

  // ---- l'état des unités
  const poser = (u, t) => { u.t = u.cible = t; const a = t >= SEUIL; if (a !== u.actif) { u.actif = a; u.el.classList.toggle('est-actif', a); } };
  function viser(etape, d_emblee) {
    U.forEach((u, k) => { const c = k < etape ? 1 : 0; if (d_emblee) poser(u, c); else u.cible = c; });
    if (d_emblee) dessiner(); else lancer();
  }
  function boucle(now) {
    const dt = Math.min(48, now - tPrec); tPrec = now; let encore = false;
    U.forEach(u => {
      if (u.t !== u.cible) { const s = dt / DUREE; u.t = u.cible > u.t ? Math.min(u.cible, u.t + s) : Math.max(u.cible, u.t - s); encore = true; }
      const a = u.t >= SEUIL; if (a !== u.actif) { u.actif = a; u.el.classList.toggle('est-actif', a); }
    });
    dessiner();
    anim = encore ? requestAnimationFrame(boucle) : 0;
  }
  function lancer() {
    if (dehors) { U.forEach(u => { if (u.t !== u.cible) poser(u, u.cible); }); aDessiner = true; if (!prepa) prepa = libre(preparerHors); return; }   // hors de l'écran : l'état final, préparé au calme, recopié au retour
    if (!anim && U.some(u => u.t !== u.cible)) { tPrec = performance.now(); anim = requestAnimationFrame(boucle); }
  }

  // ---- la géométrie (mesurée seulement à l'ouverture et quand la taille change) : les ports de la puce, les prises, les chemins
  let svg = null;
  function echantillons(d) {
    if (!svg) { svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('aria-hidden', 'true'); svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none'; document.body.appendChild(svg); }
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); svg.appendChild(p);
    const L = p.getTotalLength(), n = Math.max(2, Math.ceil(L / 2)), pts = [];
    for (let i = 0; i <= n; i++) { const s = L * i / n, a = p.getPointAtLength(s); pts.push([a.x, a.y, s]); }
    p.remove(); return { pts, L };
  }
  const f = v => v.toFixed(2);
  function mesurer() {
    const T = toile.getBoundingClientRect(), P = puce.getBoundingClientRect();
    if (!T.width || !P.width) { geo = null; return; }
    const w = Math.max(5, P.width * .085), F = C ? (193 - C.FICHE.attache) * w / C.FICHE.cable : 2.88 * w;   // la fiche : son corps finit à x = 193 dans /img/a-fiche.webp?v=72d95410
    const x0 = P.left - T.left, x1 = P.right - T.left, y0 = P.top - T.top, y1 = P.bottom - T.top;
    const cx = x0 + P.width * .497, cy = y0 + P.height * .49;
    const ports = U.map(u => { const r = u.port.getBoundingClientRect(); return { x: r.left + r.width / 2 - T.left, y: r.top - T.top + 1 }; });
    const etroit = innerWidth < 820, chemins = [];
    const gauche = (e) => `M ${f(x0 + 1 - F)} ${f(cy)} C ${f(e.x + (x0 + 1 - F - e.x) * .42)} ${f(cy)}, ${f(e.x)} ${f(cy + (e.y - F - cy) * .42)}, ${f(e.x)} ${f(e.y - F)}`;
    const droite = (e) => `M ${f(x1 - 1 + F)} ${f(cy)} C ${f(e.x - (e.x - x1 + 1 - F) * .42)} ${f(cy)}, ${f(e.x)} ${f(cy + (e.y - F - cy) * .42)}, ${f(e.x)} ${f(e.y - F)}`;
    const dessous = (e) => Math.abs(e.x - cx) < 1 ? `M ${f(cx)} ${f(y1 - 1 + F)} L ${f(cx)} ${f(e.y - F)}`
      : `M ${f(cx)} ${f(y1 - 1 + F)} C ${f(cx)} ${f((y1 + e.y) / 2)}, ${f(e.x)} ${f((y1 + e.y) / 2)}, ${f(e.x)} ${f(e.y - F)}`;
    // au téléphone : le câble longe le bord de l'écran, passe au-dessus de la prise, puis y descend
    const longe = (e, cote) => {
      const ecart = Math.max(w / 2 + 5, 11), bord = cote < 0 ? ecart : T.width - ecart;   // la toile va d'un bord de la section à l'autre
      const xs = cote < 0 ? x0 + 1 - F : x1 - 1 + F, r = 26, Y = e.y - F - 30, k = cote;
      return `M ${f(xs)} ${f(cy)} L ${f(bord - k * r)} ${f(cy)} Q ${f(bord)} ${f(cy)} ${f(bord)} ${f(cy + r)} L ${f(bord)} ${f(Y - r)} Q ${f(bord)} ${f(Y)} ${f(bord - k * r)} ${f(Y)}`
        + ` L ${f(e.x + k * r)} ${f(Y)} Q ${f(e.x)} ${f(Y)} ${f(e.x)} ${f(Y + Math.min(r, 30))} L ${f(e.x)} ${f(e.y - F)}`;
    };
    if (etroit) { chemins.push(dessous(ports[0]), longe(ports[1], -1), longe(ports[2], 1)); }
    else { chemins.push(gauche(ports[0]), dessous(ports[1]), droite(ports[2])); }
    geo = { w, chemins: chemins.map(echantillons) };
    // la boîte de chaque câble entier (avec sa fiche, son ombre), alignée sur les pixels de l'écran : sa petite toile au repos
    const dpr = Math.min(2, window.devicePixelRatio || 1), M = (C ? C.longueurFiche(w) : 3 * w) + w + 30;
    geo.boites = geo.chemins.map(c => {
      const xs = c.pts.map(p => p[0]), ys = c.pts.map(p => p[1]);
      const x0 = Math.floor((Math.min(...xs) - M) * dpr) / dpr, y0 = Math.floor((Math.min(...ys) - M) * dpr) / dpr;
      return { x: x0, y: y0, w: Math.max(...xs) + M - x0, h: Math.max(...ys) + M - y0 };
    });
  }

  // la part du chemin dessinée : un bout de 30 px au repos, puis la fiche voyage jusqu'à la prise
  const doux = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  function morceau(c, t, ox = 0, oy = 0) {
    const bout = Math.min(BOUT, c.L * .16);   // au repos : un bout court, loin de la prise (note 157 : le câble du milieu, court, paraissait déjà branché)
    const k = Math.min(c.L, bout + (c.L - bout) * doux(Math.min(1, t / .6))), pts = c.pts;
    let d = `M ${f(pts[0][0] - ox)} ${f(pts[0][1] - oy)}`, i = 1;
    for (; i < pts.length && pts[i][2] <= k; i++) d += ` L ${f(pts[i][0] - ox)} ${f(pts[i][1] - oy)}`;
    if (i < pts.length) { const a = pts[i - 1], b = pts[i], u = (k - a[2]) / (b[2] - a[2] || 1); d += ` L ${f(a[0] + (b[0] - a[0]) * u - ox)} ${f(a[1] + (b[1] - a[1]) * u - oy)}`; }
    return d;
  }
  // (30/11, l'optimisation) un câble au repos est dessiné une fois sur sa petite toile (juste autour de lui), puis seulement recopié ;
  // pendant un branchement, seul le câble qui bouge est redessiné, avec son ombre floue (avant : les trois, à chaque image, sur une toile
  // de 2 272 × 908 en Retina). Le rendu est le même : la même tresse, la même ombre, les mêmes fiches, dans le même ordre.
  const couches = [];
  const opts = () => ({ largeur: geo.w, debut: 'fiche', fin: 'fiche', ombre: { y: 5, flou: 8, opacite: .5 } });
  function couche(k, dpr) {                              // la petite toile au repos du câble k, refaite seulement si son état a changé
    const u = U[k]; let c = couches[k];
    if (!c || c.t !== u.t || c.geo !== geo || c.dpr !== dpr) {
      const b = geo.boites[k], cv = (c && c.cv) || document.createElement('canvas');
      cv.width = Math.max(1, Math.ceil(b.w * dpr)); cv.height = Math.max(1, Math.ceil(b.h * dpr));
      const ctx = cv.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      C.tracer({ canvas: cv, ctx, dpr, w: b.w, h: b.h }, morceau(geo.chemins[k], u.t, b.x, b.y), opts());
      c = couches[k] = { t: u.t, geo, dpr, cv, b };
    }
    return c;
  }
  function dessiner() {
    if (!C || !geo || !C.tracer) return;
    const sc = C.preparer(toile);
    U.forEach((u, k) => {
      if (u.t !== u.cible) { C.tracer(sc, morceau(geo.chemins[k], u.t), opts()); return; }
      const c = couche(k, sc.dpr);
      sc.ctx.setTransform(1, 0, 0, 1, 0, 0); sc.ctx.globalAlpha = 1;
      sc.ctx.drawImage(c.cv, Math.round(c.b.x * sc.dpr), Math.round(c.b.y * sc.dpr));
    });
  }
  // (mode « entree », hors de l'écran) les petites toiles des câbles posés d'un coup sont refaites une par une quand le navigateur est
  // libre (une à la fois : jamais une longue image) ; au retour de la section, il ne reste qu'à les recopier
  const libre = window.requestIdleCallback ? (f => requestIdleCallback(f, { timeout: 600 })) : (f => setTimeout(f, 60));
  let prepa = 0;
  function preparerHors() {
    prepa = 0; if (!dehors || !C || !geo || !C.tracer) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const k = U.findIndex((u, i) => { const c = couches[i]; return !c || c.t !== u.t || c.geo !== geo || c.dpr !== dpr; });
    if (k < 0) return;
    couche(k, dpr); prepa = libre(preparerHors);
  }

  // ---- les colonnes du compteur : la largeur de l'avant et de l'après (pour que le chiffre reste centré pendant qu'il roule)
  function largeurs() {
    sec.querySelectorAll('.s4v2-col').forEach(col => {
      const g = col.querySelectorAll('.s4v2-bande > span'); if (!g.length) return;
      col.style.setProperty('--w0', g[0].getBoundingClientRect().width.toFixed(2) + 'px');
      col.style.setProperty('--w1', g[g.length - 1].getBoundingClientRect().width.toFixed(2) + 'px');
    });
  }

  // ---- la piste : l'étape d'après la part défilée
  function etapePiste() {
    const r = piste.getBoundingClientRect(), course = r.height - innerHeight;
    const p = course > 0 ? Math.max(0, Math.min(1, -r.top / course)) : (r.top < 0 ? 1 : 0);
    return SEUILS.filter(s => p >= s).length;
  }
  let image = 0;
  const auDefilement = () => { if (!image) image = requestAnimationFrame(() => { image = 0; viser(etapePiste(), false); }); };
  function ecouter(oui) {
    if (oui === ecoute) return; ecoute = oui;
    if (oui) addEventListener('scroll', auDefilement, { passive: true }); else removeEventListener('scroll', auDefilement);
  }

  // ---- le choix du mode, et sa mise en place
  function nettoyer() {
    ecouter(false); if (io) { io.disconnect(); io = null; } ios.forEach(o => o.disconnect()); ios = [];
    if (dehors || aDessiner) { dehors = aDessiner = false; }
    sec.classList.remove('s4v2-epingle');
  }
  function regler() {
    const m = forcee !== null ? 'fige' : reduit ? 'fige' : (innerWidth >= 820 && innerHeight >= 700) ? 'piste' : 'entree';
    const change = m !== mode; mode = m;
    if (change) {
      nettoyer();
      if (m === 'fige') viser(forcee !== null ? forcee : 3, true);
      else if (m === 'piste') {
        sec.classList.add('s4v2-epingle');
        // à l'ouverture, l'étape exacte d'emblée (on peut arriver au milieu de la page) ; ensuite, des transitions
        io = new IntersectionObserver(es => es.forEach(e => {
          ecouter(e.isIntersecting);
          viser(etapePiste(), !e.isIntersecting || e.boundingClientRect.top < 0);   // hors de l'écran, ou revenu par le bas : l'état juste, d'emblée
        }), { rootMargin: '200px 0px' });
        io.observe(sec);
      } else {
        // chaque unité s'allume quand sa prise passe aux trois quarts de l'écran ; une unité déjà dépassée est allumée d'emblée
        // les unités se branchent l'une après l'autre (note de Tom : « chacun se branche les uns après les autres ») : quand plusieurs prises
        // entrent ensemble à l'écran (un écran bas, 1 366 × 650), chaque branchement attend 400 ms après le précédent (30/11)
        let prochain = 0, file = [];
        const brancher = u => {                                              // les prises vues ensemble partent dans l'ordre de gauche à droite
          if (!file.length) setTimeout(() => {
            file.sort((a, b) => U.indexOf(a) - U.indexOf(b)).forEach(x => {
              const t = performance.now(), d = Math.max(0, prochain - t); prochain = Math.max(t, prochain) + 400;
              setTimeout(() => { x.cible = 1; lancer(); }, d);
            });
            file = [];
          }, 0);
          file.push(u);
        };
        U.forEach((u, k) => {
          const o = new IntersectionObserver(es => es.forEach(e => {
            if (e.isIntersecting) { brancher(u); o.disconnect(); }
            else if (e.boundingClientRect.top < 0) { poser(u, 1); if (dehors) lancer(); else dessiner(); o.disconnect(); }
          }), { rootMargin: '0px 0px -25% 0px' });
          o.observe(u.port); ios.push(o);
        });
        // (1/12, note 161, point 36) la section quitte l'écran pendant un branchement (on défile vite) : le branchement se finit d'un coup,
        // sans être dessiné ; la toile est redessinée juste avant que la section revienne. Mesuré au téléphone (390 px, processeur ralenti
        // quatre fois) : le câble continuait de bouger, hors de l'écran, pendant l'arrivée de « Pourquoi nous » (des images de 50 à 117 ms).
        const dedans = new IntersectionObserver(es => es.forEach(e => {
          dehors = !e.isIntersecting;
          if (dehors) { if (anim) { cancelAnimationFrame(anim); anim = 0; } lancer(); }
          else if (aDessiner) { aDessiner = false; dessiner(); }
        }), { rootMargin: '100px 0px' });
        dedans.observe(sec); ios.push(dedans);
      }
    }
    mesurer(); largeurs(); dessiner();
  }

  // ---- l'ouverture : l'état de départ posé sans transition (aucun chiffre ne roule à l'envers au chargement)
  sec.classList.add('s4v2-sans-anim');
  if (forcee === null && !reduit) U.forEach(u => poser(u, 0));
  const ouvrir = () => { regler(); requestAnimationFrame(() => requestAnimationFrame(() => sec.classList.remove('s4v2-sans-anim'))); };
  const pret = Promise.all([C && C.pret ? C.pret.catch(() => 0) : 0, document.fonts ? document.fonts.ready : 0]);
  pret.then(ouvrir);
  let tr = 0;
  const refaire = () => { clearTimeout(tr); tr = setTimeout(() => { if (mode) regler(); }, 120); };
  addEventListener('resize', refaire);
  if ('ResizeObserver' in window) new ResizeObserver(refaire).observe(scene);
})();

/* Section 5 (groupe B) : quand le chiffre arrive à l'écran, le 17 s'allume colonne par colonne et les lauriers glissent ; quand les cartes arrivent, elles se remplissent. */
(() => {
  const sec = document.querySelector('[data-s5b]');
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]fixe\b/.test(location.search);   // ?fixe : tout en place, pour les captures
  if (!sec || calme || !('IntersectionObserver' in window)) return;   // tout reste affiché, rien ne bouge
  // deux départs (1/12, note 161, point 36), chacun quand son bloc est vraiment à l'écran : le chiffre (le 17, les lauriers, le titre, la
  // ligne), puis les trois cartes. Avant, tout partait quand 10 % de la section paraissait : le 17 s'allumait juste sous le bas de l'écran,
  // et les cartes (une demi-hauteur d'écran plus bas) se remplissaient sous l'écran dès qu'on défilait lentement. Le dessin final ne change pas.
  const chiffre = sec.querySelector('.s5b-chiffre'), cartes = sec.querySelector('.s5b-cartes');
  if (!chiffre || !cartes) return;
  sec.classList.add('s5b-pret');
  let tChiffre = 0, tCartes = 0, fin = 0;
  const finir = () => { if (tChiffre && tCartes) { clearTimeout(fin); fin = setTimeout(() => sec.classList.remove('s5b-pret', 's5b-vu', 's5b-vu-cartes'),   // fini : les cartes retrouvent un survol sans délai
    Math.max(tChiffre + 1300, tCartes + 1800) - performance.now()); } };
  const io = new IntersectionObserver(es => es.forEach(x => {
    if (!x.isIntersecting) return; io.unobserve(x.target);
    if (x.target === chiffre) { tChiffre = performance.now(); sec.classList.add('s5b-vu'); }
    else {
      // les cartes gardent leur place dans la suite : jamais avant 0,72 s après le chiffre (son titre paraît d'abord)
      const attente = tChiffre ? Math.max(0, tChiffre + 720 - performance.now()) : 0;
      tCartes = performance.now() + attente;
      setTimeout(() => sec.classList.add('s5b-vu-cartes'), attente);
    }
    finir();
  }), { threshold: 0, rootMargin: '0px 0px -10% 0px' });   // le bloc est entré d'un dixième d'écran : on le voit partir
  io.observe(chiffre); io.observe(cartes);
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

/* --- 7 · La méthode, en place depuis la note 154 (.s7v4-) : le câble qui ondule et passe derrière le milieu de l'image de chaque carte, dessiné par le moteur
       commun (js/cable-tresse.js). Tangentes horizontales à chaque carte : il ondule de l'une à l'autre (la 2 et la 4 sont plus bas).
       À l'arrivée à l'écran, il se trace de gauche à droite ; ?fixe et animations réduites : dessiné d'emblée. La toile n'est redessinée que
       pendant ce tracé, ou quand la taille change ; les positions sont lues sans les transformations (offsetLeft/offsetTop).
       (1/12, note 161, point 12 : « il y avait un petit lag quand je suis arrivé à cette section-là ») Mesuré : le tracé redessinait toute
       la toile (de la largeur de l'écran) à chaque image pendant 1,5 s, ombre floue comprise : 5 à 7 images de plus de 34 ms à l'arrivée
       (processeur ralenti 4 fois), aucune sans ce tracé. Désormais le câble entier est dessiné UNE fois (au repos, ou à l'arrivée au plus
       tard) et le tracé ne fait que découvrir la toile : une découpe (clip-path) perpendiculaire au câble, au point atteint ; le même dessin. */
(() => {
  const sec = document.querySelector('[data-s7v4]');
  if (!sec) return;
  const C = window.BemyiaCable;
  const rang = sec.querySelector('.s7v4-rang'), toile = sec.querySelector('.s7v4-toile');
  const items = [...sec.querySelectorAll('.s7v4-item')];
  if (!C || !rang || !toile || items.length !== 4) return;
  const LARG = 13;
  let geo = null, k = C.calme ? 1 : 0, vu = C.calme, prete = false, plein = false, vertical = false;

  function mesurer() {
    const defile = getComputedStyle(rang).overflowX !== 'visible';
    const W = defile ? rang.scrollWidth : rang.clientWidth, H = rang.clientHeight;
    toile.style.width = W + 'px'; toile.style.height = H + 'px';
    const P = items.map(li => {
      const a = li.querySelector('.s7v4-carte'), im = li.querySelector('.s7v4-image');
      return { x: li.offsetLeft + a.offsetLeft + a.offsetWidth / 2, y: li.offsetTop + a.offsetTop + im.offsetTop + im.offsetHeight / 2 };
    });
    // au téléphone (1/12), les étapes sont l'une sous l'autre : le câble descend, tangentes verticales, de l'image de l'une à la suivante
    vertical = P[1].y - P[0].y > Math.abs(P[1].x - P[0].x);
    const S = vertical ? { x: P[0].x, y: -24 } : { x: -24, y: P[0].y }, E = vertical ? { x: P[3].x, y: H + 24 } : { x: W + 24, y: P[3].y };
    const pts = [S, ...P, E], f = v => v.toFixed(1);
    let d = `M ${f(S.x)} ${f(S.y)}`;
    for (let i = 1; i < pts.length; i++) {
      const A = pts[i - 1], B = pts[i];
      if (vertical) { const dy = (B.y - A.y) * .5; d += ` C ${f(A.x)} ${f(A.y + dy)}, ${f(B.x)} ${f(B.y - dy)}, ${f(B.x)} ${f(B.y)}`; }
      else { const dx = (B.x - A.x) * .5; d += ` C ${f(A.x + dx)} ${f(A.y)}, ${f(B.x - dx)} ${f(B.y)}, ${f(B.x)} ${f(B.y)}`; }
    }
    geo = { d, H };
    plein = false;
  }
  // le câble entier, une fois par géométrie (la découpe fait le reste)
  function peindre() {
    if (plein || !geo || !C.ok) return;
    C.tracer(C.preparer(toile), geo.d, { largeur: LARG, debut: 'net', fin: 'net', jusqua: 1, ombre: { y: 7, flou: 10, opacite: .15 } });
    plein = true;
  }
  // la part tracée : tout ce qui est en deçà de la droite perpendiculaire au câble au point atteint (le câble va toujours vers la droite)
  function decouper() {
    if (k >= 1) { toile.style.clipPath = ''; return; }
    if (k <= 0 || !geo) { toile.style.clipPath = vertical ? 'inset(0 0 100% 0)' : 'inset(0 100% 0 0)'; return; }
    if (vertical) { toile.style.clipPath = `inset(0 0 ${((1 - k) * 100).toFixed(1)}% 0)`; return; }   // il se découvre de haut en bas
    const { pts } = C.echantillonner(geo.d, 1), n = pts.length - 1, p = pts[Math.max(0, Math.min(n, Math.round(k * n)))];
    const t = Math.tan(Math.max(-1.4, Math.min(1.4, p.a))), x = y => (p.x - (y - p.y) * t).toFixed(1);
    toile.style.clipPath = `polygon(-9999px 0, ${x(0)}px 0, ${x(geo.H)}px ${geo.H}px, -9999px ${geo.H}px)`;
  }
  function dessiner() {
    if (!geo || !C.ok) return;
    decouper();
    if (k > 0) peindre();
  }
  function jouer() {
    if (!prete || !vu) return;
    if (C.calme) { k = 1; dessiner(); return; }
    C.animer(1500, 100, v => { k = v; dessiner(); });
  }
  let attente = 0;
  const refaire = () => { if (!attente) attente = requestAnimationFrame(() => { attente = 0; mesurer(); dessiner(); }); };
  C.pret.then(() => {
    prete = true; mesurer(); dessiner(); jouer();
    // au repos, le câble entier est peint d'avance (caché par la découpe) : rien de lourd au moment où la section arrive
    const repos = window.requestIdleCallback || (f => setTimeout(f, 1200));
    repos(() => peindre(), { timeout: 3000 });
  });
  addEventListener('resize', refaire, { passive: true });
  addEventListener('load', refaire, { once: true });
  if (!C.calme && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.disconnect(); vu = true; jouer(); } }), { rootMargin: '0px 0px -15% 0px' });
    io.observe(rang);
  } else { vu = true; k = 1; }
})();

/* --- 8. Les questions (groupe C) : une seule question ouverte à la fois, les flèches passent d'une question à l'autre ;
       le champ « Votre question » ouvre le chatbot (événement « bemyia:chat », écouté par js/assistant.js) et lui passe le texte tapé. */
(() => {
  document.querySelectorAll('[data-s8]').forEach(liste => {
    const bts = [...liste.querySelectorAll('.s8-bt')];
    const ouvrir = (b, ouvre) => {
      bts.forEach(x => { const o = ouvre && x === b; x.closest('.s8-q').classList.toggle('s8-ouverte', o); x.setAttribute('aria-expanded', o ? 'true' : 'false'); });
    };
    bts.forEach((b, i) => {
      b.addEventListener('click', () => ouvrir(b, b.getAttribute('aria-expanded') !== 'true'));
      b.addEventListener('keydown', ev => {
        const k = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: bts.length - 1 }[ev.key];
        if (k === undefined) return;
        ev.preventDefault(); bts[(k + bts.length) % bts.length].focus();
      });
    });
    // l'entrée : les lignes l'une après l'autre (rien de caché sans script, rien qui bouge si les animations sont réduites)
    const sec = liste.closest('section');
    if (sec && !matchMedia('(prefers-reduced-motion: reduce)').matches && !/[?&]fixe\b/.test(location.search) && !sec.classList.contains('vu')) {
      liste.querySelectorAll('.s8-q').forEach((q, n) => q.style.setProperty('--n', n));
      sec.classList.add('s8-pret');
    }
  });

  // le champ : au clic, ou dès qu'on tape, le chatbot s'ouvre et le texte déjà tapé y passe
  document.querySelectorAll('[data-chat-champ]').forEach(f => {
    const champ = f.querySelector('input');
    const passer = envoyer => {
      const texte = champ.value; champ.value = '';
      document.dispatchEvent(new CustomEvent('bemyia:chat', { detail: { texte, envoyer } }));
    };
    f.addEventListener('submit', ev => { ev.preventDefault(); passer(!!champ.value.trim()); });
    champ.addEventListener('input', () => passer(false));
    champ.addEventListener('pointerdown', ev => { ev.preventDefault(); passer(false); });
  });
})();
