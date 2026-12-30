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
  it('garde les trois mondes et range les autres projets du CMS dans le monde partagé', async () => {
    cms({ projets: [row(2, 'MUE'), row(1, 'Centauri'), row(3, 'Sillage')] });
    const { projects } = await getContent();
    expect(projects.map((p) => p.slug)).toEqual(['centauri', 'nyrvanah', 'jardin-enchante', 'autres-projets']);
    expect(projects[0].url).toBe('https://1.example.com');
    expect(projects[3].items!.map((p) => p.title)).toEqual(['MUE', 'Sillage']);
    expect(projects[3].items![0]).toMatchObject({ text: 'Un site pour une marque.', source: 'https://github.com/x/2' });
  });
  it('écarte un média disparu, une vidéo .mov et une vidéo trop lourde', async () => {
    cms({ projets: [row(1, 'Centauri', { video_url: 'https://media.example.com/v.mov' }), row(2, 'Nyrvanah', { video_url: 'https://media.example.com/big.mp4' }), row(3, 'Jardin Enchanté', { image_url: 'https://media.example.com/gone.png', video_url: 'https://media.example.com/ok.mp4' })] },
      (u) => (u.endsWith('gone.png') ? { status: 400 } : u.endsWith('.mov') ? { status: 200, type: 'video/quicktime' } : u.endsWith('big.mp4') ? { status: 200, type: 'video/mp4', size: 3e7 } : { status: 200, type: 'video/mp4' }));
    const [a, b, c] = (await getContent()).projects;
    expect([a.video, b.video, c.image]).toEqual([undefined, undefined, undefined]); expect(c.video).toBe('https://media.example.com/ok.mp4');
  });
  it("corrige une année saisie « 0022 » et range le parcours dans l'ordre", async () => {
    cms({ parcours: [{ obtenu_en: '2024-05-15T00:00:00+00:00', titre: 'B', ecole: 'E' }, { obtenu_en: '0022-11-30T00:00:00+00:00', titre: 'A', ecole: 'E', diplome_pdf_url: 'https://media.example.com/a.pdf' }] });
    const { diplomas } = await getContent();
    expect(diplomas.map((d) => d.year)).toEqual(['2022', '2024']); expect(diplomas[0].title).toBe(CONTENT.diplomas[0].title);
  });
  it('reste complet quand le CMS ne répond pas', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('hors ligne'); }));
    const c = await getContent();
    expect(c.projects).toHaveLength(3); expect(c.services).toHaveLength(8); expect(c.diplomas).toHaveLength(2);
  });
});
