// Valoraciones de BusLeón (1 a 5 estrellas y comentario opcional).
// POST guarda una por móvil en el Blob privado: valoraciones/<estrellas>/<id>.json
// GET devuelve solo la media y el número de valoraciones (sin comentarios).
import { put, list, del } from '@vercel/blob';

const cut = (v, n) => String(v ?? '').trim().slice(0, n);

async function all() {
  const out = []; let cursor;
  do {
    const r = await list({ prefix: 'valoraciones/', cursor, limit: 1000 });
    out.push(...r.blobs); cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return out;
}

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const blobs = await all();
      const by = new Map();
      for (const b of blobs) {
        const m = b.pathname.match(/^valoraciones\/([1-5])\/([\w-]+)\.json$/);
        if (m) by.set(m[2], +m[1]); // una por móvil
      }
      const v = [...by.values()];
      const n = v.length, avg = n ? v.reduce((a, x) => a + x, 0) / n : 0;
      res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
      return res.status(200).json({ n, avg: Math.round(avg * 10) / 10 });
    }
    if (req.method !== 'POST') return res.status(405).json({ ok: false });
    let b = req.body;
    if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
    b = b || {};
    if (b.hp) return res.status(200).json({ ok: true });
    const stars = Math.round(+b.stars);
    const id = cut(b.id, 40).replace(/[^\w-]/g, '');
    if (!(stars >= 1 && stars <= 5) || id.length < 8) return res.status(400).json({ ok: false });
    // si el mismo móvil cambia su nota, se borra la anterior
    const prev = (await all()).filter(x => x.pathname.endsWith('/' + id + '.json') && !x.pathname.startsWith(`valoraciones/${stars}/`));
    if (prev.length) await del(prev.map(x => x.url));
    const fecha = new Date().toISOString();
    await put(`valoraciones/${stars}/${id}.json`,
      JSON.stringify({ fecha, estrellas: stars, comentario: cut(b.comment, 600), mapa: cut(b.mapa, 10) }, null, 2),
      { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('rate', e);
    return res.status(500).json({ ok: false });
  }
}
