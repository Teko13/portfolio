// =====================================================================
//  Composant header partagé — injecté à l'identique sur toutes les pages.
//  Monté dans <div id="site-header"></div> (fallback : début du <body>).
// =====================================================================
(function () {
    const path = window.location.pathname;
    const onHome = path === '/' || path.endsWith('/') || path.endsWith('/index.html') || path === '/index.html';
    const base = onHome ? '' : 'index.html';
    const brandHref = onHome ? '#accueil' : 'index.html';

    const links = [
        ['Services', 'services'],
        ['Projets', 'projets'],
        ['À propos', 'apropos'],
        ['Contact', 'contact'],
    ];

    const header = document.createElement('header');
    header.className = 'nav site-nav';
    header.innerHTML =
        `<a href="${brandHref}" class="site-brand" aria-label="Teko Fabrice — accueil">` +
        `<img src="favicon.svg" alt="Teko Fabrice" class="site-brand-logo" width="38" height="38"></a>` +
        `<nav class="nav-links">` +
        links.map(([label, anchor]) => `<a href="${base}#${anchor}">${label}</a>`).join('') +
        `</nav>` +
        `<a href="${base}#estimateur" class="btn btn-primary" style="font-size:13px;color:var(--color-accent)">Estimer mon projet</a>`;

    const mount = document.getElementById('site-header');
    if (mount) {
        mount.replaceWith(header);
    } else {
        document.body.prepend(header);
    }
})();
