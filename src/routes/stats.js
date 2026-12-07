import { Router } from 'express';
import { db } from '../db.js';
import { requiereEquipo } from '../middleware.js';

const router = Router();

router.get('/', requiereEquipo, (req, res) => {
  const contar = (sql) => db.prepare(sql).get().n;

  res.json({
    usuarios: {
      total: contar('SELECT COUNT(*) AS n FROM users'),
      admins: contar("SELECT COUNT(*) AS n FROM users WHERE rol = 'admin'"),
      activos: contar('SELECT COUNT(*) AS n FROM users WHERE activo = 1'),
    },
    contenido: {
      estrategias: contar('SELECT COUNT(*) AS n FROM estrategias'),
      estrategiasActivas: contar('SELECT COUNT(*) AS n FROM estrategias WHERE activo = 1'),
      pausas: contar('SELECT COUNT(*) AS n FROM pausas'),
      pausasActivas: contar('SELECT COUNT(*) AS n FROM pausas WHERE activo = 1'),
      recursos: contar('SELECT COUNT(*) AS n FROM recursos'),
      recursosActivos: contar('SELECT COUNT(*) AS n FROM recursos WHERE activo = 1'),
    },
    mensajes: {
      total: contar('SELECT COUNT(*) AS n FROM mensajes'),
      noLeidos: contar('SELECT COUNT(*) AS n FROM mensajes WHERE leido = 0'),
    },
    ultimosMensajes: db
      .prepare('SELECT id, nombre, email, mensaje, leido, created_at FROM mensajes ORDER BY created_at DESC, id DESC LIMIT 5')
      .all(),
  });
});

export default router;
