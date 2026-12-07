import crypto from 'node:crypto';
import { config } from './config.js';
import { HttpError } from './validate.js';
import { SESSION_COOKIE, getSession, parseCookies } from './sessions.js';

/* ------------------------------- Seguridad -------------------------------- */

export function cabecerasSeguridad(req, res, next) {
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data:",
      "connect-src 'self'",
      "base-uri 'none'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join('; ')
  );
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  if (config.isProduction) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

/* -------------------------------- Sesión ---------------------------------- */

export function cargarSesion(req, res, next) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE];
  req.sessionToken = token || null;
  req.session = token ? getSession(token) : null;
  req.user = req.session
    ? { id: req.session.user_id, nombre: req.session.nombre, email: req.session.email, rol: req.session.rol }
    : null;
  req.csrfToken = req.session?.csrf_token || null;
  next();
}

export function requiereSesion(req, res, next) {
  if (!req.user) return next(new HttpError(401, 'Debes iniciar sesión.'));
  next();
}

export function requiereAdmin(req, res, next) {
  if (!req.user) return next(new HttpError(401, 'Debes iniciar sesión.'));
  if (req.user.rol !== 'admin') return next(new HttpError(403, 'Solo un administrador puede hacer esto.'));
  next();
}

export function requiereEquipo(req, res, next) {
  if (!req.user) return next(new HttpError(401, 'Debes iniciar sesión.'));
  if (!['admin', 'editor'].includes(req.user.rol)) {
    return next(new HttpError(403, 'Esta sección es solo para el equipo del sitio.'));
  }
  next();
}

export function requiereCsrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (!req.session) return next(new HttpError(401, 'Debes iniciar sesión.'));

  const enviado = req.headers['x-csrf-token'];
  const esperado = req.session.csrf_token;
  const ok =
    typeof enviado === 'string' &&
    enviado.length === esperado.length &&
    crypto.timingSafeEqual(Buffer.from(enviado), Buffer.from(esperado));

  if (!ok) return next(new HttpError(403, 'Token de seguridad inválido. Recarga la página.'));

  const origen = req.headers.origin;
  if (origen) {
    let hostOrigen;
    try {
      hostOrigen = new URL(origen).host;
    } catch {
      hostOrigen = null;
    }
    if (hostOrigen !== req.headers.host) {
      return next(new HttpError(403, 'Origen no permitido.'));
    }
  }
  next();
}

/* --------------------------- Límite de peticiones -------------------------- */

export function verificarOrigen(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origen = req.headers.origin;
  if (!origen) return next(); // clientes sin cabecera Origin (curl, pruebas)
  try {
    if (new URL(origen).host === req.headers.host) return next();
  } catch {
    // origen inválido
  }
  next(new HttpError(403, 'Origen no permitido.'));
}

export function limitar({ ventanaMs, maximo, mensaje, clave }) {
  const registros = new Map();

  return (req, res, next) => {
    const ahora = Date.now();
    const id = clave ? clave(req) : req.ip;

    let entrada = registros.get(id);
    if (!entrada || entrada.reinicio <= ahora) {
      entrada = { cuenta: 0, reinicio: ahora + ventanaMs };
      registros.set(id, entrada);
    }
    entrada.cuenta += 1;

    // Limpieza perezosa para que el mapa no crezca sin control.
    if (registros.size > 5000) {
      for (const [k, v] of registros) if (v.reinicio <= ahora) registros.delete(k);
    }

    if (entrada.cuenta > maximo) {
      res.setHeader('Retry-After', Math.ceil((entrada.reinicio - ahora) / 1000));
      return next(new HttpError(429, mensaje || 'Demasiadas peticiones. Inténtalo más tarde.'));
    }
    next();
  };
}

/* ------------------------- Manejo de errores (JSON) ------------------------ */

export function noEncontrado(req, res, next) {
  next(new HttpError(404, 'Ruta no encontrada.'));
}

export function manejarErrores(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = err.status || 500;
  let mensaje = err.message;

  if (err.type === 'entity.parse.failed') {
    status = 400;
    mensaje = 'El cuerpo de la petición no es JSON válido.';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    mensaje = 'La petición es demasiado grande.';
  } else if (String(err.code || '').startsWith('ERR_SQLITE') && /UNIQUE constraint/i.test(err.message)) {
    status = 409;
    mensaje = 'Ya existe un registro con esos datos.';
  } else if (status >= 500) {
    console.error('[error]', err);
    mensaje = 'Ocurrió un error inesperado en el servidor.';
  }

  const cuerpo = { error: mensaje };
  if (err.details) cuerpo.detalles = err.details;
  res.status(status).json(cuerpo);
}
