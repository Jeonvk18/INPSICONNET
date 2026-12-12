import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { config } from './config.js';
import { db } from './db.js';
import { hashPassword } from './password.js';

const CLAVES_CONOCIDAS = new Set(['Admin1234!', 'CAMBIA_ESTA_CLAVE_123']);

function validarPasswordAdmin() {
  if (!config.isProduction) return;
  if (!config.adminPassword) {
    throw new Error(
      'ADMIN_PASSWORD es obligatoria en producción. Define una contraseña segura antes de arrancar.'
    );
  }
  if (CLAVES_CONOCIDAS.has(config.adminPassword)) {
    throw new Error(
      'ADMIN_PASSWORD usa una contraseña conocida. Define una clave distinta antes de arrancar.'
    );
  }
}

function passwordAdmin() {
  if (config.adminPassword) return { password: config.adminPassword, generada: false };
  return { password: crypto.randomBytes(12).toString('base64url'), generada: true };
}

const ESTRATEGIAS = [
  ['autismo', 'Agenda visual', 'Muestra la rutina del día con pictogramas y avisa con anticipación cuando algo vaya a cambiar.'],
  ['autismo', 'Rincón de calma', 'Un espacio tranquilo, con poca luz y objetos sensoriales, al que el niño pueda ir cuando lo necesite.'],
  ['autismo', 'Instrucciones breves', 'Una indicación por vez, con palabras concretas y apoyo visual.'],
  ['intelectual', 'Tareas en pasos pequeños', 'Divide cada actividad en pasos cortos y celebra cada logro, no solo el resultado final.'],
  ['intelectual', 'Aprender haciendo', 'Usa objetos reales, juegos y experiencias de la vida diaria para enseñar conceptos.'],
  ['intelectual', 'Repetición con variedad', 'Practica la misma habilidad en distintos contextos para que se afiance.'],
  ['visual', 'Materiales táctiles', 'Texturas, relieves y objetos que se puedan explorar con las manos.'],
  ['visual', 'Describe lo que haces', 'Narra en voz alta lo que ocurre en el aula y presenta cada espacio y cada persona.'],
  ['visual', 'Entorno predecible', 'Mantén los muebles en el mismo lugar y avisa antes de cualquier cambio.'],
  ['auditiva', 'Habla de frente', 'Mira al niño, con buena luz sobre tu rostro, y evita hablar mientras escribes en la pizarra.'],
  ['auditiva', 'Apoyos visuales', 'Usa imágenes, gestos, texto escrito y, si corresponde, lengua de señas.'],
  ['auditiva', 'Reduce el ruido', 'Elige un lugar cercano al docente y con poco eco para el niño.'],
  ['motriz', 'Espacios accesibles', 'Pasillos amplios, mesas a la altura adecuada y materiales al alcance de la mano.'],
  ['motriz', 'Adapta el instrumento', 'Lápices con agarre grueso, tabletas o pulsadores para que participe en la actividad.'],
  ['motriz', 'Tiempo extra', 'Da más tiempo para responder y movilizarse, sin presionar.'],
  ['tdah', 'Actividades cortas', 'Bloques de 10 a 15 minutos con pausas de movimiento entre uno y otro.'],
  ['tdah', 'Refuerzo positivo', 'Señala con claridad lo que sí hace bien y dilo en el momento.'],
  ['tdah', 'Menos distracciones', 'Ubícalo cerca de ti y lejos de ventanas o puertas, con un espacio ordenado.'],
];

const PAUSAS = [
  ['Respiración 4-6', 'Inhala por la nariz contando hasta 4 y exhala lento contando hasta 6.', '1 minuto'],
  ['Suelta los hombros', 'Levántalos hacia las orejas, sostén 3 segundos y déjalos caer. Repite tres veces.', '1 minuto'],
  ['Mira a tu alrededor', 'Nombra cinco cosas que ves, cuatro que oyes y tres que puedes tocar.', '2 minutos'],
  ['Escribe una línea', 'Anota algo que salió bien hoy, por pequeño que sea.', '3 minutos'],
];

const RECURSOS = [
  ['Guías para el aula', 'Materiales sobre diseño universal del aprendizaje y adaptaciones curriculares.', null],
  ['Comunidad de apoyo', 'Grupos de docentes y cuidadores para compartir experiencias y dudas.', null],
  ['Ayuda profesional', 'Datos de psicólogos y servicios de salud mental disponibles cerca de ti.', null],
];

export function sembrar({ silencioso = false } = {}) {
  const avisos = [];
  validarPasswordAdmin();

  const { n: totalUsuarios } = db.prepare('SELECT COUNT(*) AS n FROM users').get();
  if (totalUsuarios === 0) {
    const { password, generada } = passwordAdmin();
    db.prepare('INSERT INTO users (nombre, email, password_hash, rol) VALUES (?, ?, ?, ?)').run(
      config.adminName,
      config.adminEmail,
      hashPassword(password),
      'admin'
    );
    avisos.push(`Usuario administrador creado: ${config.adminEmail}.`);
    if (generada) {
      console.log(
        `[seed] Contraseña inicial del administrador (se muestra una sola vez): ${password}`
      );
    } else {
      avisos.push('Usa la contraseña definida en ADMIN_PASSWORD y cámbiala al iniciar sesión.');
    }
  }

  const insertarSiVacia = (tabla, sql, filas) => {
    const { n } = db.prepare(`SELECT COUNT(*) AS n FROM ${tabla}`).get();
    if (n > 0) return;
    const stmt = db.prepare(sql);
    filas.forEach((fila, indice) => stmt.run(...fila, indice));
    avisos.push(`Se cargaron ${filas.length} registros de ejemplo en ${tabla}.`);
  };

  insertarSiVacia(
    'estrategias',
    'INSERT INTO estrategias (categoria, titulo, descripcion, orden) VALUES (?, ?, ?, ?)',
    ESTRATEGIAS
  );
  insertarSiVacia(
    'pausas',
    'INSERT INTO pausas (titulo, descripcion, duracion, orden) VALUES (?, ?, ?, ?)',
    PAUSAS
  );
  insertarSiVacia(
    'recursos',
    'INSERT INTO recursos (titulo, descripcion, url, orden) VALUES (?, ?, ?, ?)',
    RECURSOS
  );

  if (!silencioso) {
    if (avisos.length) avisos.forEach((aviso) => console.log(`[seed] ${aviso}`));
    else console.log('[seed] La base de datos ya tiene datos; no se hizo nada.');
  }
  return avisos;
}

const ejecutadoDirectamente =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (ejecutadoDirectamente) sembrar();
