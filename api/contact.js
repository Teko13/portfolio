// =====================================================================
//  Vercel Serverless Function : /api/contact
//  Relais sécurisé vers Telegram. Le token du bot reste côté serveur
//  (variables d'env Vercel) et n'est jamais exposé au navigateur.
//
//  Variables d'env à configurer sur Vercel :
//    TELEGRAM_BOT_TOKEN   token du bot (@BotFather)
//    TELEGRAM_CHAT_ID     id du chat destinataire (ton DM avec le bot)
// =====================================================================

// Rate-limit en mémoire (par IP). Suffisant pour un portfolio perso :
// se réinitialise au cold-start de la fonction, ce qui reste très restrictif
// à l'échelle d'un abuseur unique.
const hits = new Map();
const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_HITS = 3;               // 3 messages max par fenêtre et par IP

function rateLimit(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (arr.length >= MAX_HITS) {
    hits.set(ip, arr);
    return false;
  }
  arr.push(now);
  hits.set(ip, arr);
  return true;
}

// Échappement pour parse_mode=MarkdownV2 (toutes les ponctuations réservées).
function esc(s) {
  return String(s == null ? '' : s).replace(/[_*\[\]()~`>#+\-=|{}.!\\]/g, '\\$&');
}

// Lit le body quel que soit son format (objet déjà parsé ou JSON brut).
async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  let data = ''; for await (const chunk of req) data += chunk;
  try { return JSON.parse(data); } catch { return {}; }
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method Not Allowed' });

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return res.status(500).json({ ok: false, error: 'Configuration serveur manquante.' });

  const ip = (req.headers['x-forwarded-for'] || '').toString().split(',')[0].trim() || req.socket?.remoteAddress || 'unknown';
  if (!rateLimit(ip)) return res.status(429).json({ ok: false, error: 'Trop de demandes. Réessaie dans quelques minutes.' });

  let body; try { body = await readBody(req); } catch { return res.status(400).json({ ok: false, error: 'Requête invalide.' }); }

  // Honeypot : champ invisible rempli = bot, on répond OK sans rien envoyer.
  if (body && typeof body.hp === 'string' && body.hp.trim() !== '') {
    return res.status(200).json({ ok: true });
  }

  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim();
  const msg = String(body.message || body.msg || '').trim();
  const estimate = body.estimate && typeof body.estimate === 'object' ? body.estimate : null;

  // Validation
  if (!name || name.length > 100) return res.status(400).json({ ok: false, error: 'Nom invalide.' });
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 200) return res.status(400).json({ ok: false, error: 'Email invalide.' });
  if (msg.length > 5000) return res.status(400).json({ ok: false, error: 'Message trop long.' });
  if (!msg && !estimate) return res.status(400).json({ ok: false, error: 'Message vide.' });

  // Construction du message Telegram (MarkdownV2)
  const lines = ['*📨 Nouveau message portfolio*', '', `*Nom* : ${esc(name)}`, `*Email* : \`${esc(email)}\``];
  if (msg) lines.push('', '*Message :*', esc(msg));
  if (estimate) {
    lines.push('', '*📐 Estimation jointe*');
    if (estimate.label) lines.push(`• Type : ${esc(estimate.label)}`);
    if (estimate.price) lines.push(`• Budget : ${esc(estimate.price)}`);
    if (estimate.delay) lines.push(`• Délai : ${esc(estimate.delay)}`);
    if (Array.isArray(estimate.items) && estimate.items.length) {
      lines.push('• Détails :');
      estimate.items.slice(0, 20).forEach((it) => lines.push(`  \\- ${esc(it)}`));
    }
  }
  lines.push('', `_IP : ${esc(ip)}_`);
  const text = lines.join('\n');

  // Envoi à Telegram
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'MarkdownV2', disable_web_page_preview: true }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) {
      console.error('Telegram error', r.status, j);
      return res.status(502).json({ ok: false, error: "Impossible d'envoyer le message pour le moment." });
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('Telegram fetch failed', e);
    return res.status(502).json({ ok: false, error: "Impossible d'envoyer le message pour le moment." });
  }
};
