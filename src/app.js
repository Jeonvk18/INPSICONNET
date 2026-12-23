import path from 'node:path';
import express from 'express';
import { config } from './config.js';
import { sembrar } from './seed.js';
import {
  cabecerasSeguridad,
  cargarSesion,
  limitar,
  manejarErrores,
  noEncontrado,
  verificarOrigen,
} from './middleware.js';
import authRouter from './routes/auth.js';
import usersRouter from './routes/users.js';
import messagesRouter from './routes/messages.js';
import statsRouter from './routes/stats.js';
import {
  contenidoPublicoRouter,
  estrategiasRouter,
  pausasRouter,
  recursosRouter,
} from './routes/content.js';

sembrar();

export const app = express();

app.disable('x-powered-by');
if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);

app.use(cabecerasSeguridad);
app.use(express.json({ limit: '128kb' }));
app.use(cargarSesion);
app.use(verificarOrigen);

// Límite específico para el inicio de sesión (además del bloqueo por intentos fallidos).
app.use(
  '/api/auth/login',
  limitar({
    ventanaMs: 15 * 60 * 1000,
    maximo: 30,
    mensaje: 'Demasiados intentos de inicio de sesión. Espera unos minutos.',
  })
);

// Límite para la creación de cuentas públicas.
app.use(
  '/api/auth/registro',
  limitar({
    ventanaMs: 60 * 60 * 1000,
    maximo: 10,
    mensaje: 'Se crearon demasiadas cuentas desde esta conexión. Inténtalo más tarde.',
  })
);

// Límite general de la API por IP.
app.use(
  '/api',
  limitar({
    ventanaMs: 60 * 1000,
    maximo: 300,
    mensaje: 'Demasiadas peticiones. Baja el ritmo un momento.',
  })
);

const api = express.Router();

api.get('/salud', (req, res) => res.json({ ok: true, servicio: 'inpsiconnet', hora: new Date().toISOString() }));
api.use('/auth', authRouter);
api.use('/users', usersRouter);
api.use('/mensajes', messagesRouter);
api.use('/stats', statsRouter);
api.use('/estrategias', estrategiasRouter);
api.use('/pausas', pausasRouter);
api.use('/recursos', recursosRouter);
api.use('/public', contenidoPublicoRouter);
api.use(noEncontrado);

app.use('/api', api);

// Sitio público (solo los archivos conocidos; no se expone el resto del proyecto).
app.get('/', (req, res) => res.sendFile(path.join(config.root, 'index.html')));
app.get('/style.css', (req, res) => res.sendFile(path.join(config.root, 'style.css')));
app.get('/favicon.svg', (req, res) => {
  res.type('image/svg+xml');
  res.sendFile(path.join(config.root, 'favicon.svg'));
});
app.get('/favicon.ico', (req, res) => res.redirect(301, '/favicon.svg'));
app.get('/app.js', (req, res) => res.sendFile(path.join(config.root, 'app.js')));
app.get('/animaciones.js', (req, res) => res.sendFile(path.join(config.root, 'animaciones.js')));
app.get('/menu.js', (req, res) => res.sendFile(path.join(config.root, 'menu.js')));
app.get('/bienvenida.css', (req, res) => res.sendFile(path.join(config.root, 'bienvenida.css')));
app.get('/bienvenida.js', (req, res) => res.sendFile(path.join(config.root, 'bienvenida.js')));

// Acceso público: iniciar sesión, crear cuenta y área personal.
for (const [ruta, archivo] of [
  ['/login', 'login.html'],
  ['/login.html', 'login.html'],
  ['/registro', 'registro.html'],
  ['/registro.html', 'registro.html'],
  ['/cuenta', 'cuenta.html'],
  ['/cuenta.html', 'cuenta.html'],
  ['/acceso.css', 'acceso.css'],
  ['/acceso.js', 'acceso.js'],
  ['/juegos.css', 'juegos.css'],
  ['/juegos.js', 'juegos.js'],
]) {
  app.get(ruta, (req, res) => res.sendFile(path.join(config.root, archivo)));
}

// Panel de administración (SPA estática; los datos van por la API).
app.use(
  '/admin',
  express.static(path.join(config.root, 'admin'), { index: 'index.html', extensions: ['html'] })
);

app.use((req, res) => {
  res.status(404).type('text/plain').send('No encontrado');
});
app.use(manejarErrores);
