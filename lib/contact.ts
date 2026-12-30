import { estimate, priceText, recap, sanitizeSelection, weeksText, type Estimate, type RecapLine } from './estimate';

/** Validation partagée par le formulaire et la route serveur. */
export interface ContactInput { name: string; email: string; message: string; selection: unknown; drawing: unknown; hp?: string }
export interface ContactClean { name: string; email: string; message: string; estimate: { result: Estimate; lines: RecapLine[]; price: string; weeks: string } | null; drawing: [number, number][][] | null }
export type FieldErrors = Partial<Record<'name' | 'email' | 'message', string>>;

export function validate(raw: Partial<ContactInput>): { ok: true; data: ContactClean } | { ok: false; errors: FieldErrors } {
  const text = (v: unknown) => (typeof v === 'string' ? v.trim() : ''), name = text(raw.name), email = text(raw.email), message = text(raw.message), errors: FieldErrors = {};
  if (!name) errors.name = 'Indique ton nom, pour que je sache à qui répondre.'; else if (name.length > 100) errors.name = 'Ce nom est trop long (100 caractères maximum).';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) errors.email = 'Cette adresse semble incomplète. Exemple : prenom@exemple.fr';
  const sel = raw.selection ? sanitizeSelection(raw.selection) : null, has = !!sel?.type;
  if (!message && !has) errors.message = 'Écris quelques mots sur ton projet.'; else if (message.length > 5000) errors.message = 'Ton message dépasse 5 000 caractères. Raccourcis-le un peu.';
  if (Object.keys(errors).length) return { ok: false, errors };
  // Le montant est recalculé ici : on ne fait jamais confiance à un prix envoyé par le navigateur.
  const result = has ? estimate(sel!) : null;
  return { ok: true, data: { name, email, message, estimate: result ? { result, lines: recap(sel!), price: priceText(result), weeks: weeksText(result) } : null, drawing: cleanDrawing(raw.drawing) } };
}
export function cleanDrawing(raw: unknown): [number, number][][] | null {
  if (!Array.isArray(raw)) return null; let left = 6000; const out: [number, number][][] = [];
  for (const s of raw.slice(0, 200)) { if (!Array.isArray(s)) continue; const pts = s.filter((p): p is [number, number] => Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) < 10)).slice(0, left); left -= pts.length; if (pts.length) out.push(pts.map(([x, y]) => [+x.toFixed(3), +y.toFixed(3)])); if (left <= 0) break; }
  return out.length ? out : null;
}
export function drawingSvg(d: [number, number][][]) {
  const a = d.flat(), xs = a.map((p) => p[0]), ys = a.map((p) => -p[1]), x0 = Math.min(...xs) - 0.05, y0 = Math.min(...ys) - 0.05, w = Math.max(...xs) - x0 + 0.05, h = Math.max(...ys) - y0 + 0.05;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x0.toFixed(3)} ${y0.toFixed(3)} ${w.toFixed(3)} ${h.toFixed(3)}" width="800"><rect x="${x0.toFixed(3)}" y="${y0.toFixed(3)}" width="100%" height="100%" fill="#FBFBFD"/>${d.map((s) => `<path d="M${s.map(([x, y]) => `${x} ${-y}`).join('L')}${s.length === 1 ? 'h.002' : ''}" fill="none" stroke="#0E1B3D" stroke-width=".014" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}</svg>`;
}
