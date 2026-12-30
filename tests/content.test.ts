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
  it('donne le monde par défaut à un nouveau projet, et un monde partagé à plusieurs', async () => {
    cms({ projets: [row(1, 'Tout neuf'), row(2, 'Aplomb')] });
    expect((await getContent()).projects.map((p) => [p.slug, p.world.kind])).toEqual([['tout-neuf', 'generic'], ['aplomb', 'aplomb']]);
    cms({ projets: [row(1, 'Tout neuf'), row(2, 'Aplomb'), row(3, 'Autre')] });
    const { projects } = await getContent();
    expect(projects.map((p) => p.slug)).toEqual(['aplomb', 'autres-projets']); expect(projects[1].items!.map((p) => p.title)).toEqual(['Tout neuf', 'Autre']);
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
    expect(diplomas.map((d) => d.year)).toEqual(['2022', '2024']); expect(diplomas[0].title).toBe(CONTENT.diplomas[0].title);
  });
  it('reste complet quand le CMS ne répond pas', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('hors ligne'); }));
    const c = await getContent();
    expect(c.projects.map((p) => p.world.kind)).toEqual(['centauri', 'aero', 'mue', 'minaude', 'sillage', 'personne', 'aplomb', 'certiscan']); expect(c.services).toHaveLength(8); expect(c.diplomas).toHaveLength(2);
  });
});
