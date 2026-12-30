import { NextResponse, type NextRequest } from 'next/server';
import { drawingSvg, validate, type ContactClean, type ContactInput } from '@/lib/contact';

/**
 * Envoi des messages : même service que l'ancien site (bot Telegram), mêmes variables.
 *   TELEGRAM_BOT_TOKEN   jeton du bot (@BotFather)
 *   TELEGRAM_CHAT_ID     conversation destinataire
 * Sans ces clés, la route répond en mode démonstration : rien n'est envoyé, et elle le dit.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const WINDOW_MS = 10 * 60 * 1000, MAX_HITS = 3, MAX_BODY = 250_000, hits = new Map<string, number[]>();
function allowed(ip: string) {
  const now = Date.now(), list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (hits.size > 5000) hits.clear();
  if (list.length >= MAX_HITS) { hits.set(ip, list); return false; }
  hits.set(ip, [...list, now]); return true;
}
const refund = (ip: string) => hits.set(ip, (hits.get(ip) ?? []).slice(0, -1));
const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const esc = (s: string) => s.replace(/[_*[\]()~`>#+\-=|{}.!\\]/g, '\\$&');

function toTelegram(d: ContactClean) {
  const l = ['*Nouveau message portfolio*', '', `*Nom* : ${esc(d.name)}`, `*E\\-mail* : ${esc(d.email)}`];
  if (d.message) l.push('', '*Message*', esc(d.message.slice(0, 3000)));
  if (d.estimate) {
    l.push('', '*Estimation jointe*', `Budget : ${esc(d.estimate.price)}`, `Délai : ${esc(d.estimate.weeks)}`);
    d.estimate.lines.filter((x) => x.group !== 'maint').forEach((x) => l.push(`\\- ${esc(x.label)} \\(${esc(x.price)}\\)`));
    const m = d.estimate.lines.find((x) => x.group === 'maint'); if (m) l.push(`Maintenance, à part : ${esc(m.price)}`);
  }
  return l.join('\n');
}

/** Dit seulement si l'envoi est configuré, jamais avec quoi. */
export const GET = () => reply({ demo: !process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID });

export async function POST(req: NextRequest) {
  const text = await req.text().catch(() => ''); if (!text || text.length > MAX_BODY) return reply({ ok: false, error: 'Requête invalide.' }, 400);
  let body: Partial<ContactInput>; try { body = JSON.parse(text); } catch { return reply({ ok: false, error: 'Requête invalide.' }, 400); }
  if (!body || typeof body !== 'object') return reply({ ok: false, error: 'Requête invalide.' }, 400);
  // Champ piège : un humain ne le voit pas. On ne répond jamais « envoyé » si rien n'est parti,
  // au cas où un remplissage automatique l'aurait touché.
  if (typeof body.hp === 'string' && body.hp.trim()) return reply({ ok: false, error: "Ton message n'est pas parti. Écris-moi directement par e-mail." }, 400);
  const v = validate(body); if (!v.ok) return reply({ ok: false, error: 'Vérifie les champs signalés.', errors: v.errors }, 422);

  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID; if (!token || !chat) return reply({ ok: true, demo: true });
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'inconnue'; if (!allowed(ip)) return reply({ ok: false, error: 'Tu as déjà envoyé plusieurs messages. Réessaie dans dix minutes, ou écris-moi directement par e-mail.' }, 429);

  const api = `${process.env.TELEGRAM_API_BASE || 'https://api.telegram.org'}/bot${token}`;
  try {
    const r = await fetch(`${api}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text: toTelegram(v.data), parse_mode: 'MarkdownV2', link_preview_options: { is_disabled: true } }), signal: AbortSignal.timeout(9000) });
    const j = await r.json().catch(() => null); if (!r.ok || !j?.ok) throw new Error(`Telegram ${r.status}`);
    if (v.data.drawing) {
      // Le message est déjà parti : si le dessin échoue, l'envoi reste un succès.
      const f = new FormData(); f.set('chat_id', chat); f.set('document', new Blob([drawingSvg(v.data.drawing)], { type: 'image/svg+xml' }), 'gribouillis.svg'); await fetch(`${api}/sendDocument`, { method: 'POST', body: f, signal: AbortSignal.timeout(6000) }).catch(() => null);
    }
    return reply({ ok: true });
  } catch (e) {
    console.error('Envoi du message impossible :', e instanceof Error ? e.message : 'erreur inconnue'); refund(ip);
    return reply({ ok: false, error: "Ton message n'est pas parti, le service d'envoi ne répond pas. Réessaie dans un instant, ou écris-moi directement par e-mail." }, 502);
  }
}
