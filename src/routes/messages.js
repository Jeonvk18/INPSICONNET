import { Router } from 'express';
import { db } from '../db.js';
import { limitar, requiereCsrf, requiereEquipo } from '../middleware.js';
import { HttpError, normalizarEmail, texto } from '../validate.js';

const router = Router();

function idValido(valor) {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Identificador inválido.');
  return id;
}

// Público: cualquier visitante puede enviar un mensaje (con límite por IP).
router.post(
  '/',
  limitar({
    ventanaMs: 10 * 60 * 1000,
    maximo: 5,
    mensaje: 'Enviaste demasiados mensajes. Espera unos minutos.',
  }),
  (req, res) => {
    const body = req.body ?? {};
    const nombre = texto(body.nombre, { min: 2, max: 120 });
    const email = normalizarEmail(body.email);
    const mensaje = texto(body.mensaje, { min: 5, max: 2000 });

    if (!nombre) throw new HttpError(400, 'El nombre debe tener entre 2 y 120 caracteres.');
    if (!email) throw new HttpError(400, 'Ingresa un correo electrónico válido.');
    if (!mensaje) throw new HttpError(400, 'El mensaje debe tener entre 5 y 2000 caracteres.');

    db.prepare('INSERT INTO mensajes (nombre, email, mensaje) VALUES (?, ?, ?)').run(
      nombre,
      email,
      mensaje
    );
    res.status(201).json({ ok: true, mensaje: 'Mensaje recibido. Gracias por escribirnos.' });
  }
);

// A partir de aquí se requiere ser parte del equipo (admin o editor).
router.use(requiereEquipo);

router.get('/', (req, res) => {
  const soloNoLeidos = req.query.noLeidos === '1';
  const items = soloNoLeidos
    ? db.prepare('SELECT * FROM mensajes WHERE leido = 0 ORDER BY created_at DESC, id DESC').all()
    : db.prepare('SELECT * FROM mensajes ORDER BY created_at DESC, id DESC').all();
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM mensajes WHERE leido = 0').get();
  res.json({ items, noLeidos: n });
});

router.patch('/:id/leido', requiereCsrf, (req, res) => {
  const id = idValido(req.params.id);
  const leido = req.body?.leido === false || req.body?.leido === 0 ? 0 : 1;
  const resultado = db.prepare('UPDATE mensajes SET leido = ? WHERE id = ?').run(leido, id);
  if (resultado.changes === 0) throw new HttpError(404, 'Mensaje no encontrado.');
  res.json({ ok: true, leido: Boolean(leido) });
});

router.delete('/:id', requiereCsrf, (req, res) => {
  const id = idValido(req.params.id);
  const resultado = db.prepare('DELETE FROM mensajes WHERE id = ?').run(id);
  if (resultado.changes === 0) throw new HttpError(404, 'Mensaje no encontrado.');
  res.json({ ok: true });
});

export default router;
