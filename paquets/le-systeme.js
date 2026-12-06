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

/* Copié de conversations/00-bemyia/missions/agents-ia/14-agents-en-code/formes.js le 6/12/2026 (note 236) : la source est là-bas. */
/* INTERNE. Mission « La direction des agents IA », 14-agents-en-code. Écrit par outils/formes.py (ne pas retoucher à la main).
   Les cinq silhouettes relevées sur la référence choisie par Tom (Grille de blobs noirs minimalistes.png) : le côté droit,
   net sur l'image, reflété à gauche (le gauche y est entamé par la lumière), puis lissé.
   Unité : le pixel de la référence ; origine : le milieu du corps, au sol ; y négatif vers le haut.
   l, h : largeur et hauteur du corps ; yeux : le centre de l'œil gauche et du droit. */
window.BEMYIA_FORMES = {
 "boule": {
  "l": 322.1,
  "h": 340.0,
  "d": "M-0 -340C5.4 -340 10.9 -339.8 16.2 -339.2C21.6 -338.7 27 -338 32.3 -336.9C37.6 -335.8 42.9 -334.4 48.1 -332.8C53.2 -331.2 58.3 -329.3 63.3 -327.1C68.2 -324.9 73.1 -322.5 77.8 -319.8C82.5 -317.1 87 -314.1 91.4 -310.9C95.8 -307.7 100.1 -304.3 104.1 -300.7C108.2 -297.1 112.1 -293.4 115.8 -289.4C119.5 -285.4 123 -281.3 126.2 -276.9C129.5 -272.6 132.6 -268.1 135.4 -263.5C138.2 -258.9 140.9 -254.1 143.2 -249.3C145.6 -244.4 147.8 -239.4 149.7 -234.4C151.7 -229.3 153.4 -224.1 154.8 -218.9C156.2 -213.7 157.4 -208.4 158.3 -203C159.3 -197.7 160 -192.3 160.5 -186.9C160.9 -181.5 161.1 -176.1 161 -170.7C161 -165.2 160.7 -159.8 160.2 -154.4C159.6 -149 158.9 -143.6 157.9 -138.3C156.9 -133 155.7 -127.7 154.2 -122.5C152.7 -117.3 150.9 -112.1 149 -107.1C147 -102 144.9 -97 142.5 -92.2C140.1 -87.3 137.5 -82.6 134.6 -77.9C131.8 -73.3 128.8 -68.8 125.6 -64.4C122.4 -60.1 118.9 -55.9 115.3 -51.9C111.6 -47.8 107.8 -44 103.8 -40.3C99.7 -36.7 95.5 -33.4 91.1 -30.2C86.7 -27.1 82.1 -24.1 77.4 -21.4C72.7 -18.7 67.8 -16.2 62.9 -14C58 -11.8 52.9 -9.9 47.8 -8.1C42.6 -6.4 37.4 -4.8 32.2 -3.5C26.9 -2.2 21.6 -0.8 16.3 -0.2C10.9 0 5.4 0 -0 0C-5.4 -0 -10.9 0 -16.3 -0.2C-21.6 -0.8 -26.9 -2.2 -32.2 -3.5C-37.4 -4.8 -42.6 -6.4 -47.8 -8.1C-52.9 -9.9 -58 -11.8 -62.9 -14C-67.8 -16.2 -72.7 -18.7 -77.4 -21.4C-82.1 -24.1 -86.7 -27.1 -91.1 -30.2C-95.5 -33.4 -99.7 -36.7 -103.8 -40.3C-107.8 -44 -111.6 -47.8 -115.3 -51.9C-118.9 -55.9 -122.4 -60.1 -125.6 -64.4C-128.8 -68.8 -131.8 -73.3 -134.6 -77.9C-137.5 -82.6 -140.1 -87.3 -142.5 -92.2C-144.9 -97 -147 -102 -149 -107.1C-150.9 -112.1 -152.7 -117.3 -154.2 -122.5C-155.7 -127.7 -156.9 -133 -157.9 -138.3C-158.9 -143.6 -159.6 -149 -160.2 -154.4C-160.7 -159.8 -161 -165.2 -161 -170.7C-161.1 -176.1 -160.9 -181.5 -160.5 -186.9C-160 -192.3 -159.3 -197.7 -158.3 -203C-157.4 -208.4 -156.2 -213.7 -154.8 -218.9C-153.4 -224.1 -151.7 -229.3 -149.7 -234.4C-147.8 -239.4 -145.6 -244.4 -143.2 -249.3C-140.9 -254.1 -138.2 -258.9 -135.4 -263.5C-132.6 -268.1 -129.5 -272.6 -126.2 -276.9C-123 -281.3 -119.5 -285.4 -115.8 -289.4C-112.1 -293.4 -108.2 -297.1 -104.1 -300.7C-100.1 -304.3 -95.8 -307.7 -91.4 -310.9C-87 -314.1 -82.5 -317.1 -77.8 -319.8C-73.1 -322.5 -68.2 -324.9 -63.3 -327.1C-58.3 -329.3 -53.2 -331.2 -48.1 -332.8C-42.9 -334.4 -37.6 -335.8 -32.3 -336.9C-27 -338 -21.6 -338.7 -16.2 -339.2C-10.9 -339.8 -5.4 -340 -0 -340Z",
  "yeux": [
   [
    -6.3,
    -214.3
   ],
   [
    49.0,
    -215.4
   ]
  ]
 },
 "galet": {
  "l": 347.6,
  "h": 275.8,
  "d": "M0 -275.8C5.2 -275.8 10.3 -275.8 15.5 -275.5C20.6 -275.3 25.8 -274.8 30.9 -274.2C36 -273.5 41.1 -272.7 46.2 -271.6C51.2 -270.6 56.2 -269.4 61.2 -268C66.2 -266.6 71.1 -265 75.9 -263.1C80.7 -261.3 85.5 -259.3 90.1 -257.1C94.8 -254.8 99.3 -252.4 103.8 -249.8C108.2 -247.1 112.5 -244.3 116.7 -241.3C120.9 -238.3 125 -235.1 128.8 -231.7C132.7 -228.3 136.4 -224.6 139.9 -220.8C143.4 -217.1 146.7 -213.1 149.7 -208.9C152.8 -204.7 155.6 -200.4 158.1 -195.9C160.6 -191.4 162.9 -186.7 164.9 -182C166.8 -177.2 168.4 -172.3 169.8 -167.3C171.1 -162.3 172.1 -157.2 172.8 -152.1C173.4 -147 173.8 -141.8 173.8 -136.7C173.8 -131.5 173.4 -126.4 172.7 -121.3C172 -116.2 170.9 -111.1 169.6 -106.1C168.2 -101.1 166.6 -96.2 164.6 -91.4C162.7 -86.7 160.5 -82 158.1 -77.4C155.6 -72.9 152.8 -68.5 149.9 -64.3C146.9 -60.1 143.7 -56 140.3 -52.2C136.9 -48.3 133.2 -44.6 129.4 -41.2C125.6 -37.7 121.5 -34.5 117.3 -31.5C113.1 -28.5 108.7 -25.8 104.2 -23.3C99.7 -20.7 95.1 -18.3 90.5 -16.2C85.8 -14 81 -12.1 76.1 -10.4C71.3 -8.6 66.3 -7 61.4 -5.8C56.4 -4.5 51.3 -3.6 46.2 -2.6C41.1 -1.7 36.1 -0.5 31 -0.1C25.8 0 20.6 -0 15.5 0C10.3 0 5.2 0 0 0C-5.2 0 -10.3 0 -15.5 0C-20.6 -0 -25.8 0 -31 -0.1C-36.1 -0.5 -41.1 -1.7 -46.2 -2.6C-51.3 -3.6 -56.4 -4.5 -61.4 -5.8C-66.3 -7 -71.3 -8.6 -76.1 -10.4C-81 -12.1 -85.8 -14 -90.5 -16.2C-95.1 -18.3 -99.7 -20.7 -104.2 -23.3C-108.7 -25.8 -113.1 -28.5 -117.3 -31.5C-121.5 -34.5 -125.6 -37.7 -129.4 -41.2C-133.2 -44.6 -136.9 -48.3 -140.3 -52.2C-143.7 -56 -146.9 -60.1 -149.9 -64.3C-152.8 -68.5 -155.6 -72.9 -158.1 -77.4C-160.5 -82 -162.7 -86.7 -164.6 -91.4C-166.6 -96.2 -168.2 -101.1 -169.6 -106.1C-170.9 -111.1 -172 -116.2 -172.7 -121.3C-173.4 -126.4 -173.8 -131.5 -173.8 -136.7C-173.8 -141.8 -173.4 -147 -172.8 -152.1C-172.1 -157.2 -171.1 -162.3 -169.8 -167.3C-168.4 -172.3 -166.8 -177.2 -164.9 -182C-162.9 -186.7 -160.6 -191.4 -158.1 -195.9C-155.6 -200.4 -152.8 -204.7 -149.7 -208.9C-146.7 -213.1 -143.4 -217.1 -139.9 -220.8C-136.4 -224.6 -132.7 -228.3 -128.8 -231.7C-125 -235.1 -120.9 -238.3 -116.7 -241.3C-112.5 -244.3 -108.2 -247.1 -103.8 -249.8C-99.3 -252.4 -94.8 -254.8 -90.1 -257.1C-85.5 -259.3 -80.7 -261.3 -75.9 -263.1C-71.1 -265 -66.2 -266.6 -61.2 -268C-56.2 -269.4 -51.2 -270.6 -46.2 -271.6C-41.1 -272.7 -36 -273.5 -30.9 -274.2C-25.8 -274.8 -20.6 -275.3 -15.5 -275.5C-10.3 -275.8 -5.2 -275.8 0 -275.8Z",
  "yeux": [
   [
    -6.6,
    -180.6
   ],
   [
    49.1,
    -181.7
   ]
  ]
 },
 "goutte": {
  "l": 311.8,
  "h": 371.4,
  "d": "M0 -371.4C5.5 -371.4 11.1 -370.8 16.5 -369.6C21.9 -368.5 27.2 -366.6 32.2 -364.3C37.2 -362.1 42 -359.1 46.5 -355.9C51 -352.7 55.1 -348.9 59 -345C62.9 -341.1 66.4 -336.7 69.7 -332.3C73.1 -327.9 76.1 -323.2 79 -318.6C82 -313.9 84.7 -309.1 87.5 -304.3C90.2 -299.4 92.9 -294.6 95.5 -289.7C98.2 -284.9 100.9 -280 103.5 -275.2C106.2 -270.3 109 -265.5 111.7 -260.7C114.4 -255.9 117.2 -251.1 119.9 -246.2C122.6 -241.4 125.3 -236.6 127.9 -231.7C130.5 -226.8 133.1 -221.9 135.5 -216.9C137.9 -211.9 140.2 -206.9 142.3 -201.8C144.4 -196.6 146.4 -191.4 148.1 -186.2C149.8 -180.9 151.3 -175.6 152.5 -170.2C153.7 -164.8 154.6 -159.3 155.2 -153.8C155.7 -148.3 156 -142.7 155.9 -137.2C155.7 -131.7 155.3 -126.1 154.5 -120.6C153.7 -115.2 152.5 -109.7 151.1 -104.4C149.6 -99.1 147.8 -93.8 145.8 -88.6C143.8 -83.5 141.4 -78.4 138.8 -73.6C136.2 -68.7 133.3 -63.9 130.2 -59.4C127 -54.9 123.6 -50.4 119.9 -46.3C116.3 -42.2 112.3 -38.2 108.1 -34.7C103.9 -31.1 99.4 -27.8 94.8 -24.7C90.2 -21.7 85.4 -18.9 80.4 -16.4C75.5 -14 70.3 -11.9 65.1 -9.9C59.9 -8 54.6 -6.4 49.3 -4.9C44 -3.4 38.6 -1.8 33.2 -0.9C27.7 -0.1 22.1 -0.2 16.6 0C11.1 0 5.5 0 0 0C-5.5 0 -11.1 0 -16.6 0C-22.1 -0.2 -27.7 -0.1 -33.2 -0.9C-38.6 -1.8 -44 -3.4 -49.3 -4.9C-54.6 -6.4 -59.9 -8 -65.1 -9.9C-70.3 -11.9 -75.5 -14 -80.4 -16.4C-85.4 -18.9 -90.2 -21.7 -94.8 -24.7C-99.4 -27.8 -103.9 -31.1 -108.1 -34.7C-112.3 -38.2 -116.3 -42.2 -119.9 -46.3C-123.6 -50.4 -127 -54.9 -130.2 -59.4C-133.3 -63.9 -136.2 -68.7 -138.8 -73.6C-141.4 -78.4 -143.8 -83.5 -145.8 -88.6C-147.8 -93.8 -149.6 -99.1 -151.1 -104.4C-152.5 -109.7 -153.7 -115.2 -154.5 -120.6C-155.3 -126.1 -155.7 -131.7 -155.9 -137.2C-156 -142.7 -155.7 -148.3 -155.2 -153.8C-154.6 -159.3 -153.7 -164.8 -152.5 -170.2C-151.3 -175.6 -149.8 -180.9 -148.1 -186.2C-146.4 -191.4 -144.4 -196.6 -142.3 -201.8C-140.2 -206.9 -137.9 -211.9 -135.5 -216.9C-133.1 -221.9 -130.5 -226.8 -127.9 -231.7C-125.3 -236.6 -122.6 -241.4 -119.9 -246.2C-117.2 -251.1 -114.4 -255.9 -111.7 -260.7C-109 -265.5 -106.2 -270.3 -103.5 -275.2C-100.9 -280 -98.2 -284.9 -95.5 -289.7C-92.9 -294.6 -90.2 -299.4 -87.5 -304.3C-84.7 -309.1 -82 -313.9 -79 -318.6C-76.1 -323.2 -73.1 -327.9 -69.7 -332.3C-66.4 -336.7 -62.9 -341.1 -59 -345C-55.1 -348.9 -51 -352.7 -46.5 -355.9C-42 -359.1 -37.2 -362.1 -32.2 -364.3C-27.2 -366.6 -21.9 -368.5 -16.5 -369.6C-11.1 -370.8 -5.5 -371.4 0 -371.4Z",
  "yeux": [
   [
    -17.6,
    -215.3
   ],
   [
    37.5,
    -216.3
   ]
  ]
 },
 "capsule": {
  "l": 246.2,
  "h": 382.2,
  "d": "M-0 -382.2C5.4 -382.2 10.9 -381.7 16.2 -380.9C21.6 -380.1 26.9 -378.9 32.1 -377.4C37.3 -375.8 42.4 -373.8 47.3 -371.6C52.2 -369.3 57 -366.6 61.5 -363.7C66 -360.8 70.4 -357.5 74.5 -354C78.7 -350.5 82.6 -346.7 86.2 -342.7C89.9 -338.7 93.3 -334.5 96.5 -330C99.6 -325.6 102.5 -321 105.1 -316.3C107.7 -311.5 110 -306.6 112.1 -301.6C114.2 -296.6 116 -291.4 117.5 -286.2C119 -281 120.1 -275.7 121 -270.3C121.8 -265 122.3 -259.6 122.6 -254.2C122.9 -248.7 122.9 -243.3 122.9 -237.9C123 -232.5 122.9 -227 122.9 -221.6C122.9 -216.2 122.9 -210.8 122.9 -205.3C122.9 -199.9 122.9 -194.5 122.9 -189.1C122.9 -183.6 122.9 -178.2 122.9 -172.8C122.9 -167.4 122.9 -161.9 123 -156.5C123 -151.1 123 -145.7 123 -140.2C123 -134.8 123.2 -129.4 123 -124C122.8 -118.6 122.5 -113.1 121.8 -107.8C121 -102.4 119.9 -97 118.6 -91.8C117.3 -86.6 115.6 -81.4 113.7 -76.3C111.7 -71.2 109.5 -66.3 107 -61.5C104.4 -56.7 101.6 -52 98.4 -47.6C95.3 -43.2 91.8 -39 88.1 -35.1C84.3 -31.2 80.2 -27.6 76 -24.3C71.7 -20.9 67.2 -17.9 62.4 -15.2C57.7 -12.6 52.7 -10.4 47.7 -8.4C42.7 -6.4 37.4 -4.8 32.2 -3.4C27 -2.1 21.6 -0.8 16.3 -0.3C10.9 0 5.4 0 -0 0C-5.4 -0 -10.9 0 -16.3 -0.3C-21.6 -0.8 -27 -2.1 -32.2 -3.4C-37.4 -4.8 -42.7 -6.4 -47.7 -8.4C-52.7 -10.4 -57.7 -12.6 -62.4 -15.2C-67.2 -17.9 -71.7 -20.9 -76 -24.3C-80.2 -27.6 -84.3 -31.2 -88.1 -35.1C-91.8 -39 -95.3 -43.2 -98.4 -47.6C-101.6 -52 -104.4 -56.7 -107 -61.5C-109.5 -66.3 -111.7 -71.2 -113.7 -76.3C-115.6 -81.4 -117.3 -86.6 -118.6 -91.8C-119.9 -97 -121 -102.4 -121.8 -107.8C-122.5 -113.1 -122.8 -118.6 -123 -124C-123.2 -129.4 -123 -134.8 -123 -140.2C-123 -145.7 -123 -151.1 -123 -156.5C-122.9 -161.9 -122.9 -167.4 -122.9 -172.8C-122.9 -178.2 -122.9 -183.6 -122.9 -189.1C-122.9 -194.5 -122.9 -199.9 -122.9 -205.3C-122.9 -210.8 -122.9 -216.2 -122.9 -221.6C-122.9 -227 -123 -232.5 -122.9 -237.9C-122.9 -243.3 -122.9 -248.7 -122.6 -254.2C-122.3 -259.6 -121.8 -265 -121 -270.3C-120.1 -275.7 -119 -281 -117.5 -286.2C-116 -291.4 -114.2 -296.6 -112.1 -301.6C-110 -306.6 -107.7 -311.5 -105.1 -316.3C-102.5 -321 -99.6 -325.6 -96.5 -330C-93.3 -334.5 -89.9 -338.7 -86.2 -342.7C-82.6 -346.7 -78.7 -350.5 -74.5 -354C-70.4 -357.5 -66 -360.8 -61.5 -363.7C-57 -366.6 -52.2 -369.3 -47.3 -371.6C-42.4 -373.8 -37.3 -375.8 -32.1 -377.4C-26.9 -378.9 -21.6 -380.1 -16.2 -380.9C-10.9 -381.7 -5.4 -382.2 -0 -382.2Z",
  "yeux": [
   [
    -14.3,
    -236.8
   ],
   [
    40.1,
    -237.5
   ]
  ]
 },
 "cube": {
  "l": 321.5,
  "h": 337.8,
  "d": "M0 -337.8C5.9 -337.8 11.8 -337.8 17.8 -337.7C23.7 -337.6 29.6 -337.5 35.5 -337.2C41.4 -337 47.3 -336.7 53.2 -336.2C59.1 -335.8 65 -335.3 70.9 -334.5C76.7 -333.6 82.6 -332.6 88.3 -331.1C94 -329.6 99.7 -327.8 105.1 -325.3C110.4 -322.9 115.7 -319.9 120.4 -316.5C125.2 -313 129.7 -309 133.6 -304.6C137.5 -300.2 141 -295.3 143.9 -290.2C146.9 -285.1 149.3 -279.6 151.3 -274.1C153.3 -268.5 154.7 -262.7 155.9 -256.9C157.1 -251.2 157.8 -245.3 158.4 -239.4C159 -233.5 159.3 -227.6 159.6 -221.7C159.9 -215.7 159.9 -209.8 160.1 -203.9C160.2 -198 160.2 -192.1 160.3 -186.2C160.4 -180.2 160.5 -174.3 160.5 -168.4C160.6 -162.5 160.6 -156.6 160.7 -150.6C160.7 -144.7 160.8 -138.8 160.8 -132.9C160.7 -127 160.7 -121.1 160.5 -115.1C160.3 -109.2 160.1 -103.3 159.5 -97.4C158.9 -91.5 158.2 -85.6 156.9 -79.9C155.7 -74.1 154.2 -68.3 152.1 -62.8C150 -57.3 147.5 -51.8 144.5 -46.8C141.5 -41.7 137.9 -36.9 133.9 -32.6C129.9 -28.3 125.3 -24.4 120.5 -21C115.6 -17.6 110.3 -14.8 104.9 -12.4C99.6 -10 93.9 -8.2 88.2 -6.6C82.5 -5.1 76.6 -4.1 70.8 -3C65 -2 59.1 -0.8 53.3 -0.3C47.4 0 41.4 -0.1 35.5 0C29.6 0 23.7 0 17.8 0C11.8 0 5.9 0 -0 0C-5.9 0 -11.8 0 -17.8 0C-23.7 0 -29.6 0 -35.5 0C-41.4 -0.1 -47.4 0 -53.3 -0.3C-59.1 -0.8 -65 -2 -70.8 -3C-76.6 -4.1 -82.5 -5.1 -88.2 -6.6C-93.9 -8.2 -99.6 -10 -104.9 -12.4C-110.3 -14.8 -115.6 -17.6 -120.5 -21C-125.3 -24.4 -129.9 -28.3 -133.9 -32.6C-137.9 -36.9 -141.5 -41.7 -144.5 -46.8C-147.5 -51.8 -150 -57.3 -152.1 -62.8C-154.2 -68.3 -155.7 -74.1 -156.9 -79.9C-158.2 -85.6 -158.9 -91.5 -159.5 -97.4C-160.1 -103.3 -160.3 -109.2 -160.5 -115.1C-160.7 -121.1 -160.7 -127 -160.8 -132.9C-160.8 -138.8 -160.7 -144.7 -160.7 -150.6C-160.6 -156.6 -160.6 -162.5 -160.5 -168.4C-160.5 -174.3 -160.4 -180.2 -160.3 -186.2C-160.2 -192.1 -160.2 -198 -160.1 -203.9C-159.9 -209.8 -159.9 -215.7 -159.6 -221.7C-159.3 -227.6 -159 -233.5 -158.4 -239.4C-157.8 -245.3 -157.1 -251.2 -155.9 -256.9C-154.7 -262.7 -153.3 -268.5 -151.3 -274.1C-149.3 -279.6 -146.9 -285.1 -143.9 -290.2C-141 -295.3 -137.5 -300.2 -133.6 -304.6C-129.7 -309 -125.2 -313 -120.4 -316.5C-115.7 -319.9 -110.4 -322.9 -105.1 -325.3C-99.7 -327.8 -94 -329.6 -88.3 -331.1C-82.6 -332.6 -76.7 -333.6 -70.9 -334.5C-65 -335.3 -59.1 -335.8 -53.2 -336.2C-47.3 -336.7 -41.4 -337 -35.5 -337.2C-29.6 -337.5 -23.7 -337.6 -17.8 -337.7C-11.8 -337.8 -5.9 -337.8 0 -337.8Z",
  "yeux": [
   [
    -9.9,
    -225.8
   ],
   [
    43.7,
    -226.5
   ]
  ]
 }
};

/* Copié de conversations/00-bemyia/missions/agents-ia/14-agents-en-code/agent.js le 6/12/2026 (note 236) : la source est là-bas. */
/* INTERNE. Mission « La direction des agents IA », 14-agents-en-code. Claude, le 6/12/2026. Rien n'est décidé, rien n'est publié.

   Les agents de Bemyia, en code (SVG, CSS, un peu de script ; aucune image générée).
   Les cinq formes sont relevées sur la référence choisie par Tom (formes.js, écrit par outils/formes.py).
   Deux finitions : « lumiere » (A, la principale, d'après la matière choisie par Tom le 6/12 à 13 h, kit-agents-salve-6 :
   un graphite très sombre, une lumière blanche laiteuse et douce sur les bords, comme venue de l'intérieur ; aucun reflet)
   et « mat » (B, l'essai : un noir mat uniforme, dont le volume vient seulement d'un assombrissement doux vers le bas et les
   bords, et de l'ombre de contact).

   Utilisation (charger formes.js puis agent.js) :
     var a = BemyiaAgent.creer({ forme: "boule", finition: "lumiere", etat: "repos", taille: 96 });
     conteneur.appendChild(a.el);
     a.etat("travaille");                 // repos, reflechit, travaille, attend, fini, content, concentre, surpris,
                                          // endormi, curieux, cherche, daccord
     a.regarder(-10, 0, 1500);            // le regard (en unités de la forme), tenu 1,5 s
     BemyiaAgent.svg({ forme: "cube", finition: "lumiere" })  → un SVG autonome (les fichiers de svg/)
   Options de creer : forme, finition, etat, yeux (pilule, par défaut depuis la revue de Tom du 6/12, note 230 ; ovale, rond,
   incline, grand, point), taille (px, le plus grand côté de la boîte) ou echelle (px par unité, pour garder les mêmes
   proportions entre plusieurs agents), icone (dessin simplifié pour 16 à 48 px), ombre (vrai par défaut), boucle (fini : un
   saut toutes les 4 s), nom (pour les lecteurs d'écran), suivre (le regard suit la souris, vrai par défaut).
   Les yeux (note 231) : ceux de MAX, deux pilules plates d'un blanc doux et plein, à fleur de la matière, serrées ; ni relief,
   ni brillance, ni creux sombre autour.
   En petit : avec une taille de 64 px ou moins (dessin complet), les yeux grandissent un peu et s'écartent, d'autant plus que
   l'agent est petit (jusqu'à 24 px), pour rester lisibles.
   Si l'appareil demande moins d'animations, rien ne bouge : chaque état reste lisible à l'arrêt. */
(function (W) {
  "use strict";
  var F = W.BEMYIA_FORMES;
  // les yeux de MAX (notes 230 et 231 ; mesurés sur son image) : deux pilules deux fois plus hautes que larges, espacées d'une
  // demi-largeur. Pilule : 31 × 64 unités (unités = pixels de la référence des formes) ; ecart : d'un centre à l'autre
  var OEIL = { rx: 19.2, ry: 32, angle: 3.5, ecart: 46 };
  // la largeur de chaque variante, en largeurs de pilule : l'écart entre les yeux la suit (toujours une demi-largeur de vide)
  var LARG = { pilule: 1, ovale: 1.24, incline: 1.24, rond: 1.6, grand: 1.5, point: .9 };
  var BLANC = "#f9f9fb";
  var MARGE = 36, SOL = 32, uid = 0;
  var doc = W.document;
  var calme = !!(W.matchMedia && W.matchMedia("(prefers-reduced-motion: reduce)").matches) || /[?&]fixe\b/.test((W.location || {}).search || "");

  function n1(v) { return String(Math.round(v * 10) / 10); }

  /* ---------------------------------------------------------------- la boîte (viewBox) d'une forme */
  function boite(f, icone) {
    if (icone) { var c = Math.max(f.l, f.h) * 1.08; return { x: -c / 2, y: -f.h / 2 - c / 2, w: c, h: c }; }
    var w = f.l + 2 * MARGE, haut = -f.h - MARGE;
    return { x: -w / 2, y: haut, w: w, h: SOL - haut };
  }
  function vb(b) { return n1(b.x) + " " + n1(b.y) + " " + n1(b.w) + " " + n1(b.h); }

  /* ---------------------------------------------------------------- les yeux : où, et quelle taille */
  // en petit (une taille donnée de 64 px ou moins, dessin complet) : p va de 0 (64 px) à 1 (24 px et moins)
  function petit(o) { return o.icone || !o.taille ? 0 : Math.max(0, Math.min(1, (64 - o.taille) / 40)); }
  function placeYeux(f, o) {
    var g = f.yeux[0], d = f.yeux[1], p = petit(o), m = (g[0] + d[0]) / 2, my = (g[1] + d[1]) / 2;
    if (!o.icone) {
      // au milieu des yeux relevés sur la référence, serrés comme ceux de MAX ; en petit, un peu plus grands et plus écartés
      // (sinon, à 24 px, deux traits de 2 px qui se touchent)
      var de = OEIL.ecart / 2 * (LARG[o.yeux || "pilule"] || 1) * (1 + .4 * p);
      return { k: 1 + .3 * p, c: [[m - de, my], [m + de, my]], mil: m, p: p };
    }
    // en icône : agrandis, un peu plus écartés, centrés (à 16 px, deux yeux serrés se fondraient en un seul)
    var k = o.k || 1.45, cy = (g[1] + d[1]) / 2 - (k - 1) * 8, e = OEIL.ecart * k * 1.12;
    return { k: k, c: [[-e / 2, cy], [e / 2, cy]], mil: 0 };
  }
  // un œil, comme ceux de MAX : un blanc doux, plein et plat, à fleur de la matière, comme une lumière qui vient de dedans ;
  // un bord net, à peine adouci (un fin trait du même blanc, à moitié transparent). Ni relief, ni brillance, ni creux sombre.
  function oeil(v, cx, cy, k, cote) {
    var rx = OEIL.rx * k, ry = OEIL.ry * k;
    var att = ' fill="' + BLANC + '" stroke="' + BLANC + '" stroke-opacity=".35" stroke-width="' + n1(3 * k) + '"';
    if (v === "pilule") { var w = rx * 1.62, h = ry * 2; return '<rect x="' + n1(cx - w / 2) + '" y="' + n1(cy - h / 2) + '" width="' + n1(w) + '" height="' + n1(h) + '" rx="' + n1(w / 2) + '"' + att + "/>"; }
    if (v === "rond") return '<circle cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(25 * k) + '"' + att + "/>";
    if (v === "point") return '<circle cx="' + n1(cx) + '" cy="' + n1(cy) + '" r="' + n1(14 * k) + '"' + att + "/>";
    if (v === "grand") return '<ellipse cx="' + n1(cx) + '" cy="' + n1(cy) + '" rx="' + n1(rx * 1.22) + '" ry="' + n1(ry * 1.2) + '" transform="rotate(' + OEIL.angle + " " + n1(cx) + " " + n1(cy) + ')"' + att + "/>";
    var a = v === "incline" ? cote * 13 : OEIL.angle;
    return '<ellipse cx="' + n1(cx) + '" cy="' + n1(cy) + '" rx="' + n1(rx) + '" ry="' + n1(ry) + '" transform="rotate(' + a + " " + n1(cx) + " " + n1(cy) + ')"' + att + "/>";
  }
  function arc(cx, cy, k) {
    var w = 14 * k, h = 22 * k;   // plus étroits que l'œil plus l'écart : les deux arcs restent séparés (yeux serrés, note 231)
    return "M" + n1(cx - w) + " " + n1(cy + h * .3) + "Q" + n1(cx) + " " + n1(cy - h * 1.25) + " " + n1(cx + w) + " " + n1(cy + h * .3);
  }

  /* ---------------------------------------------------------------- la matière */
  function defsCorps(f, id, fin) {
    if (fin === "mat") {
      // B : un noir mat ; le haut du corps à peine moins sombre, plus sombre vers les bords et vers le bas. Aucun reflet.
      return '<radialGradient id="' + id + 'm" cx=".5" cy=".42" r=".62" fx=".5" fy=".36">' +
        '<stop offset="0" stop-color="#29292d"/><stop offset=".5" stop-color="#212124"/><stop offset=".78" stop-color="#18181a"/>' +
        '<stop offset=".93" stop-color="#111113"/><stop offset="1" stop-color="#0c0c0e"/></radialGradient>' +
        '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-opacity="0"/><stop offset="1" stop-opacity=".42"/></linearGradient>';
    }
    // A : la matière choisie par Tom (kit-agents-salve-6 puis salve-7, colonnes 1 et 2), un peu moins noire : un graphite très
    // sombre, à peine plus clair au milieu. Sa lumière est un calque à part (lumiere()), qui dit son état.
    return '<radialGradient id="' + id + 'm" cx=".5" cy=".44" r=".62"><stop offset="0" stop-color="#1b1b1e"/><stop offset=".55" stop-color="#18181b"/>' +
      '<stop offset=".82" stop-color="#151517"/><stop offset="1" stop-color="#121214"/></radialGradient>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-opacity="0"/><stop offset="1" stop-opacity=".3"/></linearGradient>';
  }
  function corps(f, id) {
    return '<path d="' + f.d + '" fill="url(#' + id + 'm)"/><path d="' + f.d + '" fill="url(#' + id + 'b)"/>';
  }
  // la lumière de l'agent : une lumière blanche laiteuse qui naît du bord et s'éteint vers l'intérieur (un liseré fin et un halo
  // large, relevés sur la référence) ; elle faiblit vers le bas, là où il touche le sol. Aucun point de reflet, rien ne sort
  // de la silhouette. Pleine, elle vaut la référence salve-6 ; son intensité (l'opacité du calque) dit l'état de l'agent.
  function lumiere(f, id, fond) {
    var L = f.l, clair = fond !== "sombre", sombre = fond !== "clair";
    return "<defs>" +
      // sur fond clair : la même lumière, plus faible, comme le bord de la référence (salve 3, mesuré) : un gris doux tout au
      // bord, qui s'assombrit vers l'intérieur sans palier. Pas de filet sombre au bord ni d'anneau : le bord se détache du blanc
      // par un dégradé, net et doux (6/12, note 230 : « lisser » le contour sur fond blanc)
      (clair ? '<filter id="' + id + 'c" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB">' +
      '<feGaussianBlur in="SourceAlpha" stdDeviation="' + n1(L * .008) + '" result="f1"/>' +
      '<feGaussianBlur in="SourceAlpha" stdDeviation="' + n1(L * .045) + '" result="f2"/>' +
      // 0,2 × (1 − flou fin) + 0,8 × (1 − flou large) : la moitié de la lumière du fond sombre au bord même, puis le fondu
      '<feComposite in="f1" in2="f2" operator="arithmetic" k2="-.2" k3="-.8" k4="1" result="e"/>' +
      '<feColorMatrix in="e" type="matrix" values="0 0 0 0 .95  0 0 0 0 .95  0 0 0 0 .97  0 0 0 1 0" result="l"/>' +
      '<feComposite in="l" in2="SourceAlpha" operator="in"/></filter>' : "") +
      (sombre ? '<filter id="' + id + 'v" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB">' +
      '<feGaussianBlur in="SourceAlpha" stdDeviation="' + n1(L * .009) + '" result="f1"/>' +
      '<feGaussianBlur in="SourceAlpha" stdDeviation="' + n1(L * .09) + '" result="f2"/>' +
      // 1,1 × (1 − flou fin) + 0,85 × (1 − flou large), gardée dans la silhouette : pleine au bord même, sans filet sombre
      '<feComposite in="f1" in2="f2" operator="arithmetic" k2="-1.1" k3="-.85" k4="1.95" result="e"/>' +
      '<feColorMatrix in="e" type="matrix" values="0 0 0 0 .95  0 0 0 0 .95  0 0 0 0 .97  0 0 0 1 0" result="l"/>' +
      '<feComposite in="l" in2="SourceAlpha" operator="in"/></filter>' : "") +
      '<linearGradient id="' + id + 'g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".58" stop-color="#fff"/>' +
      '<stop offset="1" stop-color="#3c3c3c"/></linearGradient>' +
      '<mask id="' + id + 'k" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#' + id + 'g)"/></mask></defs>' +
      '<g mask="url(#' + id + 'k)">' +
      (clair ? '<path class="bm-lum-c" d="' + f.d + '" filter="url(#' + id + 'c)"/>' : "") +
      (sombre ? '<path class="bm-lum-s" d="' + f.d + '" filter="url(#' + id + 'v)"/>' : "") + "</g>";
  }
  function ombre(f, id, lueur) {
    // lueur (au choix) : une très légère lumière au sol sous l'agent, comme la salve 7 sur fond sombre
    return (lueur ? '<defs><radialGradient id="' + id + 'u"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".55" stop-color="#fff" stop-opacity=".04"/>' +
      '<stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><ellipse class="bm-lueur" cx="0" cy="' + n1(f.h * .01) + '" rx="' + n1(f.l * .62) + '" ry="' + n1(f.h * .07) + '" fill="url(#' + id + 'u)"/>' : "") +
      '<defs><radialGradient id="' + id + 'o"><stop offset="0" stop-opacity=".46"/><stop offset=".3" stop-opacity=".3"/>' +
      '<stop offset=".65" stop-opacity=".1"/><stop offset="1" stop-opacity="0"/></radialGradient></defs>' +
      '<ellipse cx="0" cy="0" rx="' + n1(f.l * .5) + '" ry="' + n1(Math.max(14, f.h * .075)) + '" fill="url(#' + id + 'o)"/>' +
      '<ellipse cx="0" cy="0" rx="' + n1(f.l * .3) + '" ry="' + n1(Math.max(4, f.h * .02)) + '" fill="url(#' + id + 'o)"/>';
  }
  function feuille(f, id) {
    // la petite feuille blanche, devant lui, qu'il te tend : « à vérifier »
    var w = 108, h = 140, x = f.l * .17 - w / 2, y = -h - 8, l = "";
    [[.62, 30], [.72, 50], [.66, 70], [.4, 90]].forEach(function (r) {
      l += '<rect x="' + n1(x + 16) + '" y="' + n1(y + r[1]) + '" width="' + n1((w - 32) * r[0] / .72) + '" height="7" rx="3.5" fill="#d3d3d9"/>';
    });
    return '<defs><filter id="' + id + 'f" x="-40%" y="-30%" width="180%" height="170%"><feDropShadow dx="0" dy="7" stdDeviation="8" flood-opacity=".2"/></filter></defs>' +
      '<g class="bm-feuille-g" transform="rotate(-6 ' + n1(x + w / 2) + " " + n1(y + h) + ')"><rect x="' + n1(x) + '" y="' + n1(y) + '" width="' + w + '" height="' + h + '" rx="9" fill="#fbfbfc" filter="url(#' + id + 'f)"/>' + l + "</g>";
  }
  function visage(f, id, o, Y, fixe) {
    var v = o.yeux || "pilule", s = "", arcs = "", clips = "";
    Y.c.forEach(function (c, i) {
      var cote = i === 0 ? 1 : -1, k = Y.k, ry = OEIL.ry * k * (v === "grand" ? 1.2 : 1), haut = c[1] - ry - 10 * k;
      clips += '<clipPath id="' + id + "p" + i + '"><rect class="bm-paupiere" x="' + n1(c[0] - 60 * k) + '" y="' + n1(haut) + '" width="' + n1(120 * k) + '" height="' + n1(ry * 2 + 20 * k) + '"/></clipPath>';
      s += '<g class="bm-oeil bm-' + (i ? "d" : "g") + '" clip-path="url(#' + id + "p" + i + ')"><g class="bm-of">' + oeil(v, c[0], c[1], k, cote) + "</g></g>";
      arcs += '<path d="' + arc(c[0], c[1], k) + '"/>';
    });
    if (fixe) return '<g class="bm-yeux">' + s.replace(/ clip-path="[^"]*"/g, "") + "</g>";
    return "<defs>" + clips + "</defs>" +
      '<g class="bm-regard"><g class="bm-plisse"><g class="bm-cligne">' + s + "</g></g>" +
      '<g class="bm-arcs" fill="none" stroke-linecap="round"><g stroke="' + BLANC + '" stroke-width="' + n1(10 * Y.k) + '">' + arcs + "</g></g></g>";
  }

  /* ---------------------------------------------------------------- un SVG autonome (les fichiers de svg/) */
  function svg(o) {
    o = o || {};
    var f = F[o.forme || "boule"], id = o.id || ("bm-" + (o.forme || "boule") + "-" + (o.finition || "lumiere") + (o.icone ? "-i" : "") + "-"), fin = o.finition || "lumiere";
    var b = boite(f, o.icone), Y = placeYeux(f, o);
    var titre = (o.nom || "Un agent IA de Bemyia") + (fin === "mat" ? " (finition mate)" : "");
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb(b) + '" width="' + Math.round(b.w) + '" height="' + Math.round(b.h) + '" role="img" aria-label="' + titre + '">' +
      "<title>" + titre + "</title>" +
      (o.icone ? "" : ombre(f, id, o.lueur)) +
      "<defs>" + defsCorps(f, id, fin) + "</defs>" + corps(f, id) +
      (fin === "mat" ? "" : '<g opacity="' + (o.lumiere || .5) + '">' + lumiere(f, id, o.fond === "sombre" ? "sombre" : "clair") + "</g>") +
      visage(f, id, o, Y, true) +
      "</svg>";
  }

  /* ---------------------------------------------------------------- le style (une fois par page) */
  var CSS =
    ".bm{position:relative;display:inline-block;vertical-align:bottom;flex:none;width:calc(var(--vbw)*var(--e,.4)*1px);height:calc(var(--vbh)*var(--e,.4)*1px);--doux:cubic-bezier(.32,.72,0,1)}" +
    ".bm>svg,.bm-corps,.bm-souffle,.bm-souffle>svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;display:block}" +
    ".bm-corps{transition:transform .7s var(--doux)}" +
    ".bm-ombre{transform-origin:var(--ox) var(--oy)}" +
    ".bm.bm-vit .bm-souffle{animation:bm-souffle var(--souffle,4.6s) cubic-bezier(.45,0,.55,1) infinite;animation-delay:var(--decal,0s)}" +
    "@keyframes bm-souffle{0%,100%{transform:scale(1,1)}50%{transform:scale(1.008,.984)}}" +
    "@keyframes bm-affaire{0%,100%{transform:scale(1,1)}50%{transform:scale(1.006,.99)}}" +
    "@keyframes bm-dort{0%,100%{transform:scale(1,1)}50%{transform:scale(1.012,.975)}}" +
    "@keyframes bm-tend{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.6%)}}" +
    /* la lumière dit l'état : très faible au repos (elle respire avec lui), plus présente au travail, un battement quand il
       attend ton accord, un éclat quand c'est fini. --bm-fond-lum : 1 sur fond sombre, plus discrète sur fond clair. */
    ".bm-lum{--l:.56;opacity:calc(var(--bm-fond-lum,.85)*var(--l));transition:opacity .9s var(--doux)}" +
    /* --bm-clair : 1 (par défaut, le site est clair) = la lumière du fond clair, plus faible, en dégradé depuis le bord ; 0 = la lumière du fond sombre */
    ".bm-lum-c{opacity:var(--bm-clair,1)}.bm-lum-s{opacity:calc(1 - var(--bm-clair,1))}" +
    ".bm.bm-vit[data-etat=repos] .bm-lum{animation:bm-lum-souffle var(--souffle,4.6s) cubic-bezier(.45,0,.55,1) infinite;animation-delay:var(--decal,0s)}" +
    "@keyframes bm-lum-souffle{0%,100%{opacity:calc(var(--bm-fond-lum,.85)*.46)}50%{opacity:calc(var(--bm-fond-lum,.85)*.66)}}" +
    ".bm[data-etat=reflechit] .bm-lum{--l:.62}" +
    ".bm.bm-vit[data-etat=reflechit] .bm-lum{animation:bm-lum-onde 2.6s ease-in-out infinite}" +
    "@keyframes bm-lum-onde{0%,100%{opacity:calc(var(--bm-fond-lum,.85)*.5)}50%{opacity:calc(var(--bm-fond-lum,.85)*.78)}}" +
    ".bm[data-etat=travaille] .bm-lum,.bm[data-etat=concentre] .bm-lum{--l:.85}" +
    ".bm.bm-vit[data-etat=travaille] .bm-lum{animation:bm-lum-travail 1.3s ease-in-out infinite}" +
    "@keyframes bm-lum-travail{0%,100%{opacity:calc(var(--bm-fond-lum,.85)*.74)}50%{opacity:calc(var(--bm-fond-lum,.85)*.95)}}" +
    ".bm[data-etat=attend] .bm-lum{--l:.85}" +
    ".bm.bm-vit[data-etat=attend] .bm-lum{animation:bm-lum-bat 1.7s ease-out infinite}" +
    "@keyframes bm-lum-bat{0%,62%,100%{opacity:calc(var(--bm-fond-lum,.85)*.48)}12%{opacity:calc(var(--bm-fond-lum,.85)*1)}26%{opacity:calc(var(--bm-fond-lum,.85)*.6)}38%{opacity:calc(var(--bm-fond-lum,.85)*.88)}}" +
    ".bm[data-etat=fini] .bm-lum,.bm[data-etat=content] .bm-lum{--l:.66}" +
    ".bm[data-etat=surpris] .bm-lum{--l:.8}" +
    ".bm[data-etat=endormi] .bm-lum{--l:.22}" +
    ".bm-regard{transition:transform .5s var(--doux)}" +
    ".bm-plisse,.bm-cligne,.bm-of{transform-box:fill-box;transform-origin:50% 55%;transition:transform .35s var(--doux)}" +
    ".bm-paupiere{transition:transform .6s var(--doux)}" +
    ".bm-arcs{opacity:0;transform-box:fill-box;transform-origin:50% 100%;transform:scaleY(.3);transition:opacity .15s,transform .3s var(--doux)}" +
    ".bm-cligne{transition:none}" +
    ".bm-feuille{opacity:0;transform:translateY(5%) scale(.94);transform-origin:var(--ox) var(--oy);transition:opacity .35s,transform .6s var(--doux)}" +
    /* les états */
    ".bm[data-etat=travaille] .bm-corps{transform:rotate(-4deg)}" +
    ".bm.bm-vit[data-etat=travaille] .bm-souffle{animation-name:bm-affaire;animation-duration:1.3s}" +
    ".bm[data-etat=travaille] .bm-plisse{transform:scaleY(.56)}" +
    ".bm[data-etat=concentre] .bm-plisse{transform:scaleY(.48) scaleX(1.04)}" +
    ".bm[data-etat=concentre] .bm-corps{transform:rotate(-2deg)}" +
    ".bm[data-etat=reflechit] .bm-corps{transform:rotate(1.5deg)}" +
    ".bm[data-etat=attend] .bm-feuille{opacity:1;transform:none}" +
    ".bm.bm-vit[data-etat=attend] .bm-feuille{animation:bm-tend 3.2s cubic-bezier(.45,0,.55,1) infinite .6s}" +
    ".bm[data-etat=attend] .bm-of{transform:scale(1.04)}" +
    ".bm[data-etat=fini] .bm-of,.bm[data-etat=content] .bm-of{transform:scaleY(.08);opacity:0;transition:transform .16s,opacity .1s .1s}" +
    ".bm[data-etat=fini] .bm-arcs,.bm[data-etat=content] .bm-arcs{opacity:1;transform:none;transition:opacity .12s .12s,transform .4s var(--doux) .12s}" +
    ".bm[data-etat=surpris] .bm-of{transform:scale(1.2,1.13)}" +
    ".bm[data-etat=endormi] .bm-paupiere{transform:translateY(var(--paupiere))}" +
    ".bm.bm-vit[data-etat=endormi] .bm-souffle{animation-name:bm-dort;animation-duration:6.4s}" +
    ".bm[data-etat=curieux] .bm-d .bm-of{transform:scale(1.22)}" +
    ".bm[data-etat=curieux] .bm-g .bm-of{transform:scale(.92)}" +
    ".bm[data-etat=curieux] .bm-corps{transform:rotate(4deg)}" +
    ".bm.bm-pause *{animation-play-state:paused!important}" +
    "@media (prefers-reduced-motion:reduce){.bm *{animation:none!important;transition:none!important}}";

  function style() {
    if (!doc || doc.getElementById("bm-style")) return;
    var s = doc.createElement("style"); s.id = "bm-style"; s.textContent = CSS; doc.head.appendChild(s);
  }

  /* ---------------------------------------------------------------- un agent vivant */
  var vivants = [], souris = { x: -1, y: -1, t: 0 };
  var ALEA = function (a, b) { return a + Math.random() * (b - a); };

  function creer(o) {
    style();
    o = o || {};
    var forme = o.forme || "boule", f = F[forme], id = "bm" + (++uid) + "-", fin = o.finition || "lumiere";
    var b = boite(f, o.icone), Y = placeYeux(f, o), V = vb(b);
    var ox = n1(-b.x / b.w * 100) + "%", oy = n1(-b.y / b.h * 100) + "%";
    var el = doc.createElement("span");
    el.className = "bm";
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", o.nom || "Un agent IA");
    el.dataset.forme = forme; el.dataset.fin = fin; el.dataset.etat = o.etat || "repos";
    el.style.setProperty("--vbw", n1(b.w)); el.style.setProperty("--vbh", n1(b.h));
    el.style.setProperty("--ox", ox); el.style.setProperty("--oy", oy);
    el.style.setProperty("--paupiere", n1(OEIL.ry * Y.k * (o.yeux === "grand" ? 1.2 : 1) * 1.02) + "px");
    if (o.echelle) el.style.setProperty("--e", o.echelle);
    else if (o.taille) el.style.setProperty("--e", n1(o.taille / Math.max(b.w, b.h) * 1000) / 1000);
    el.style.setProperty("--souffle", n1(ALEA(4.2, 5.4)) + "s");
    el.style.setProperty("--decal", n1(-ALEA(0, 5)) + "s");
    el.innerHTML = (o.ombre === false || o.icone ? "" : '<svg class="bm-ombre" viewBox="' + V + '" aria-hidden="true">' + ombre(f, id, o.lueur) + "</svg>") +
      '<span class="bm-corps" style="transform-origin:' + ox + " " + oy + '"><span class="bm-souffle" style="transform-origin:' + ox + " " + oy + '">' +
      '<svg class="bm-matiere" viewBox="' + V + '" aria-hidden="true"><defs>' + defsCorps(f, id, fin) + "</defs>" + corps(f, id) + "</svg>" +
      (fin === "mat" ? "" : '<svg class="bm-lum" viewBox="' + V + '" aria-hidden="true">' + lumiere(f, id) + "</svg>") +
      '<svg class="bm-visage" viewBox="' + V + '" aria-hidden="true">' + visage(f, id, o, Y) + "</svg>" +
      "</span></span>" +
      (o.icone || o.feuille === false ? "" : '<svg class="bm-feuille" viewBox="' + V + '" aria-hidden="true">' + feuille(f, id) + "</svg>");

    var a = {
      el: el, forme: forme, f: f, Y: Y, o: o, visible: true,
      corps: el.querySelector(".bm-corps"), regardEl: el.querySelector(".bm-regard"), cligneEl: el.querySelector(".bm-cligne"),
      plisseEl: el.querySelector(".bm-plisse"), ombreEl: el.querySelector(".bm-ombre"),
      tCligne: now() + ALEA(800, 5000), tRegard: now() + ALEA(600, 3000), tSaut: 0, tHoche: 0, tiens: 0, pas: 0
    };
    a.etat = function (e) { changer(a, e); return a; };
    a.regarder = function (x, y, ms) { a.tiens = now() + (ms || 1200); poserRegard(a, x, y); return a; };
    a.cligner = function () { cligner(a); return a; };
    a.sauter = function () { sauter(a); return a; };
    a.retirer = function () { retirer(a); if (a.el.parentNode) a.el.parentNode.removeChild(a.el); };
    if (!calme) el.classList.add("bm-vit");
    vivants.push(a);
    observer(a);
    changer(a, el.dataset.etat, true);
    return a;
  }

  function now() { return W.performance ? W.performance.now() : Date.now(); }

  function poserRegard(a, x, y) {
    a.gx = x; a.gy = y;
    a.regardEl.style.transform = "translate(" + n1(x) + "px," + n1(y) + "px)";
  }
  // le regard propre à chaque état ; m = le milieu des deux yeux (sur la référence, un peu à droite du milieu du corps)
  function regardDe(a, e, i) {
    var m = a.Y.mil;
    switch (e) {
      case "reflechit": return i % 2 ? [-m - 20, -20] : [-m + 4, -24];
      case "travaille": return [(i % 2 ? -1 : 1) * 12 - m * .3, 9];
      case "attend": return [-m * .85, 0];
      case "fini": case "content": return [-m * .5, -4];
      case "concentre": return [-m * .4 + (i % 2 ? -3 : 3), 7];
      case "surpris": return [-m * .7, -8];
      case "endormi": return [-m * .5, 9];
      case "curieux": return [8, -5];
      case "cherche": return [(i % 2 ? -1 : 1) * 26 - m * .3, 2];
      case "daccord": return [-m * .7, 0];
      default:
        return Math.random() < .45 ? [-m * .4, 0] : [ALEA(-18, 14) - m * .2, ALEA(-8, 6)];
    }
  }
  function delaiRegard(e) {
    return { reflechit: [1700, 3000], travaille: [800, 1300], cherche: [1300, 2100], concentre: [2500, 4500] }[e] || [2200, 5600];
  }

  function changer(a, e, premier) {
    var avant = a.el.dataset.etat;
    a.el.dataset.etat = e;
    a.pas = 0;
    var r = regardDe(a, e, 0);
    poserRegard(a, r[0], r[1]);
    var d = delaiRegard(e);
    a.tRegard = now() + ALEA(d[0], d[1]);
    if (calme) return;
    if (e === "fini" && (!premier || a.o.boucle)) { sauter(a); a.tSaut = now() + ALEA(3600, 4600); }
    if (e === "surpris" && avant !== "surpris") sursaut(a);
    if (e === "daccord") { a.tHoche = now() + 250; }
  }

  function cligner(a, double) {
    if (calme || !a.cligneEl.animate) return;
    var e = a.el.dataset.etat;
    if (e === "fini" || e === "content") return;
    var bas = e === "endormi" ? .9 : .07;
    a.cligneEl.animate([{ transform: "scaleY(1)" }, { transform: "scaleY(" + bas + ")", offset: .45 }, { transform: "scaleY(1)" }],
      { duration: e === "endormi" ? 700 : 170, easing: "ease-in-out", iterations: double ? 2 : 1 });
  }
  function sauter(a) {
    if (calme || !a.corps.animate) return;
    var dou = "cubic-bezier(.33,0,.2,1)";
    a.corps.animate([
      { transform: "translateY(0) scale(1,1)" },
      { transform: "translateY(0) scale(1.06,.93)", offset: .14, easing: "cubic-bezier(.3,.7,.4,1)" },
      { transform: "translateY(-15%) scale(.97,1.04)", offset: .42, easing: "cubic-bezier(.5,0,.75,.4)" },
      { transform: "translateY(0) scale(1.07,.92)", offset: .64, easing: dou },
      { transform: "translateY(0) scale(.985,1.015)", offset: .8, easing: dou },
      { transform: "translateY(0) scale(1,1)" }], { duration: 980 });
    var lum = a.el.querySelector(".bm-lum");
    if (lum) {
      var fl = parseFloat(W.getComputedStyle(a.el).getPropertyValue("--bm-fond-lum")) || .85;
      lum.animate([{ opacity: fl * .5 }, { opacity: fl, offset: .5 }, { opacity: fl * .66 }], { duration: 1400, easing: "ease-out" });
    }
    if (a.ombreEl) a.ombreEl.animate([
      { transform: "scale(1)", opacity: 1 }, { transform: "scale(1.04)", opacity: 1, offset: .14 },
      { transform: "scale(.7)", opacity: .45, offset: .42 }, { transform: "scale(1.05)", opacity: 1, offset: .64 },
      { transform: "scale(1)", opacity: 1 }], { duration: 980 });
  }
  function sursaut(a) {
    if (calme || !a.corps.animate) return;
    a.corps.animate([{ transform: "translateY(0) scale(1,1)" }, { transform: "translateY(-4%) scale(.97,1.035)", offset: .3 },
      { transform: "translateY(0) scale(1.02,.985)", offset: .7 }, { transform: "translateY(0) scale(1,1)" }],
      { duration: 520, easing: "cubic-bezier(.3,.7,.4,1)" });
  }
  function hocher(a) {
    if (calme || !a.plisseEl.animate) return;
    var k = [{ transform: "translateY(0)" }, { transform: "translateY(11px)", offset: .22 }, { transform: "translateY(0)", offset: .45 },
      { transform: "translateY(9px)", offset: .68 }, { transform: "translateY(0)" }];
    a.plisseEl.animate(k, { duration: 1100, easing: "cubic-bezier(.45,0,.55,1)" });
    a.corps.animate([{ transform: "scale(1,1)" }, { transform: "scale(1.01,.975)", offset: .22 }, { transform: "scale(1,1)", offset: .45 },
      { transform: "scale(1.008,.98)", offset: .68 }, { transform: "scale(1,1)" }], { duration: 1100, easing: "cubic-bezier(.45,0,.55,1)" });
  }

  /* ---------------------------------------------------------------- l'horloge commune : clignements, regards, sauts */
  function tic() {
    var t = now();
    var suit = t - souris.t < 1500;
    for (var i = 0; i < vivants.length; i++) {
      var a = vivants[i];
      if (a.el.isConnected) a.vu = true;
      else if (a.vu) { retirer(a); i--; continue; }   // retiré de la page : on l'oublie
      if (!a.visible || !a.el.isConnected) continue;
      var e = a.el.dataset.etat;
      if (t > a.tCligne) {
        cligner(a, Math.random() < .14);
        a.tCligne = t + (e === "endormi" ? ALEA(5000, 9000) : ALEA(2600, 7200));
      }
      if (suit && e === "repos" && a.o.suivre !== false && t > a.tiens) {
        var r = a.el.getBoundingClientRect();
        if (r.width > 24) {
          var vx = souris.x - (r.left + r.width / 2), vy = souris.y - (r.top + r.height * .45), d = Math.max(1, Math.sqrt(vx * vx + vy * vy)), k = Math.min(1, d / 320);
          poserRegard(a, vx / d * 16 * k - a.Y.mil * .4, vy / d * 9 * k);
          a.tRegard = t + 1600;
          continue;
        }
      }
      if (t > a.tRegard && t > a.tiens) {
        a.pas++;
        var g = regardDe(a, e, a.pas);
        poserRegard(a, g[0], g[1]);
        var dl = delaiRegard(e);
        a.tRegard = t + ALEA(dl[0], dl[1]);
        // au repos, un regard de côté revient au milieu un peu plus tôt
        if (e === "repos" && Math.abs(g[0] + a.Y.mil * .4) > 4) a.tRegard = t + ALEA(1200, 2600);
      }
      if (e === "fini" && a.o.boucle && t > a.tSaut) { sauter(a); a.tSaut = t + ALEA(3800, 4800); }
      if (e === "daccord" && t > a.tHoche) { hocher(a); a.tHoche = t + ALEA(3000, 3800); }
    }
  }
  function retirer(a) {
    var i = vivants.indexOf(a);
    if (i >= 0) vivants.splice(i, 1);
    if (io) io.unobserve(a.el);
  }
  var io = null;
  function observer(a) {
    if (!W.IntersectionObserver) return;
    if (!io) io = new W.IntersectionObserver(function (ent) {
      ent.forEach(function (x) {
        for (var i = 0; i < vivants.length; i++) if (vivants[i].el === x.target) {
          var a = vivants[i], t = now();
          // de retour à l'écran : un clignement, un regard et un saut reprogrammés au hasard (sinon tous clignent au même tic)
          if (x.isIntersecting && !a.visible) { a.tCligne = t + ALEA(700, 5200); a.tRegard = t + ALEA(400, 2800); a.tSaut = t + ALEA(600, 2600); a.tHoche = t + ALEA(300, 1800); }
          a.visible = x.isIntersecting;
          x.target.classList.toggle("bm-pause", !x.isIntersecting);
        }
      });
    }, { rootMargin: "80px" });
    io.observe(a.el);
  }
  if (doc && !calme) {
    W.setInterval(tic, 90);
    W.addEventListener("pointermove", function (ev) { souris.x = ev.clientX; souris.y = ev.clientY; souris.t = now(); }, { passive: true });
  }

  W.BemyiaAgent = { creer: creer, svg: svg, boite: boite, formes: F, oeil: OEIL, calme: calme, vivants: vivants };
})(typeof window !== "undefined" ? window : globalThis);

/* INTERNE. Copies « après » du site (15-site-avant-apres), 6/12/2026, refaites après la note 230. Rien n'est publié.
   Les agents de Bemyia dans les sections du site : le composant de 14-agents-en-code (agent.js, formes.js ; finition
   « lumiere »). Aucun câble n'est dessiné ici : les agents vivent, regardent, travaillent, sans être branchés.
   Chargé après le script de la page. ?fixe ou « moins d'animations » : tout est en place, rien ne bouge (comme le site). */
(() => {
  const B = window.BemyiaAgent;
  if (!B) return;
  const calme = B.calme;
  const attendre = ms => new Promise(r => setTimeout(r, ms));

  // ---- 1. chaque emplacement .ap-ag devient un agent vivant
  document.querySelectorAll('.ap-ag').forEach(sp => {
    const d = sp.dataset;
    const a = B.creer({ forme: d.forme || 'boule', finition: 'lumiere', etat: d.etat || 'repos', taille: +d.taille || 40, icone: d.icone === '1',
      nom: d.nom || 'Un agent IA', suivre: d.suivre !== 'non' && !sp.closest('.ap-coucou') });
    sp.textContent = '';
    sp.appendChild(a.el);
    sp.agent = a;
  });
  const agentDe = el => el && (el.agent || (el.querySelector('.ap-ag') && el.querySelector('.ap-ag').agent));

  // à l'écran : fn(vrai) à l'entrée, fn(faux) à la sortie
  function suivreEcran(el, fn, marge = '0px') {
    if (!el || !('IntersectionObserver' in window)) { if (el) fn(true); return; }
    new IntersectionObserver(es => es.forEach(x => fn(x.isIntersecting)), { rootMargin: marge }).observe(el);
  }
  // un petit travail : l'agent s'y met, finit (son petit saut), puis revient au repos
  async function travail(a, ms = 2200, apres = 'repos') {
    if (!a || calme) return;
    a.etat('travaille'); await attendre(ms);
    a.etat('fini'); await attendre(1700);
    a.etat(apres);
  }
  // le regard d'un agent vers un point de l'écran (comme quand il suit la souris), tenu ms
  function regarderVers(a, x, y, ms = 1600) {
    if (!a || calme) return;
    const r = a.el.getBoundingClientRect(); if (!r.width) return;
    const vx = x - (r.left + r.width / 2), vy = y - (r.top + r.height * .45), d = Math.max(1, Math.hypot(vx, vy)), k = Math.min(1, d / 320);
    a.regarder(vx / d * 16 * k - a.Y.mil * .4, vy / d * 9 * k, ms);
  }
  const milieu = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

  // ---- 3. accueil, section 3 : les cases se cochent une à une, l'agent de chaque tâche s'y met puis finit.
  //      Une case cochée le reste (le bug de la note 230 : une boucle décochait une tâche au hasard, puis la recochait).
  //      L'activation se rejoue quand on revient sur le panneau, après en être sorti tout à fait : les cases sont remises à zéro
  //      hors de l'écran, jamais sous les yeux. Une seule séquence à la fois (le numéro du tour arrête l'ancienne).
  (() => {
    const pan = document.querySelector('.ap-taches'); if (!pan) return;
    const lis = [...pan.querySelectorAll('[data-ap-tache]')], ags = lis.map(agentDe), plus = [...pan.querySelectorAll('[data-ap-plus]')];
    // le petit logiciel : le même logo que dans la grille de la section 2
    pan.querySelectorAll('[data-logiciel]').forEach(sp => {
      const src = document.querySelector(`.a2-tuile[aria-label="${sp.dataset.logiciel}"] .a2-marque`);
      if (src) { const c = src.cloneNode(true); c.removeAttribute('class'); c.setAttribute('aria-hidden', 'true'); sp.appendChild(c); }
    });
    if (calme) { lis.concat(plus).forEach(li => li.classList.add('ap-fait')); return; }
    let tour = 0, etat = 'pret';                                   // pret (cases vides) → joue → fait ; « pret » seulement hors de l'écran
    const agsPlus = plus.map(agentDe);
    const remettre = () => { tour++; etat = 'pret'; lis.concat(plus).forEach(li => li.classList.remove('ap-fait')); ags.concat(agsPlus).forEach(a => a && a.etat('endormi')); };
    remettre();
    async function jouer(n) {
      etat = 'joue';
      await attendre(600);
      // note 239 : plus vite (environ 0,9 s par tâche, contre 1,5 s), toujours lisible ; puis les tâches derrière les têtes, dans le fondu
      const toutes = lis.map((li, i) => [li, ags[i], 650, 280]).concat(plus.map((li, i) => [li, agsPlus[i], 450, 150]));
      for (const [li, a, travail_, pause] of toutes) {
        if (n !== tour) return;
        a && a.etat('travaille');
        await attendre(travail_); if (n !== tour) return;
        li.classList.add('ap-fait');
        a && a.etat('fini');
        setTimeout(() => n === tour && a && a.etat('repos'), 1500);
        await attendre(pause);
      }
      etat = 'fait';
      // ensuite, tant qu'on reste là : de temps en temps, l'agent d'une tâche la refait ; sa case reste cochée
      for (;;) {
        await attendre(5200 + Math.random() * 3800); if (n !== tour) return;
        if (document.hidden) continue;
        const a = ags[Math.floor(Math.random() * ags.length)]; if (!a) continue;
        a.etat('travaille'); await attendre(1900); if (n !== tour) return;
        a.etat('fini'); await attendre(1700); if (n !== tour) return;
        a.etat('repos');
      }
    }
    suivreEcran(pan, dedans => { if (dedans && etat === 'pret') jouer(tour); }, '0px 0px -15% 0px');   // entré d'un peu : on le voit partir
    suivreEcran(pan, dedans => { if (!dedans && etat !== 'pret') remettre(); }, '0px');                // sorti tout à fait : remis à zéro
  })();

  // ---- 4. accueil, section 4 : un seul agent, caché derrière la puce ; de temps en temps il sort la tête en haut à droite, regarde à gauche
  //      (le câble qui part), puis vers les prises, puis vous, et se recache (note 233 : « en mode coucou »). Dès que la souris revient sur la
  //      section, il ressort (note 236), puis reprend son cycle. Au calme : la tête sortie, immobile.
  (() => {
    const c = document.querySelector('.ap-coucou'), sec = c && c.closest('[data-s4v2]'), a = agentDe(c);
    if (!c || !sec || !a) return;
    if (calme) { c.classList.add('ap-sort'); return; }
    const m = a.Y.mil * .4;
    let vu = false, lance = false, dehors = false, fin = 0, reveil = null;
    async function sortir() {
      if (dehors) return; dehors = true;
      c.classList.add('ap-sort'); a.regarder(-15 - m, 2, 1700);
      await attendre(1700); a.regarder(4 - m, 8, 1500);
      await attendre(1500); a.cligner(); a.regarder(-m, 0, 1300);
      await attendre(1300); c.classList.remove('ap-sort');
      await attendre(750); dehors = false; fin = performance.now();
    }
    // la souris revient sur la section (ou bouge près de la puce) : il ressort aussitôt
    sec.addEventListener('pointerenter', () => { if (vu && performance.now() - fin > 600) { sortir(); reveil && reveil(); } });
    sec.addEventListener('pointermove', ev => {
      if (!vu || dehors || performance.now() - fin < 2500) return;
      const p = sec.querySelector('.s4v2-puce'); if (!p) return;
      const r = p.getBoundingClientRect();
      if (Math.hypot(ev.clientX - (r.left + r.width / 2), ev.clientY - (r.top + r.height / 2)) < r.width * 1.6) { sortir(); reveil && reveil(); }
    }, { passive: true });
    suivreEcran(sec, async d => {
      vu = d; if (!d || lance) return; lance = true;
      await attendre(1400);
      for (;;) {
        if (!vu || document.hidden) { await attendre(1000); continue; }
        await sortir();
        // la pause du cycle : écourtée si la souris l'a déjà fait ressortir
        await new Promise(r => { const t = setTimeout(r, 5200 + Math.random() * 4200); reveil = () => { clearTimeout(t); reveil = null; setTimeout(r, 6000); }; });
        reveil = null;
      }
    });
  })();

  // ---- 6. accueil, « Pourquoi nous » : un petit saut quand la section arrive
  (() => {
    const s = document.querySelector('.ap-s6-ag'); const a = agentDe(s); if (!a || calme) return;
    let joue = false;
    suivreEcran(s, d => { if (d && !joue) { joue = true; setTimeout(() => a.sauter(), 900); } }, '0px 0px -20% 0px');
  })();

  // ---- « Le système », les métiers : au téléphone, quatre visibles, un fondu, puis « Voir plus » déplie le reste (note 236)
  (() => {
    const l = document.querySelector('.ap-doms-l'), bt = document.querySelector('.ap-voir-plus'); if (!l || !bt) return;
    l.classList.add('ap-replie'); bt.hidden = false;
    bt.addEventListener('click', () => { const o = l.classList.toggle('ap-ouvert'); bt.setAttribute('aria-expanded', String(o)); bt.textContent = o ? 'Voir moins' : 'Voir plus'; });
  })();

  // ---- « Le système », les trois façons de travailler avec eux (aucun câble, aucune barre : la grande mission lance ses agents,
  //      qui apparaissent à côté du chef, travaillent, finissent, puis repartent)
  (() => {
    const bloc = document.querySelector('.ap-facons'); if (!bloc) return;
    const conf = agentDe(bloc.querySelector('[data-facon=confiee] .ap-ag')), plan = agentDe(bloc.querySelector('[data-facon=planifiee] .ap-ag'));
    const heure = bloc.querySelector('.ap-horloge'), mis = bloc.querySelector('[data-facon=mission]');
    const chef = agentDe(mis && mis.querySelector('.ap-chef')), petits = mis ? [...mis.querySelectorAll('.ap-petit')] : [];
    if (calme) { plan && plan.etat('repos'); return; }
    mis && mis.classList.add('ap-mission-vit');                       // les petits agents attendent d'être lancés (invisibles)
    let vu = false, lance = false;
    suivreEcran(bloc, d => {
      vu = d; if (!d || lance) return; lance = true;
      // une tâche confiée : il s'y met, puis attend ton accord (sa petite feuille), puis c'est fini
      (async () => { const a = conf; if (!a) return; for (;;) {
        await attendre(1800); if (!vu) continue;
        a.etat('travaille'); await attendre(2600); a.etat('attend'); await attendre(3000); a.etat('fini'); await attendre(1800); a.etat('repos');
      } })();
      // une tâche planifiée : il dort ; à l'heure, l'horloge tourne, il se réveille, travaille, finit, se rendort
      (async () => { const a = plan; if (!a) return; for (;;) {
        await attendre(3400); if (!vu) continue;
        heure && heure.classList.add('ap-sonne'); await attendre(900); a.etat('travaille');
        await attendre(2600); a.etat('fini'); await attendre(1800); a.etat('endormi'); heure && heure.classList.remove('ap-sonne');
      } })();
      // une grande mission : le chef réfléchit, lance un agent puis l'autre, ils travaillent, finissent ; le chef a fini ; ils repartent
      (async () => { const a = chef; if (!a) return; for (;;) {
        await attendre(2000); if (!vu) continue;
        a.etat('reflechit'); await attendre(1500);
        a.etat('concentre');
        for (const p of petits) { p.classList.add('ap-lance'); await attendre(520); p.agent && p.agent.etat('travaille'); await attendre(200); }
        await attendre(2600);
        for (const p of petits) { p.agent && p.agent.etat('fini'); await attendre(220); }
        await attendre(700); a.etat('fini'); await attendre(1900);
        petits.forEach(p => { p.classList.remove('ap-lance'); });
        await attendre(500);
        a.etat('repos'); petits.forEach(p => p.agent && p.agent.etat('repos'));
      } })();
    });
  })();

  // ---- « Le système », les quatre temps (validés tels quels) : le même agent dans chaque carte, à chaque moment : il lit la mémoire,
  //      reçoit la tâche, travaille, puis rend le travail à valider (sa petite feuille) ; quand la fiche du site arrive dans une carte,
  //      son agent s'anime
  (() => {
    const sec = document.querySelector('[data-syc]'); if (!sec) return;
    const T = [...sec.querySelectorAll('[data-syc-t]')];
    const ETATS = ['reflechit', 'surpris', 'travaille', 'attend'];       // (« curieux », un œil plus grand, ressemblait à un défaut à 50 px)
    const poser = (t, k, ici) => { const a = agentDe(t.querySelector('.ap-syc-ag')); if (a) a.etat(ici ? ETATS[k] : (k === 3 && t.classList.contains('syc-on') && !calme ? 'fini' : 'repos')); };
    if (calme) { sec.classList.add('ap-syc-tous'); T.forEach((t, k) => { const a = agentDe(t.querySelector('.ap-syc-ag')); a && a.etat(ETATS[k] === 'surpris' ? 'reflechit' : ETATS[k]); }); return; }
    T.forEach((t, k) => {
      poser(t, k, t.classList.contains('syc-ici'));
      new MutationObserver(() => {
        const ici = t.classList.contains('syc-ici');
        if (ici === (t.dataset.apIci === '1')) return;
        t.dataset.apIci = ici ? '1' : '';
        const a = agentDe(t.querySelector('.ap-syc-ag')); if (!a) return;
        if (ici) a.etat(ETATS[k]);
        else if (k === 3) { a.etat('fini'); setTimeout(() => t.dataset.apIci !== '1' && a.etat('repos'), 1600); }
        else a.etat('repos');
      }).observe(t, { attributes: true, attributeFilter: ['class'] });
    });
  })();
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

/* Le système · l'outil de câble de la page (window.SyCable) : le dessin du moteur commun (js/cable-tresse.js : la vraie tresse, la vraie
   fiche, l'ombre basse), repris pour des courbes dont les points se CALCULENT (des droites, des coudes arrondis, des courbes de Bézier),
   comme js/rdv.js : aucune mesure de chemin SVG, et les points d'un câble sont calculés une fois (à l'ouverture et quand la taille change),
   jamais pendant le mouvement. Pour faire « se tracer » un câble, on redessine seulement une part de ces mêmes points.
     const e = SyCable.coudes([[x0, y0], [x1, y1], …], rayon)   → des morceaux
     const ech = SyCable.echantillons(e, 1)                       → les points, tous les 1 px, avec leur direction
     SyCable.tracer(SyCable.scene(canvas), ech, { largeur, jusqua, debut, fin, fondu, ombre })
   debut / fin : 'net' | 'fondu' | 'fiche'. Le fichier commence par « sy_0 » : il est assemblé avant les autres scripts de la page. */
(() => {
  const C = window.BemyiaCable;
  const S = window.SyCable = {};
  S.calme = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]fixe\b/.test(location.search);
  let TEX = null, FIC = null;
  S.pret = C && C.charger ? Promise.all([C.charger(C.TEXTURE), C.charger(C.FICHE.src)]).then(([t, f]) => { TEX = t; FIC = f; }) : Promise.reject(new Error('moteur absent'));
  S.pret.catch(() => {});
  S.longueurFiche = w => (C ? (C.FICHE.corps - C.FICHE.attache) / C.FICHE.cable : 3.1) * w;

  const bez = (p, t) => { const u = 1 - t; return { x: u * u * u * p[0] + 3 * u * u * t * p[2] + 3 * u * t * t * p[4] + t * t * t * p[6], y: u * u * u * p[1] + 3 * u * u * t * p[3] + 3 * u * t * t * p[5] + t * t * t * p[7] }; };
  // une ligne brisée aux coins arrondis (rayon r) : des droites et des courbes (le quart de cercle approché par une Bézier)
  S.coudes = (pts, r) => {
    const m = []; let a = pts[0];
    for (let i = 1; i < pts.length - 1; i++) {
      const v = pts[i], b = pts[i + 1];
      const l1 = Math.hypot(v[0] - a[0], v[1] - a[1]), l2 = Math.hypot(b[0] - v[0], b[1] - v[1]), k = Math.min(r, l1 / 2, l2 / 2);
      if (k < .5) { m.push([a[0], a[1], v[0], v[1]]); a = v; continue; }
      const p = [v[0] - (v[0] - a[0]) / l1 * k, v[1] - (v[1] - a[1]) / l1 * k], q = [v[0] + (b[0] - v[0]) / l2 * k, v[1] + (b[1] - v[1]) / l2 * k];
      if (Math.hypot(p[0] - a[0], p[1] - a[1]) > .1) m.push([a[0], a[1], p[0], p[1]]);
      const kk = .5523;
      m.push([p[0], p[1], p[0] + (v[0] - p[0]) * kk, p[1] + (v[1] - p[1]) * kk, q[0] + (v[0] - q[0]) * kk, q[1] + (v[1] - q[1]) * kk, q[0], q[1]]);
      a = q;
    }
    const z = pts[pts.length - 1]; m.push([a[0], a[1], z[0], z[1]]);
    return m;
  };
  // morceaux : [x0, y0, x1, y1] (une droite) ou [x0, y0, c1x, c1y, c2x, c2y, x1, y1] (une courbe) ; un point tous les `pas` px, avec sa direction
  S.echantillons = (morceaux, pas = 1) => {
    const fin = [];
    morceaux.forEach((m, k) => {
      const N = m.length === 8 ? 48 : 1;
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
  };
  // la toile à la taille de sa boîte (lue par l'appelant ou ici), × devicePixelRatio (2 au plus), vidée
  S.scene = (canvas, w, h) => {
    w = w ?? canvas.clientWidth; h = h ?? canvas.clientHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const ctx = canvas.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    return { canvas, ctx, dpr, w, h };
  };
  const fiche = (ctx, dpr, p, a, w) => {
    if (!FIC) return;
    const F = C.FICHE, sc = w / F.cable, c = Math.cos(a), s = Math.sin(a);
    ctx.save(); ctx.setTransform(dpr * c, dpr * s, -dpr * s, dpr * c, dpr * p.x, dpr * p.y);
    ctx.shadowColor = 'rgba(0,0,0,.2)'; ctx.shadowBlur = 5 * dpr; ctx.shadowOffsetY = 3 * dpr;
    ctx.drawImage(FIC, -F.attache * sc, -F.centre * sc, FIC.naturalWidth * sc, FIC.naturalHeight * sc);
    ctx.restore();
  };
  S.tracer = (scene, ech, o = {}) => {
    if (!TEX || !ech) return false;
    const { ctx, dpr } = scene, { pts, L } = ech, lg = typeof o.largeur === 'function' ? o.largeur : () => (o.largeur ?? 8), jusqua = Math.max(0, Math.min(1, o.jusqua ?? 1)), fondu = o.fondu ?? 40;
    const fin = L * jusqua; if (fin <= 0) return true;
    const n = pts.length - 1;
    const alpha = p => { let a = 1; if (o.debut === 'fondu') a *= Math.min(1, p.s / fondu); if (o.fin === 'fondu') a *= Math.min(1, (L - p.s) / (o.fonduFin ?? fondu)); if (o.opacite) a *= o.opacite(p); return Math.max(0, Math.min(1, a)); };
    // 1. l'ombre portée (basse, floue, légère) : la silhouette dessinée hors de la toile, seule son ombre retombe dessous
    if (o.ombre !== false) {
      const om = Object.assign({ y: 6, flou: 9, opacite: .16 }, o.ombre || {}), loin = scene.canvas.height + 400;
      ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.shadowColor = `rgba(0,0,0,${om.opacite})`; ctx.shadowBlur = om.flou * dpr; ctx.shadowOffsetY = (loin + om.y) * dpr;
      ctx.lineCap = 'round'; ctx.strokeStyle = '#000';
      for (let i = 0; i < n && pts[i].s < fin; i += 4) {
        const j = Math.min(n, i + 4); ctx.globalAlpha = alpha(pts[i]); ctx.lineWidth = lg(pts[i]) * .9;
        ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y - loin); ctx.lineTo(pts[j].x, pts[j].y - loin); ctx.stroke();
      }
      ctx.restore();
    }
    // 2. la tresse : une fine tranche de la texture à chaque pas, tournée selon la tangente
    const tw = TEX.naturalWidth, th = TEX.naturalHeight;
    let u = 0;
    ctx.save();
    for (let i = 0; i < n && pts[i].s < fin; i++) {
      const p = pts[i], q = pts[i + 1], len = q.s - p.s, w = lg(p), k = w / th, sw = Math.min(tw - 1, len / k), a = alpha(p);
      if (a > .002) {
        const c = Math.cos(p.a), s = Math.sin(p.a);
        ctx.setTransform(dpr * c, dpr * s, -dpr * s, dpr * c, dpr * p.x, dpr * p.y); ctx.globalAlpha = a;
        ctx.drawImage(TEX, Math.min(u, tw - sw), 0, sw, th, -.35, -w / 2, len + .7, w);
      }
      u += sw; if (u >= tw) u -= tw;
    }
    ctx.restore();
    // 3. les fiches : au bout (quand le câble est entier, ou au bout de la part tracée si `suivre`), au début
    if (o.fin === 'fiche') {
      if (jusqua >= 1) fiche(ctx, dpr, pts[n], pts[n].a, lg(pts[n]));
      else if (o.suivre) { const i = Math.max(0, Math.min(n, Math.round(n * jusqua))); fiche(ctx, dpr, pts[i], pts[i].a, lg(pts[i])); }
    }
    if (o.debut === 'fiche') fiche(ctx, dpr, pts[0], pts[0].a + Math.PI, lg(pts[0]));
    return true;
  };
  // une animation de 0 à 1 (adoucie) ; tout de suite 1 avec les animations réduites
  S.animer = (ms, delai, f) => new Promise(ok => {
    if (S.calme) { f(1); ok(); return; }
    setTimeout(() => {
      const t0 = performance.now();
      const pas = t => { const x = Math.min(1, (t - t0) / ms), k = x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; f(k); if (x < 1) requestAnimationFrame(pas); else ok(); };
      requestAnimationFrame(pas);
    }, delai);
  });
  // une place relative à une boîte (sans le décalage des animations d'apparition : offsetLeft/Top quand c'est possible)
  S.dans = (el, ref) => { const a = el.getBoundingClientRect(), b = ref.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height, r: a.right - b.left, b: a.bottom - b.top, cx: a.left - b.left + a.width / 2, cy: a.top - b.top + a.height / 2 }; };
})();

/* Le système · le bento (sections/sy_bento.py, css/sy_bento.css). Chaque carte joue sa scène quand elle entre à l'écran, puis la rejoue au
   survol (pas avant que la précédente soit finie). L'état sans classe est l'état final : sans script, ?fixe ou « réduire les animations »,
   tout est en place. Les câbles de « Environnements » sont calculés quand la taille change (jamais pendant le mouvement) et se tracent un à
   un quand la scène joue ; les écrans des portables suivent la taille de l'image (--k). */
(() => {
  const root = document.querySelector('[data-syb]'); if (!root) return;
  const S = window.SyCable;
  const calme = /[?&]fixe\b/.test(location.search) || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cartes = [...root.querySelectorAll('[data-syb-carte]')];
  const DUREE = 4500;

  // ---- les écrans des portables : la taille de dessin (1 200 px) ramenée à la largeur de l'image
  const port = root.querySelector('[data-syb-portables]');
  const echelle = () => { if (port && port.clientWidth) port.style.setProperty('--k', (port.clientWidth / 1200).toFixed(5)); };

  // ---- les câbles d'« Environnements » : de chaque port de la puce à sa tuile (en moulinet : haut, droite, bas, gauche)
  const env = root.querySelector('[data-syb-env]');
  const toile = env && env.querySelector('.syb-toile'), puce = env && env.querySelector('[data-syb-puce]');
  const tuiles = env ? [...env.querySelectorAll('[data-syb-tuile]')] : [];
  let geo = null, prog = tuiles.map(() => 1);
  function mesurer() {
    if (!env || !S || !env.clientWidth) { geo = null; return; }
    const P = S.dans(puce, env), w = Math.max(4.5, P.w * .06), lf = S.longueurFiche(w), r = 16;
    const cx = P.cx, cy = P.cy, e = P.w * .3;
    const T = tuiles.map(t => S.dans(t, env));
    const ch = [
      S.coudes([[cx, cy - e], [cx, T[0].cy], [T[0].x - lf + 1, T[0].cy]], r),
      S.coudes([[cx + e, cy], [T[1].cx, cy], [T[1].cx, T[1].y - lf + 1]], r),
      S.coudes([[cx, cy + e], [cx, T[2].cy], [T[2].r + lf - 1, T[2].cy]], r),
      S.coudes([[cx - e, cy], [T[3].cx, cy], [T[3].cx, T[3].y - lf + 1]], r),
    ];
    // la 4e tuile est à la hauteur du port : le câble y va tout droit
    if (Math.abs(T[3].cy - cy) < T[3].h / 2) ch[3] = [[cx - e, cy, T[3].r + lf - 1, cy]];
    geo = { w, ech: ch.map(m => S.echantillons(m, 1)), W: env.clientWidth, H: env.clientHeight };
  }
  function dessiner() {
    if (!geo || !toile) return;
    const sc = S.scene(toile, geo.W, geo.H);
    geo.ech.forEach((e, k) => { if (prog[k] > 0) S.tracer(sc, e, { largeur: geo.w, jusqua: prog[k], debut: 'net', fin: 'fiche', suivre: true, ombre: { y: 4, flou: 6, opacite: .3 } }); });
    tuiles.forEach((t, k) => t.classList.toggle('syb-attente', prog[k] < 1));
  }
  function brancher() {
    if (!geo || calme) return;
    prog = tuiles.map(() => 0); dessiner();
    let fini = 0;
    tuiles.forEach((_, k) => S.animer(650, 350 + k * 320, x => { prog[k] = x; if (!fini) { fini = requestAnimationFrame(() => { fini = 0; dessiner(); }); } }));
  }
  if (env && S) {
    S.pret.then(() => { mesurer(); dessiner(); }).catch(() => {});
    let tr = 0;
    const refaire = () => { cancelAnimationFrame(tr); tr = requestAnimationFrame(() => { echelle(); if (S) S.pret.then(() => { mesurer(); dessiner(); }).catch(() => {}); }); };
    if ('ResizeObserver' in window) { const ro = new ResizeObserver(refaire); ro.observe(env); if (port) ro.observe(port); }
    addEventListener('resize', refaire);
  }
  echelle();
  if (port && 'ResizeObserver' in window) new ResizeObserver(echelle).observe(port);

  // ---- jouer une scène : depuis son début ; une seule fois à la fois
  const depuis = new Map();
  function jouer(carte) {
    const t = performance.now();
    if (t - (depuis.get(carte) || -1e9) < DUREE) return;
    depuis.set(carte, t);
    carte.classList.remove('syb-joue'); void carte.offsetWidth; carte.classList.add('syb-joue');
    if (carte.dataset.sybCarte === 'env') brancher();
  }
  // ?gel=<ms> (pour une capture) : toutes les scènes jouent, puis s'arrêtent à cet instant
  const gel = new URLSearchParams(location.search).get('gel');
  if (gel !== null) {
    cartes.forEach(c => c.classList.add('syb-joue'));
    requestAnimationFrame(() => document.getAnimations().forEach(a => { const t = a.effect && a.effect.target; if (t && root.contains(t)) { a.pause(); a.currentTime = +gel; } }));
    return;
  }
  if (calme || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { io.unobserve(x.target); jouer(x.target); } }), { rootMargin: '0px 0px -18% 0px', threshold: 0 });
  cartes.forEach(c => { io.observe(c); c.addEventListener('mouseenter', () => jouer(c)); });
})();

/* Le système · à quoi il se connecte (sections/sy_connexions.py, css/sy_connexions.css). Un câble en tresse par famille de logiciels, du
   port de la puce à la première tuile de la famille, en un seul coude (haut : il monte puis va de côté ; droite : il va de côté puis monte
   ou descend…). Les points sont calculés quand la taille change. À l'entrée de la section : la vague des cases, puis chaque câble se
   branche et sa famille s'allume. ?fixe et « réduire les animations » : tout est en place. */
(() => {
  const sec = document.querySelector('[data-syx]'); if (!sec) return;
  const S = window.SyCable; if (!S) return;
  const grille = sec.querySelector('[data-syx-grille]'), toile = sec.querySelector('.syx-toile'), puce = sec.querySelector('[data-syx-puce]');
  const cibles = [...sec.querySelectorAll('[data-syx-cible]')];
  const familles = cibles.map(t => [...sec.querySelectorAll(`[data-syx-fam="${t.dataset.syxFam}"]`)]);
  let geo = null, prog = cibles.map(() => 1);

  function mesurer() {
    if (!grille.clientWidth) { geo = null; return; }
    const P = S.dans(puce, grille), w = Math.max(5, Math.min(9, P.w * .045)), lf = S.longueurFiche(w), e = P.w * .3, r = Math.min(22, P.w * .12);
    const ch = cibles.map(t => {
      const T = S.dans(t, grille), port = t.dataset.syxCible;
      if (port === 'haut' || port === 'bas') {
        const y0 = port === 'haut' ? P.cy - e : P.cy + e, x2 = T.cx < P.cx ? T.r + lf - 1 : T.x - lf + 1;
        return S.coudes([[P.cx, y0], [P.cx, T.cy], [x2, T.cy]], r);
      }
      const x0 = port === 'droite' ? P.cx + e : P.cx - e, y2 = T.cy < P.cy ? T.b + lf - 1 : T.y - lf + 1;
      return S.coudes([[x0, P.cy], [T.cx, P.cy], [T.cx, y2]], r);
    });
    geo = { w, ech: ch.map(m => S.echantillons(m, 1)), W: grille.clientWidth, H: grille.clientHeight };
  }
  function dessiner() {
    if (!geo) return;
    const sc = S.scene(toile, geo.W, geo.H);
    geo.ech.forEach((e, k) => { if (prog[k] > 0) S.tracer(sc, e, { largeur: geo.w, jusqua: prog[k], debut: 'net', fin: 'fiche', suivre: true, ombre: { y: 5, flou: 7, opacite: .2 } }); });
  }
  const regler = () => S.pret.then(() => { mesurer(); dessiner(); }).catch(() => {});
  regler();
  let tr = 0; const refaire = () => { cancelAnimationFrame(tr); tr = requestAnimationFrame(regler); };
  if ('ResizeObserver' in window) new ResizeObserver(refaire).observe(grille); else addEventListener('resize', refaire);
  addEventListener('load', refaire);

  if (S.calme || !('IntersectionObserver' in window)) return;
  sec.classList.add('syx-pret');
  prog = cibles.map(() => 0);
  const io = new IntersectionObserver(es => {
    if (!es.some(x => x.isIntersecting)) return;
    io.disconnect(); sec.classList.add('syx-vu');
    let img = 0;
    cibles.forEach((_, k) => S.animer(800, 600 + k * 380, x => {
      prog[k] = x; if (x >= 1) familles[k].forEach(t => t.classList.add('syx-on'));
      if (!img) img = requestAnimationFrame(() => { img = 0; dessiner(); });
    }));
    setTimeout(() => { sec.classList.remove('syx-pret', 'syx-vu'); }, 600 + cibles.length * 380 + 1600);
  }, { rootMargin: '0px 0px -20% 0px' });
  io.observe(grille);
})();

/* Le système · les quatre temps (sections/sy_cycle.py, css/sy_cycle.css). Une fiche voyage sur le câble ; quand elle entre dans une carte,
   ses prises passent au vert et elle y reste un instant ; après le quatrième temps, tout repart. Les points du câble sont calculés quand la
   taille change, jamais pendant le mouvement ; la fiche bouge en transform ; tout s'arrête hors de l'écran.
   La ligne à l'ordinateur : le câble est celui de la page (js/sy_fil.js) ; ici, seulement la fiche. Sinon, le câble est dessiné ici.
   ?fixe, « réduire les animations » : les quatre temps allumés, la fiche cachée. ?temps=N (avec ?fixe) : la fiche arrêtée dans la carte N. */
(() => {
  const sec = document.querySelector('[data-syc]'); if (!sec) return;
  const S = window.SyCable; if (!S) return;
  const forme = sec.dataset.syc, scene = sec.querySelector('[data-syc-scene]'), toile = sec.querySelector('.syc-toile'), fiche = sec.querySelector('[data-syc-fiche]');
  const T = [...sec.querySelectorAll('[data-syc-t]')];
  const Q = new URLSearchParams(location.search), fixeT = Q.has('temps') ? +Q.get('temps') : null;
  const VITESSE = .3, ARRET = 700, REPOS = 1300;      // px par ms ; l'arrêt dans chaque carte ; le repos avant de repartir
  let geo = null;

  const allumer = (n, ici) => T.forEach((t, k) => { t.classList.toggle('syc-on', k < n); t.classList.toggle('syc-ici', k === ici); });

  function mesurer() {
    const W = scene.clientWidth, H = scene.clientHeight; if (!W) { geo = null; return; }
    const ordi = innerWidth >= 1100, R = T.map(t => S.dans(t, scene));
    let m, dessine = true, fondu = 0;
    if (ordi && forme === 'ligne') {
      const y = R[0].cy; m = [[-10, y, W + 10, y]]; dessine = false;                      // le câble de la page passe ici
    } else if (ordi) {
      const st = getComputedStyle(scene), lw = parseFloat(st.getPropertyValue('--lw')) || 780, lh = parseFloat(st.getPropertyValue('--lh')) || 380;
      const cx = W / 2, y0 = parseFloat(st.getPropertyValue('--y0')) || 75;
      m = S.coudes([[cx, y0], [cx + lw / 2, y0], [cx + lw / 2, y0 + lh], [cx - lw / 2, y0 + lh], [cx - lw / 2, y0], [cx + .01, y0]], 72);
    } else {
      const x = R[0].cx; m = [[x, R[0].cy, x, R[R.length - 1].cy]];                     // d'une carte à l'autre, ses bouts cachés sous la première et la dernière
    }
    const ech = S.echantillons(m, 1);
    // les arrêts : le point du câble le plus proche du centre de chaque carte
    const arrets = R.map(r => { let b = 0, d = 1e9; ech.pts.forEach((p, i) => { const e = Math.hypot(p.x - r.cx, p.y - r.cy); if (e < d) { d = e; b = i; } }); return ech.pts[b].s; });
    geo = { ech, arrets, dessine, fondu, W, H, boucle: ordi && forme === 'boucle' };
  }
  function dessiner() {
    if (!toile) return;
    const sc = S.scene(toile, geo ? geo.W : 1, geo ? geo.H : 1);
    if (!geo || !geo.dessine) return;
    S.tracer(sc, geo.ech, { largeur: 9, debut: geo.fondu ? 'fondu' : 'net', fin: geo.fondu ? 'fondu' : 'net', fondu: geo.fondu, ombre: { y: 5, flou: 8, opacite: .16 } });
  }
  const placer = s => {
    const P = geo.ech.pts, i = Math.max(0, Math.min(P.length - 1, Math.round(s / (geo.ech.L || 1) * (P.length - 1))));
    fiche.style.transform = `translate(${P[i].x.toFixed(1)}px, ${P[i].y.toFixed(1)}px)`;
  };

  // ---- le voyage : une suite de trajets et d'arrêts, calculée sur la longueur du câble
  function programme() {
    const L = geo.ech.L, A = geo.arrets, pas = [];
    let s = geo.boucle ? 0 : 0, t = 0;
    const etapes = geo.boucle ? [0, A[1], A[2], A[3], L] : [0, A[0], A[1], A[2], A[3], L];
    for (let i = 1; i < etapes.length; i++) {
      const a = etapes[i - 1], b = etapes[i], d = Math.max(0, b - a) / VITESSE;
      pas.push({ t0: t, t1: t + d, a, b }); t += d;
      const k = geo.boucle ? i : i - 1;                                                     // la carte où la fiche arrive
      if (i < etapes.length - 1) { pas.push({ t0: t, t1: t + ARRET, a: b, b, carte: k }); t += ARRET; }
    }
    return { pas, duree: t + REPOS };
  }
  let prog = null, t0 = 0, raf = 0, vu = false;
  function image(now) {
    raf = 0; if (!geo || !vu) return;
    if (!prog) { prog = programme(); t0 = now; }
    const t = now - t0;
    if (t >= prog.duree) { t0 = now; allumer(geo.boucle ? 1 : 0, geo.boucle ? 0 : -1); raf = requestAnimationFrame(image); return; }
    const p = prog.pas.find(x => t < x.t1) || null;
    if (!p) { fiche.classList.remove('syc-va'); allumer(4, -1); }
    else {
      const k = Math.min(1, (t - p.t0) / Math.max(1, p.t1 - p.t0)), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      placer(p.a + (p.b - p.a) * e); fiche.classList.add('syc-va');
      const n = prog.pas.filter(x => x.carte !== undefined && x.t0 <= t).length + (geo.boucle ? 1 : 0);
      allumer(Math.min(4, n), p.carte !== undefined ? p.carte : -1);
    }
    raf = requestAnimationFrame(image);
  }
  const lancer = () => { if (!raf && vu && geo) raf = requestAnimationFrame(image); };

  function regler() { mesurer(); dessiner(); prog = null; if (S.calme) poser(); }
  function poser() {                                                                           // l'état fixe
    if (fixeT !== null && geo && geo.arrets[fixeT] !== undefined) { placer(geo.arrets[fixeT]); fiche.classList.add('syc-va'); allumer(fixeT + 1, fixeT); }
    else { fiche.classList.remove('syc-va'); allumer(4, -1); }
  }
  S.pret.then(() => {
    regler();
    if (S.calme) return;
    sec.classList.add('syc-anime');                                                           // les visuels des temps partent de leur état de départ
    // la boucle tourne quand la scène est vraiment à l'écran (1/12, note 161, point 36 : avant, 80 px avant l'écran ; au téléphone, où les
    // quatre cartes sont l'une sous l'autre, le premier temps se jouait sous l'écran) ; à chaque retour, elle repart du premier temps
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { vu = es.some(e => e.isIntersecting); if (vu) lancer(); else { cancelAnimationFrame(raf); raf = 0; } }, { rootMargin: '0px 0px -10% 0px' }).observe(scene);
    else { vu = true; lancer(); }
  }).catch(() => { allumer(4, -1); });
  if (S.calme) allumer(4, -1);
  let tr = 0; const refaire = () => { cancelAnimationFrame(tr); tr = requestAnimationFrame(() => S.pret.then(() => { regler(); lancer(); })); };
  if ('ResizeObserver' in window) new ResizeObserver(refaire).observe(scene); else addEventListener('resize', refaire);
})();

/* Le système · la tâche suivie (sections/sy_demo.py, css/sy_demo.css). Les trois temps avancent seuls : la barre verticale du temps en
   cours se remplit de vert (une animation CSS) ; à sa fin, le temps suivant ; en boucle. En pause hors de l'écran et au survol de la scène.
   Un clic (Entrée, Espace, ou les flèches au clavier) va droit à un temps et le joue plus vite. Les places du curseur et de la fiche
   volante sont lues au début d'un temps (une lecture, jamais pendant le mouvement).
   ?fixe ou « réduire les animations » : aucun défilement automatique ; ?etape=1|2|3 montre ce temps à sa fin (3 par défaut avec ?fixe).
   (1/12, note 161 : « ça bugue quand on clique sur chacune des tâches ». La cause : à chaque clic, le détail d'un temps se ferme et celui
   d'un autre s'ouvre en animant leur hauteur ; des clics rapprochés coupaient ces transitions, la colonne changeait de hauteur à chaque
   image, la fenêtre de droite montait et descendait, toute la page sous la section bougeait, et chaque changement de hauteur de la page
   faisait redessiner le câble de la page (ResizeObserver) : des images de 100 ms. Désormais la liste des temps a une hauteur fixe, mesurée
   au repos (à l'ouverture et quand la largeur change) : rien hors de la liste ne bouge plus quand on clique.
   Et la pause ne suit plus le focus d'un clic de souris (seulement celui du clavier) : un clic ne fige plus la barre.) */
(() => {
  const root = document.querySelector('[data-syd]'); if (!root) return;
  const fen = root.querySelector('[data-syd-fen]'), corps = root.querySelector('[data-syd-corps]'), ecran = root.querySelector('[data-syd-ecran]');
  const B = [...root.querySelectorAll('[data-syd-etape]')];
  const Q = new URLSearchParams(location.search), fixe = Q.has('fixe');
  const calme = fixe || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const liste = root.querySelector('.syd-etapes');
  let n = 0;

  // la hauteur de la liste des temps, au repos (le détail ouvert a une hauteur fixe : la même quel que soit le temps actif), posée une fois :
  // les détails qui s'ouvrent et se ferment ne changent plus la hauteur de la section ni de la page
  let largeur = 0, mesure = false;
  function caler() {
    mesure = false;
    if (!liste) return;
    largeur = innerWidth;
    root.classList.add('syd-cale'); liste.style.height = '';
    const h = liste.offsetHeight;
    root.classList.remove('syd-cale');
    liste.style.height = h + 'px';
  }

  function mesurer() {
    const R = corps.getBoundingClientRect(), r = el => el.getBoundingClientRect();
    const ch = r(corps.querySelector('.syd-change .syd-q') || corps.querySelector('.syd-change')), bt = r(corps.querySelector('[data-syd-bt]')), doc = r(corps.querySelector('[data-syd-doc]')), mem = r(corps.querySelector('.syd-mem-ico'));
    const v = {
      c0x: R.width * .55, c0y: R.height + 10, c1x: ch.left - R.left + Math.min(ch.width * .7, 60), c1y: ch.top - R.top + ch.height * .55,
      c2x: bt.left - R.left + bt.width * .62, c2y: bt.top - R.top + bt.height * .58,
      v0x: doc.left - R.left + doc.width * .5, v0y: doc.top - R.top + doc.height * .45, v1x: mem.left - R.left + mem.width / 2, v1y: mem.top - R.top + mem.height / 2 };
    Object.entries(v).forEach(([k, x]) => fen.style.setProperty('--' + k, x.toFixed(1) + 'px'));
  }
  function aller(k, vite, jouer = true) {
    n = (k + B.length) % B.length;
    B.forEach((b, i) => { const on = i === n; b.classList.toggle('syd-actif', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; });
    ecran.setAttribute('aria-labelledby', B[n].id);
    if (!mesure) { mesurer(); mesure = true; }   // (1/12) une lecture au repos, pas à chaque clic : rien ne change de place entre deux temps
    fen.dataset.e = String(n + 1);
    fen.style.setProperty('--v', vite ? '.5' : '1');
    fen.classList.remove('syd-joue');
    if (jouer) { void fen.offsetWidth; fen.classList.add('syd-joue'); }
    // la barre du temps : repart de zéro
    const i = B[n].querySelector('.syd-jauge i'); if (i) { i.style.animation = 'none'; void i.offsetWidth; i.style.animation = ''; }
  }

  // le clavier : les flèches passent d'un temps à l'autre (le motif des onglets)
  B.forEach((b, i) => {
    b.addEventListener('click', () => aller(i, true, !calme));
    b.addEventListener('keydown', ev => {
      const d = ev.key === 'ArrowDown' || ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowUp' || ev.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return; ev.preventDefault(); const j = (i + d + B.length) % B.length; B[j].focus(); aller(j, true, !calme);
    });
  });

  caler();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(caler);
  addEventListener('load', caler);
  let im = 0;
  addEventListener('resize', () => { if (innerWidth === largeur) return; cancelAnimationFrame(im); im = requestAnimationFrame(() => { caler(); mesurer(); mesure = true; }); }, { passive: true });

  if (calme) {
    root.classList.add('syd-fige');
    const k = Math.max(1, Math.min(3, parseInt(Q.get('etape') || '1', 10))) - 1;
    const gel = Q.get('gel');                                                     // ?gel=<ms> : la scène de ce temps, arrêtée à cet instant (une capture)
    const poser = () => { aller(k, false, gel !== null); if (gel !== null) requestAnimationFrame(() => document.getAnimations().forEach(a => { const t = a.effect && a.effect.target; if (t && fen.contains(t)) { a.pause(); a.currentTime = +gel; } })); };
    poser(); addEventListener('load', poser);
    return;
  }
  // la barre pleine : le temps suivant
  root.addEventListener('animationend', ev => { if (ev.animationName === 'syd-jauge' && B[n].contains(ev.target)) aller(n + 1, false); });
  // en pause hors de l'écran et au survol de la scène (la barre s'arrête ; la scène finit son geste)
  // (1/12) deux raisons distinctes : la souris sur la scène, le focus du clavier (un clic de souris donne aussi le focus au bouton : il ne
  // fige plus la barre une fois la souris partie)
  let dehors = true, survol = false, clavier = false;
  const maj = () => root.classList.toggle('syd-pause', dehors || survol || clavier);
  const grille = root.querySelector('.syd-grille');
  grille.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') { survol = true; maj(); } }, { passive: true });
  grille.addEventListener('pointerleave', () => { survol = false; maj(); }, { passive: true });
  root.addEventListener('focusin', ev => { let v = false; try { v = ev.target.matches(':focus-visible'); } catch (e) {} clavier = v; maj(); });
  root.addEventListener('focusout', ev => { if (!root.contains(ev.relatedTarget)) { clavier = false; maj(); } });
  maj();
  let parti = false;
  if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(x => {
    dehors = !x.isIntersecting; maj();
    if (x.isIntersecting && !parti) { parti = true; fen.classList.remove('syd-attente'); aller(0, false); }                    // la première fois : le premier temps joue depuis son début
  }), { rootMargin: '0px 0px 10% 0px' }).observe(ecran);                       // un peu avant qu'elle arrive : elle est déjà remplie (le jugement du 30/11)
  else { dehors = false; maj(); aller(0, false); }
  aller(0, false, false);

})();

/* Le système · la tâche suivie, les versions à curseurs C et D (sections/sy_demo_vc.py, sy_demo_vd.py ; css/sy_demo_v.css). Le même pas que la
   version en place (js/sy_demo.js) : la barre verticale du temps en cours se remplit de vert (une animation CSS) ; à sa fin, le temps suivant ;
   en boucle ; en pause hors de l'écran, au survol de la section et au focus du clavier. Un clic (Entrée, Espace, ou les flèches au clavier)
   va droit à un temps et le joue plus vite.
   La scène de droite ne mesure rien : ses places sont écrites dans le CSS ; le script ne pose que data-e (le temps) et .sydv-joue (le
   jouer depuis son début). La liste des temps a une hauteur fixe, mesurée au repos (à l'ouverture et quand la largeur change) : rien ne
   bouge hors d'elle au clic (le bug du 1/12).
   ?fixe ou « réduire les animations » : aucun défilement automatique, chaque temps montré à sa fin ; ?etape=1|2|3 choisit le temps ;
   ?etape=N&gel=<ms> arrête la scène de ce temps à cet instant (une capture). */
(() => {
  const root = document.querySelector('[data-sydv]'); if (!root) return;
  const scene = root.querySelector('[data-sydv-scene]'), ecran = root.querySelector('#syd-ecran'), liste = root.querySelector('.syd-etapes');
  const B = [...root.querySelectorAll('[data-syd-etape]')];
  if (!scene || !ecran || !B.length) return;
  const Q = new URLSearchParams(location.search), fixe = Q.has('fixe');
  const calme = fixe || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let n = 0;

  // la hauteur de la liste des temps, au repos (le détail ouvert a une hauteur fixe, la même quel que soit le temps actif)
  let largeur = 0;
  function caler() {
    if (!liste) return;
    largeur = innerWidth;
    root.classList.add('syd-cale'); liste.style.height = '';
    const h = liste.offsetHeight;
    root.classList.remove('syd-cale');
    liste.style.height = h + 'px';
  }

  function aller(k, vite, jouer = true) {
    n = (k + B.length) % B.length;
    B.forEach((b, i) => { const on = i === n; b.classList.toggle('syd-actif', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; });
    ecran.setAttribute('aria-labelledby', B[n].id);
    scene.dataset.e = String(n + 1);
    scene.style.setProperty('--v', vite ? '.5' : '1');
    scene.classList.remove('sydv-joue');
    if (jouer) { void scene.offsetWidth; scene.classList.add('sydv-joue'); }
    const i = B[n].querySelector('.syd-jauge i'); if (i) { i.style.animation = 'none'; void i.offsetWidth; i.style.animation = ''; }   // la barre repart de zéro
  }

  B.forEach((b, i) => {
    b.addEventListener('click', () => aller(i, true, !calme));
    b.addEventListener('keydown', ev => {
      const d = ev.key === 'ArrowDown' || ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowUp' || ev.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return; ev.preventDefault(); const j = (i + d + B.length) % B.length; B[j].focus(); aller(j, true, !calme);
    });
  });

  caler();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(caler);
  addEventListener('load', caler);
  let im = 0;
  addEventListener('resize', () => { if (innerWidth === largeur) return; cancelAnimationFrame(im); im = requestAnimationFrame(caler); }, { passive: true });

  if (calme) {
    root.classList.add('syd-fige');
    const k = Math.max(1, Math.min(3, parseInt(Q.get('etape') || '1', 10))) - 1;
    const gel = Q.get('gel');
    const poser = () => { aller(k, false, gel !== null); if (gel !== null) requestAnimationFrame(() => document.getAnimations().forEach(a => { const t = a.effect && a.effect.target; if (t && scene.contains(t)) { a.pause(); a.currentTime = +gel; } })); };
    poser(); addEventListener('load', poser);
    return;
  }
  // la barre pleine : le temps suivant
  root.addEventListener('animationend', ev => { if (ev.animationName === 'syd-jauge' && B[n].contains(ev.target)) aller(n + 1, false); });
  // la pause : la souris sur la section, le focus du clavier, ou la section hors de l'écran (la barre s'arrête ; la scène finit son geste)
  let dehors = true, survol = false, clavier = false;
  const maj = () => root.classList.toggle('syd-pause', dehors || survol || clavier);
  const grille = root.querySelector('.syd-grille');
  grille.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') { survol = true; maj(); } }, { passive: true });
  grille.addEventListener('pointerleave', () => { survol = false; maj(); }, { passive: true });
  root.addEventListener('focusin', ev => { let v = false; try { v = ev.target.matches(':focus-visible'); } catch (e) {} clavier = v; maj(); });
  root.addEventListener('focusout', ev => { if (!root.contains(ev.relatedTarget)) { clavier = false; maj(); } });
  maj();
  let parti = false;
  if ('IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(x => {
    dehors = !x.isIntersecting; maj();
    if (x.isIntersecting && !parti) { parti = true; aller(0, false); }      // la première fois : le premier temps joue depuis son début
  }), { rootMargin: '0px 0px 10% 0px' }).observe(ecran);
  else { dehors = false; maj(); aller(0, false); }
  aller(0, false, false);
})();

/* Le système · le câble de la page (note 154 : « on peut garder l'idée des câbles, c'est important » ; « il faut garder la même DA un peu
   sur les autres pages »).
   À l'ordinateur (1 100 px et plus), un seul câble en vraie tresse relie les sections, toujours dans la marge, jamais devant un texte :
   1. il sort de dessous le premier bloc noir (le haut de page et le bento), descend dans la marge de gauche, traverse les quatre temps
      (la version « ligne » : il passe dans les prises des quatre cartes) et passe sous le second bloc noir ;
   2. il ressort de dessous le second bloc noir, descend la marge de gauche le long de « à quoi il se connecte » et de la surcouche, et passe
      derrière le feuillage du rendez-vous, sur la ligne d'où sort le câble des créneaux (js/rdv.js) : on croit voir un seul câble
      (depuis le 1/12, note 161 : il entre dans le feuillage par le haut, à gauche, et rejoint la ligne caché dans la mousse).
   Les blocs noirs sont au-dessus des toiles (css/pages_systeme.css) : le câble passe derrière eux, net, jamais en fondu.
   (30/11, les derniers défauts) Il est dessiné par le moteur commun de la vraie tresse (js/cable-tresse.js, comme js/ac_fil.js sur
   « L'accompagnement »), à une épaisseur CONSTANTE : celle du câble du rendez-vous qu'il rejoint sous les feuilles (avant : 11 px, la tresse
   réduite paraissait lisse, puis il s'élargissait derrière le feuillage).
   Deux toiles, chacune juste autour de son tronçon ; leurs points sont calculés quand la taille change, jamais au défilement.
   Sous 1 100 px : aucun câble de page (la marge n'a plus que 24 px : un câble y longerait les textes) ; chaque section garde le sien, sans
   bout qui s'efface. */
(() => {
  const page = document.querySelector('[data-sy-page]'); if (!page) return;
  const noir1 = page.querySelector('[data-sy-noir="1"]'), noir2 = page.querySelector('[data-sy-noir="2"]');
  if (!noir1 || !noir2) return;
  const toiles = [0, 1].map(i => { const c = document.createElement('canvas'); c.className = 'syf-toile'; c.setAttribute('aria-hidden', 'true'); page.appendChild(c); return c; });
  const LARGEUR = 16, OMBRE = { y: 6, flou: 9, opacite: .17 }, f = v => v.toFixed(1);

  const boite = el => { const a = el.getBoundingClientRect(), b = page.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height, r: a.right - b.left, b: a.bottom - b.top }; };
  const vider = c => { c.style.width = '0px'; c.style.height = '0px'; };
  // une ligne brisée aux coins arrondis (rayon r), en chemin SVG : des droites et des quarts de cercle (une courbe de Bézier)
  function coudes(pts, r) {
    let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i - 1], v = pts[i], b = pts[i + 1];
      const l1 = Math.hypot(v[0] - a[0], v[1] - a[1]), l2 = Math.hypot(b[0] - v[0], b[1] - v[1]), k = Math.min(r, l1 / 2, l2 / 2);
      if (k < .5) { d += ` L ${f(v[0])} ${f(v[1])}`; continue; }
      const p = [v[0] - (v[0] - a[0]) / l1 * k, v[1] - (v[1] - a[1]) / l1 * k], q = [v[0] + (b[0] - v[0]) / l2 * k, v[1] + (b[1] - v[1]) / l2 * k], kk = .5523;
      d += ` L ${f(p[0])} ${f(p[1])} C ${f(p[0] + (v[0] - p[0]) * kk)} ${f(p[1] + (v[1] - p[1]) * kk)}, ${f(q[0] + (v[0] - q[0]) * kk)} ${f(q[1] + (v[1] - q[1]) * kk)}, ${f(q[0])} ${f(q[1])}`;
    }
    const z = pts[pts.length - 1];
    return d + ` L ${f(z[0])} ${f(z[1])}`;
  }
  // la toile juste autour du tronçon (M : la marge pour l'épaisseur et l'ombre), puis le tracé en coordonnées de la toile
  function tracer(C, c, pts, r, o, M) {
    const W = page.clientWidth, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const bx = Math.floor(Math.max(0, Math.min(...xs) - M)), by = Math.floor(Math.min(...ys) - M);
    const bw = Math.ceil(Math.min(W, Math.max(...xs) + M) - bx), bh = Math.ceil(Math.max(...ys) + M - by);
    Object.assign(c.style, { left: bx + 'px', top: by + 'px', width: bw + 'px', height: bh + 'px' });
    C.tracer(C.preparer(c), coudes(pts.map(p => [p[0] - bx, p[1] - by]), r), o);
  }

  let cle = '';
  function dessiner(C) {
    if (innerWidth < 1100) { cle = ''; toiles.forEach(vider); return; }
    // une seule lecture des places ; rien n'est redessiné si elles n'ont pas bougé (une ligne de texte qui s'ouvre plus haut, par exemple)
    const fg0 = document.querySelector('[data-rdv-c] .rdv-fg'), t0 = page.querySelector('[data-syc-liste] [data-syc-t]');
    const k = [page.clientWidth, boite(noir1).b, boite(noir2).y, boite(noir2).b, t0 ? boite(t0).y : 0, fg0 ? boite(fg0.closest('[data-rdv-c]')).y + fg0.offsetTop + '/' + fg0.offsetWidth + '/' + fg0.offsetHeight : 0].map(v => typeof v === 'number' ? v.toFixed(1) : v).join(',');
    if (k === cle) return; cle = k;
    const W = page.clientWidth, contenu = Math.min(W - 96, 1160), bord = (W - contenu) / 2;
    const xl = Math.max(20, Math.round(bord / 2)), xr = W - xl, R = Math.min(64, Math.max(30, bord * .45));
    const n1 = boite(noir1), n2 = boite(noir2);
    const rdv = document.querySelector('[data-rdv-c]'), fg = rdv && rdv.querySelector('.rdv-fg');
    const ligne = ((fg && fg.dataset.ligne) || '0.371 0.605 0.5296 0.0439').split(' ').map(Number);
    // l'épaisseur : celle du câble du rendez-vous (sa part de la largeur du feuillage, comme js/rdv.js), la même sur tout le câble
    const larg = fg && fg.offsetWidth ? Math.max(12, Math.min(22, ligne[3] * fg.offsetWidth)) : LARGEUR, M = larg + 40;
    // 1. du premier bloc noir au second, par les quatre temps
    const cycle = page.querySelector('[data-syc]'), liste = cycle && cycle.querySelector('[data-syc-liste]');
    let p1;
    if (cycle && cycle.dataset.syc === 'ligne' && liste) {
      const t = boite(liste.querySelector('[data-syc-t]')), y = t.y + t.h / 2;
      p1 = [[xl, n1.b - 60], [xl, y], [xr, y], [xr, n2.y + 60]];
    } else p1 = [[xl, n1.b - 60], [xl, n2.y + 60]];
    tracer(C, toiles[0], p1, R, { largeur: larg, debut: 'net', fin: 'net', ombre: OMBRE }, M);
    // 2. du second bloc noir au feuillage du rendez-vous : il rejoint la ligne du câble des créneaux sous les feuilles, et s'efface avant
    //    l'endroit où ce câble en sort (à la même épaisseur : on croit voir un seul câble)
    let p2;
    if (rdv && fg && fg.offsetWidth) {
      const r = boite(rdv), [X0, X1, YL] = ligne;
      const fx = r.x + fg.offsetLeft + X0 * fg.offsetWidth, sortie = r.x + fg.offsetLeft + X1 * fg.offsetWidth, fy = r.y + fg.offsetTop + YL * fg.offsetHeight;
      // (1/12, note 161, point 24 : « il devrait passer à gauche dans les feuillages pour ressortir ensuite avec le câble qui suit notre
      // souris […] là, du coup, il se coupe ») : il ne descend plus tout droit jusqu'à la ligne des créneaux, où il tournait à angle droit
      // devant les feuilles. Dès le haut du feuillage, il passe à gauche dans la mousse (18 px avant l'abscisse où commence le câble du
      // rendez-vous : là, les feuilles le cachent à toutes les largeurs),
      // y descend, caché, rejoint sa ligne et s'efface sur 22 px, sous les feuilles, avant tout endroit où le câble du rendez-vous peut
      // tourner (js/rdv.js : jamais avant le début de sa ligne + 20 px) : on ne voit qu'un câble, qui ressort des feuilles.
      const xa = Math.min(xl, fx - 18), yb = r.y + fg.offsetTop + fg.offsetHeight * .2, fin = fx + 20;
      p2 = xa < xl - 1 && yb < fy - 2 * R ? [[xl, n2.b - 60], [xl, yb], [xa, yb], [xa, fy], [fin, fy]] : [[xl, n2.b - 60], [xl, fy], [Math.max(xl + 30, fin), fy]];
      tracer(C, toiles[1], p2, R, { largeur: larg, debut: 'net', fin: 'fondu', fondu: 22, ombre: OMBRE }, M);
    } else {
      p2 = [[xl, n2.b - 60], [xl, n2.b + 600]];
      tracer(C, toiles[1], p2, R, { largeur: larg, debut: 'net', fin: 'fondu', fondu: 60, ombre: OMBRE }, M);
    }
  }
  // le moteur est écrit plus loin dans le même paquet de scripts (js/cable-tresse.js) : on l'attend
  setTimeout(() => {
    const C = window.BemyiaCable; if (!C || !C.pret) return;
    let im = 0;
    const refaire = () => { cancelAnimationFrame(im); im = requestAnimationFrame(() => C.pret.then(() => dessiner(C)).catch(() => {})); };
    refaire();
    if ('ResizeObserver' in window) { const ro = new ResizeObserver(refaire); ro.observe(page); ro.observe(document.documentElement); }
    addEventListener('resize', refaire); addEventListener('load', refaire);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refaire);
  }, 0);
})();

/* Le système · la surcouche (sections/sy_surcouche.py, css/sy_surcouche.css).
   a : vos logiciels se posent, puis les trois couches de la puce par-dessus, quand la scène est aux deux tiers à l'écran ; elle se rejoue
       au survol, au toucher et au clavier (1/12, note 161).
   b : chaque service fait monter une tâche de plus vers « Confié au système », à son propre rythme, jusqu'à son arrivée (jamais toutes) ;
       un temps de repos, puis tout redescend et recommence. Tout s'arrête hors de l'écran.
   Sans script, ?fixe ou « réduire les animations » : l'état d'arrivée, tel qu'il est écrit dans la page. */
(() => {
  const sec = document.querySelector('[data-sys]'); if (!sec) return;
  const calme = /[?&]fixe\b/.test(location.search) || matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (calme || !('IntersectionObserver' in window)) return;

  const scene = sec.querySelector('[data-sys-scene]');
  if (scene) {
    // (1/12, note 161) elle part quand la scène est bien à l'écran (aux deux tiers, pas dès qu'un bord entre) ; avant, rien n'est posé
    // (.sys-attente) ; elle se joue une seule fois, puis reste à son état final.
    let joue = false, fini = 0;
    scene.classList.add('sys-attente');
    const jouer = () => {
      if (joue) return;
      joue = true; clearTimeout(fini);
      scene.classList.remove('sys-joue'); void scene.offsetWidth;            // une lecture, une seule fois par relecture
      scene.classList.remove('sys-attente'); scene.classList.add('sys-joue');
      fini = setTimeout(() => { joue = false; }, 4400);                       // la fin de la dernière couche (css/sy_surcouche.css)
    };
    let parti = false;
    const io = new IntersectionObserver(es => es.forEach(x => {
      if (parti || !x.isIntersecting) return;
      if (x.intersectionRatio >= .66 || x.intersectionRect.height >= innerHeight * .6) { parti = true; io.disconnect(); jouer(); }
    }), { threshold: [0, .2, .4, .5, .6, .66, .75, .9, 1] });
    io.observe(scene);
    // (note 166 : « L'animation pour la surcouche doit se faire que une seule fois ») : plus de relecture au survol, au toucher ni au clavier
    return;
  }
  const carte = sec.querySelector('[data-sys-carte]'); if (!carte) return;
  const S = [...carte.querySelectorAll('[data-sys-service]')].map(el => ({ t: [...el.querySelectorAll('.sys-tache')], fin: +el.dataset.fin, rythme: +el.dataset.rythme, n: 0, acc: 0 }));
  const poser = s => s.t.forEach((x, j) => x.classList.toggle('sys-haut', j < s.n));
  let on = false, raf = 0, prec = 0, repos = 0;
  const depart = () => S.forEach(s => { s.n = 0; s.acc = 0; poser(s); });
  function image(now) {
    raf = 0; if (!on) return;
    const dt = prec ? Math.min(100, now - prec) : 0; prec = now;
    if (repos > 0) { repos -= dt; if (repos <= 0) { depart(); repos = -1100; } }
    else if (repos < 0) { repos += dt; if (repos >= 0) repos = 0; }
    else {
      S.forEach(s => { if (s.n < s.fin) { s.acc += dt; if (s.acc >= s.rythme) { s.acc = 0; s.n++; poser(s); } } });
      if (S.every(s => s.n >= s.fin)) repos = 2800;
    }
    raf = requestAnimationFrame(image);
  }
  let parti = false;
  new IntersectionObserver(es => es.forEach(x => {
    on = x.isIntersecting;
    if (on) { if (!parti) { parti = true; depart(); } prec = 0; if (!raf) raf = requestAnimationFrame(image); }
    else { cancelAnimationFrame(raf); raf = 0; }
  }), { rootMargin: '0px 0px -15% 0px' }).observe(carte);
})();
