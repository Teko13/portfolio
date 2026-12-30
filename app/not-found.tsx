import Link from 'next/link';
export default function NotFound() { return <main className="legal"><h1>Cette page n&apos;est pas en ligne.</h1><p>Le lien est peut-être ancien. Tout se passe sur la page d&apos;accueil.</p><p><Link className="btn btn-main" href="/">Revenir à l&apos;accueil</Link></p></main>; }
