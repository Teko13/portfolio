import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
import { getContent } from '@/lib/content';
import { CONTENT } from '@/config/content';

const row = (id: number, titre: string, more = {}) => ({ id, titre, description: 'un site pour une marque. Une deuxième phrase.', index: id, acces_url: `https://${id}.example.com`, source_url: `https://github.com/x/${id}.git`, image_url: `https://media.example.com/${id}.png`, video_url: null, ...more });
const cms = (data: Record<string, unknown[]>, media: (u: string) => { status: number; type?: string; size?: number } = () => ({ status: 200 })) =>
  vi.stubGlobal('fetch', vi.fn(async (u: string, o?: RequestInit) => {
    if (o?.method === 'HEAD') { const m = media(u); return new Response(null, { status: m.status, headers: { 'content-type': m.type ?? 'image/png', 'content-length': String(m.size ?? 1000) } }); }
    return Response.json({ success: true, data: data[u.split('/').pop()!] ?? [] });
  }));
afterEach(() => vi.unstubAllGlobals());

describe('contenu et CMS', () => {
  it('suit la liste et l’ordre du CMS : un projet retiré là-bas disparaît ici', async () => {
    cms({ projets: [row(3, 'MUE'), row(1, 'CertiScan'), row(2, 'Sillage')] });
    const { projects } = await getContent();
    expect(projects.map((p) => p.slug)).toEqual(['certiscan', 'sillage', 'mue']);
    expect(projects.map((p) => p.world.kind)).toEqual(['certiscan', 'sillage', 'mue']);
    expect(projects[2]).toMatchObject({ title: 'MUE', text: 'Un site pour une marque.', url: 'https://3.example.com', source: 'https://github.com/x/3' });
  });
  it('donne un monde générique, à sa place, à chaque projet qui n’a pas le sien', async () => {
    cms({ projets: [row(1, 'Tout neuf'), row(2, 'Aplomb'), row(3, 'Autre')] });
    const { projects } = await getContent();
    expect(projects.map((p) => [p.slug, p.world.kind])).toEqual([['tout-neuf', 'generic'], ['aplomb', 'aplomb'], ['autre', 'generic']]);
    expect(projects[0].world.object).not.toBe(projects[2].world.object);
  });
  it('au-delà de trois, les projets sans monde partagent le même', async () => {
    cms({ projets: [row(1, 'A'), row(2, 'Aplomb'), row(3, 'B'), row(4, 'C'), row(5, 'D')] });
    const { projects } = await getContent();
    expect(projects.map((p) => p.slug)).toEqual(['aplomb', 'autres-projets']); expect(projects[1].items!.map((p) => p.title)).toEqual(['A', 'B', 'C', 'D']);
  });
  it('sépare deux projets du même titre', async () => {
    cms({ projets: [row(1, 'MUE'), row(2, 'MUE')] });
    expect((await getContent()).projects.map((p) => [p.slug, p.world.kind])).toEqual([['mue', 'mue'], ['mue-2', 'generic']]);
  });
  it('reconnaît un projet renommé à son adresse', async () => {
    cms({ projets: [row(1, 'Aplomb Construction', { acces_url: 'https://aplomb-build.vercel.app/accueil' })] });
    expect((await getContent()).projects[0]).toMatchObject({ slug: 'aplomb', title: 'Aplomb Construction', world: { kind: 'aplomb' } });
  });
  it('raccourcit une longue description à son début', async () => {
    cms({ projets: [row(1, 'Centauri', { description: "Plateforme SaaS d'orchestration d'IA générative : un studio unique pour créer du texte, des images, des vidéos et de l'audio avec les meilleurs modèles du marché. Suite." })] });
    expect((await getContent()).projects[0].text).toBe("Plateforme SaaS d'orchestration d'IA générative.");
  });
  it('garde l’extrait léger tant que la vidéo du CMS est la même, sinon prend la nouvelle si elle est utilisable', async () => {
    const mue = CONTENT.projects.find((p) => p.slug === 'mue')!, films = (v: string) => cms({ projets: [row(1, 'MUE', { video_url: `https://media.example.com/${v}` })] }, (u) => (u.endsWith('.mov') ? { status: 200, type: 'video/quicktime' } : u.endsWith('big.mp4') ? { status: 200, type: 'video/mp4', size: 3e7 } : { status: 200, type: 'video/mp4' })), film = async () => (await getContent()).projects[0].video;
    films(`${mue.clipOf}.mov`); expect(await film()).toBe('/projets/mue.mp4');
    films('ok.mp4'); expect(await film()).toBe('https://media.example.com/ok.mp4');
    films('autre.mov'); expect(await film()).toBeUndefined(); films('big.mp4'); expect(await film()).toBeUndefined();
  });
  it('écarte une image disparue', async () => {
    cms({ projets: [row(1, 'Centauri')] }, () => ({ status: 400 })); expect((await getContent()).projects[0].image).toBeUndefined();
  });
  it("corrige une année saisie « 0022 » et range le parcours dans l'ordre", async () => {
    cms({ parcours: [{ obtenu_en: '2024-05-15T00:00:00+00:00', titre: 'B', ecole: 'E' }, { obtenu_en: '0022-11-30T00:00:00+00:00', titre: 'A', ecole: 'E', diplome_pdf_url: 'https://media.example.com/a.pdf' }] });
    const { diplomas } = await getContent();
    expect(diplomas.map((d) => d.year)).toEqual(['2022', '2024']); expect(diplomas[0].title).toBe('A');
  });
  it('reste complet quand le CMS ne répond pas', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('hors ligne'); }));
    const c = await getContent();
    expect(c.projects.map((p) => p.world.kind)).toEqual(['centauri', 'aero', 'mue', 'minaude', 'sillage', 'personne', 'aplomb', 'certiscan']); expect(c.services).toHaveLength(8); expect(c.diplomas).toHaveLength(2);
  });
});

describe('services, compétences et parcours', () => {
  const svc = (index: number, titre: string, more = {}) => ({ id: index, index, titre, description: `Texte ${index}`, tags: ['React'], est: null, actif: true, scene_id: null, ...more });
  it('suit les services du CMS : ordre, textes, services masqués ou nouveaux', async () => {
    cms({ services: [svc(3, 'Audit', { scene_id: '537ac448-dadd-4336-975b-db11b2cc3250' }), svc(1, 'E-commerce', { est: 'ecommerce' }), svc(2, 'Site vitrine', { actif: false }), svc(4, 'Formation')] });
    const { services } = await getContent();
    expect(services.map((s) => [s.title, s.text, s.object, s.estimate])).toEqual([['E-commerce', 'Texte 1.', 'bag', 'ecommerce'], ['Audit', 'Texte 3.', 'lighthouse', undefined], ['Formation', 'Texte 4.', 'window', undefined]]);
  });
  it('lit les compétences du CMS et leurs technos en fin de description', async () => {
    cms({ competences: [{ index: 2, titre: 'Bases de données & APIs', description: 'Des données.\nStack : SQL, Supabase.', tags: null }, { index: 1, titre: 'Développement mobile', description: 'Des applis.\nStack : React Native, Flutter.', tags: null }], services: [svc(1, 'Application mobile', { tags: ['Flutter'] })] });
    const { skills } = await getContent();
    expect(skills.map((s) => [s.title, s.text, s.figure])).toEqual([['Développement mobile', 'Des applis.', 'phone'], ['Bases de données & APIs', 'Des données.', 'database']]);
    expect(skills[0].stars).toEqual([{ name: 'React Native', services: ['application-mobile'] }, { name: 'Flutter', services: ['application-mobile'] }]);
    expect(skills[1].stars.map((s) => s.name)).toEqual(['SQL', 'Supabase']);
  });
});

describe('CMS en panne', () => {
  const broken = (n: number, how: () => Promise<Response>) => { let left = n; vi.stubGlobal('fetch', vi.fn(async (u: string, o?: RequestInit) => (o?.method === 'HEAD' ? new Response(null) : u.endsWith('projets') && left-- > 0 ? how() : Response.json({ success: true, data: u.endsWith('projets') ? [row(1, 'MUE')] : [] })))); };
  it('réessaie une fois avant de renoncer', async () => {
    broken(1, async () => { throw new Error('délai dépassé'); });
    const c = await getContent({ strict: true }); expect(c.backup).toBe(false); expect(c.projects.map((p) => p.slug)).toEqual(['mue']);
  });
  it('en ligne, échoue pour que la dernière bonne page reste servie', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    broken(9, async () => new Response('', { status: 503 })); await expect(getContent({ strict: true })).rejects.toThrow('CMS indisponible');
  });
  it('à la construction, sert la copie de secours et le signale', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    broken(9, async () => new Response('<html>', { status: 200 })); const c = await getContent();
    expect(c.backup).toBe(true); expect(c.projects).toHaveLength(CONTENT.projects.length);
  });
});
