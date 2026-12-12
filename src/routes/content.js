import { Router } from 'express';
import { db } from '../db.js';
import { requiereCsrf, requiereEquipo, requiereSesion } from '../middleware.js';
import { HttpError, aEntero, texto } from '../validate.js';

const CATEGORIAS = ['autismo', 'intelectual', 'visual', 'auditiva', 'motriz', 'tdah'];

function idValido(valor) {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Identificador inválido.');
  return id;
}

function validarComunes(body) {
  const titulo = texto(body.titulo, { min: 2, max: 160 });
  const descripcion = texto(body.descripcion, { min: 5, max: 1000 });
  const orden = body.orden === undefined || body.orden === '' ? 0 : aEntero(body.orden, { min: 0, max: 9999 });
  const activo = body.activo === undefined ? 1 : body.activo === true || body.activo === 1 ? 1 : 0;

  if (!titulo) throw new HttpError(400, 'El título debe tener entre 2 y 160 caracteres.');
  if (!descripcion) throw new HttpError(400, 'La descripción debe tener entre 5 y 1000 caracteres.');
  if (orden === null) throw new HttpError(400, 'El orden debe ser un número entre 0 y 9999.');

  return { titulo, descripcion, orden, activo };
}

/* ------------------------- CRUD de una tabla simple ------------------------ */

function crearCrud({ tabla, columnas, validar, campoOrden = 'orden, id' }) {
  const router = Router();
  router.use(requiereEquipo);

  router.get('/', (req, res) => {
    const items = db.prepare(`SELECT * FROM ${tabla} ORDER BY ${campoOrden}`).all();
    res.json({ items });
  });

  router.post('/', requiereCsrf, (req, res) => {
    const datos = validar(req.body ?? {});
    const nombres = columnas.join(', ');
    const marcadores = columnas.map(() => '?').join(', ');
    const resultado = db
      .prepare(`INSERT INTO ${tabla} (${nombres}) VALUES (${marcadores})`)
      .run(...columnas.map((columna) => datos[columna]));
    const item = db.prepare(`SELECT * FROM ${tabla} WHERE id = ?`).get(Number(resultado.lastInsertRowid));
    res.status(201).json({ item });
  });

  router.put('/:id', requiereCsrf, (req, res) => {
    const id = idValido(req.params.id);
    const existe = db.prepare(`SELECT id FROM ${tabla} WHERE id = ?`).get(id);
    if (!existe) throw new HttpError(404, 'Elemento no encontrado.');

    const datos = validar(req.body ?? {});
    const asignaciones = columnas.map((columna) => `${columna} = ?`).join(', ');
    db.prepare(`UPDATE ${tabla} SET ${asignaciones} WHERE id = ?`).run(
      ...columnas.map((columna) => datos[columna]),
      id
    );
    const item = db.prepare(`SELECT * FROM ${tabla} WHERE id = ?`).get(id);
    res.json({ item });
  });

  router.delete('/:id', requiereCsrf, (req, res) => {
    const id = idValido(req.params.id);
    const resultado = db.prepare(`DELETE FROM ${tabla} WHERE id = ?`).run(id);
    if (resultado.changes === 0) throw new HttpError(404, 'Elemento no encontrado.');
    res.json({ ok: true });
  });

  return router;
}

/* ------------------------------- Estrategias ------------------------------- */

export const estrategiasRouter = crearCrud({
  tabla: 'estrategias',
  columnas: ['categoria', 'titulo', 'descripcion', 'orden', 'activo'],
  validar(body) {
    const comunes = validarComunes(body);
    const categoria = CATEGORIAS.includes(body.categoria) ? body.categoria : null;
    if (!categoria) {
      throw new HttpError(400, `La categoría debe ser una de: ${CATEGORIAS.join(', ')}.`);
    }
    return { categoria, ...comunes };
  },
  campoOrden: 'categoria, orden, id',
});

/* --------------------------------- Pausas --------------------------------- */

export const pausasRouter = crearCrud({
  tabla: 'pausas',
  columnas: ['titulo', 'descripcion', 'duracion', 'orden', 'activo'],
  validar(body) {
    const comunes = validarComunes(body);
    const duracion = texto(body.duracion, { min: 1, max: 40 }) || '1 minuto';
    return { ...comunes, duracion };
  },
});

/* -------------------------------- Recursos -------------------------------- */

function validarUrl(valor) {
  if (valor === undefined || valor === null || valor === '') return null;
  const url = texto(valor, { min: 1, max: 500 });
  if (!url) throw new HttpError(400, 'La URL no es válida.');
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('protocolo');
  } catch {
    throw new HttpError(400, 'La URL debe empezar por http:// o https://.');
  }
  return url;
}

export const recursosRouter = crearCrud({
  tabla: 'recursos',
  columnas: ['titulo', 'descripcion', 'url', 'orden', 'activo'],
  validar(body) {
    return { ...validarComunes(body), url: validarUrl(body.url) };
  },
});

/* ----------------------- Contenido del área personal ---------------------- */

export const contenidoPublicoRouter = Router();

contenidoPublicoRouter.get('/contenido', requiereSesion, (req, res) => {
  const estrategias = db
    .prepare(
      `SELECT id, categoria, titulo, descripcion, orden FROM estrategias
        WHERE activo = 1 ORDER BY categoria, orden, id`
    )
    .all();
  const pausas = db
    .prepare(
      `SELECT id, titulo, descripcion, duracion, orden FROM pausas
        WHERE activo = 1 ORDER BY orden, id`
    )
    .all();
  const recursos = db
    .prepare(
      `SELECT id, titulo, descripcion, url, orden FROM recursos
        WHERE activo = 1 ORDER BY orden, id`
    )
    .all();

  res.json({
    estrategias,
    pausas,
    recursos,
    categorias: CATEGORIAS,
  });
});
