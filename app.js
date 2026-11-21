// =====================================================================
//  TEKO.DEV — logique du portfolio (design "Nocturne")
//  Port vanilla du prototype : données, estimateur interactif, effets de
//  scroll (texte découpé, mots épinglés, galerie horizontale, cartes
//  empilées), lueur curseur, reveal, fetch CMS, fond VFX.
// =====================================================================
(function () {
  'use strict';

  // ------------------------------------------------------------------
  //  DONNÉES
  // ------------------------------------------------------------------
  const SERVICES = [
    { icon: 'ph-browser', est: 'vitrine', title: 'Site vitrine', plain: "Un site clair et rapide pour présenter ton activité et être trouvé sur Google.", tags: ['Next.js', 'WordPress'] },
    { icon: 'ph-shopping-cart', est: 'ecommerce', title: 'E-commerce', plain: "Une boutique en ligne pour vendre tes produits, avec paiement sécurisé et gestion des commandes.", tags: ['WooCommerce', 'Next.js', 'Stripe'] },
    { icon: 'ph-app-window', est: 'webapp', title: 'Application web sur mesure', plain: "Un outil en ligne conçu pour ton besoin : espace client, plateforme, logiciel métier.", tags: ['React', 'Node.js', 'Symfony', 'PostgreSQL'] },
    { icon: 'ph-device-mobile', est: 'mobile', title: 'Application mobile', plain: "Une appli pour iPhone et Android à partir d'un seul développement.", tags: ['React Native'] },
    { icon: 'ph-arrows-clockwise', est: 'refonte', title: 'Refonte / optimisation', plain: "Ton site actuel modernisé : nouveau design, chargement plus rapide, meilleur affichage sur mobile.", tags: ['Performance', 'UX'] },
    { icon: 'ph-note-pencil', est: 'vitrine', title: 'Intégration WordPress', plain: "Un site que tu peux modifier toi-même, sans toucher au code.", tags: ['WordPress', 'Elementor'] },
    { icon: 'ph-magnifying-glass', est: null, title: 'SEO technique', plain: "Les réglages techniques qui aident ton site à remonter dans les résultats de recherche.", tags: ['Balisage', 'Vitesse'] },
    { icon: 'ph-shield-check', est: null, title: 'Maintenance & hébergement', plain: "Mises à jour, sauvegardes et surveillance : ton site reste en ligne et sécurisé.", tags: ['Docker', 'CI/CD'] }
  ];
  const SKILLS = [
    { icon: 'ph-code', title: 'Web Full-Stack', desc: "Développement web full-stack, du design à la logique serveur.", tags: ['React.js', 'Next.js', 'TypeScript', 'Node.js', 'PHP / Symfony', 'Tailwind CSS'] },
    { icon: 'ph-device-mobile', title: 'Mobile & CMS', desc: "Création d'application cross-platform performantes et sites vitrines et e-commerce optimisés.", tags: ['React Native', 'WordPress', 'WooCommerce', 'Elementor'] },
    { icon: 'ph-database', title: 'Base de donnée', desc: "APIs scalables, authentification forte et bases de données.", tags: ['PostgreSQL', 'MySQL', 'Supabase'] },
    { icon: 'ph-terminal-window', title: 'Ops', desc: "Versioning, intégration et déploiement continu, conteneurisation des applications.", tags: ['Git', 'Github', 'Github Action', 'CI/CD', 'Docker'] }
  ];
  const PASSIONS = ['Dev Jeux Vidéo (Unity, C#)', 'Astronomie & Aérospatiale', 'Intelligence Artificielle'];
  const MANIFESTO = [['Idée', "Tu m'expliques tes idées et j'analyse tes besoins."], ['Conception', "Je conçois la solution et je la valide avec toi."], ['Code', "Je développe ton site ou ton appli, tu suis l'avancée."], ['En ligne', "Je mets en ligne et je reste disponible après."]];
  const MEDIA = 'https://jhyipwupiwacqjrczsna.supabase.co/storage/v1/object/public/';
  const FALLBACK_PROJECTS = [
    { titre: 'Centauri', index: 1, category: 'Web', acces_url: 'https://centauri-ai.fr', description: "Plateforme SaaS d'orchestration d'IA générative : un studio unique pour créer du texte, des images, des vidéos et de l'audio avec les meilleurs modèles du marché. Paiement à l'usage en euros, devis en temps réel avant chaque génération, espace d'administration complet (utilisateurs, crédits, tarifs, support) et facturation Stripe. Développé avec Next.js, Supabase et Stripe.", image_url: MEDIA + 'medias/projet_1783788391647_n4x19akhnen.png', video_url: MEDIA + 'medias/projet_video_1783788224709_2f4cpevpdm6.mp4' },
    { titre: 'Nyrvanah', index: 2, category: 'Web', acces_url: 'https://www.nyrvanah.fr/', description: "Une boutique e-commerce pour une marque de vêtement", image_url: MEDIA + 'medias/projet_1759393821052_avinzygq6m.png', video_url: MEDIA + 'medias/projet_video_1763056529961_c2mkw38urc6.mp4' },
    { titre: 'Jardin Enchanté', index: 3, category: 'Web', acces_url: 'https://jardin-enchante.vercel.app/', source_url: 'https://github.com/Teko13/jardin_enchante', description: "Un site e-commerce de vente de fleure créer en next.js avec intégration complet de solution de paiement stripe, et gestion de panier", image_url: MEDIA + 'medias/projet_1759393860699_0bwkddcxq9as.png', video_url: MEDIA + 'medias/projet_video_1763056372243_o3iebo4q4rh.mp4' },
    { titre: 'CertiScan', index: 4, category: 'Web', acces_url: 'https://certiscan-one.vercel.app/', description: "Application web de vérification de l'authenticité des documents administratifs français via les codes QR 2D-Doc. CertiScan extrait et décode automatiquement les données certifiées (nom, date, référence), puis valide la signature numérique pour confirmer qu'un document est authentique.", image_url: MEDIA + 'medias/projet_1762798198091_4zmherm1qm.png', video_url: MEDIA + 'medias/projet_video_1763037144761_gfme1i2dv3q.mp4' }
  ];
  const FALLBACK_PARCOURS = [
    { obtenu_en: '2024-05-15', titre: 'Titre RNCP niveau 6 (Bac +3/4) - Développeur concepteur logiciel', ecole: 'Openclassrooms', diplome_pdf_url: MEDIA + 'docs/diplome_1756508299697_zdti1klvij.pdf' },
    { obtenu_en: '0022-11-30', titre: 'Titre RNCP niveau 5 (Bac +2) - Développeur intégrateur web', ecole: 'Openclassrooms', diplome_pdf_url: MEDIA + 'docs/diplome_1756508732732_v2m2xdyvut.pdf' }
  ];
  const EST = {
    type: [
      { id: 'vitrine', label: 'Site vitrine', desc: 'Présenter ton activité', icon: 'ph-browser', min: 500, max: 1500, days: 8 },
      { id: 'ecommerce', label: 'Boutique en ligne', desc: 'Vendre tes produits', icon: 'ph-shopping-cart', min: 500, max: 3500, days: 20 },
      { id: 'webapp', label: 'Application web', desc: 'Un outil sur mesure', icon: 'ph-app-window', min: 3500, max: 6000, days: 30 },
      { id: 'mobile', label: 'Application mobile', desc: 'iPhone et Android', icon: 'ph-device-mobile', min: 4500, max: 8000, days: 40 },
      { id: 'refonte', label: 'Refonte', desc: 'Moderniser un site existant', icon: 'ph-arrows-clockwise', min: 700, max: 1400, days: 7 }
    ],
    size: [
      { id: 's', label: 'Petit', desc: '1 à 3 pages', icon: 'ph-file', min: 0, max: 0, days: 0 },
      { id: 'm', label: 'Moyen', desc: '4 à 8 pages', icon: 'ph-files', min: 400, max: 800, days: 4 },
      { id: 'l', label: 'Grand', desc: '9 à 15 pages', icon: 'ph-stack', min: 1000, max: 1800, days: 9 },
      { id: 'xl', label: 'Très grand', desc: 'Plus de 15 pages', icon: 'ph-stack-plus', min: 2000, max: 3500, days: 16 }
    ],
    feat: [
      { id: 'contact', label: 'Formulaire de contact', desc: 'Recevoir des messages', icon: 'ph-envelope-simple', min: 100, max: 200, days: 1 },
      { id: 'blog', label: 'Blog / actualités', desc: 'Publier des articles', icon: 'ph-newspaper', min: 300, max: 500, days: 3 },
      { id: 'pay', label: 'Paiement en ligne', desc: 'Encaisser par carte', icon: 'ph-credit-card', min: 600, max: 1000, days: 5 },
      { id: 'users', label: 'Comptes utilisateurs', desc: 'Inscription et connexion', icon: 'ph-user-circle', min: 500, max: 900, days: 5 },
      { id: 'booking', label: 'Réservation', desc: 'Prise de rendez-vous', icon: 'ph-calendar-check', min: 500, max: 900, days: 4 },
      { id: 'i18n', label: 'Plusieurs langues', desc: 'Site traduit', icon: 'ph-translate', min: 300, max: 600, days: 3 },
      { id: 'admin', label: 'Espace admin', desc: 'Gérer ton contenu toi-même', icon: 'ph-sliders-horizontal', min: 600, max: 1200, days: 6 },
      { id: 'notif', label: 'Notifications', desc: 'E-mails ou alertes mobiles', icon: 'ph-bell', min: 300, max: 600, days: 3 },
      { id: 'map', label: 'Carte', desc: 'Localiser des lieux', icon: 'ph-map-pin', min: 200, max: 400, days: 2 },
      { id: 'api', label: 'Connexion à un outil', desc: 'Relier un logiciel existant', icon: 'ph-plugs-connected', min: 400, max: 900, days: 4 }
    ],
    design: [
      { id: 'simple', label: 'Simple et efficace', desc: 'Une base éprouvée, à tes couleurs', icon: 'ph-layout', k: 1 },
      { id: 'custom', label: 'Sur mesure', desc: 'Un design unique pour ta marque', icon: 'ph-paint-brush', k: 1.25 },
      { id: 'motion', label: 'Sur mesure + animations', desc: 'Avec des effets comme sur ce site', icon: 'ph-sparkle', k: 1.5 }
    ],
    extra: [
      { id: 'seo', label: 'Référencement (SEO)', desc: 'Être mieux placé sur Google', icon: 'ph-magnifying-glass', min: 250, max: 450, days: 2 },
      { id: 'textes', label: 'Rédaction des textes', desc: 'Je rédige le contenu avec toi', icon: 'ph-pencil-line', min: 300, max: 600, days: 3 },
      { id: 'maint', label: 'Maintenance', desc: 'Mises à jour et sauvegardes', icon: 'ph-shield-check', monthly: '40 à 80 € / mois' }
    ],
    delai: [
      { id: 'normal', label: "Pas d'urgence", desc: 'Délai standard', icon: 'ph-calendar-blank', k: 1, t: 1 },
      { id: 'urgent', label: 'Urgent', desc: 'Livraison accélérée', icon: 'ph-lightning', k: 1.2, t: .7 }
    ]
  };
  const STEPS = [
    { title: "C'est quoi, ton projet ?", hint: "Choisis ce qui s'en rapproche le plus.", groups: [{ key: 'type' }] },
    { title: 'Quelle taille ?', hint: 'Une page = un écran différent (accueil, contact, fiche produit…).', groups: [{ key: 'size' }] },
    { title: "Qu'est-ce qu'il doit savoir faire ?", hint: 'Ajoute autant de blocs que tu veux.', groups: [{ key: 'feat', multi: true }] },
    { title: 'Quel niveau de design ?', hint: "L'apparence et le niveau de finition.", groups: [{ key: 'design' }] },
    { title: 'Dernières options', hint: 'Facultatif.', groups: [{ key: 'extra', multi: true, label: 'En plus' }, { key: 'delai', label: "C'est pour quand ?" }] }
  ];
  const A = 'var(--color-accent)';
  const eur = n => Math.round(n).toLocaleString('fr-FR');
  const find = (k, id) => EST[k].find(o => o.id === id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cl = x => Math.max(0, Math.min(1, x));
  const pad2 = i => String(i + 1).padStart(2, '0');

  // ------------------------------------------------------------------
  //  ÉTAT
  // ------------------------------------------------------------------
  const state = {
    svc: 0, step: 0,
    sel: { type: null, size: null, feat: {}, design: null, extra: {}, delai: 'normal' },
    shown: { min: 0, max: 0 },
    projects: FALLBACK_PROJECTS, parcours: FALLBACK_PARCOURS,
    stacked: window.innerWidth < 760
  };
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);

  // ------------------------------------------------------------------
  //  ESTIMATEUR — calcul
  // ------------------------------------------------------------------
  function calc(sel) {
    const type = find('type', sel.type); if (!type) return { min: 0, max: 0, wMin: 0, wMax: 0 };
    let min = type.min, max = type.max, days = type.days;
    const add = o => { if (o && o.min != null) { min += o.min; max += o.max; days += o.days; } };
    add(find('size', sel.size)); EST.feat.forEach(f => sel.feat[f.id] && add(f));
    const d = find('design', sel.design) || { k: 1 }; min *= d.k; max *= d.k; days *= d.k;
    EST.extra.forEach(f => sel.extra[f.id] && add(f));
    const u = find('delai', sel.delai) || { k: 1, t: 1 }; min *= u.k; max *= u.k; days *= u.t;
    const wMin = Math.max(1, Math.round(days / 5));
    return { min: Math.round(min / 50) * 50, max: Math.round(max / 50) * 50, wMin, wMax: wMin + Math.max(1, Math.round(wMin * .35)) };
  }
  let _tw = 0;
  function tweenTo(t) {
    cancelAnimationFrame(_tw);
    const from = { ...state.shown }, t0 = performance.now();
    if (reduce) { state.shown = { min: t.min, max: t.max }; updatePrice(); return; }
    const tick = now => {
      const p = Math.min(1, (now - t0) / 550), e = 1 - Math.pow(1 - p, 3);
      state.shown = { min: from.min + (t.min - from.min) * e, max: from.max + (t.max - from.max) * e };
      updatePrice();
      if (p < 1) _tw = requestAnimationFrame(tick);
    };
    _tw = requestAnimationFrame(tick);
  }
  let _adv = 0;
  function pick(g, id) {
    const sel = state.sel;
    if (g.multi) sel[g.key] = { ...sel[g.key], [id]: !sel[g.key][id] }; else sel[g.key] = id;
    tweenTo(calc(sel)); renderEstimator();
    clearTimeout(_adv);
    const st = STEPS[state.step];
    if (!g.multi && st.groups.length === 1 && state.step < STEPS.length - 1) {
      _adv = setTimeout(() => { state.step = Math.min(STEPS.length - 1, state.step + 1); renderEstimator(); }, 420);
    }
  }
  function goEstimate(typeId) {
    if (typeId) { state.sel.type = typeId; state.step = 1; tweenTo(calc(state.sel)); renderEstimator(); }
    const el = $('estimateur'); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: 'smooth' });
  }

  // ------------------------------------------------------------------
  //  ESTIMATEUR — rendu
  // ------------------------------------------------------------------
  const priceOf = (k, o) => k === 'type' ? `dès ${eur(o.min)} €` : o.monthly ? `+ ${o.monthly}` : o.k != null ? (o.k > 1 ? `+ ${Math.round((o.k - 1) * 100)} %` : 'inclus') : o.max ? `+ ${eur(o.min)} à ${eur(o.max)} €` : 'inclus';
  const isOn = (g, id) => g.multi ? !!state.sel[g.key][id] : state.sel[g.key] === id;
  const priceText = () => state.sel.type ? `${eur(state.shown.min)} – ${eur(state.shown.max)} €` : '— €';
  let _priceEls = [];
  function updatePrice() { const t = priceText(); _priceEls.forEach(el => el.textContent = t); }

  function optButton(g, o) {
    const on = isOn(g, o.id);
    const ic = on ? A : 'var(--color-neutral-400)';
    const mark = on ? 'ph-check-circle' : g.multi ? 'ph-plus' : 'ph-circle';
    const bg = on ? 'color-mix(in srgb, var(--color-accent) 9%, var(--color-bg))' : 'color-mix(in srgb, var(--color-bg) 70%, transparent)';
    const ring = on ? `0 0 0 1.5px ${A}, 0 0 26px color-mix(in srgb, ${A} 22%, transparent)` : '0 0 0 1px var(--color-neutral-800)';
    return `<button class="est-opt" data-act="pick" data-g="${g.key}" data-multi="${g.multi ? 1 : 0}" data-id="${o.id}" aria-pressed="${on}" data-glow
      style="position:relative;overflow:hidden;font:inherit;color:inherit;text-align:left;border:0;cursor:pointer;min-height:112px;padding:14px;border-radius:var(--radius-md);display:flex;flex-direction:column;gap:6px;background:${bg};box-shadow:${ring};transition:box-shadow .2s,background .2s,transform .2s">
      <span style="position:absolute;inset:0;pointer-events:none;opacity:var(--glow,0);transition:opacity .3s;background:radial-gradient(160px circle at var(--mx,50%) var(--my,0%),color-mix(in srgb,var(--color-accent) 14%,transparent),transparent 70%)"></span>
      <span style="display:flex;justify-content:space-between;align-items:flex-start"><i class="ph ${o.icon}" style="font-size:26px;color:${ic}"></i><i class="ph ${mark}" style="font-size:16px;color:${ic}"></i></span>
      <span style="font-weight:500;font-size:15px;line-height:1.2">${esc(o.label)}</span>
      <span style="font-size:12.5px;color:var(--color-neutral-400);line-height:1.35">${esc(o.desc)}</span>
      <span style="font-size:12px;color:var(--color-neutral-300);margin-top:auto">${esc(priceOf(g.key, o))}</span>
    </button>`;
  }

  function renderEstimator() {
    const grid = $('estimator-grid'); if (!grid) return;
    const sel = state.sel, step = state.step, st = STEPS[step];
    const type = find('type', sel.type);
    // Étape courante
    const groupsHtml = st.groups.map(g => {
      const label = g.label ? `<h6 style="margin:6px 0 0;color:var(--color-neutral-400)">${esc(g.label)}</h6>` : '';
      const opts = EST[g.key].map(o => optButton(g, o)).join('');
      return `<div style="display:flex;flex-direction:column;gap:10px">${label}
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,158px),1fr));gap:10px">${opts}</div>
      </div>`;
    }).join('');
    // Pastilles d'étape
    const dots = STEPS.map((s, i) => {
      const bg = i <= step ? A : 'var(--color-neutral-800)', glow = i === step ? `0 0 12px ${A}` : 'none';
      return `<button data-act="goto" data-i="${i}" aria-label="Étape ${i + 1} : ${esc(s.title)}" style="flex:1;height:22px;padding:9px 0;border:0;background:none;cursor:pointer"><span style="display:block;height:4px;border-radius:2px;background:${bg};box-shadow:${glow};transition:background .3s"></span></button>`;
    }).join('');
    const stackedBar = state.stacked ? `<div aria-hidden="true" style="position:sticky;top:60px;z-index:3;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 14px;border-radius:var(--radius-md);background:var(--color-bg);box-shadow:0 0 0 1px var(--color-accent),0 8px 24px rgba(0,0,0,.5)"><span style="font-size:12px;color:var(--color-neutral-400)">Budget estimé</span><span data-price style="font-weight:500;font-size:17px;color:var(--color-accent);font-variant-numeric:tabular-nums">${priceText()}</span></div>` : '';

    const leftCard = `<div style="border-radius:var(--radius-lg);padding:clamp(18px,2.4vw,28px);background:color-mix(in srgb,var(--color-surface) 70%,transparent);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:var(--shadow-sm);display:flex;flex-direction:column;gap:18px">
      ${stackedBar}
      <div style="display:flex;align-items:center;gap:6px">${dots}<span style="font-size:12px;color:var(--color-neutral-400);margin-left:8px;white-space:nowrap">Étape ${step + 1} / ${STEPS.length}</span></div>
      <div style="display:flex;flex-direction:column;gap:16px;animation:stepIn .35s ease both">
        <div><h3 style="font-size:clamp(21px,2.4vw,27px);margin:0 0 6px">${esc(st.title)}</h3><p style="margin:0;color:var(--color-neutral-400);font-size:14px">${esc(st.hint)}</p></div>
        ${groupsHtml}
      </div>
      <div style="display:flex;justify-content:space-between;gap:10px">
        <button class="btn btn-secondary" data-act="prev" ${step === 0 ? 'disabled' : ''}><i class="ph ph-arrow-left"></i> Précédent</button>
        ${step < STEPS.length - 1 ? `<button class="btn btn-primary" data-act="next" ${!type ? 'disabled' : ''}>Suivant <i class="ph ph-arrow-right"></i></button>` : ''}
      </div>
    </div>`;

    // Colonne droite : aperçu + budget
    const bricks = [];
    const brick = (o, main) => bricks.push({ icon: o.icon, label: o.label, flex: main ? '1 1 100%' : '1 1 130px',
      bg: main ? 'color-mix(in srgb, var(--color-accent) 10%, transparent)' : 'color-mix(in srgb, var(--color-surface) 85%, transparent)',
      ring: main ? `0 0 0 1px ${A}, 0 0 22px color-mix(in srgb, ${A} 20%, transparent)` : '0 0 0 1px var(--color-neutral-800)' });
    if (type) brick(type, true);
    const size = find('size', sel.size); if (size) brick({ icon: size.icon, label: size.desc });
    EST.feat.forEach(f => sel.feat[f.id] && brick(f));
    const design = find('design', sel.design); if (design) brick(design);
    EST.extra.forEach(f => sel.extra[f.id] && brick(f));
    if (sel.delai === 'urgent') brick(find('delai', 'urgent'));

    const c = calc(sel), isMobile = sel.type === 'mobile', fancy = sel.design === 'motion';
    const frameW = isMobile ? '280px' : '640px', frameR = isMobile ? '30px' : '14px';
    const frameShadow = fancy ? `0 0 0 1px ${A}, 0 0 60px color-mix(in srgb, ${A} 24%, transparent)` : 'var(--shadow-md)';
    const empty = !type;
    const bricksHtml = bricks.map(b => `<div style="flex:${b.flex};display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:var(--radius-md);background:${b.bg};box-shadow:${b.ring};font-size:13px;animation:brickIn .5s cubic-bezier(.2,.9,.3,1) both"><i class="ph ${b.icon}" style="font-size:18px;color:var(--color-accent)"></i><span>${esc(b.label)}</span></div>`).join('');
    const emptyHtml = empty ? `<div style="flex:1 1 100%;min-height:200px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:var(--color-neutral-500);text-align:center;border-radius:var(--radius-md);box-shadow:inset 0 0 0 1px var(--color-neutral-800)"><i class="ph ph-stack-plus" style="font-size:34px"></i><span style="font-size:14px">Ton projet se construit ici.<br>Choisis un premier bloc.</span></div>` : '';

    const delayText = type ? `${c.wMin} à ${c.wMax} semaines` : 'Délai selon ton projet';
    const hasMonthly = !!sel.extra.maint;
    const monthlyHtml = hasMonthly ? `<span style="display:flex;align-items:center;gap:6px"><i class="ph ph-shield-check" style="color:var(--color-accent)"></i>Maintenance : ${esc(find('extra', 'maint').monthly)}</span>` : '';
    const recap = bricks.map(b => '- ' + b.label).join('\n');
    const body = type ? `Bonjour Teko,\n\nVoici mon projet :\n${recap}\n\nEstimation affichée : ${eur(c.min)} – ${eur(c.max)} €, ${c.wMin} à ${c.wMax} semaines.\n\n` : 'Bonjour Teko,\n\n';
    const mailto = 'mailto:tekofabricefolly@gmail.com?subject=' + encodeURIComponent('Demande de devis') + '&body=' + encodeURIComponent(body);

    const rightCol = `<div style="position:sticky;top:76px;display:flex;flex-direction:column;gap:14px">
      <div style="align-self:center;width:100%;max-width:${frameW};border-radius:${frameR};background:color-mix(in srgb,var(--color-bg) 72%,transparent);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:${frameShadow};transition:max-width .5s cubic-bezier(.2,.8,.2,1),border-radius .5s,box-shadow .4s;overflow:hidden">
        <div style="display:flex;align-items:center;gap:6px;padding:10px 14px;background:color-mix(in srgb,var(--color-surface) 80%,transparent)">
          <span style="width:8px;height:8px;border-radius:50%;background:var(--color-neutral-700)"></span><span style="width:8px;height:8px;border-radius:50%;background:var(--color-neutral-700)"></span><span style="width:8px;height:8px;border-radius:50%;background:var(--color-accent)"></span>
          <span style="font-size:12px;color:var(--color-neutral-400);margin-left:6px">${esc(type ? type.label : 'Ton projet')}</span>
        </div>
        <div style="min-height:230px;padding:14px;display:flex;flex-wrap:wrap;align-content:flex-start;gap:8px">${emptyHtml}${bricksHtml}</div>
      </div>
      <div style="border-radius:var(--radius-lg);padding:clamp(18px,2.4vw,24px);background:color-mix(in srgb,var(--color-surface) 70%,transparent);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:var(--shadow-sm);display:flex;flex-direction:column;gap:6px">
        <h6 style="margin:0;color:var(--color-neutral-400)">Budget estimé</h6>
        <div aria-live="polite" data-price style="font-size:clamp(30px,4.2vw,46px);font-weight:500;letter-spacing:-.03em;line-height:1.1;color:var(--color-accent);text-shadow:0 0 36px color-mix(in srgb,var(--color-accent) 45%,transparent);font-variant-numeric:tabular-nums">${priceText()}</div>
        <div style="display:flex;flex-wrap:wrap;gap:8px 18px;font-size:14px;color:var(--color-neutral-200);margin-top:4px">
          <span style="display:flex;align-items:center;gap:6px"><i class="ph ph-clock" style="color:var(--color-accent)"></i>${esc(delayText)}</span>${monthlyHtml}
        </div>
        <p style="font-size:12.5px;color:var(--color-neutral-400);margin:8px 0 6px">Fourchette indicative. Le prix exact dépend des détails, on en parle ensemble.</p>
        <a href="${mailto}" class="btn btn-primary btn-block" style="padding:12px 18px;font-size:15px">Recevoir un devis précis <i class="ph ph-paper-plane-tilt"></i></a>
      </div>
    </div>`;

    grid.innerHTML = leftCard + rightCol;
    _priceEls = Array.from(grid.querySelectorAll('[data-price]'));
  }

  // Délégation des clics de l'estimateur
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || !$('estimator-grid') || !$('estimator-grid').contains(b)) return;
    const act = b.dataset.act;
    if (act === 'pick') pick({ key: b.dataset.g, multi: b.dataset.multi === '1' }, b.dataset.id);
    else if (act === 'goto') { state.step = +b.dataset.i; renderEstimator(); }
    else if (act === 'prev') { state.step = Math.max(0, state.step - 1); renderEstimator(); }
    else if (act === 'next') { state.step = Math.min(STEPS.length - 1, state.step + 1); renderEstimator(); }
  });

  // ------------------------------------------------------------------
  //  SERVICES (liste à focus)
  // ------------------------------------------------------------------
  const svcRows = [];
  function renderServices() {
    const host = $('services-list'); if (!host) return;
    SERVICES.forEach((s, i) => {
      const row = document.createElement('div');
      row.setAttribute('data-reveal', ''); row.setAttribute('data-focus-row', '');
      row.style.cssText = 'position:relative;cursor:pointer;padding:clamp(12px,2vh,20px) 0;background:linear-gradient(to right,transparent,var(--color-divider) 48px,var(--color-divider) calc(100% - 48px),transparent) no-repeat bottom / 100% 1px';
      row.innerHTML = `<div data-head style="display:flex;align-items:center;gap:clamp(12px,2.5vw,32px);transition:transform .5s cubic-bezier(.2,.8,.2,1),color .35s">
          <span style="flex:none;width:26px;font-size:13px;color:var(--color-neutral-500);font-variant-numeric:tabular-nums">${pad2(i)}</span>
          <h3 data-title style="font-size:clamp(25px,4.6vw,60px);letter-spacing:-.035em;line-height:1.05;margin:0;transition:text-shadow .35s">${esc(s.title)}</h3>
          <i class="ph ${s.icon}" data-icon style="margin-left:auto;font-size:clamp(26px,3.4vw,46px);transition:transform .6s cubic-bezier(.2,.8,.2,1),opacity .35s;filter:drop-shadow(0 0 14px color-mix(in srgb,var(--color-accent) 55%,transparent))"></i>
        </div>
        <div data-rows style="display:grid;transition:grid-template-rows .55s cubic-bezier(.2,.8,.2,1)">
          <div style="overflow:hidden;min-height:0">
            <div data-body style="display:flex;flex-wrap:wrap;align-items:center;gap:12px 28px;padding:14px 0 8px clamp(0px,5vw,58px);transition:opacity .4s .1s">
              <p style="flex:1 1 300px;max-width:480px;margin:0;font-size:16px;color:var(--color-neutral-200);text-wrap:pretty">${esc(s.plain)}</p>
              <div style="display:flex;flex-wrap:wrap;gap:6px">${s.tags.map(t => `<span class="tag tag-neutral">${esc(t)}</span>`).join('')}</div>
              <button class="btn btn-primary" data-go style="font-size:13px">Estimer <i class="ph ph-arrow-right"></i></button>
            </div>
          </div>
        </div>`;
      row.addEventListener('mouseenter', () => setSvc(i));
      row.addEventListener('click', () => setSvc(i));
      row.querySelector('[data-go]').addEventListener('click', e => { e.stopPropagation(); goEstimate(s.est); });
      host.appendChild(row);
      svcRows.push({ head: row.querySelector('[data-head]'), title: row.querySelector('[data-title]'), icon: row.querySelector('[data-icon]'), rows: row.querySelector('[data-rows]'), body: row.querySelector('[data-body]') });
    });
    updateServices();
  }
  function setSvc(i) { if (state.svc !== i) { state.svc = i; updateServices(); } }
  function updateServices() {
    svcRows.forEach((r, i) => {
      const on = i === state.svc;
      r.head.style.transform = on ? 'translateX(clamp(0px,2vw,26px))' : 'none';
      r.head.style.color = on ? A : 'var(--color-neutral-400)';
      r.title.style.textShadow = on ? `0 0 40px color-mix(in srgb, ${A} 40%, transparent)` : 'none';
      r.icon.style.transform = on ? 'none' : 'translateX(-24px) rotate(-30deg) scale(.6)';
      r.icon.style.opacity = on ? '1' : '0';
      r.rows.style.gridTemplateRows = on ? '1fr' : '0fr';
      r.body.style.opacity = on ? '1' : '0';
    });
  }

  // ------------------------------------------------------------------
  //  COMPÉTENCES (cartes empilées)
  // ------------------------------------------------------------------
  function renderSkills() {
    const host = $('skills-list'); if (!host) return;
    host.innerHTML = SKILLS.map((k, i) => `<article data-stack data-glow style="position:sticky;top:calc(76px + ${i * 14}px);overflow:hidden;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:clamp(18px,3vw,40px);align-items:center;min-height:clamp(230px,36vh,330px);padding:clamp(22px,3.6vw,46px);border-radius:var(--radius-lg);background:var(--color-surface);box-shadow:var(--shadow-md);transform-origin:50% 0;will-change:transform">
      <span style="position:absolute;inset:0;pointer-events:none;opacity:var(--glow,0);transition:opacity .3s;background:radial-gradient(360px circle at var(--mx,50%) var(--my,0%),color-mix(in srgb,var(--color-accent) 13%,transparent),transparent 70%)"></span>
      <div style="display:flex;flex-direction:column;gap:10px;position:relative">
        <div style="display:flex;align-items:center;gap:12px;color:var(--color-accent)"><span style="font-size:13px;font-variant-numeric:tabular-nums">${pad2(i)}</span><span style="width:28px;height:2px;background:var(--color-accent)"></span><i class="ph ${k.icon}" style="font-size:30px;filter:drop-shadow(0 0 12px color-mix(in srgb,var(--color-accent) 55%,transparent))"></i></div>
        <h3 style="margin:0;font-size:clamp(26px,3.8vw,46px);letter-spacing:-.03em">${esc(k.title)}</h3>
        <p style="margin:0;font-size:15px;color:var(--color-neutral-300);max-width:420px;text-wrap:pretty">${esc(k.desc)}</p>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;position:relative">${k.tags.map(t => `<span class="skill-pill" style="font-size:clamp(14px,1.4vw,17px);padding:8px 15px;border-radius:999px;box-shadow:inset 0 0 0 1px var(--color-neutral-700);background:color-mix(in srgb,var(--color-bg) 55%,transparent);transition:box-shadow .25s,color .25s,transform .25s">${esc(t)}</span>`).join('')}</div>
    </article>`).join('');
  }

  // ------------------------------------------------------------------
  //  MÉTHODE (mots épinglés) + MARQUEE + PASSIONS
  // ------------------------------------------------------------------
  function renderManifesto() {
    const host = $('manifesto'); if (!host) return;
    host.innerHTML = MANIFESTO.map((m, i) => `<div data-pin-word style="transform-origin:50% 50%">
      <div style="font-size:clamp(54px,15vw,230px);font-weight:500;letter-spacing:-.055em;line-height:.9;text-transform:uppercase;color:var(--color-accent);-webkit-text-stroke:1.5px var(--color-accent);transition:color .35s,text-shadow .35s">${esc(m[0])}</div>
      <div style="display:flex;gap:12px;align-items:baseline;justify-content:inherit;margin-top:20px;font-size:clamp(15px,1.7vw,21px);color:var(--color-neutral-200);transition:opacity .35s"><span style="color:var(--color-accent);font-variant-numeric:tabular-nums">${pad2(i)}</span><span style="max-width:460px;text-wrap:pretty">${esc(m[1])}</span></div>
    </div>`).join('');
  }
  function renderMarquee() {
    const techs = Array.from(new Set(SKILLS.flatMap(k => k.tags)));
    const mq = list => list.concat(list).map((label, i) => i % 4 === 1
      ? `<span style="color:${A};-webkit-text-stroke:1px ${A};text-shadow:0 0 34px color-mix(in srgb, ${A} 40%, transparent)">${esc(label)}</span>`
      : `<span style="color:transparent;-webkit-text-stroke:1px var(--color-neutral-600);text-shadow:none">${esc(label)}</span>`).join('');
    if ($('marquee-a')) $('marquee-a').innerHTML = mq(techs);
    if ($('marquee-b')) $('marquee-b').innerHTML = mq(techs.slice().reverse());
  }
  function renderPassions() {
    const host = $('passions'); if (!host) return;
    host.innerHTML = PASSIONS.map(h => `<span class="tag tag-accent" style="font-size:13px;padding:5px 12px">${esc(h)}</span>`).join('');
  }

  // ------------------------------------------------------------------
  //  PROJETS (CMS) + PARCOURS (CMS)
  // ------------------------------------------------------------------
  function renderProjects() {
    const host = $('projects-track'); if (!host) return;
    const list = [...state.projects].filter(p => p.index != null).sort((a, b) => a.index - b.index);
    host.innerHTML = list.map((p, i) => {
      const hasMedia = !!(p.image_url || p.video_url);
      const media = hasMedia ? `<video src="${esc(p.video_url || '')}" poster="${esc(p.image_url || '')}" preload="none" muted loop playsinline style="flex:1.5 1 300px;min-width:0;width:auto;aspect-ratio:16/10;object-fit:cover;background:var(--color-neutral-900)"></video>` : '';
      const urlBtn = p.acces_url ? `<a href="${esc(p.acces_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary" style="font-size:13px"><i class="ph ph-arrow-square-out"></i> Voir le site</a>` : '';
      const srcBtn = p.source_url ? `<a href="${esc(p.source_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" style="font-size:13px"><i class="ph ph-github-logo"></i> Code</a>` : '';
      return `<article data-hcard data-glow class="card proj-card" style="position:relative;overflow:hidden;flex:1 1 min(100%,460px);flex-direction:row;flex-wrap:wrap;padding:0;gap:0;border-radius:var(--radius-lg);background:color-mix(in srgb,var(--color-surface) 90%,transparent);box-shadow:var(--shadow-sm);transition:box-shadow .4s;will-change:transform">
        <span style="position:absolute;inset:0;z-index:1;pointer-events:none;opacity:var(--glow,0);transition:opacity .3s;background:radial-gradient(320px circle at var(--mx,50%) var(--my,0%),color-mix(in srgb,var(--color-accent) 12%,transparent),transparent 70%)"></span>
        ${media}
        <div style="flex:1 1 240px;min-width:0;padding:clamp(18px,2.4vw,30px);display:flex;flex-direction:column;justify-content:center;gap:10px">
          <span aria-hidden="true" style="font-size:clamp(44px,6vw,84px);font-weight:500;line-height:.9;letter-spacing:-.05em;color:transparent;-webkit-text-stroke:1px var(--color-neutral-600)">${pad2(i)}</span>
          <span class="card-kicker">${esc(p.category || 'Projet')}</span>
          <h3 class="card-title" style="margin:0;font-size:clamp(23px,2.6vw,34px);letter-spacing:-.02em">${esc(p.titre || 'Projet sans titre')}</h3>
          <p style="margin:0;font-size:14px;color:var(--color-neutral-300);display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden">${esc(p.description || '')}</p>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;position:relative;z-index:2">${urlBtn}${srcBtn}</div>
        </div>
      </article>`;
    }).join('');
    host.querySelectorAll('video').forEach(v => v.addEventListener('mouseenter', () => { if (v.getAttribute('src')) { const pr = v.play(); pr && pr.catch(() => {}); } }));
  }
  function renderParcours() {
    const host = $('parcours'); if (!host) return;
    const yr = d => { const y = new Date(d).getFullYear(); return y > 1900 ? ' • ' + y : ''; };
    const list = [...state.parcours].sort((a, b) => new Date(b.obtenu_en) - new Date(a.obtenu_en));
    host.innerHTML = list.map(p => {
      const meta = (p.ecole || '') + yr(p.obtenu_en);
      const pdf = p.diplome_pdf_url ? `<a href="${esc(p.diplome_pdf_url)}" target="_blank" rel="noopener noreferrer" style="font-size:13px;display:inline-flex;align-items:center;gap:5px;text-decoration:none"><i class="ph ph-download-simple"></i> Voir le diplôme</a>` : '';
      return `<div data-reveal style="display:flex;gap:14px;align-items:flex-start">
        <span style="flex:none;width:9px;height:9px;margin-top:7px;transform:rotate(45deg);background:var(--color-accent);box-shadow:0 0 12px var(--color-accent)"></span>
        <div style="display:flex;flex-direction:column;gap:3px">
          <span style="font-weight:500;font-size:16px;line-height:1.3">${esc(p.titre || '')}</span>
          <span style="font-size:13px;color:var(--color-neutral-400)">${esc(meta)}</span>
          ${pdf}
        </div>
      </div>`;
    }).join('');
  }

  // ------------------------------------------------------------------
  //  EFFETS DE SCROLL (texte, parallaxe, pin-words, hscroll, stack)
  // ------------------------------------------------------------------
  let io = null, st = [], vel = 0, lastTop = null, sraf = 0;

  function splitText(el, mode) {
    const byChar = mode !== 'read', units = [], label = el.textContent;
    const walk = node => Array.from(node.childNodes).forEach(ch => {
      if (ch.nodeType === 1) return walk(ch);
      if (ch.nodeType !== 3) return;
      const frag = document.createDocumentFragment();
      ch.textContent.split(/(\s+)/).forEach(tok => {
        if (!tok) return;
        if (/^\s+$/.test(tok)) return frag.appendChild(document.createTextNode(' '));
        const w = document.createElement('span');
        if (byChar) {
          w.style.cssText = 'display:inline-block;white-space:nowrap';
          Array.from(tok).forEach(c => { const s = document.createElement('span'); s.textContent = c; s.style.cssText = 'display:inline-block;will-change:transform,opacity'; w.appendChild(s); units.push(s); });
        } else { w.textContent = tok; units.push(w); }
        frag.appendChild(w);
      });
      node.replaceChild(frag, ch);
    });
    walk(el);
    if (byChar) el.setAttribute('aria-label', label.replace(/\s+/g, ' ').trim());
    return units;
  }
  function scanReveals() {
    if (!io) return;
    document.querySelectorAll('[data-reveal]:not([data-rv])').forEach(el => { el.setAttribute('data-rv', '1'); io.observe(el); });
  }
  function scanText() {
    document.querySelectorAll('[data-scroll-text]:not([data-st])').forEach(el => {
      el.setAttribute('data-st', '1'); const mode = el.dataset.scrollText, units = splitText(el, mode);
      st.push({ el, mode, units, p: -1, seed: units.map(() => Math.random()) });
    });
    updateScroll();
  }
  function updateScroll() {
    const vh = window.innerHeight, sk = Math.max(-14, Math.min(14, -vel * .4));
    // Texte piloté par le scroll
    st.forEach(it => {
      const r = it.el.getBoundingClientRect(), n = it.units.length;
      if (it.mode === 'depart') {
        const sec = it.el.closest('section') || it.el, p = cl(-sec.getBoundingClientRect().top / (vh * .75));
        if (p === it.p) return; it.p = p;
        it.units.forEach((u, i) => { const k = it.seed[i];
          u.style.transform = p ? `translate(${(i - n / 2) * p * 9}px,${-p * (40 + k * 190)}px) rotate(${(k - .5) * p * 90}deg) scale(${1 + p * k * 1.6})` : '';
          u.style.opacity = 1 - Math.min(1, p * 1.4 * (.5 + k)); });
        return;
      }
      if (r.bottom < -300 || r.top > vh + 300) return;
      if (it.mode === 'rise') { it.el.style.transformOrigin = '0 100%'; it.el.style.transform = sk ? `skewX(${sk.toFixed(2)}deg)` : ''; }
      const read = it.mode === 'read', p = cl((vh * .96 - r.top) / (vh * (read ? .5 : .4)));
      if (p === it.p) return; it.p = p;
      const spread = read ? 5 : 7;
      it.units.forEach((u, i) => {
        const l = cl((p * (n + spread) - i) / spread);
        if (read) { u.style.opacity = .18 + .82 * l; return; }
        const e = 1 - Math.pow(1 - l, 3);
        u.style.opacity = e; u.style.transformOrigin = '50% 100%'; u.style.transform = l < 1 ? `perspective(500px) translateY(${(1 - e) * .9}em) rotateX(${(1 - e) * -88}deg) scale(${1 + (1 - e) * .5})` : '';
        u.style.color = l < .8 ? 'var(--color-accent)' : ''; u.style.textShadow = l > 0 && l < .8 ? `0 0 ${Math.round(22 * (1 - l))}px var(--color-accent)` : '';
      });
    });
    // Parallaxe horizontale
    document.querySelectorAll('[data-scroll-x]').forEach(el => {
      const r = el.parentNode.getBoundingClientRect(); if (r.bottom < -100 || r.top > vh + 100) return;
      el.style.transform = `translateX(${((r.top + r.height / 2) - vh / 2) * parseFloat(el.dataset.scrollX)}px) skewX(${(sk * 1.2).toFixed(2)}deg)`;
    });
    // Services : la ligne active suit le scroll
    const rows = document.querySelectorAll('[data-focus-row]');
    if (rows.length && Math.abs(vel) > .05 && rows[0].getBoundingClientRect().top < vh && rows[rows.length - 1].getBoundingClientRect().bottom > 0) {
      let act = 0; rows.forEach((el, i) => { if (el.getBoundingClientRect().top < vh * .55) act = i; });
      setSvc(act);
    }
    // Projets : galerie horizontale épinglée
    document.querySelectorAll('[data-hscroll]').forEach(sec => {
      const wrap = sec.querySelector(':scope > div'), track = sec.querySelector('[data-htrack]'); if (!wrap || !track) return;
      const cards = track.querySelectorAll('[data-hcard]'), vw = window.innerWidth;
      const focus = horiz => cards.forEach(c => {
        const cr = c.getBoundingClientRect(), v = c.querySelector('video');
        const d = horiz ? Math.abs(cr.left + cr.width / 2 - vw / 2) / vw : Math.abs(cr.top + cr.height / 2 - vh / 2) / vh;
        c.style.transform = `scale(${(1 - Math.min(.1, d * .16)).toFixed(3)})`; c.style.opacity = 1 - Math.min(.55, d * (horiz ? .9 : .75));
        if (v && v.getAttribute('src')) { if (d < .3) { if (v.paused) { v.muted = true; v.loop = true; v.playsInline = true; const pr = v.play(); pr && pr.catch(() => {}); } } else if (!v.paused) v.pause(); }
      });
      if (!sec.dataset.pinned) {
        if (vh < 400 || cards.length < 2) { const r0 = sec.getBoundingClientRect(); if (r0.bottom > -50 && r0.top < vh + 50) focus(false); return; }
        sec.dataset.pinned = '1'; sec.style.padding = '0';
        Object.assign(wrap.style, { position: 'sticky', top: '0', height: '100vh', maxWidth: 'none', display: 'flex', flexDirection: 'column', justifyContent: 'center', overflow: 'hidden', padding: '64px clamp(20px,6vw,96px) 14px' });
        Object.assign(track.style, { flexWrap: 'nowrap', width: 'max-content', willChange: 'transform' });
        const h2 = wrap.querySelector('h2'); if (h2) h2.style.marginBottom = '16px';
      }
      const short = vh < 680;
      cards.forEach(c => {
        if (c.dataset.hw === String(short)) return; c.dataset.hw = String(short);
        c.style.flex = '0 0 min(84vw,860px)'; c.style.width = 'min(84vw,860px)'; c.style.maxHeight = 'calc(100vh - 190px)';
        const v = c.querySelector('video'), txt = c.lastElementChild, num = txt && txt.firstElementChild, desc = txt && txt.querySelector('p');
        if (v) v.style.maxHeight = 'calc(100vh - 190px)';
        if (num) num.style.display = short ? 'none' : ''; if (desc) desc.style.webkitLineClamp = short ? '3' : '5';
        if (txt) { txt.style.paddingTop = short ? '14px' : ''; txt.style.paddingBottom = short ? '14px' : ''; }
      });
      const pad = parseFloat(getComputedStyle(wrap).paddingLeft) || 0, max = Math.max(0, track.scrollWidth - (wrap.clientWidth - 2 * pad)), hgt = Math.round(vh + max);
      if (sec._h !== hgt) { sec._h = hgt; sec.style.height = hgt + 'px'; }
      const r = sec.getBoundingClientRect(); if (r.bottom < -50 || r.top > vh + 50) return;
      const P = cl(-r.top / Math.max(1, r.height - vh));
      track.style.transform = `translateX(${(-P * max).toFixed(1)}px) skewX(${(sk * .3).toFixed(2)}deg)`;
      const bar = sec.querySelector('[data-hbar]'); if (bar) bar.style.transform = `scaleX(${P.toFixed(4)})`;
      focus(true);
    });
    // Compétences : empilement
    const stack = document.querySelectorAll('[data-stack]');
    stack.forEach((c, i) => {
      const nx = stack[i + 1]; if (!nx || nx.parentNode !== c.parentNode) { c.style.transform = ''; c.style.filter = ''; return; }
      const a = c.getBoundingClientRect(), k = cl(1 - (nx.getBoundingClientRect().top - a.top) / a.height);
      c.style.transform = k ? `scale(${(1 - k * .07).toFixed(3)})` : ''; c.style.filter = k ? `brightness(${(1 - k * .45).toFixed(3)})` : '';
    });
    // Méthode : mots épinglés
    document.querySelectorAll('[data-pin-words]').forEach(sec => {
      const words = sec.querySelectorAll('[data-pin-word]'), n = words.length; if (!n) return;
      if (sec.dataset.pinned !== String(n)) {
        sec.dataset.pinned = String(n); sec.style.height = (n * 85 + 100) + 'vh'; sec.style.padding = '0';
        Object.assign(sec.firstElementChild.style, { position: 'sticky', top: '0', height: '100vh', display: 'grid', placeItems: 'center', overflow: 'hidden', maxWidth: 'none', textAlign: 'center' });
        words.forEach(w => { w.style.gridArea = '1 / 1'; w.style.willChange = 'transform,opacity'; w.style.padding = '0 5vw'; w.lastElementChild.style.justifyContent = 'center'; });
      }
      const r = sec.getBoundingClientRect(); if (r.bottom < -50 || r.top > vh + 50) return;
      const P = cl((vh * .55 - r.top) / (r.height - vh * .45));
      words.forEach((w, i) => {
        const t = P * n - i, last = i === n - 1; let s, o;
        if (t < 0) { s = .2; o = 0; }
        else if (t < .3) { const e = 1 - Math.pow(1 - t / .3, 3); s = .2 + .8 * e; o = e; }
        else if (t < .68 || last) { s = 1 + Math.min(1, (t - .3) / .38) * .1; o = 1; }
        else { const e = Math.min(1, (t - .68) / .32); s = 1.1 + e * e * 11; o = 1 - e; }
        const hot = t >= .2 && (t < .74 || last), big = w.firstElementChild;
        w.style.opacity = o; w.style.visibility = o <= 0 ? 'hidden' : 'visible'; w.style.transform = `scale(${s.toFixed(3)}) skewX(${(sk * .6).toFixed(2)}deg)`;
        big.style.color = hot ? 'var(--color-accent)' : 'transparent';
        big.style.textShadow = hot ? '0 0 70px color-mix(in srgb, var(--color-accent) 50%, transparent)' : 'none';
        w.lastElementChild.style.opacity = hot ? 1 : 0;
      });
    });
  }

  // ------------------------------------------------------------------
  //  LUEUR CURSEUR ([data-glow])
  // ------------------------------------------------------------------
  let _glow = null;
  document.addEventListener('pointermove', e => {
    const el = e.target.closest && e.target.closest('[data-glow]');
    if (_glow && _glow !== el) _glow.style.setProperty('--glow', '0');
    if (el) { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px'); el.style.setProperty('--glow', '1'); }
    _glow = el;
  }, { passive: true });

  // ------------------------------------------------------------------
  //  FOND VFX (three.js)
  // ------------------------------------------------------------------
  let vfx = null;
  function bootVFX() {
    const canvas = $('vfx-canvas'); if (!canvas) return;
    if (!window.THREE || !window.TekoVFX) return setTimeout(bootVFX, 80);
    try { vfx = window.TekoVFX.create(canvas, { accent: '#E8FF3A', intensity: 5 }); } catch (e) { console.warn('VFX indisponible', e); }
  }

  // ------------------------------------------------------------------
  //  CMS
  // ------------------------------------------------------------------
  function loadLive() {
    const api = 'https://teko-portfolio-cms.vercel.app/api/portfolio/';
    const get = (p, key, render) => fetch(api + p).then(r => r.json()).then(r => { if (r.success && Array.isArray(r.data) && r.data.length) { state[key] = r.data; render(); } }).catch(() => {});
    get('projets', 'projects', renderProjects);
    get('parcours', 'parcours', renderParcours);
  }

  // ------------------------------------------------------------------
  //  INIT
  // ------------------------------------------------------------------
  function init() {
    renderManifesto(); renderServices(); renderEstimator(); renderProjects();
    renderPassions(); renderParcours(); renderMarquee(); renderSkills();

    // Resize : bascule la barre budget mobile de l'estimateur
    window.addEventListener('resize', () => {
      const s = window.innerWidth < 760;
      if (s !== state.stacked) { state.stacked = s; renderEstimator(); }
    });

    if (!reduce && 'IntersectionObserver' in window) {
      io = new IntersectionObserver(es => es.forEach(en => {
        if (!en.isIntersecting) return; io.unobserve(en.target);
        const i = Math.min(6, Array.prototype.indexOf.call(en.target.parentNode.children, en.target));
        en.target.animate([{ opacity: 0, transform: 'translateY(28px)', filter: 'blur(8px)' }, { opacity: 1, transform: 'none', filter: 'none' }], { duration: 750, delay: i * 70, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
      }), { threshold: .05 });
      scanReveals(); scanText();
      const tick = () => {
        const f = document.querySelector('[data-pose]'), top = f ? f.getBoundingClientRect().top : 0;
        if (lastTop != null) vel += (Math.max(-90, Math.min(90, top - lastTop)) - vel) * .3;
        lastTop = top; updateScroll(); vel *= .88;
        if (Math.abs(vel) > .08) sraf = requestAnimationFrame(tick); else { vel = 0; sraf = 0; updateScroll(); }
      };
      const onScroll = () => { if (!sraf) sraf = requestAnimationFrame(tick); };
      window.addEventListener('scroll', onScroll, { passive: true, capture: true });
      window.addEventListener('resize', onScroll);
      // Rescan après ajout de contenu dynamique (projets, parcours)
      const mo = new MutationObserver(() => { clearTimeout(mo._t); mo._t = setTimeout(() => { scanReveals(); scanText(); }, 60); });
      mo.observe(document.body, { childList: true, subtree: true });
      updateScroll();
    }

    loadLive();
    bootVFX();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
