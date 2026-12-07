import { Router } from 'express';
import { db, transaccion } from '../db.js';
import { requiereAdmin, requiereCsrf } from '../middleware.js';
import { HttpError, errorPassword, normalizarEmail, texto } from '../validate.js';
import { hashPassword } from '../password.js';
import { destroyOtherSessions } from '../sessions.js';

const router = Router();

const ROLES = ['admin', 'editor', 'usuario'];

router.use(requiereAdmin);

function idValido(valor) {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Identificador inválido.');
  return id;
}

function usuarioPublico(user) {
  return {
    id: user.id,
    nombre: user.nombre,
    email: user.email,
    rol: user.rol,
    activo: Boolean(user.activo),
    createdAt: user.created_at,
    updatedAt: user.updated_at,
    lastLoginAt: user.last_login_at,
  };
}

function contarAdminsActivos(exceptoId = 0) {
  const { n } = db
    .prepare('SELECT COUNT(*) AS n FROM users WHERE rol = ? AND activo = 1 AND id <> ?')
    .get('admin', exceptoId);
  return n;
}

router.get('/', (req, res) => {
  const users = db.prepare('SELECT * FROM users ORDER BY created_at ASC, id ASC').all();
  res.json({ items: users.map(usuarioPublico) });
});

router.post('/', requiereCsrf, (req, res) => {
  const body = req.body ?? {};
  const nombre = texto(body.nombre, { min: 2, max: 120 });
  const email = normalizarEmail(body.email);
  const rol = ROLES.includes(body.rol) ? body.rol : null;

  if (!nombre) throw new HttpError(400, 'El nombre debe tener entre 2 y 120 caracteres.');
  if (!email) throw new HttpError(400, 'Ingresa un correo electrónico válido.');
  if (!rol) throw new HttpError(400, 'El rol debe ser admin, editor o usuario.');

  const error = errorPassword(body.password);
  if (error) throw new HttpError(400, error);

  const existente = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existente) throw new HttpError(409, 'Ya existe un usuario con ese correo.');

  const resultado = db
    .prepare('INSERT INTO users (nombre, email, password_hash, rol) VALUES (?, ?, ?, ?)')
    .run(nombre, email, hashPassword(body.password), rol);

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(resultado.lastInsertRowid));
  res.status(201).json({ item: usuarioPublico(user) });
});

router.put('/:id', requiereCsrf, (req, res) => {
  const id = idValido(req.params.id);
  const objetivo = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!objetivo) throw new HttpError(404, 'Usuario no encontrado.');

  const body = req.body ?? {};
  const nombre = texto(body.nombre, { min: 2, max: 120 });
  const email = normalizarEmail(body.email);
  const rol = ROLES.includes(body.rol) ? body.rol : null;
  const activo = body.activo === undefined ? Boolean(objetivo.activo) : body.activo === true || body.activo === 1 ? 1 : 0;

  if (!nombre || !email || !rol) {
    throw new HttpError(400, 'Nombre, correo y rol son obligatorios y deben ser válidos.');
  }

  if (id === req.user.id) {
    if (rol !== 'admin') throw new HttpError(400, 'No puedes quitarte a ti mismo el rol de administrador.');
    if (!activo) throw new HttpError(400, 'No puedes desactivar tu propia cuenta.');
    if (email !== objetivo.email) {
      throw new HttpError(400, 'No puedes cambiar el correo de tu propia cuenta desde aquí.');
    }
  }

  const eraAdminActivo = objetivo.rol === 'admin' && Boolean(objetivo.activo);
  const seraAdminActivo = rol === 'admin' && Boolean(activo);

  transaccion(() => {
    if (eraAdminActivo && !seraAdminActivo && contarAdminsActivos(id) === 0) {
      throw new HttpError(400, 'Debe quedar al menos un administrador activo.');
    }

    const duplicado = db.prepare('SELECT id FROM users WHERE email = ? AND id <> ?').get(email, id);
    if (duplicado) throw new HttpError(409, 'Ya existe otro usuario con ese correo.');

    db.prepare(
      `UPDATE users
          SET nombre = ?, email = ?, rol = ?, activo = ?,
              updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
        WHERE id = ?`
    ).run(nombre, email, rol, activo ? 1 : 0, id);

    if (!activo) destroyOtherSessions(id);
  });

  const actualizado = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  res.json({ item: usuarioPublico(actualizado) });
});

router.put('/:id/password', requiereCsrf, (req, res) => {
  const id = idValido(req.params.id);
  const objetivo = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!objetivo) throw new HttpError(404, 'Usuario no encontrado.');

  const error = errorPassword(req.body?.password);
  if (error) throw new HttpError(400, error);

  db.prepare(
    "UPDATE users SET password_hash = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?"
  ).run(hashPassword(req.body.password), id);

  // Si el admin se cambia su propia contraseña, conserva la sesión actual.
  if (id === req.user.id) destroyOtherSessions(id, req.sessionToken);
  else destroyOtherSessions(id);

  res.json({ ok: true });
});

router.delete('/:id', requiereCsrf, (req, res) => {
  const id = idValido(req.params.id);
  if (id === req.user.id) throw new HttpError(400, 'No puedes eliminar tu propia cuenta.');

  transaccion(() => {
    const objetivo = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    if (!objetivo) throw new HttpError(404, 'Usuario no encontrado.');

    if (objetivo.rol === 'admin' && objetivo.activo && contarAdminsActivos(id) === 0) {
      throw new HttpError(400, 'Debe quedar al menos un administrador activo.');
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(id);
  });

  res.json({ ok: true });
});

export default router;
