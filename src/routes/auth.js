import { Router } from 'express';
import { db } from '../db.js';
import { config } from '../config.js';
import {
  SESSION_COOKIE,
  createSession,
  destroyOtherSessions,
  destroySession,
  serializeCookie,
} from '../sessions.js';
import { requiereCsrf, requiereSesion, limitar } from '../middleware.js';
import { HttpError, errorPassword, normalizarEmail, texto } from '../validate.js';
import { DUMMY_HASH, hashPassword, verifyPassword } from '../password.js';

const router = Router();

const MAX_FALLOS = 8;
const VENTANA_FALLOS_MS = 15 * 60 * 1000;

function opcionesCookie() {
  return {
    httpOnly: true,
    sameSite: 'Strict',
    secure: config.isProduction,
    path: '/',
  };
}

router.post('/login', (req, res) => {
  const body = req.body ?? {};
  const email = normalizarEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !password) {
    throw new HttpError(400, 'Ingresa tu correo y contraseña.');
  }

  const ip = req.ip || 'desconocida';
  const desde = new Date(Date.now() - VENTANA_FALLOS_MS).toISOString();

  const { fallos } = db
    .prepare(
      `SELECT COUNT(*) AS fallos FROM login_attempts
        WHERE email = ? AND ip = ? AND success = 0 AND created_at > ?`
    )
    .get(email, ip, desde);

  if (fallos >= MAX_FALLOS) {
    throw new HttpError(
      429,
      'Demasiados intentos fallidos. Espera 15 minutos e inténtalo de nuevo.'
    );
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  // Se compara siempre, exista o no el usuario, para no filtrar información por tiempos.
  const passwordCorrecta = verifyPassword(password, user?.password_hash || DUMMY_HASH);

  if (!user || !passwordCorrecta) {
    db.prepare('INSERT INTO login_attempts (email, ip, success) VALUES (?, ?, 0)').run(email, ip);
    throw new HttpError(401, 'Correo o contraseña incorrectos.');
  }

  if (!user.activo) {
    throw new HttpError(403, 'Tu cuenta está desactivada. Contacta al administrador.');
  }

  db.prepare('INSERT INTO login_attempts (email, ip, success) VALUES (?, ?, 1)').run(email, ip);
  // Un login correcto limpia los fallos previos de esa combinación correo/IP.
  db.prepare('DELETE FROM login_attempts WHERE email = ? AND ip = ? AND success = 0').run(email, ip);
  db.prepare(
    "UPDATE users SET last_login_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?"
  ).run(user.id);
  db.prepare('DELETE FROM login_attempts WHERE created_at < ?').run(
    new Date(Date.now() - 7 * 24 * 3600_000).toISOString()
  );

  const session = createSession(user.id);
  // Cierra las sesiones anteriores del usuario; conserva la que se acaba de crear.
  destroyOtherSessions(user.id, session.token);
  res.setHeader(
    'Set-Cookie',
    serializeCookie(SESSION_COOKIE, session.token, {
      ...opcionesCookie(),
      maxAge: config.sessionTtlHours * 3600,
    })
  );

  res.json({
    user: { id: user.id, nombre: user.nombre, email: user.email, rol: user.rol },
    csrfToken: session.csrfToken,
    expiraEn: session.expiresAt,
  });
});

router.post('/registro', (req, res) => {
  const body = req.body ?? {};
  const nombre = texto(body.nombre, { min: 2, max: 120 });
  const email = normalizarEmail(body.email);

  if (!nombre) throw new HttpError(400, 'Tu nombre debe tener entre 2 y 120 caracteres.');
  if (!email) throw new HttpError(400, 'Ingresa un correo electrónico válido.');

  const error = errorPassword(body.password);
  if (error) throw new HttpError(400, error);
  if (typeof body.password2 !== 'string' || body.password2 !== body.password) {
    throw new HttpError(400, 'Las contraseñas no coinciden.');
  }

  const existente = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existente) {
    throw new HttpError(409, 'No se pudo crear la cuenta con esos datos. Si ya tienes una, inicia sesión.');
  }

  const resultado = db
    .prepare(
      `INSERT INTO users (nombre, email, password_hash, rol, last_login_at)
       VALUES (?, ?, ?, 'usuario', strftime('%Y-%m-%dT%H:%M:%fZ','now'))`
    )
    .run(nombre, email, hashPassword(body.password));

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(resultado.lastInsertRowid));

  // Se inicia sesión automáticamente después de crear la cuenta.
  const session = createSession(user.id);
  res.setHeader(
    'Set-Cookie',
    serializeCookie(SESSION_COOKIE, session.token, {
      ...opcionesCookie(),
      maxAge: config.sessionTtlHours * 3600,
    })
  );

  res.status(201).json({
    user: { id: user.id, nombre: user.nombre, email: user.email, rol: user.rol },
    csrfToken: session.csrfToken,
  });
});

router.post('/logout', requiereSesion, requiereCsrf, (req, res) => {
  destroySession(req.sessionToken);
  res.setHeader(
    'Set-Cookie',
    serializeCookie(SESSION_COOKIE, '', { ...opcionesCookie(), maxAge: 0 })
  );
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  res.json({ user: req.user, csrfToken: req.csrfToken });
});

const limitarCambioPassword = limitar({
  ventanaMs: 15 * 60 * 1000,
  maximo: 10,
  clave: (req) => `cambiar-password:${req.user.id}`,
  mensaje: 'Demasiados intentos de cambio de contraseña. Espera 15 minutos e inténtalo de nuevo.',
});

router.post('/cambiar-password', requiereSesion, requiereCsrf, limitarCambioPassword, (req, res) => {
  const body = req.body ?? {};
  const actual = typeof body.actual === 'string' ? body.actual : '';
  const nueva = body.nueva;

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!user) throw new HttpError(401, 'Tu sesión ya no es válida.');

  if (!verifyPassword(actual, user.password_hash)) {
    throw new HttpError(400, 'La contraseña actual no es correcta.');
  }

  const error = errorPassword(nueva);
  if (error) throw new HttpError(400, error);

  if (actual === nueva) {
    throw new HttpError(400, 'La nueva contraseña debe ser distinta de la actual.');
  }

  db.prepare(
    "UPDATE users SET password_hash = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?"
  ).run(hashPassword(nueva), user.id);

  // Cierra las demás sesiones abiertas, conserva la actual.
  destroyOtherSessions(user.id, req.sessionToken);

  res.json({ ok: true });
});

export default router;
