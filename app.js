/* =====================================================================
   TEKO.DEV v4 — portfolio (thème clair/sombre, scènes pilotées par la BDD)
   Port vanilla du prototype. Les illustrations (services & compétences)
   sont rendues depuis la table `scenes` (snippet html/css) dans un shadow
   DOM isolé, sélectionnées par `scene_id`.
   ===================================================================== */
(function () {
  'use strict';
  const API = 'https://teko-portfolio-cms.vercel.app/api/portfolio/';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const eur = (n) => Math.round(n).toLocaleString('fr-FR');
  const pad2 = (i) => String(i + 1).padStart(2, '0');
  const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---------------- données estimateur ----------------
  const EST = {
    type: [
      { id: 'vitrine', label: 'Site vitrine', desc: 'Présenter ton activité', icon: 'ph-browser', min: 500, max: 1500, days: 8 },
      { id: 'ecommerce', label: 'Boutique en ligne', desc: 'Vendre tes produits', icon: 'ph-shopping-cart', min: 500, max: 3500, days: 20 },
      { id: 'webapp', label: 'Application web', desc: 'Un outil sur mesure', icon: 'ph-app-window', min: 3500, max: 6000, days: 30 },
      { id: 'mobile', label: 'Application mobile', desc: 'iPhone et Android', icon: 'ph-device-mobile', min: 4500, max: 8000, days: 40 },
      { id: 'refonte', label: 'Refonte', desc: 'Moderniser un site existant', icon: 'ph-arrows-clockwise', min: 700, max: 1400, days: 7 },
    ],
    size: [
      { id: 's', label: 'Petit', desc: '1 à 3 pages', icon: 'ph-file', min: 0, max: 0, days: 0 },
      { id: 'm', label: 'Moyen', desc: '4 à 8 pages', icon: 'ph-files', min: 400, max: 800, days: 4 },
      { id: 'l', label: 'Grand', desc: '9 à 15 pages', icon: 'ph-stack', min: 1000, max: 1800, days: 9 },
      { id: 'xl', label: 'Très grand', desc: 'Plus de 15 pages', icon: 'ph-stack-plus', min: 2000, max: 3500, days: 16 },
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
      { id: 'api', label: 'Connexion à un outil', desc: 'Relier un logiciel existant', icon: 'ph-plugs-connected', min: 400, max: 900, days: 4 },
    ],
    design: [
      { id: 'simple', label: 'Simple et efficace', desc: 'Une base éprouvée, à tes couleurs', icon: 'ph-layout', k: 1 },
      { id: 'custom', label: 'Sur mesure', desc: 'Un design unique pour ta marque', icon: 'ph-paint-brush', k: 1.25 },
      { id: 'motion', label: 'Sur mesure + animations', desc: 'Avec des effets comme sur ce site', icon: 'ph-sparkle', k: 1.5 },
    ],
    extra: [
      { id: 'seo', label: 'Référencement (SEO)', desc: 'Être mieux placé sur Google', icon: 'ph-magnifying-glass', min: 250, max: 450, days: 2 },
      { id: 'textes', label: 'Rédaction des textes', desc: 'Je rédige le contenu avec toi', icon: 'ph-pencil-line', min: 300, max: 600, days: 3 },
      { id: 'maint', label: 'Maintenance', desc: 'Mises à jour et sauvegardes', icon: 'ph-shield-check', monthly: '40 à 80 € / mois' },
    ],
    delai: [
      { id: 'normal', label: "Pas d'urgence", desc: 'Délai standard', icon: 'ph-calendar-blank', k: 1, t: 1 },
      { id: 'urgent', label: 'Urgent', desc: 'Livraison accélérée', icon: 'ph-lightning', k: 1.2, t: 0.7 },
    ],
  };
  const STEPS = [
    { short: 'Projet', title: "C'est quoi, ton projet ?", hint: "Choisis ce qui s'en rapproche le plus.", groups: [{ key: 'type' }] },
    { short: 'Taille', title: 'Quelle taille ?', hint: 'Une page = un écran différent (accueil, contact, fiche produit…).', groups: [{ key: 'size' }] },
    { short: 'Fonctions', title: "Qu'est-ce qu'il doit savoir faire ?", hint: 'Ajoute autant de blocs que tu veux.', groups: [{ key: 'feat', multi: true }] },
    { short: 'Design', title: 'Quel niveau de design ?', hint: "L'apparence et le niveau de finition.", groups: [{ key: 'design' }] },
    { short: 'Options', title: 'Dernières options', hint: 'Facultatif.', groups: [{ key: 'extra', multi: true, label: 'En plus' }, { key: 'delai', label: "C'est pour quand ?" }] },
  ];
  const NAV = [['#about', 'Profil', 'about'], ['#services', 'Services', 'services'], ['#budget', 'Budget', 'budget'], ['#work', 'Projets', 'work'], ['#skills', 'Stack', 'skills'], ['#contact', 'Contact', 'contact']];
  const find = (k, id) => EST[k].find((o) => o.id === id);
  const EMPTY_SEL = () => ({ type: null, size: null, feat: {}, design: null, extra: {}, delai: 'normal' });
  const priceOf = (k, o) => (k === 'type' ? `dès ${eur(o.min)} €` : o.monthly ? `+ ${o.monthly}` : o.k != null ? (o.k > 1 ? `+ ${Math.round((o.k - 1) * 100)} %` : 'inclus') : o.max ? `+ ${eur(o.min)} à ${eur(o.max)} €` : 'inclus');
  function calc(sel) {
    const type = find('type', sel.type); if (!type) return { min: 0, max: 0, wMin: 0, wMax: 0 };
    let min = type.min, max = type.max, days = type.days;
    const add = (o) => { if (o && o.min != null) { min += o.min; max += o.max; days += o.days; } };
    add(find('size', sel.size)); EST.feat.forEach((f) => sel.feat[f.id] && add(f));
    const d = find('design', sel.design) || { k: 1 }; min *= d.k; max *= d.k; days *= d.k;
    EST.extra.forEach((f) => sel.extra[f.id] && add(f));
    const u = find('delai', sel.delai) || { k: 1, t: 1 }; min *= u.k; max *= u.k; days *= u.t;
    const wMin = Math.max(1, Math.round(days / 5));
    return { min: Math.round(min / 50) * 50, max: Math.round(max / 50) * 50, wMin, wMax: wMin + Math.max(1, Math.round(wMin * 0.35)) };
  }

  // ---------------- fallback contenu ----------------
  const MEDIA = 'https://jhyipwupiwacqjrczsna.supabase.co/storage/v1/object/public/';
  const FB_PROJECTS = [
    { titre: 'Centauri', index: 1, category: 'Web', acces_url: 'https://centauri-ai.fr', description: "Plateforme SaaS d'orchestration d'IA générative.", image_url: MEDIA + 'medias/projet_1783788391647_n4x19akhnen.png', video_url: MEDIA + 'medias/projet_video_1783788224709_2f4cpevpdm6.mp4' },
    { titre: 'Nyrvanah', index: 2, category: 'Web', acces_url: 'https://www.nyrvanah.fr/', description: 'Une boutique e-commerce pour une marque de vêtement.', image_url: MEDIA + 'medias/projet_1759393821052_avinzygq6m.png', video_url: MEDIA + 'medias/projet_video_1763056529961_c2mkw38urc6.mp4' },
    { titre: 'Jardin Enchanté', index: 3, category: 'Web', acces_url: 'https://jardin-enchante.vercel.app/', source_url: 'https://github.com/Teko13/jardin_enchante', description: 'Site e-commerce de vente de fleurs (Next.js, Stripe).', image_url: MEDIA + 'medias/projet_1759393860699_0bwkddcxq9as.png', video_url: MEDIA + 'medias/projet_video_1763056372243_o3iebo4q4rh.mp4' },
  ];
  const FB_PARCOURS = [
    { obtenu_en: '2024-05-15', titre: 'Titre RNCP niveau 6 (Bac +3/4) - Développeur concepteur logiciel', ecole: 'Openclassrooms', diplome_pdf_url: MEDIA + 'docs/diplome_1756508299697_zdti1klvij.pdf' },
    { obtenu_en: '2022-11-30', titre: 'Titre RNCP niveau 5 (Bac +2) - Développeur intégrateur web', ecole: 'Openclassrooms', diplome_pdf_url: MEDIA + 'docs/diplome_1756508732732_v2m2xdyvut.pdf' },
  ];
  const FB_SERVICES = [
    { titre: 'Site vitrine', description: 'Un site clair et rapide pour présenter ton activité.', tags: ['Next.js', 'WordPress'], est: 'vitrine', icon: 'ph-browser' },
    { titre: 'E-commerce', description: 'Une boutique en ligne pour vendre tes produits.', tags: ['WooCommerce', 'Next.js', 'Stripe'], est: 'ecommerce', icon: 'ph-shopping-cart' },
    { titre: 'Application web sur mesure', description: 'Un outil en ligne conçu pour ton besoin.', tags: ['React', 'Node.js', 'Symfony'], est: 'webapp', icon: 'ph-app-window' },
    { titre: 'Application mobile', description: "Une appli iPhone et Android à partir d'un seul développement.", tags: ['React Native'], est: 'mobile', icon: 'ph-device-mobile' },
  ];
  const FB_SKILLS = [
    { titre: 'Web Full-Stack', description: 'Développement web full-stack, du design à la logique serveur.', tags: ['React.js', 'Next.js', 'TypeScript', 'Node.js'], icon: 'ph-code' },
    { titre: 'Mobile & CMS', description: 'Applications cross-platform et sites vitrines / e-commerce.', tags: ['React Native', 'WordPress', 'WooCommerce'], icon: 'ph-device-mobile' },
    { titre: 'Base de donnée', description: 'APIs scalables, authentification forte et bases de données.', tags: ['PostgreSQL', 'MySQL', 'Supabase'], icon: 'ph-database' },
  ];

  const toTags = (t) => Array.isArray(t) ? t.map((x) => (typeof x === 'string' ? x : (x && (x.nom || x.name || x.label)) || '')).filter(Boolean) : typeof t === 'string' ? t.split(/[,;·|]/).map((x) => x.trim()).filter(Boolean) : [];
  const splitStack = (d) => { const m = String(d || '').match(/\n?\s*(?:Stack|Technos?|Outils)\s*:\s*([^\n]+)\s*$/i); return m ? { desc: d.slice(0, m.index).trim(), tags: m[1].split(/[,;·|]/).map((x) => x.trim().replace(/\.$/, '')).filter(Boolean) } : { desc: String(d || '').trim(), tags: [] }; };
  const ordered = (a) => (a.some((x) => x.order != null) ? [...a].sort((x, y) => (x.order ?? 99) - (y.order ?? 99)) : a);
  const normSvc = (s) => ({ title: s.titre || s.title || 'Service', plain: s.description || s.plain || '', tags: toTags(s.tags), est: s.est || null, icon: (typeof s.icon === 'string' && s.icon.startsWith('ph-')) ? s.icon : 'ph-browser', scene_id: s.scene_id || null, order: s.index ?? s.order ?? null, actif: s.actif !== false });
  const normSkill = (k) => { const sp = splitStack(k.description || k.desc || ''); const raw = toTags(k.tags); return { title: k.titre || k.title || 'Compétence', desc: sp.desc || k.description || '', tags: raw.length ? raw : sp.tags, icon: (typeof k.icon === 'string' && k.icon.startsWith('ph-')) ? k.icon : 'ph-code', scene_id: k.scene_id || null, order: k.index ?? k.order ?? null }; };

  // ---------------- état ----------------
  const st = {
    services: FB_SERVICES.map(normSvc), skills: FB_SKILLS.map(normSkill),
    projects: FB_PROJECTS, parcours: FB_PARCOURS,
    scenesById: {}, scenesBySlug: {},
    svc: 0, sk: 0, step: 0, sel: EMPTY_SEL(), shown: { min: 0, max: 0 },
    openIdx: -1, attached: false,
  };

  // ---------------- scènes (shadow DOM, device sombre comme le prototype) ----------------
  const PH = ['regular', 'fill', 'bold'].map((v) => `<link rel="stylesheet" href="https://unpkg.com/@phosphor-icons/web@2.1.1/src/${v}/style.css">`).join('');
  // Palette "ink" (sombre) injectée dans chaque scène : les illustrations sont
  // toujours des devices sombres, quel que soit le thème (fidèle au prototype).
  const INK = { '--bg': '#0c0d14', '--bg2': '#13141d', '--card': '#171823', '--ink': '#ececf1', '--muted': '#a6a8b7', '--faint': '#7d8091', '--line': '#272939', '--ok': '#5cc48f', '--code1': '#d79be0', '--code2': '#7fd0b4', '--acc': '#9184d9', '--acc-ink': '#b8afee', '--acc-soft': '#2a2843', '--shadow': '0 1px 2px rgba(0,0,0,.35),0 22px 50px -18px rgba(0,0,0,.8)' };
  const INK_CSS = ':host{' + Object.entries(INK).map(([k, v]) => `${k}:${v}`).join(';') + '}';
  function sceneFor(item) {
    if (item && item.scene_id && st.scenesById[item.scene_id]) return st.scenesById[item.scene_id];
    return st.scenesBySlug['default'] || null;
  }
  function mountScene(host, scene) {
    const sh = host._sh || (host._sh = host.attachShadow({ mode: 'open' }));
    const def = (scene && scene.definition) || {};
    sh.innerHTML = PH + `<style>${INK_CSS}:host{display:block}</style><style>${def.css || ''}</style><div>${def.html || '<div style="aspect-ratio:5/4"></div>'}</div>`;
  }
  // Monte la scène d'un item dans le [data-scene] présent dans `root`.
  function mountSceneIn(root, item) {
    const box = root.querySelector('[data-scene]'); if (box) mountScene(box, sceneFor(item));
  }
  const isMob = () => window.innerWidth < 760;
  const total2 = (n) => String(n).padStart(2, '0');

  // Flèches de pagination (carrousel mobile)
  function dotsRow(n, active, act) {
    return `<div style="display:flex;align-items:center;justify-content:center;gap:2px;margin-top:14px">${Array.from({ length: n }, (_, i) => `<button data-act="${act}" data-i="${i}" style="cursor:pointer;height:44px;padding:0 3px;border:none;background:none;display:flex;align-items:center"><span style="display:block;width:${i === active ? 22 : 6}px;height:6px;border-radius:999px;background:${i === active ? 'var(--acc)' : 'var(--line)'};transition:width .35s cubic-bezier(.2,.7,.2,1),background .35s"></span></button>`).join('')}</div>
      <div style="display:flex;align-items:center;justify-content:center;gap:8px;margin-top:4px;font-size:12.5px;color:var(--faint)"><i class="ph ph-hand-swipe-left" style="font-size:16px"></i>Glisse</div>`;
  }
  function wireCarousel(scroller, key, rerender) {
    if (!scroller) return;
    scroller.addEventListener('scroll', () => {
      const c = scroller.children[0]; if (!c) return; const w = c.getBoundingClientRect().width + 12;
      let i = Math.round(scroller.scrollLeft / w);
      if (scroller.scrollLeft >= scroller.scrollWidth - scroller.clientWidth - 4) i = scroller.children.length - 1;
      i = Math.max(0, Math.min(scroller.children.length - 1, i));
      if (i !== st[key]) { st[key] = i; rerender(); }
    }, { passive: true });
  }

  // ---------------- SERVICES ----------------
  function svcCard(sv, i, n) {
    const on = i === st.svc, cta = sv.est ? 'Estimer ce projet' : 'En parler', ic = sv.est ? 'ph-calculator' : 'ph-chat-circle';
    return `<div style="flex:0 0 84%;scroll-snap-align:start;padding:22px;border-radius:20px;border:1px solid ${on ? 'var(--acc)' : 'var(--line)'};background:var(--card);display:flex;flex-direction:column;gap:14px;transform:scale(${on ? 1 : 0.96});transition:border-color .3s,transform .45s cubic-bezier(.2,.7,.2,1)">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="mono" style="font-size:12px;color:var(--acc-ink)">${pad2(i)} / ${total2(n)}</span><span style="width:40px;height:40px;border-radius:12px;background:var(--acc-soft);color:var(--acc-ink);display:flex;align-items:center;justify-content:center;font-size:20px"><i class="ph ${sv.icon}"></i></span></div>
      <h3 style="margin:0;font-size:24px;font-weight:500;letter-spacing:-.03em;line-height:1.1">${esc(sv.title)}</h3>
      <p style="margin:0;font-size:14.5px;line-height:1.55;color:var(--muted);text-wrap:pretty">${esc(sv.plain)}</p>
      <div style="display:flex;flex-wrap:wrap;gap:6px">${sv.tags.map((t) => `<span class="mono" style="padding:5px 10px;border-radius:999px;border:1px solid var(--line);font-size:11px;color:var(--muted)">${esc(t)}</span>`).join('')}</div>
      <button class="btn btn-acc" data-act="svc-go" data-i="${i}" style="margin-top:auto;height:48px;justify-content:center"><i class="ph ${ic}"></i>${cta}</button>
    </div>`;
  }
  function renderServices() {
    const body = $('services-body'); if (!body) return;
    const n = st.services.length; if (!n) return;
    st.svc = Math.min(st.svc, n - 1);
    const sv = st.services[st.svc];
    if (isMob()) {
      body.innerHTML = `<div style="display:flex;flex-direction:column">
        <div class="scene-host" data-scene style="max-width:460px;width:86%;margin:0 auto"></div>
        <div data-scroll style="display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch;position:relative;z-index:1;margin:-44px calc(-1 * clamp(20px,5vw,48px)) 0;padding:4px clamp(20px,5vw,48px) 8px;scroll-padding:0 clamp(20px,5vw,48px)">${st.services.map((s, i) => svcCard(s, i, n)).join('')}</div>
        ${dotsRow(n, st.svc, 'svc-dot')}</div>`;
      mountSceneIn(body, sv);
      wireCarousel(body.querySelector('[data-scroll]'), 'svc', () => { updateDots(body, 'svc'); mountSceneIn(body, st.services[st.svc]); });
      return;
    }
    const cta = sv.est ? 'Estimer ce projet' : 'En parler', ic = sv.est ? 'ph-calculator' : 'ph-chat-circle';
    body.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:clamp(28px,4vw,56px);align-items:flex-start">
      <div style="flex:1 1 420px;min-width:0;display:flex;flex-direction:column;border-top:1px solid var(--line)">
        ${st.services.map((s, i) => {
          const on = i === st.svc;
          return `<div data-hsvc="${i}" style="position:relative;border-bottom:1px solid var(--line)">
            <button data-act="svc" data-i="${i}" style="cursor:pointer;width:100%;background:none;border:none;padding:clamp(16px,2vw,22px) 0;display:flex;align-items:center;gap:clamp(12px,2vw,22px);text-align:left">
              <span class="mono" style="flex:none;width:24px;font-size:12px;color:${on ? 'var(--acc-ink)' : 'var(--faint)'};transition:color .4s">${pad2(i)}</span>
              <span style="flex:1;min-width:0;font-size:clamp(22px,2.7vw,34px);font-weight:500;letter-spacing:-.035em;line-height:1.1;color:${on ? 'var(--ink)' : 'var(--faint)'};transform:translateX(${on ? 10 : 0}px);transition:color .4s,transform .5s cubic-bezier(.2,.7,.2,1)">${esc(s.title)}</span>
              <span style="flex:none;width:40px;height:40px;border-radius:50%;border:1px solid ${on ? 'var(--ink)' : 'var(--line)'};background:${on ? 'var(--ink)' : 'transparent'};color:${on ? 'var(--bg)' : 'var(--faint)'};display:flex;align-items:center;justify-content:center;font-size:16px;transform:rotate(${on ? 45 : 0}deg);transition:all .5s cubic-bezier(.2,.7,.2,1)"><i class="ph ph-arrow-up-right"></i></span>
            </button>
            ${on ? `<p style="margin:0;padding:0 60px 22px clamp(36px,4vw,46px);font-size:15px;line-height:1.6;color:var(--muted);text-wrap:pretty;animation:tf-in .5s cubic-bezier(.2,.7,.2,1) both">${esc(s.plain)}</p>` : ''}
          </div>`;
        }).join('')}
      </div>
      <div style="flex:1 1 440px;min-width:0;max-width:540px;margin:0 auto;position:sticky;top:92px;display:flex;flex-direction:column;gap:16px">
        <div class="scene-host" data-scene></div>
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;padding:2px 4px">
          <div style="display:flex;flex-wrap:wrap;gap:6px">${sv.tags.map((t) => `<span class="mono" style="padding:6px 11px;border-radius:999px;border:1px solid var(--line);font-size:11.5px;color:var(--muted)">${esc(t)}</span>`).join('')}</div>
          <button class="btn btn-acc" data-act="svc-go" data-i="${st.svc}" style="height:40px;margin-left:auto"><i class="ph ${ic}"></i>${cta}</button>
        </div>
      </div>
    </div>`;
    mountSceneIn(body, sv);
  }

  // ---------------- SKILLS ----------------
  function skCard(k, i, n) {
    const on = i === st.sk;
    return `<div style="flex:0 0 84%;scroll-snap-align:start;padding:22px;border-radius:20px;border:1px solid ${on ? 'var(--acc)' : 'var(--line)'};background:var(--card);display:flex;flex-direction:column;gap:14px;transform:scale(${on ? 1 : 0.96});transition:border-color .3s,transform .45s cubic-bezier(.2,.7,.2,1)">
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="mono" style="font-size:12px;color:var(--acc-ink)">${pad2(i)} / ${total2(n)}</span><span style="width:40px;height:40px;border-radius:12px;background:var(--acc-soft);color:var(--acc-ink);display:flex;align-items:center;justify-content:center;font-size:20px"><i class="ph ${k.icon}"></i></span></div>
      <h3 style="margin:0;font-size:24px;font-weight:500;letter-spacing:-.03em;line-height:1.1">${esc(k.title)}</h3>
      <p style="margin:0;font-size:14.5px;line-height:1.55;color:var(--muted);text-wrap:pretty">${esc(k.desc)}</p>
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:auto">${k.tags.map((t) => `<span style="padding:6px 11px;border-radius:999px;border:1px solid var(--line);font-size:12.5px">${esc(t)}</span>`).join('')}</div>
    </div>`;
  }
  function renderSkills() {
    const body = $('skills-body'); if (!body) return;
    const n = st.skills.length; if (!n) return;
    st.sk = Math.min(st.sk, n - 1);
    const k = st.skills[st.sk];
    if (isMob()) {
      body.innerHTML = `<div style="display:flex;flex-direction:column">
        <div class="scene-host" data-scene style="max-width:460px;width:86%;margin:0 auto"></div>
        <div data-scroll style="display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;-webkit-overflow-scrolling:touch;position:relative;z-index:1;margin:-44px calc(-1 * clamp(20px,5vw,48px)) 0;padding:4px clamp(20px,5vw,48px) 8px;scroll-padding:0 clamp(20px,5vw,48px)">${st.skills.map((s, i) => skCard(s, i, n)).join('')}</div>
        ${dotsRow(n, st.sk, 'sk-dot')}</div>`;
      mountSceneIn(body, k);
      wireCarousel(body.querySelector('[data-scroll]'), 'sk', () => { updateDots(body, 'sk'); mountSceneIn(body, st.skills[st.sk]); });
      return;
    }
    // Desktop : plaques 3D isométriques (transition fluide) + panneau
    const g = skGeom(st.sk, n);
    const plates = st.skills.map((s, i) => {
      const on = i === st.sk;
      const mini = s.tags.slice(0, 3).concat(s.tags.length > 3 ? ['+' + (s.tags.length - 3)] : []);
      return `<div data-plate="${i}" data-hsk="${i}" data-act="sk" data-i="${i}" title="${esc(s.title)}" style="position:absolute;left:50%;top:${g.top(i)}px;width:${g.PW}px;height:${g.PW}px;z-index:${n - i};${plateVarStr(on)};transform:translateX(-50%) rotateX(58deg) rotateZ(-45deg);transform-style:preserve-3d;transition:top .8s cubic-bezier(.2,.8,.2,1);cursor:pointer">
        <div style="position:absolute;inset:0;border-radius:20px;background:var(--pside);transform:translateZ(-12px);transition:background .5s"></div>
        <div style="position:absolute;inset:0;border-radius:20px;border:1px solid var(--pbc);background-color:var(--pbg);background-image:linear-gradient(var(--pgrid) 1px,transparent 1px),linear-gradient(90deg,var(--pgrid) 1px,transparent 1px);background-size:24px 24px;color:var(--pfg);padding:18px;display:flex;flex-direction:column;justify-content:space-between;transition:background-color .5s,color .5s,border-color .5s">
          <div style="display:flex;justify-content:space-between;align-items:center"><span class="mono" style="font-size:12px;color:var(--psub);opacity:var(--pop);transition:opacity .4s">${pad2(i)}</span><i class="ph ${s.icon}" style="font-size:26px;color:var(--pic);opacity:var(--pop);transition:opacity .4s"></i></div>
          <div style="font-size:21px;font-weight:500;letter-spacing:-.03em;line-height:1.05;opacity:var(--pop);transition:opacity .4s">${esc(s.title)}</div>
          <div style="display:flex;flex-wrap:wrap;gap:5px;opacity:var(--pop);transition:opacity .4s">${mini.map((t) => `<span style="padding:3px 8px;border-radius:999px;border:1px solid var(--pchip);font-size:10.5px;color:var(--psub)">${esc(t)}</span>`).join('')}</div>
        </div>
      </div>`;
    }).join('');
    body.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:clamp(16px,4vw,64px);align-items:center">
      <div data-reveal="0" style="flex:1.1 1 420px;min-width:0;position:relative;height:${g.stackH}px">
        <div style="position:absolute;left:50%;bottom:6%;width:70%;height:22%;transform:translateX(-50%);border-radius:50%;background:radial-gradient(ellipse,rgba(12,13,20,.16),transparent 70%)"></div>
        <div data-plates style="position:absolute;inset:0">${plates}</div>
      </div>
      <div style="flex:1 1 360px;min-width:0"><div id="sk-panel-inner" style="display:flex;flex-direction:column;gap:26px">${skPanelInner()}</div></div>
    </div>`;
  }
  function skGeom(ki, n) {
    const PW = window.innerWidth < 1040 ? 200 : 240, GS = n > 4 ? 30 : 38, SPLIT = Math.round(PW * 0.75) + 18, ACT = 14;
    const stackH = Math.round(PW * 0.75 + (n - 1) * GS + SPLIT + ACT + 60);
    const cs = [0]; for (let i = 1; i < n; i++) cs[i] = cs[i - 1] + (i === ki ? SPLIT : i === ki + 1 ? GS + ACT : GS);
    const off = stackH / 2 - cs[n - 1] / 2 - PW / 2;
    return { PW, stackH, top: (i) => Math.round(off + cs[i]) };
  }
  function plateObj(on) {
    return on
      ? { '--pbg': 'var(--ink)', '--pfg': 'var(--bg)', '--psub': 'color-mix(in oklab, var(--bg) 70%, transparent)', '--pic': 'var(--bg)', '--pbc': 'var(--ink)', '--pside': 'var(--acc)', '--pgrid': 'color-mix(in oklab, var(--bg) 14%, transparent)', '--pchip': 'color-mix(in oklab, var(--bg) 30%, transparent)', '--pop': '1' }
      : { '--pbg': 'var(--card)', '--pfg': 'var(--ink)', '--psub': 'var(--faint)', '--pic': 'var(--acc-ink)', '--pbc': 'var(--line)', '--pside': 'var(--line)', '--pgrid': 'color-mix(in oklab, var(--line) 70%, transparent)', '--pchip': 'var(--line)', '--pop': '0' };
  }
  const plateVarStr = (on) => Object.entries(plateObj(on)).map(([k, v]) => `${k}:${v}`).join(';');
  function skPanelInner() {
    const n = st.skills.length, ki = st.sk, k = st.skills[ki];
    return `<div style="display:flex;flex-wrap:wrap;gap:6px">${st.skills.map((s, i) => { const on = i === ki; return `<button data-hsk="${i}" data-act="sk" data-i="${i}" class="mono" style="cursor:pointer;display:flex;align-items:center;gap:8px;height:38px;padding:0 14px;border-radius:999px;border:1px solid ${on ? 'var(--ink)' : 'var(--line)'};background:${on ? 'var(--ink)' : 'transparent'};color:${on ? 'var(--bg)' : 'var(--muted)'};font-size:13.5px;font-weight:500;transition:all .3s"><span style="font-size:11px;opacity:.6">${pad2(i)}</span>${esc(s.title)}</button>`; }).join('')}</div>
      <div style="display:flex;flex-direction:column;gap:18px;animation:tf-step .55s cubic-bezier(.2,.7,.2,1) both">
        <div style="display:flex;align-items:flex-end;gap:12px"><span style="font-size:clamp(64px,8vw,112px);font-weight:500;letter-spacing:-.06em;line-height:.8;color:transparent;-webkit-text-stroke:1.2px var(--acc)">${pad2(ki)}</span><span class="mono" style="font-size:12px;color:var(--faint);margin-bottom:6px">/ ${total2(n)}</span></div>
        <h3 style="margin:0;font-size:clamp(28px,3.4vw,42px);font-weight:500;letter-spacing:-.035em;line-height:1.05">${esc(k.title)}</h3>
        <p style="margin:0;max-width:460px;font-size:16px;line-height:1.6;color:var(--muted);text-wrap:pretty">${esc(k.desc)}</p>
        <div style="display:flex;flex-wrap:wrap;gap:8px">${k.tags.map((t) => `<span style="padding:9px 15px;border-radius:999px;border:1px solid var(--line);background:var(--card);font-size:14px">${esc(t)}</span>`).join('')}</div>
      </div>`;
  }
  // Auto-défilement des plaques (desktop uniquement, pause au survol)
  let _skAuto = 0;
  function skAutoStart() {
    clearInterval(_skAuto);
    if (isMob() || reduced || st.skHover) return;
    _skAuto = setInterval(() => {
      const n = st.skills.length; if (!n || st.skHover || isMob()) return;
      setSk((st.sk + 1) % n);
    }, 4000);
  }
  function setSk(i) {
    if (st.sk === i) { skAutoStart(); return; } st.sk = i;
    const body = $('skills-body');
    if (!isMob() && body && body.querySelector('[data-plates]')) {
      const n = st.skills.length, g = skGeom(st.sk, n);
      body.querySelectorAll('[data-plate]').forEach((pl) => { const idx = +pl.dataset.plate; pl.style.top = g.top(idx) + 'px'; const o = plateObj(idx === st.sk); for (const key in o) pl.style.setProperty(key, o[key]); });
      const inner = $('sk-panel-inner'); if (inner) inner.innerHTML = skPanelInner();
    } else renderSkills();
    skAutoStart();
  }
  function updateDots(root, key) {
    const dots = root.querySelectorAll(`[data-act="${key}-dot"] span`);
    dots.forEach((s, i) => { s.style.width = (i === st[key] ? 22 : 6) + 'px'; s.style.background = i === st[key] ? 'var(--acc)' : 'var(--line)'; });
  }

  // ---------------- ESTIMATEUR ----------------
  let _tw = 0, _priceEls = [];
  function tweenTo(t) {
    cancelAnimationFrame(_tw);
    const from = { ...st.shown }, t0 = performance.now();
    if (reduced) { st.shown = { min: t.min, max: t.max }; updatePrice(); return; }
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / 650), e = 1 - Math.pow(1 - p, 3);
      st.shown = { min: from.min + (t.min - from.min) * e, max: from.max + (t.max - from.max) * e };
      updatePrice();
      if (p < 1) _tw = requestAnimationFrame(tick);
    };
    _tw = requestAnimationFrame(tick);
  }
  const priceTxt = () => (st.sel.type ? `${eur(st.shown.min)} – ${eur(st.shown.max)} €` : '— €');
  function updatePrice() { const t = priceTxt(); _priceEls.forEach((el) => (el.textContent = t)); }

  function pick(g, id) {
    const sel = st.sel;
    if (g.multi) sel[g.key] = { ...sel[g.key], [id]: !sel[g.key][id] }; else sel[g.key] = id;
    tweenTo(calc(sel)); renderEst();
    clearTimeout(pick._a);
    const step = STEPS[st.step];
    if (!g.multi && step.groups.length === 1 && st.step < STEPS.length - 1) pick._a = setTimeout(() => { st.step = Math.min(STEPS.length - 1, st.step + 1); renderEst(); }, 450);
  }

  function renderEst() {
    const root = $('est-root'); if (!root) return;
    const sel = st.sel, step = st.step, type = find('type', sel.type), c = calc(sel);
    const isOn = (g, id) => (g.multi ? !!sel[g.key][id] : sel[g.key] === id);

    const dots = STEPS.map((s, i) => `<button data-act="goto" data-i="${i}" style="cursor:pointer;background:none;border:none;padding:0;display:flex;flex-direction:column;gap:8px;text-align:left"><span style="display:block;width:100%;height:4px;border-radius:4px;background:var(--line);overflow:hidden"><span style="display:block;height:100%;background:var(--acc);transform-origin:left;transform:scaleX(${i <= step ? 1 : 0});transition:transform .5s cubic-bezier(.2,.7,.2,1)"></span></span><span style="font-size:12px;color:${i === step ? 'var(--ink)' : 'var(--faint)'};transition:color .3s">${s.short}</span></button>`).join('');

    const sView = STEPS[step];
    const groups = sView.groups.map((g) => {
      const opts = EST[g.key].map((o) => {
        const on = isOn(g, o.id);
        const mark = on ? 'ph-fill ph-check-circle' : (g.multi ? 'ph-plus-circle' : 'ph-circle');
        return `<button data-act="pick" data-g="${g.key}" data-multi="${g.multi ? 1 : 0}" data-id="${o.id}" aria-pressed="${on}" class="est-opt" style="cursor:pointer;text-align:left;min-height:124px;padding:15px;border-radius:16px;border:1px solid ${on ? 'var(--acc)' : 'var(--line)'};background:${on ? 'var(--acc-soft)' : 'var(--card)'};box-shadow:${on ? '0 0 0 3px var(--acc-soft)' : 'none'};display:flex;flex-direction:column;gap:6px;transition:border-color .25s,background .25s,box-shadow .25s,transform .25s">
          <span style="display:flex;justify-content:space-between;align-items:flex-start;width:100%;margin-bottom:4px"><i class="ph ${o.icon}" style="font-size:25px;color:${on ? 'var(--acc-ink)' : 'var(--faint)'};transition:color .25s"></i><i class="ph ${mark}" style="font-size:17px;color:${on ? 'var(--acc-ink)' : 'var(--faint)'}"></i></span>
          <span style="font-size:15px;font-weight:500;line-height:1.25;color:var(--ink)">${esc(o.label)}</span>
          <span style="font-size:12.5px;line-height:1.4;color:var(--muted)">${esc(o.desc)}</span>
          <span class="mono" style="margin-top:auto;padding-top:6px;font-size:11px;color:var(--faint)">${esc(priceOf(g.key, o))}</span>
        </button>`;
      }).join('');
      const lbl = g.label ? `<div class="mono" style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--faint)">${esc(g.label)}</div>` : '';
      return `<div style="display:flex;flex-direction:column;gap:10px">${lbl}<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,160px),1fr));gap:10px">${opts}</div></div>`;
    }).join('');

    // bricks
    const bricks = [];
    const brick = (o, main, stepI, rm) => bricks.push({ icon: o.icon, label: o.label, flex: main ? '1 1 100%' : '1 1 140px', bg: main ? 'var(--acc-soft)' : 'var(--bg)', bc: main ? 'var(--acc)' : 'var(--line)', stepI, rm: rm || '' });
    if (type) brick(type, true, 0);
    const size = find('size', sel.size); if (size) brick({ icon: size.icon, label: size.desc }, false, 1);
    EST.feat.forEach((f) => sel.feat[f.id] && brick(f, false, 2, 'feat:' + f.id));
    const design = find('design', sel.design); if (design) brick(design, false, 3);
    EST.extra.forEach((f) => sel.extra[f.id] && brick(f, false, 4, 'extra:' + f.id));
    if (sel.delai === 'urgent') brick(find('delai', 'urgent'), false, 4, 'delai');
    const bricksHtml = type ? bricks.map((b) => `<div style="flex:${b.flex};display:flex;align-items:center;gap:8px;padding:10px 10px 10px 12px;border-radius:12px;background:${b.bg};border:1px solid ${b.bc};font-size:13px;animation:tf-brick .55s cubic-bezier(.2,.9,.3,1) both"><i class="ph ${b.icon}" style="font-size:18px;color:var(--acc-ink)"></i><button data-act="goto" data-i="${b.stepI}" title="Modifier" style="cursor:pointer;flex:1;text-align:left;background:none;border:none;padding:0;font-size:13px;color:var(--ink)">${esc(b.label)}</button>${b.rm ? `<button data-act="rm" data-rm="${b.rm}" aria-label="Retirer" style="cursor:pointer;width:22px;height:22px;border-radius:50%;border:none;background:transparent;color:var(--faint);display:flex;align-items:center;justify-content:center;font-size:12px"><i class="ph ph-x"></i></button>` : ''}</div>`).join('')
      : `<div style="flex:1 1 100%;min-height:190px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:var(--faint);text-align:center;border-radius:14px;border:1px dashed var(--line)"><i class="ph ph-stack-plus" style="font-size:34px;animation:tf-float 3s ease-in-out infinite"></i><span style="font-size:14px;line-height:1.5">Ton projet se construit ici.<br>Choisis un premier bloc.</span></div>`;

    const nT = Math.max(12, Math.min(30, c.wMax || 12));
    const ticks = Array.from({ length: nT }, (_, i) => `<span style="flex:1;height:16px;border-radius:3px;background:${!type ? 'var(--line)' : i < c.wMin ? 'var(--acc)' : i < c.wMax ? 'color-mix(in oklab, var(--acc) 35%, transparent)' : 'var(--line)'};transition:background .35s;transition-delay:${i * 18}ms"></span>`).join('');

    const isPhone = sel.type === 'mobile';
    const frameMax = isPhone ? '300px' : '100%', frameR = isPhone ? '34px' : '18px', frameBc = sel.design === 'motion' ? 'var(--acc)' : 'var(--line)';
    const pt = priceTxt();

    root.innerHTML = `
      <div style="flex:1.25 1 520px;min-width:0;padding:clamp(20px,2.6vw,32px);border-radius:24px;background:var(--card);border:1px solid var(--line);display:flex;flex-direction:column;gap:26px">
        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px">${dots}</div>
        <div style="display:flex;flex-direction:column;gap:20px;animation:tf-step .45s cubic-bezier(.2,.7,.2,1) both">
          <div style="display:flex;flex-direction:column;gap:6px"><span class="mono" style="font-size:12px;color:var(--acc-ink)">Étape ${step + 1} / 5</span><h3 style="margin:0;font-size:clamp(24px,2.6vw,30px);font-weight:500;letter-spacing:-.03em">${esc(sView.title)}</h3><p style="margin:0;font-size:14px;color:var(--muted)">${esc(sView.hint)}</p></div>
          ${groups}
        </div>
        <div style="display:flex;justify-content:space-between;gap:10px;padding-top:6px">
          <button class="btn" data-act="prev" ${step === 0 ? 'disabled' : ''}><i class="ph ph-arrow-left"></i>Précédent</button>
          ${step < STEPS.length - 1 ? `<button class="btn btn-acc" data-act="next" ${!type ? 'disabled' : ''}>Suivant<i class="ph ph-arrow-right"></i></button>` : `<button class="btn btn-acc" data-act="send" style="background:var(--acc-soft)">Voir le récap &amp; envoyer<i class="ph ph-paper-plane-tilt"></i></button>`}
        </div>
      </div>
      <aside style="flex:1 1 360px;min-width:0;position:sticky;top:88px;display:flex;flex-direction:column;gap:14px">
        <div style="display:flex;justify-content:center">
          <div style="width:100%;max-width:${frameMax};border-radius:${frameR};background:var(--card);border:1px solid ${frameBc};box-shadow:var(--shadow);overflow:hidden;transition:max-width .6s cubic-bezier(.2,.8,.2,1),border-radius .6s,border-color .4s">
            <div style="display:flex;align-items:center;gap:6px;padding:10px 14px;border-bottom:1px solid var(--line)">${isPhone ? '<span style="margin:0 auto;width:60px;height:6px;border-radius:4px;background:var(--line)"></span>' : `<span style="display:flex;align-items:center;gap:6px;width:100%"><span style="width:8px;height:8px;border-radius:50%;background:var(--line)"></span><span style="width:8px;height:8px;border-radius:50%;background:var(--line)"></span><span style="width:8px;height:8px;border-radius:50%;background:var(--acc)"></span><span style="font-size:12px;color:var(--muted);margin-left:6px">${esc(type ? type.label : 'Ton projet')}</span><span class="mono" style="margin-left:auto;font-size:10.5px;color:var(--faint)">récap modifiable</span></span>`}</div>
            <div style="min-height:220px;padding:14px;display:flex;flex-wrap:wrap;align-content:flex-start;gap:8px">${bricksHtml}</div>
          </div>
        </div>
        <div style="padding:24px;border-radius:24px;background:var(--card);border:1px solid var(--line);box-shadow:var(--shadow);display:flex;flex-direction:column;gap:18px">
          <div style="display:flex;justify-content:space-between;align-items:center"><span class="mono" style="font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)">Budget estimé</span><button data-act="reset" style="cursor:pointer;background:none;border:none;display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--faint);padding:4px"><i class="ph ph-arrow-counter-clockwise"></i>Réinitialiser</button></div>
          <div aria-live="polite" data-price style="font-size:clamp(34px,3.8vw,48px);font-weight:500;letter-spacing:-.04em;line-height:1.05;color:var(--acc-ink);font-variant-numeric:tabular-nums">${pt}</div>
          <div style="display:flex;flex-direction:column;gap:10px">
            <div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px"><span style="display:flex;align-items:center;gap:6px;font-size:13px;color:var(--muted)"><i class="ph ph-clock" style="color:var(--acc-ink)"></i>Délai</span><span style="font-size:14px;font-weight:500">${type ? `${c.wMin} à ${c.wMax} semaines` : 'Selon ton projet'}</span></div>
            <div style="display:flex;gap:3px">${ticks}</div>
            ${sel.extra.maint ? '<div style="display:flex;align-items:center;gap:6px;font-size:13px;color:var(--muted)"><i class="ph ph-shield-check" style="color:var(--acc-ink)"></i>Maintenance : 40 à 80 € / mois</div>' : ''}
          </div>
          <button class="btn btn-acc" data-act="send" ${!type ? 'disabled' : ''} style="height:50px;justify-content:center">Recevoir un devis précis<i class="ph ph-paper-plane-tilt"></i></button>
          <div style="font-size:12px;line-height:1.5;color:var(--faint)">Fourchette indicative. Le prix exact dépend des détails, on en parle ensemble.</div>
        </div>
      </aside>`;
    _priceEls = Array.from(root.querySelectorAll('[data-price]'));
  }

  // délégation estimateur
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const root = $('est-root'); const inEst = root && root.contains(b);
    const a = b.dataset.act;
    if (a === 'svc') { st.svc = +b.dataset.i; renderServices(); }
    else if (a === 'svc-go') { const sv = st.services[+b.dataset.i]; if (sv && sv.est) { st.sel.type = sv.est; st.step = 1; tweenTo(calc(st.sel)); renderEst(); scrollToId('budget'); } else scrollToId('contact'); }
    else if (a === 'sk') { setSk(+b.dataset.i); }
    else if (a === 'svc-dot' || a === 'sk-dot') { const sc = $(a === 'svc-dot' ? 'services-body' : 'skills-body').querySelector('[data-scroll]'); const c = sc && sc.children[0]; if (c) sc.scrollTo({ left: (+b.dataset.i) * (c.getBoundingClientRect().width + 12), behavior: 'smooth' }); }
    else if (!inEst) return;
    else if (a === 'pick') pick({ key: b.dataset.g, multi: b.dataset.multi === '1' }, b.dataset.id);
    else if (a === 'goto') { st.step = +b.dataset.i; renderEst(); }
    else if (a === 'prev') { st.step = Math.max(0, st.step - 1); renderEst(); }
    else if (a === 'next') { st.step = Math.min(STEPS.length - 1, st.step + 1); renderEst(); }
    else if (a === 'reset') { st.sel = EMPTY_SEL(); st.step = 0; tweenTo({ min: 0, max: 0 }); renderEst(); }
    else if (a === 'rm') { const [g, id] = b.dataset.rm.split(':'); if (g === 'feat') st.sel.feat[id] = false; else if (g === 'extra') st.sel.extra[id] = false; else if (g === 'delai') st.sel.delai = 'normal'; tweenTo(calc(st.sel)); renderEst(); }
    else if (a === 'send') { if (!find('type', st.sel.type)) return; st.attached = true; renderContact(); scrollToId('contact'); }
  });

  // ---------------- MARQUEE / PARCOURS ----------------
  function renderMarquee() {
    const el = $('marquee'); if (!el) return;
    const t = Array.from(new Set(st.skills.flatMap((k) => k.tags)));
    const list = t.concat(t);
    el.innerHTML = list.map((m) => `<span style="display:flex;align-items:center;gap:36px;padding-right:36px;font-size:clamp(18px,2vw,24px);font-weight:500;letter-spacing:-.02em;color:var(--muted);white-space:nowrap">${esc(m)}<span style="width:6px;height:6px;transform:rotate(45deg);background:var(--acc)"></span></span>`).join('');
  }
  function renderParcours() {
    const el = $('parcours'); if (!el) return;
    const yr = (d) => { const y = new Date(d).getFullYear(); return y > 1900 ? ' · ' + y : ''; };
    const list = [...st.parcours].sort((a, b) => new Date(b.obtenu_en) - new Date(a.obtenu_en));
    el.innerHTML = list.map((f) => `<div style="position:relative;display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 16px;padding:10px 0 14px 22px"><span style="position:absolute;left:-5px;top:16px;width:9px;height:9px;transform:rotate(45deg);background:var(--acc)"></span><span style="flex:1 1 280px;display:flex;flex-direction:column;gap:4px"><span style="font-size:15.5px;font-weight:500;line-height:1.35">${esc(f.titre)}</span><span style="font-size:13px;color:var(--muted)">${esc((f.ecole || '') + yr(f.obtenu_en))}</span></span>${f.diplome_pdf_url ? `<a href="${esc(f.diplome_pdf_url)}" target="_blank" rel="noopener noreferrer" style="display:flex;align-items:center;gap:6px;font-size:13px"><i class="ph ph-seal-check"></i>Voir le diplôme</a>` : ''}</div>`).join('');
  }

  // ---------------- PROJETS + MODALE ----------------
  function sortedProjects() { return [...st.projects].filter((p) => p.index != null).sort((a, b) => a.index - b.index); }
  function renderProjects() {
    const el = $('work-grid'); if (!el) return;
    const ps = sortedProjects();
    el.innerHTML = ps.map((p, i) => `<article data-proj="${i}" style="display:flex;flex-direction:column;gap:18px">
      <button data-act="open" data-i="${i}" aria-label="Voir ${esc(p.titre || 'projet')}" style="cursor:pointer;position:relative;display:block;width:100%;padding:0;aspect-ratio:16/10;border-radius:20px;overflow:hidden;border:1px solid var(--line);background:var(--bg2)">
        ${p.image_url ? `<img src="${esc(p.image_url)}" alt="${esc(p.titre || '')}" loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">` : ''}
        ${p.video_url ? `<video data-v src="${esc(p.video_url)}" muted loop playsinline preload="none" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .5s"></video>` : ''}
        <span class="mono" style="position:absolute;top:14px;left:14px;padding:5px 11px;border-radius:999px;background:var(--card);border:1px solid var(--line);font-size:11px;color:var(--ink)">${esc(p.category || 'Projet')}</span>
        <span style="position:absolute;right:14px;bottom:14px;width:46px;height:46px;border-radius:50%;background:var(--card);color:var(--ink);display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:var(--shadow)"><i class="ph ph-arrows-out-simple"></i></span>
      </button>
      <div style="display:flex;gap:18px;align-items:flex-start">
        <span style="font-size:clamp(32px,3.4vw,44px);font-weight:500;letter-spacing:-.05em;line-height:.9;color:transparent;-webkit-text-stroke:1px var(--faint)">${pad2(i)}</span>
        <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:8px">
          <h3 style="margin:0;font-size:clamp(22px,2.2vw,28px);font-weight:500;letter-spacing:-.03em">${p.acces_url ? `<a href="${esc(p.acces_url)}" target="_blank" rel="noopener noreferrer" class="proj-title" style="color:var(--ink);text-decoration:none;display:inline-flex;align-items:center;gap:8px">${esc(p.titre || 'Projet')}<i class="ph ph-arrow-up-right" style="font-size:.7em;color:var(--acc-ink);transition:transform .3s"></i></a>` : esc(p.titre || 'Projet')}</h3>
          <p style="margin:0;font-size:14.5px;line-height:1.55;color:var(--muted);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(p.description || '')}</p>
          <div style="display:flex;flex-wrap:wrap;gap:14px;margin-top:4px;font-size:14px">${p.acces_url ? `<a href="${esc(p.acces_url)}" target="_blank" rel="noopener noreferrer" style="display:flex;align-items:center;gap:6px;font-weight:500">Voir le site<i class="ph ph-arrow-up-right"></i></a>` : ''}${p.source_url ? `<a href="${esc(p.source_url)}" target="_blank" rel="noopener noreferrer" style="display:flex;align-items:center;gap:6px;color:var(--muted)"><i class="ph ph-github-logo"></i>Code</a>` : ''}</div>
        </div>
      </div>
    </article>`).join('');
    el.querySelectorAll('article[data-proj]').forEach((art) => {
      const v = art.querySelector('video[data-v]');
      if (!v) return;
      art.addEventListener('mouseenter', () => { v.style.opacity = '1'; const pr = v.play(); pr && pr.catch(() => {}); });
      art.addEventListener('mouseleave', () => { v.style.opacity = '0'; v.pause(); });
    });
  }
  function renderModal() {
    const root = $('modal-root'); if (!root) return;
    const ps = sortedProjects(); const p = st.openIdx >= 0 ? ps[st.openIdx] : null;
    if (!p) { root.innerHTML = ''; document.body.style.overflow = ''; return; }
    document.body.style.overflow = 'hidden';
    root.innerHTML = `<div data-backdrop style="position:fixed;inset:0;z-index:100;background:rgba(12,13,22,.55);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:20px;animation:tf-fade .3s both">
      <div data-mstop style="position:relative;width:100%;max-width:960px;max-height:92vh;overflow:auto;background:var(--card);border:1px solid var(--line);border-radius:24px;box-shadow:0 40px 80px -20px rgba(0,0,0,.45);animation:tf-in .5s cubic-bezier(.2,.7,.2,1) both">
        <div style="position:relative;aspect-ratio:16/9;background:var(--bg2);border-bottom:1px solid var(--line)">
          ${p.image_url ? `<img src="${esc(p.image_url)}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">` : ''}
          ${p.video_url ? `<video src="${esc(p.video_url)}" autoplay muted loop playsinline controls style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"></video>` : ''}
        </div>
        <button data-act="mclose" aria-label="Fermer" style="cursor:pointer;position:absolute;top:14px;right:14px;width:42px;height:42px;border-radius:50%;border:1px solid var(--line);background:var(--card);color:var(--ink);display:flex;align-items:center;justify-content:center;font-size:17px"><i class="ph ph-x"></i></button>
        <div style="padding:clamp(22px,3.5vw,36px);display:flex;flex-wrap:wrap;gap:28px">
          <div style="flex:1 1 380px;display:flex;flex-direction:column;gap:14px">
            <span class="mono" style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--acc-ink)">${pad2(st.openIdx)} · ${esc(p.category || 'Projet')}</span>
            <h3 style="margin:0;font-size:clamp(30px,3.6vw,44px);font-weight:500;letter-spacing:-.04em;line-height:1.05">${p.acces_url ? `<a href="${esc(p.acces_url)}" target="_blank" rel="noopener noreferrer" class="proj-title" style="color:var(--ink);text-decoration:none;display:inline-flex;align-items:center;gap:10px">${esc(p.titre || 'Projet')}<i class="ph ph-arrow-up-right" style="font-size:.7em;color:var(--acc-ink);transition:transform .3s"></i></a>` : esc(p.titre || 'Projet')}</h3>
            <p style="margin:0;font-size:16px;line-height:1.65;color:var(--muted);text-wrap:pretty">${esc(p.description || '')}</p>
          </div>
          <div style="flex:0 1 220px;display:flex;flex-direction:column;gap:10px;justify-content:flex-end">
            ${p.acces_url ? `<a href="${esc(p.acces_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-acc" style="justify-content:center;height:46px">Voir le site<i class="ph ph-arrow-up-right"></i></a>` : ''}
            ${p.source_url ? `<a href="${esc(p.source_url)}" target="_blank" rel="noopener noreferrer" class="btn" style="justify-content:center;height:46px"><i class="ph ph-github-logo"></i>Code source</a>` : ''}
            <div style="display:flex;gap:8px"><button class="btn" data-act="mprev" aria-label="Précédent" style="flex:1;justify-content:center;height:46px"><i class="ph ph-arrow-left"></i></button><button class="btn" data-act="mnext" aria-label="Suivant" style="flex:1;justify-content:center;height:46px"><i class="ph ph-arrow-right"></i></button></div>
          </div>
        </div>
      </div>
    </div>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (b && b.dataset.act === 'open') { st.openIdx = +b.dataset.i; renderModal(); return; }
    if (b && b.dataset.act === 'mclose') { st.openIdx = -1; renderModal(); return; }
    if (b && (b.dataset.act === 'mnext' || b.dataset.act === 'mprev')) { const n = sortedProjects().length; st.openIdx = (st.openIdx + (b.dataset.act === 'mnext' ? 1 : -1) + n) % n; renderModal(); return; }
    // clic sur le fond (hors contenu) → fermer
    if (e.target.closest('[data-backdrop]') && !e.target.closest('[data-mstop]')) { st.openIdx = -1; renderModal(); }
  });
  window.addEventListener('keydown', (e) => { if (st.openIdx < 0) return; if (e.key === 'Escape') { st.openIdx = -1; renderModal(); } if (e.key === 'ArrowRight') { const n = sortedProjects().length; st.openIdx = (st.openIdx + 1) % n; renderModal(); } if (e.key === 'ArrowLeft') { const n = sortedProjects().length; st.openIdx = (st.openIdx - 1 + n) % n; renderModal(); } });

  // ---------------- CONTACT ----------------
  function renderContact() {
    const card = $('contact-card'); if (!card) return;
    const sel = st.sel, type = find('type', sel.type), c = calc(sel);
    const estSummary = type ? `${type.label} · ${eur(c.min)} – ${eur(c.max)} € · ${c.wMin} à ${c.wMax} sem.` : '';
    card.innerHTML = `<form id="contact-form" style="display:flex;flex-direction:column;gap:16px" novalidate>
      <div style="font-size:20px;font-weight:500;letter-spacing:-.02em">Contact express</div>
      ${st.attached && type ? `<div style="display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;background:var(--acc-soft);animation:tf-brick .55s both"><i class="ph ph-calculator" style="font-size:20px;color:var(--acc-ink)"></i><span style="flex:1;display:flex;flex-direction:column;gap:2px;min-width:0"><span style="font-size:12px;color:var(--acc-ink)">Estimation jointe</span><span style="font-size:14px;font-weight:500;color:var(--ink)">${esc(estSummary)}</span></span><button type="button" data-act="detach" aria-label="Retirer" style="cursor:pointer;width:28px;height:28px;border-radius:50%;border:none;background:transparent;color:var(--acc-ink);display:flex;align-items:center;justify-content:center"><i class="ph ph-x"></i></button></div>` : ''}
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px">
        <label style="display:flex;flex-direction:column;gap:6px;font-size:13px;color:var(--muted)">Nom<input id="cf-name" autocomplete="name" placeholder="Ton nom" style="height:48px;padding:0 14px;border-radius:12px;border:1px solid var(--line);background:var(--bg);font-size:15px;outline:none"></label>
        <label style="display:flex;flex-direction:column;gap:6px;font-size:13px;color:var(--muted)">Email<input id="cf-email" type="email" autocomplete="email" placeholder="toi@exemple.fr" style="height:48px;padding:0 14px;border-radius:12px;border:1px solid var(--line);background:var(--bg);font-size:15px;outline:none"></label>
      </div>
      <label style="display:flex;flex-direction:column;gap:6px;font-size:13px;color:var(--muted)">Message<textarea id="cf-msg" rows="5" placeholder="Dis-moi tout !" style="padding:12px 14px;border-radius:12px;border:1px solid var(--line);background:var(--bg);font-size:15px;line-height:1.5;resize:vertical;outline:none"></textarea></label>
      <!-- Honeypot anti-bots : champ invisible, les humains ne le voient pas -->
      <label aria-hidden="true" style="position:absolute;left:-9999px;top:-9999px;height:0;width:0;overflow:hidden" tabindex="-1">Ne pas remplir<input id="cf-hp" type="text" autocomplete="off" tabindex="-1"></label>
      <div id="cf-err" style="font-size:13px;color:#ef8a72;display:none;align-items:center;gap:6px"><i class="ph ph-warning-circle"></i><span></span></div>
      <button type="submit" id="cf-btn" class="btn btn-acc" style="height:52px;justify-content:center"><span data-cf-label>Envoyer</span><i class="ph ph-paper-plane-tilt" data-cf-ic></i></button>
    </form>`;
    const form = $('contact-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = $('cf-name').value.trim(), email = $('cf-email').value.trim(), msg = $('cf-msg').value.trim(), hp = $('cf-hp').value;
      const errBox = $('cf-err'); const showErr = (m) => { errBox.style.display = 'flex'; errBox.querySelector('span').textContent = m; };
      errBox.style.display = 'none';
      if (!name) return showErr('Indique ton nom.');
      if (!/^\S+@\S+\.\S+$/.test(email)) return showErr('Ton email semble incorrect.');
      if (!msg && !(st.attached && type)) return showErr('Écris quelques mots sur ton projet.');

      // Construction du récap d'estimation (joint uniquement si "attached")
      let estimate = null;
      if (st.attached && type) {
        const items = ['- ' + type.label];
        const sz = find('size', sel.size); if (sz) items.push('- ' + sz.desc);
        EST.feat.forEach((f) => sel.feat[f.id] && items.push('- ' + f.label));
        const dg = find('design', sel.design); if (dg) items.push('- ' + dg.label);
        EST.extra.forEach((f) => sel.extra[f.id] && items.push('- ' + f.label));
        if (sel.delai === 'urgent') items.push('- Urgent');
        estimate = { label: type.label, price: `${eur(c.min)} – ${eur(c.max)} €`, delay: `${c.wMin} à ${c.wMax} semaines`, items };
      }

      const btn = $('cf-btn'), btnLabel = btn.querySelector('[data-cf-label]'), btnIc = btn.querySelector('[data-cf-ic]');
      btn.disabled = true; btnLabel.textContent = 'Envoi…'; btnIc.className = 'ph ph-circle-notch';
      btnIc.style.animation = 'tf-spin 0.9s linear infinite';

      try {
        const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, message: msg, estimate, hp }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || !j.ok) {
          btn.disabled = false; btnLabel.textContent = 'Envoyer'; btnIc.className = 'ph ph-paper-plane-tilt'; btnIc.style.animation = '';
          return showErr(j.error || 'Une erreur est survenue. Réessaie.');
        }
        card.innerHTML = `<div style="min-height:420px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center">
          <span style="width:76px;height:76px;border-radius:50%;background:var(--acc-soft);color:var(--acc-ink);display:flex;align-items:center;justify-content:center;font-size:34px;animation:tf-pop .6s cubic-bezier(.3,1.5,.5,1) both"><i class="ph-bold ph-check"></i></span>
          <div style="font-size:24px;font-weight:500;letter-spacing:-.02em;animation:tf-in .6s .15s both">Message envoyé</div>
          <div style="font-size:15px;color:var(--muted);max-width:340px;line-height:1.55;animation:tf-in .6s .25s both">Merci ${esc(name)}, j'ai bien reçu ton message et je te réponds par email rapidement.</div>
          <button data-act="recontact" style="cursor:pointer;background:none;border:none;color:var(--faint);font-size:13px;animation:tf-in .6s .45s both;margin-top:8px">Envoyer un autre message</button>
        </div>`;
      } catch (err) {
        btn.disabled = false; btnLabel.textContent = 'Envoyer'; btnIc.className = 'ph ph-paper-plane-tilt'; btnIc.style.animation = '';
        showErr('Problème de connexion. Réessaie.');
      }
    });
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'detach') { st.attached = false; renderContact(); }
    else if (b.dataset.act === 'recontact') renderContact();
  });

  // ---------------- HEADER / NAV / THEME ----------------
  function renderNav() {
    const nav = $('nav'); if (!nav) return;
    nav.innerHTML = NAV.map((n) => `<a href="${n[0]}" data-sec="${n[2]}" style="position:relative;padding:8px 12px;border-radius:8px;color:var(--muted);transition:color .3s">${n[1]}<span style="position:absolute;left:12px;right:12px;bottom:2px;height:1px;background:var(--acc);transform-origin:left;transform:scaleX(0);transition:transform .4s cubic-bezier(.2,.7,.2,1)"></span></a>`).join('');
    const menu = $('mobile-menu');
    if (menu) menu.innerHTML = NAV.map((n, i) => `<a href="${n[0]}" data-act="closemenu" style="display:flex;align-items:baseline;gap:14px;font-size:34px;font-weight:500;letter-spacing:-.035em;color:var(--ink);padding:12px 0;border-bottom:1px solid var(--line);animation:tf-step .5s both"><span class="mono" style="font-size:12px;color:var(--acc-ink)">${pad2(i)}</span>${n[1]}</a>`).join('');
  }
  function setActiveSection(id) {
    document.querySelectorAll('#nav a[data-sec]').forEach((a) => {
      const on = a.dataset.sec === id;
      a.style.color = on ? 'var(--ink)' : 'var(--muted)';
      a.querySelector('span').style.transform = `scaleX(${on ? 1 : 0})`;
    });
  }
  function applyThemeIcon() {
    const dark = document.documentElement.dataset.theme === 'dark';
    const i = $('theme-btn').querySelector('i');
    i.className = 'ph ' + (dark ? 'ph-sun' : 'ph-moon-stars');
    i.style.transform = `rotate(${dark ? 180 : 0}deg)`;
  }
  function wireHeader() {
    renderNav(); applyThemeIcon();
    $('theme-btn').addEventListener('click', () => {
      const root = document.documentElement; root.classList.add('tf-anim');
      clearTimeout(wireHeader._t); wireHeader._t = setTimeout(() => root.classList.remove('tf-anim'), 650);
      const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = theme; try { localStorage.setItem('tf-theme', theme); } catch (e) {}
      applyThemeIcon();
      renderServices(); renderSkills();
    });
    const menuBtn = $('menu-btn'), menu = $('mobile-menu');
    const setMenu = (open) => { menu.hidden = !open; menuBtn.querySelector('i').className = 'ph ' + (open ? 'ph-x' : 'ph-list'); document.body.style.overflow = open ? 'hidden' : ''; };
    menuBtn.addEventListener('click', () => setMenu(menu.hidden));
    menu.addEventListener('click', (e) => { if (e.target.closest('[data-act="closemenu"]')) setMenu(false); });
    const applyWidth = () => { const narrow = window.innerWidth < 980; $('nav').style.display = narrow ? 'none' : 'flex'; $('nav-cta').style.display = narrow ? 'none' : 'flex'; menuBtn.style.display = narrow ? 'flex' : 'none'; if (!narrow && !menu.hidden) setMenu(false); };
    applyWidth(); window.addEventListener('resize', applyWidth);
  }
  function scrollToId(id) { const el = $(id); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 68, behavior: 'smooth' }); }

  // ---------------- SCROLL (progress, reveal, active, parallax) ----------------
  function wireScroll() {
    const prog = $('progress');
    window.addEventListener('scroll', () => { const h = document.documentElement.scrollHeight - window.innerHeight; if (prog) prog.style.transform = `scaleX(${h > 0 ? window.scrollY / h : 0})`; }, { passive: true });

    if ('IntersectionObserver' in window && !reduced) {
      const io = new IntersectionObserver((es) => es.forEach((en) => {
        if (!en.isIntersecting) return; const el = en.target, d = +el.dataset.reveal || 0;
        el.style.transitionDelay = d + 'ms'; el.style.opacity = '1'; el.style.transform = 'none'; el.style.filter = 'none';
        io.unobserve(el);
      }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      const scan = () => document.querySelectorAll('[data-reveal]:not([data-rv])').forEach((el) => {
        el.setAttribute('data-rv', '1');
        if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
        el.style.opacity = '0'; el.style.transform = 'translateY(calc(var(--amp) * 3.2)) scale(.985)'; el.style.filter = 'blur(6px)';
        el.style.transition = 'opacity .9s cubic-bezier(.2,.7,.2,1), transform 1.1s cubic-bezier(.2,.7,.2,1), filter .9s ease';
        io.observe(el);
      });
      scan(); wireScroll._scan = scan;

      const secIO = new IntersectionObserver((es) => es.forEach((en) => en.isIntersecting && setActiveSection(en.target.id)), { rootMargin: '-45% 0px -50% 0px' });
      ['about', 'services', 'budget', 'work', 'skills', 'contact'].forEach((id) => { const el = $(id); el && secIO.observe(el); });
    }

    const hero = $('hero-illu');
    if (hero && !reduced) window.addEventListener('pointermove', (e) => {
      if (window.scrollY >= window.innerHeight) return;
      const x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5;
      hero.querySelectorAll('[data-depth]').forEach((l) => { const d = +l.dataset.depth; l.style.translate = `${(-x * d).toFixed(1)}px ${(-y * d).toFixed(1)}px`; });
    }, { passive: true });

    $('copy-btn').addEventListener('click', () => {
      try { navigator.clipboard.writeText('tekofabricefolly@gmail.com'); } catch (e) {}
      const btn = $('copy-btn'); btn.querySelector('i').className = 'ph ph-check'; btn.querySelector('span').textContent = 'Copié'; btn.style.color = 'var(--ok)';
      clearTimeout($('copy-btn')._t); $('copy-btn')._t = setTimeout(() => { btn.querySelector('i').className = 'ph ph-copy'; btn.querySelector('span').textContent = 'Copier'; btn.style.color = 'var(--muted)'; }, 1800);
    });
  }

  function renderDynamic() { renderServices(); renderSkills(); renderEst(); renderProjects(); renderMarquee(); renderParcours(); if (wireScroll._scan) wireScroll._scan(); }

  // ---------------- SKELETONS (shimmer) ----------------
  function skelServices() {
    const el = $('services-body'); if (!el) return;
    if (isMob()) {
      el.innerHTML = `<div style="display:flex;flex-direction:column">
        <div class="sk-box" style="aspect-ratio:5/4;max-width:460px;width:86%;margin:0 auto;border-radius:16px"></div>
        <div style="display:flex;gap:12px;margin:-44px calc(-1 * clamp(20px,5vw,48px)) 0;padding:4px clamp(20px,5vw,48px) 8px;position:relative;z-index:1;overflow:hidden">
          ${Array.from({length:2},()=>`<div style="flex:0 0 84%;padding:22px;border-radius:20px;border:1px solid var(--line);background:var(--card);display:flex;flex-direction:column;gap:14px">
            <div style="display:flex;justify-content:space-between;align-items:center"><div class="sk-box sk-line" style="width:60px"></div><div class="sk-box" style="width:40px;height:40px;border-radius:12px"></div></div>
            <div class="sk-box sk-line" style="width:70%;height:22px"></div>
            <div class="sk-wrap"><div class="sk-box sk-line" style="width:95%"></div><div class="sk-box sk-line" style="width:80%"></div></div>
            <div style="display:flex;gap:6px"><div class="sk-box" style="width:56px;height:22px;border-radius:999px"></div><div class="sk-box" style="width:72px;height:22px;border-radius:999px"></div></div>
            <div class="sk-box" style="margin-top:auto;height:48px;border-radius:999px"></div>
          </div>`).join('')}
        </div></div>`;
      return;
    }
    el.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:clamp(28px,4vw,56px);align-items:flex-start">
      <div style="flex:1 1 420px;min-width:0;display:flex;flex-direction:column;border-top:1px solid var(--line)">
        ${Array.from({length:6},()=>`<div style="display:flex;align-items:center;gap:clamp(12px,2vw,22px);padding:clamp(16px,2vw,22px) 0;border-bottom:1px solid var(--line)">
          <div class="sk-box sk-line" style="width:24px;height:12px;flex:none"></div>
          <div class="sk-box sk-line" style="flex:1;max-width:60%;height:28px"></div>
          <div class="sk-box" style="width:40px;height:40px;border-radius:50%;flex:none"></div>
        </div>`).join('')}
      </div>
      <div style="flex:1 1 440px;min-width:0;max-width:540px;margin:0 auto;display:flex;flex-direction:column;gap:16px">
        <div class="sk-box" style="aspect-ratio:5/4;border-radius:16px"></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap"><div class="sk-box" style="width:70px;height:26px;border-radius:999px"></div><div class="sk-box" style="width:90px;height:26px;border-radius:999px"></div><div class="sk-box" style="margin-left:auto;width:160px;height:40px;border-radius:999px"></div></div>
      </div>
    </div>`;
  }
  function skelSkills() {
    const el = $('skills-body'); if (!el) return;
    if (isMob()) {
      el.innerHTML = `<div style="display:flex;flex-direction:column">
        <div class="sk-box" style="aspect-ratio:5/4;max-width:460px;width:86%;margin:0 auto;border-radius:16px"></div>
        <div style="display:flex;gap:12px;margin:-44px calc(-1 * clamp(20px,5vw,48px)) 0;padding:4px clamp(20px,5vw,48px) 8px;position:relative;z-index:1;overflow:hidden">
          ${Array.from({length:2},()=>`<div style="flex:0 0 84%;padding:22px;border-radius:20px;border:1px solid var(--line);background:var(--card);display:flex;flex-direction:column;gap:14px">
            <div style="display:flex;justify-content:space-between;align-items:center"><div class="sk-box sk-line" style="width:60px"></div><div class="sk-box" style="width:40px;height:40px;border-radius:12px"></div></div>
            <div class="sk-box sk-line" style="width:70%;height:22px"></div>
            <div class="sk-wrap"><div class="sk-box sk-line" style="width:95%"></div><div class="sk-box sk-line" style="width:80%"></div></div>
            <div style="display:flex;gap:6px;margin-top:auto"><div class="sk-box" style="width:70px;height:26px;border-radius:999px"></div><div class="sk-box" style="width:90px;height:26px;border-radius:999px"></div></div>
          </div>`).join('')}
        </div></div>`;
      return;
    }
    el.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:clamp(16px,4vw,64px);align-items:center">
      <div style="flex:1.1 1 420px;min-width:0;position:relative;height:420px;display:flex;align-items:center;justify-content:center">
        <div class="sk-box" style="width:240px;height:240px;border-radius:20px;transform:rotateX(58deg) rotateZ(-45deg)"></div>
      </div>
      <div style="flex:1 1 360px;min-width:0;display:flex;flex-direction:column;gap:22px">
        <div style="display:flex;flex-wrap:wrap;gap:6px">${Array.from({length:4},()=>`<div class="sk-box" style="width:120px;height:38px;border-radius:999px"></div>`).join('')}</div>
        <div class="sk-box sk-line" style="width:72px;height:72px;border-radius:12px"></div>
        <div class="sk-box sk-line" style="width:60%;height:34px"></div>
        <div class="sk-wrap"><div class="sk-box sk-line" style="width:95%"></div><div class="sk-box sk-line" style="width:80%"></div><div class="sk-box sk-line" style="width:70%"></div></div>
        <div style="display:flex;flex-wrap:wrap;gap:8px">${Array.from({length:4},()=>`<div class="sk-box" style="width:80px;height:36px;border-radius:999px"></div>`).join('')}</div>
      </div>
    </div>`;
  }
  function skelProjects() {
    const el = $('work-grid'); if (!el) return;
    el.innerHTML = Array.from({length:3},()=>`<div style="display:flex;flex-direction:column;gap:18px">
      <div class="sk-box" style="width:100%;aspect-ratio:16/10;border-radius:20px"></div>
      <div style="display:flex;gap:18px;align-items:flex-start">
        <div class="sk-box sk-line" style="width:48px;height:48px;flex:none;border-radius:8px"></div>
        <div class="sk-wrap" style="flex:1"><div class="sk-box sk-line" style="width:55%;height:26px"></div><div class="sk-box sk-line" style="width:95%"></div><div class="sk-box sk-line" style="width:70%"></div></div>
      </div>
    </div>`).join('');
  }
  function skelParcours() {
    const el = $('parcours'); if (!el) return;
    el.innerHTML = Array.from({length:2},()=>`<div style="position:relative;display:flex;align-items:flex-start;gap:16px;padding:10px 0 14px 22px">
      <span style="position:absolute;left:-5px;top:16px;width:9px;height:9px;transform:rotate(45deg);background:var(--line)"></span>
      <div class="sk-wrap" style="flex:1"><div class="sk-box sk-line" style="width:80%"></div><div class="sk-box sk-line" style="width:40%;height:10px"></div></div>
    </div>`).join('');
  }
  function renderSkeletons() { skelServices(); skelSkills(); skelProjects(); skelParcours(); }

  // ---------------- DATA ----------------
  let _rendered = false;
  function finishRender() { if (_rendered) return; _rendered = true; renderDynamic(); }
  async function loadLive() {
    const get = (p) => fetch(API + p).then((r) => r.json()).then((r) => (r && r.success && Array.isArray(r.data) ? r.data : null)).catch(() => null);
    // Sécurité : si le réseau traîne, on bascule sur les fallbacks après 3s.
    const safety = setTimeout(finishRender, 3000);
    const [sc, sv, sk, pr, pa] = await Promise.all([get('scenes'), get('services'), get('competences'), get('projets'), get('parcours')]);
    clearTimeout(safety);
    if (sc && sc.length) { st.scenesById = {}; st.scenesBySlug = {}; sc.forEach((s) => { st.scenesById[s.id] = s; st.scenesBySlug[s.slug] = s; }); }
    if (sv && sv.length) st.services = ordered(sv.map(normSvc)).filter((s) => s.actif);
    if (sk && sk.length) st.skills = ordered(sk.map(normSkill));
    if (pr && pr.length) st.projects = pr;
    if (pa && pa.length) st.parcours = pa;
    st.svc = 0; st.sk = 0;
    finishRender();
  }

  // ---------------- INIT ----------------
  function init() {
    wireHeader(); wireScroll();
    renderContact();
    renderEst(); renderMarquee(); // contenu non lié à la BDD, rendu direct
    renderSkeletons();            // skeletons pour services/skills/projets/parcours
    setActiveSection('about');

    // Hover desktop : change la scène des services / la plaque active des compétences
    document.addEventListener('mouseover', (e) => {
      if (window.innerWidth < 760) return;
      const r = e.target.closest('[data-hsvc]');
      if (r) { const i = +r.dataset.hsvc; if (st.svc !== i) { st.svc = i; renderServices(); } return; }
      const k = e.target.closest('[data-hsk]');
      if (k) setSk(+k.dataset.hsk);
    });

    // Resize : re-render des sections responsives au changement de palier
    let bucket = layoutBucket();
    window.addEventListener('resize', () => {
      clearTimeout(init._rz);
      init._rz = setTimeout(() => { const b = layoutBucket(); if (b !== bucket) { bucket = b; renderServices(); renderSkills(); skAutoStart(); } }, 160);
    });

    // Auto-défilement des plaques : pause au survol / sortie du viewport
    const sk = $('skills'); if (sk) {
      sk.addEventListener('pointerenter', () => { st.skHover = true; clearInterval(_skAuto); });
      sk.addEventListener('pointerleave', () => { st.skHover = false; skAutoStart(); });
      if ('IntersectionObserver' in window) new IntersectionObserver((es) => es.forEach((en) => en.isIntersecting ? skAutoStart() : clearInterval(_skAuto)), { threshold: 0.1 }).observe(sk);
    }
    skAutoStart();

    loadLive();
  }
  function layoutBucket() { const w = window.innerWidth; return (w < 760 ? 'm' : 'd') + (w < 1040 ? '1' : '2'); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
