// Recibe los avisos del botón "¿Algo no cuadra?" y los guarda en el almacén
// privado de Vercel Blob (busleon-blob). Solo se pueden leer desde la cuenta de Vercel.
import { put } from '@vercel/blob';

const cut = (v, n) => String(v ?? '').trim().slice(0, n);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  b = b || {};
  if (b.hp) return res.status(200).json({ ok: true }); // trampa para bots
  const mensaje = cut(b.msg, 1500);
  if (mensaje.length < 3) return res.status(400).json({ ok: false });
  const fecha = new Date().toISOString();
  const aviso = {
    fecha,
    tipo: cut(b.tipo, 40),
    mensaje,
    contacto: cut(b.contacto, 120),
    sobre: cut(b.donde, 200),
    mapa: cut(b.mapa, 10),
    hora_en_la_app: cut(b.hora, 10),
    dia: cut(b.dia, 20),
    pantalla: cut(b.pantalla, 20),
  };
  try {
    await put(`avisos/${fecha.slice(0, 10)}/${fecha.slice(11, 19).replace(/:/g, '')}.json`,
      JSON.stringify(aviso, null, 2),
      { access: 'private', addRandomSuffix: true, contentType: 'application/json' });
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('feedback', e);
    return res.status(500).json({ ok: false });
  }
}
