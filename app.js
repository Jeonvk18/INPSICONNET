/* Frontend público de INPSICONNET
   Carga desde la API el contenido administrado en el panel y gestiona el contacto.
   Si la API no responde, se conserva el contenido estático del HTML como respaldo. */

const CATEGORIAS = ['autismo', 'intelectual', 'visual', 'auditiva', 'motriz', 'tdah'];

// GitHub Pages solo sirve archivos estáticos: allí no existe la API del servidor.
const esSitioEstatico = location.hostname.endsWith('github.io');

let pausasActuales = [];

const escapar = (valor) =>
  String(valor ?? '').replace(
    /[&<>"']/g,
    (caracter) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[caracter]
  );

function pintarEstrategias(estrategias) {
  const grupos = new Map(CATEGORIAS.map((categoria) => [categoria, []]));
  for (const estrategia of estrategias) {
    if (grupos.has(estrategia.categoria)) grupos.get(estrategia.categoria).push(estrategia);
  }

  CATEGORIAS.forEach((categoria, indice) => {
    const rejilla = document.querySelector(`#p${indice + 1} .estrategias`);
    if (!rejilla) return;
    const items = grupos.get(categoria);
    rejilla.innerHTML = items.length
      ? items
          .map(
            (item) =>
              `<div class="estrategia"><h3>${escapar(item.titulo)}</h3><p>${escapar(item.descripcion)}</p></div>`
          )
          .join('')
      : '<p class="sin-contenido">Todavía no hay estrategias publicadas en esta categoría.</p>';
  });
}

function pintarPausas(pausas) {
  pausasActuales = pausas;
  const lista = document.getElementById('lista-pausas');
  if (!lista) return;
  lista.innerHTML = pausas.length
    ? pausas
        .map(
          (pausa) => `<li>
            <div class="pausa-texto">
              <strong>${escapar(pausa.titulo)}</strong>${escapar(pausa.descripcion)}
            </div>
            <div class="pausa-pie">
              <span class="tiempo">${escapar(pausa.duracion)}</span>
              <button class="pausa-iniciar" type="button" data-pausa-id="${pausa.id}" aria-label="Iniciar ${escapar(pausa.titulo)}">
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="9"></circle>
                  <path d="M12 7v5l3 2"></path>
                </svg>
                Iniciar
              </button>
            </div>
          </li>`
        )
        .join('')
    : '<li class="sin-contenido">Pronto publicaremos pausas nuevas.</li>';
}

function pintarRecursos(recursos) {
  const rejilla = document.getElementById('lista-recursos');
  if (!rejilla) return;
  rejilla.innerHTML = recursos.length
    ? recursos
        .map(
          (recurso) => `<article>
            <h3>${escapar(recurso.titulo)}</h3>
            <p>${escapar(recurso.descripcion)}</p>
            ${recurso.url ? `<a href="${escapar(recurso.url)}" target="_blank" rel="noopener">Ver recurso ↗</a>` : ''}
          </article>`
        )
        .join('')
    : '<article class="sin-contenido">Pronto publicaremos recursos.</article>';
}

async function cargarContenido() {
  // Solo se pide el contenido si la página tiene las secciones donde pintarlo.
  if (!document.getElementById('lista-pausas') && !document.querySelector('#p1 .estrategias')) return;
  if (esSitioEstatico) return;
  try {
    const respuesta = await fetch('/api/public/contenido', {
      headers: { Accept: 'application/json' },
    });
    if (!respuesta.ok) return;
    const datos = await respuesta.json();
    pintarEstrategias(Array.isArray(datos.estrategias) ? datos.estrategias : []);
    pintarPausas(Array.isArray(datos.pausas) ? datos.pausas : []);
    pintarRecursos(Array.isArray(datos.recursos) ? datos.recursos : []);
    document.dispatchEvent(new CustomEvent('contenido:actualizado'));
  } catch {
    // Sin conexión con la API: se queda el contenido estático del HTML.
  }
}

async function actualizarEnlaceCuenta() {
  const enlace = document.getElementById('enlace-cuenta');
  if (!enlace) return;
  if (esSitioEstatico) return;
  try {
    const respuesta = await fetch('/api/auth/me', { headers: { Accept: 'application/json' } });
    if (!respuesta.ok) return;
    const datos = await respuesta.json();
    if (!datos.user) return;

    enlace.textContent = `Mi cuenta · ${datos.user.nombre.split(' ')[0]}`;
    enlace.href = 'cuenta.html';

    const ctaPrincipal = document.getElementById('cta-principal');
    const ctaSecundario = document.getElementById('cta-secundario');
    const navCta = document.getElementById('nav-cta');
    if (ctaPrincipal) {
      ctaPrincipal.textContent = 'Ir a mi cuenta';
      ctaPrincipal.href = 'cuenta.html';
    }
    if (ctaSecundario) ctaSecundario.hidden = true;
    if (navCta) {
      navCta.textContent = 'Mi cuenta';
      navCta.href = 'cuenta.html';
    }
  } catch {
    // Si la API no responde, se deja el enlace de inicio de sesión.
  }
}

function prepararContacto() {
  const formulario = document.getElementById('form-contacto');
  if (!formulario) return;

  const estado = document.getElementById('contacto-estado');
  const boton = formulario.querySelector('button[type="submit"]');

  const mostrarEstado = (texto, tipo) => {
    estado.textContent = texto;
    estado.className = `form-estado form-estado-${tipo}`;
    estado.hidden = false;
  };

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const datos = new FormData(formulario);
    const cuerpo = {
      nombre: String(datos.get('nombre') || '').trim(),
      email: String(datos.get('email') || '').trim(),
      mensaje: String(datos.get('mensaje') || '').trim(),
    };

    if (!cuerpo.nombre || !cuerpo.email || !cuerpo.mensaje) {
      mostrarEstado('Completa todos los campos.', 'error');
      return;
    }

    if (esSitioEstatico) {
      mostrarEstado(
        'El formulario de contacto necesita el servidor; esta copia en GitHub Pages es solo informativa.',
        'error'
      );
      return;
    }

    boton.disabled = true;
    try {
      const respuesta = await fetch('/api/mensajes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cuerpo),
      });
      const resultado = await respuesta.json().catch(() => ({}));
      if (!respuesta.ok) throw new Error(resultado.error || 'No se pudo enviar el mensaje.');

      formulario.reset();
      mostrarEstado(resultado.mensaje || 'Mensaje enviado. ¡Gracias!', 'exito');
    } catch (error) {
      mostrarEstado(error.message, 'error');
    } finally {
      boton.disabled = false;
    }
  });
}

/* ------------------------------ Reloj de pausas ------------------------------ */

const CIRCUNFERENCIA_RELOJ = 2 * Math.PI * 88;
const reloj = {};

function segundosDeDuracion(texto) {
  const coincidencia = String(texto)
    .toLowerCase()
    .match(/(\d+(?:[.,]\d+)?)\s*(minutos?|min|segundos?|seg|s)?/);

  if (!coincidencia) return 60;

  const cantidad = Number(coincidencia[1].replace(',', '.'));
  const unidad = coincidencia[2] || 'minuto';
  const esSegundo = unidad.startsWith('seg') || unidad === 's';
  const segundos = esSegundo ? cantidad : cantidad * 60;

  return Math.max(5, Math.round(segundos));
}

function formatearTiempo(ms) {
  const total = Math.ceil(ms / 1000);
  const minutos = Math.floor(total / 60);
  const segundos = total % 60;
  return `${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`;
}

function pintarReloj(restanteMs) {
  const total = reloj.duracionMs || 1;
  const avance = Math.min(Math.max(1 - restanteMs / total, 0), 1);
  reloj.cuenta.textContent = formatearTiempo(restanteMs);
  reloj.progreso.style.strokeDashoffset = String(CIRCUNFERENCIA_RELOJ * (1 - avance));
}

function tickReloj(ahora) {
  if (!reloj.activo || reloj.pausado) return;

  const restante = Math.max(0, reloj.restanteMs - (ahora - reloj.inicio));
  pintarReloj(restante);

  if (restante <= 0) {
    completarReloj();
    return;
  }

  reloj.animacion = requestAnimationFrame(tickReloj);
}

function abrirReloj(pausa) {
  reloj.duracionMs = segundosDeDuracion(pausa.duracion) * 1000;
  reloj.restanteMs = reloj.duracionMs;
  reloj.pausado = false;
  reloj.activo = true;

  reloj.titulo.textContent = pausa.titulo;
  reloj.estado.textContent = 'En curso';
  reloj.botonPausar.textContent = 'Pausar';
  reloj.botonPausar.hidden = false;
  reloj.dialogo.classList.remove('reloj-completado');
  pintarReloj(reloj.duracionMs);

  if (!reloj.dialogo.open) reloj.dialogo.showModal();

  cancelAnimationFrame(reloj.animacion);
  reloj.inicio = performance.now();
  reloj.animacion = requestAnimationFrame(tickReloj);
}

function alternarReloj() {
  if (!reloj.activo) return;

  if (reloj.pausado) {
    reloj.pausado = false;
    reloj.inicio = performance.now();
    reloj.botonPausar.textContent = 'Pausar';
    reloj.estado.textContent = 'En curso';
    reloj.animacion = requestAnimationFrame(tickReloj);
  } else {
    reloj.restanteMs = Math.max(0, reloj.restanteMs - (performance.now() - reloj.inicio));
    reloj.pausado = true;
    cancelAnimationFrame(reloj.animacion);
    reloj.botonPausar.textContent = 'Reanudar';
    reloj.estado.textContent = 'En pausa';
  }
}

function completarReloj() {
  reloj.activo = false;
  cancelAnimationFrame(reloj.animacion);
  pintarReloj(0);
  reloj.cuenta.textContent = '00:00';
  reloj.estado.textContent = '¡Completado!';
  reloj.botonPausar.hidden = true;
  reloj.dialogo.classList.add('reloj-completado');
}

function cerrarReloj() {
  reloj.activo = false;
  cancelAnimationFrame(reloj.animacion);
  if (reloj.dialogo?.open) reloj.dialogo.close();
}

function prepararReloj() {
  const dialogo = document.getElementById('reloj');
  const lista = document.getElementById('lista-pausas');
  if (!dialogo || !lista) return;

  reloj.dialogo = dialogo;
  reloj.titulo = document.getElementById('reloj-titulo');
  reloj.cuenta = document.getElementById('reloj-cuenta');
  reloj.estado = document.getElementById('reloj-estado');
  reloj.progreso = document.getElementById('reloj-progreso');
  reloj.botonPausar = document.getElementById('reloj-pausar');
  reloj.botonCerrar = document.getElementById('reloj-cerrar');
  reloj.activo = false;
  reloj.pausado = false;
  reloj.animacion = 0;
  reloj.duracionMs = 0;
  reloj.restanteMs = 0;
  reloj.inicio = 0;

  lista.addEventListener('click', (evento) => {
    const boton = evento.target.closest('button[data-pausa-id]');
    if (!boton) return;
    const pausa = pausasActuales.find((item) => item.id === Number(boton.dataset.pausaId));
    if (pausa) abrirReloj(pausa);
  });

  reloj.botonPausar.addEventListener('click', alternarReloj);
  reloj.botonCerrar.addEventListener('click', cerrarReloj);
  reloj.dialogo.addEventListener('close', () => {
    reloj.activo = false;
    cancelAnimationFrame(reloj.animacion);
  });
}

cargarContenido();
actualizarEnlaceCuenta();
prepararContacto();
prepararReloj();

/* ------------------------------ Juegos de ánimo ------------------------------ */

const EMOCIONES = {
  tranquilo: {
    label: 'Tranquilo/a',
    juego: 'respiracion',
    mensajes: [
      'Qué bueno tener un momento de calma. Guárdalo un poco más: respira despacio y disfruta sin prisa.',
      'La calma también se cultiva. Quédate aquí unos segundos y nota qué te ayudó a llegar así.',
      'Aprovecha esta pausa para mirar lo que ya hiciste bien hoy. No hace falta más.',
    ],
  },
  cansado: {
    label: 'Cansado/a',
    juego: 'memoria',
    mensajes: [
      'El cansancio no es falta de esfuerzo; es señal de que diste mucho. Descansa sin culpa.',
      'Hoy puedes hacer menos y aun así hacer lo importante. Una pausa corta también cuenta.',
      'Tu energía importa. Baja el ritmo un momento y retoma solo lo que no puede esperar.',
    ],
  },
  abrumado: {
    label: 'Abrumado/a',
    juego: 'respiracion',
    apoyo: true,
    mensajes: [
      'No tienes que con todo a la vez. Elige una sola cosa pequeña y deja las demás para después.',
      'Cuando todo pesa junto, respira primero. El siguiente paso puede ser muy pequeño.',
      'Está bien pedir ayuda o decir "hoy no puedo con todo". Poco a poco vuelve la claridad.',
    ],
  },
  frustrado: {
    label: 'Frustrado/a',
    juego: 'burbujas',
    apoyo: true,
    mensajes: [
      'La frustración muestra que algo te importa. Cambia de entorno un momento y vuelve con otra mirada.',
      'No significa que lo estés haciendo mal. Prueba otra forma, más pequeña, sin exigirte acertar.',
      'Suelta un poco: estira los hombros, toma agua y elige una sola cosa que sí puedas resolver.',
    ],
  },
  sorpresa: {
    label: 'Sorprendido/a',
    juego: 'estrellas',
    mensajes: [
      'Cuando algo cambia de golpe, date tiempo para procesarlo. No necesitas reaccionar de inmediato.',
      'La sorpresa abre una pausa. Respira, nombra lo que pasó y decide después con más calma.',
      'Lo inesperado también puede traer algo bueno. Mira qué parte sí puedes elegir ahora.',
    ],
  },
  culpa: {
    label: 'Culpable',
    juego: 'planta',
    mensajes: [
      'Hacer lo que puedes ya es valioso. Si algo salió mal, corrige lo que esté a tu alcance y suéltate un poco.',
      'No todo depende de ti. Trátate con la misma paciencia que ofrecerías a otra persona.',
      'La culpa no te ayuda a acompañar mejor. Reconoce lo que pasó, aprende algo y sigue con cuidado.',
    ],
  },
  repulsion: {
    label: 'Repulsión',
    juego: 'burbujas',
    mensajes: [
      'Algo te revolvió y está bien sentirlo. Aléjate un momento, toma aire y busca un espacio que te siente mejor.',
      'Tu cuerpo te avisa de algo que no te hace bien. Escúchalo sin juzgarte y date una pausa.',
      'Puedes limpiar, cambiar de lugar o simplemente respirar. No tienes que aguantar todo de inmediato.',
    ],
  },
  admiracion: {
    label: 'Admiración',
    juego: 'estrellas',
    mensajes: [
      'Notar lo bueno en otra persona también te fortalece. Cuéntaselo si puedes: alegrará su día.',
      'La admiración señala algo que valoras. Pregúntate cómo puedes acercarte un poco a eso hoy.',
      'Déjate contagiar por lo que admiras. Observar con atención también es una forma de aprender.',
    ],
  },
  seguridad: {
    label: 'Seguro/a',
    juego: 'estrellas',
    mensajes: [
      'Tienes más herramientas de las que crees. Elige una acción concreta y hazla con calma.',
      'Confía en lo que ya sabes hacer. No necesitas tener todas las respuestas para dar el siguiente paso.',
      'Esa seguridad es un buen lugar para pararte. Úsala para mirar atrás y ver cuánto has avanzado.',
    ],
  },
  ira: {
    label: 'Enojado/a',
    juego: 'burbujas',
    apoyo: true,
    mensajes: [
      'La rabia avisa que algo te rebasó. No la dirijas contra ti ni contra el niño: sal un minuto y respira lento.',
      'Puedes sentir enojo sin reaccionar desde él. Afloja los puños, toma agua y vuelve cuando puedas responder.',
      'Tu enojo merece espacio, pero no tiene que decidir por ti. Aléjate un momento y elige después.',
    ],
  },
  alegria: {
    label: 'Alegría',
    juego: 'estrellas',
    mensajes: [
      'Guarda este momento. Compártelo con alguien o anótalo: te servirá para recordar que también hay días ligeros.',
      'Qué bueno verte disfrutar. Déjate sentir la alegría sin apurarte a la siguiente tarea.',
      'Esa alegría también es tuya. Nota qué la trajo y date chance de repetirlo pronto.',
    ],
  },
  sueno: {
    label: 'Soñoliento/a',
    juego: 'memoria',
    mensajes: [
      'El sueño también pide espacio. Si puedes, baja la luz, suelta la prisa y descansa unos minutos.',
      'No estás fallando por tener sueño. Tu cuerpo te pide una pausa; atiéndela aunque sea breve.',
      'Hoy no hace falta rendir al máximo. Haz lo esencial y deja lo demás para cuando tengas más energía.',
    ],
  },
  curiosidad: {
    label: 'Curioso/a',
    juego: 'memoria',
    mensajes: [
      'Sigue explorando con calma: observa, pregunta y prueba sin exigirte respuestas inmediatas.',
      'La curiosidad es una buena compañera. Elige una cosa pequeña que te intrigue y dale un poco de tiempo.',
      'No hace falta saberlo todo hoy. Deja una pregunta abierta y vuelve a ella cuando tengas energía.',
    ],
  },
  tristeza: {
    label: 'Tristeza',
    juego: 'planta',
    apoyo: true,
    mensajes: [
      'Está bien no estar bien. Busca algo pequeño que te consuele: agua, música, una persona de confianza o una pausa corta.',
      'La tristeza también pide cuidado. Permítete un momento lento y no te exijas rendir como siempre.',
      'Hoy puedes hacer menos. Apóyate en alguien si puedes y recuerda que esto también pasa.',
    ],
  },
};

const TITULOS = {
  estrellas: 'Atrapa estrellas',
  planta: 'Riega la planta',
  burbujas: 'Suelta la tensión',
  respiracion: 'Respira con calma',
  memoria: 'Memoria tranquila',
};

const INSTRUCCIONES = {
  estrellas: 'Atrapa las estrellas que aparezcan. Cada una trae algo por lo que agradecer.',
  planta: 'Mantén presionado el botón para regar. La planta crecerá a su ritmo.',
  burbujas: 'Revienta las burbujas que aparezcan. Cada una suelta un poco de tensión.',
  respiracion: 'Sigue el círculo: inhala cuando crezca y exhala cuando se encoja.',
  memoria: 'Encuentra las parejas con calma. No hay reloj ni penalización.',
};

const FRASES_GRATITUD = [
  'una pausa para respirar',
  'alguien que te escucha',
  'tu paciencia de hoy',
  'un momento de calma',
  'lo que ya aprendiste',
  'un día más acompañando',
  'tu esfuerzo aunque no se vea',
  'algo rico que comiste',
  'una persona que te hizo reír',
  'el descanso que viene',
  'tu cuerpo que te sostiene',
  'una pequeña victoria de hoy',
];

const PALABRAS_TENSION = [
  'tensión',
  'prisa',
  'enojo',
  'fatiga',
  'ruido',
  'culpa',
  'miedo',
  'agobio',
  'dureza',
  'peso',
];

const SIMBOLOS_MEMORIA = ['🌙', '☀️', '🌿', '💧', '⭐', '🌸', '🍃', '🦋'];

function mezclar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function juegoEstrellas({ escena, estado, programar, alTerminar }) {
  escena.classList.add('escena-estrellas');
  const TOTAL = 12;
  let creadas = 0;
  let activas = 0;
  let terminado = false;

  const registro = document.createElement('div');
  registro.className = 'estrellas-log';
  escena.append(registro);

  const finalizar = () => {
    if (terminado) return;
    terminado = true;
    programar(alTerminar, 500);
  };

  const crear = () => {
    if (terminado) return;
    creadas += 1;
    activas += 1;

    const estrella = document.createElement('button');
    estrella.type = 'button';
    estrella.className = 'estrella';
    estrella.textContent = '★';
    estrella.setAttribute('aria-label', 'Atrapar estrella');
    estrella.style.left = `${8 + Math.random() * 76}%`;
    estrella.style.top = `${8 + Math.random() * 68}%`;

    const frase = FRASES_GRATITUD[Math.floor(Math.random() * FRASES_GRATITUD.length)];

    const quitar = () => {
      if (!estrella.isConnected) return;
      estrella.remove();
      activas -= 1;
      if (creadas >= TOTAL && activas === 0) finalizar();
    };

    estrella.addEventListener('click', () => {
      estado.textContent = `Algo por agradecer: ${frase}.`;
      const nota = document.createElement('span');
      nota.className = 'gratitud';
      nota.textContent = frase;
      registro.append(nota);
      programar(() => nota.remove(), 3000);
      estrella.classList.add('atrapada');
      programar(quitar, 260);
    });

    programar(quitar, 5200);
    escena.append(estrella);

    if (creadas < TOTAL) programar(crear, 2400);
  };

  crear();
  programar(() => {
    if (!terminado) {
      terminado = true;
      alTerminar();
    }
  }, 58000);
}

function juegoPlanta({ escena, estado, programar, repetir, senal, alTerminar }) {
  escena.classList.add('escena-planta');
  escena.innerHTML = `
    <div class="planta-escena">
      <div class="planta" id="planta">
        <div class="planta-flor" aria-hidden="true"></div>
        <div class="planta-tallo"></div>
        <div class="planta-hoja planta-hoja-izq"></div>
        <div class="planta-hoja planta-hoja-der"></div>
      </div>
      <div class="maceta"></div>
      <div class="gotas" aria-hidden="true"><span></span><span></span><span></span></div>
    </div>
    <button type="button" class="regar-boton">Mantén presionado para regar</button>
  `;

  const planta = escena.querySelector('#planta');
  const boton = escena.querySelector('.regar-boton');
  const gotas = escena.querySelector('.gotas');
  let crecimiento = 0;
  let regando = false;
  let base = 0;
  let inicio = 0;
  let intervalo = null;
  let terminado = false;

  const pintar = () => {
    planta.style.setProperty('--crecimiento', crecimiento.toFixed(1));
    estado.textContent =
      crecimiento >= 100
        ? 'La planta floreció.'
        : crecimiento >= 70
          ? 'Ya casi florece.'
          : crecimiento >= 35
            ? 'Algo está brotando.'
            : 'La tierra está seca.';
  };

  const parar = () => {
    if (!regando) return;
    regando = false;
    if (intervalo) {
      clearInterval(intervalo);
      intervalo = null;
    }
    boton.classList.remove('regando');
    gotas.classList.remove('activas');
  };

  const empezar = (evento) => {
    if (terminado || regando) return;
    evento.preventDefault();
    regando = true;
    base = crecimiento;
    inicio = performance.now();
    boton.classList.add('regando');
    gotas.classList.add('activas');
    intervalo = repetir(() => {
      crecimiento = Math.min(100, base + (performance.now() - inicio) / 300);
      pintar();
      if (crecimiento >= 100) {
        terminado = true;
        parar();
        boton.disabled = true;
        boton.textContent = '¡Floreció!';
        planta.classList.add('florecida');
        programar(alTerminar, 900);
      }
    }, 100);
  };

  pintar();
  boton.addEventListener('pointerdown', empezar, { signal: senal });
  boton.addEventListener('pointerup', parar, { signal: senal });
  boton.addEventListener('pointercancel', parar, { signal: senal });
  boton.addEventListener('pointerleave', parar, { signal: senal });
  boton.addEventListener('keydown', (evento) => {
    if (evento.key === ' ' || evento.key === 'Enter') empezar(evento);
  }, { signal: senal });
  boton.addEventListener('keyup', (evento) => {
    if (evento.key === ' ' || evento.key === 'Enter') parar();
  }, { signal: senal });
}

function juegoBurbujas({ escena, estado, programar, alTerminar }) {
  escena.classList.add('escena-burbujas');
  const TOTAL = 15;
  let creadas = 0;
  let activas = 0;
  let terminado = false;

  const finalizar = () => {
    if (terminado) return;
    terminado = true;
    programar(alTerminar, 500);
  };

  const crear = () => {
    if (terminado) return;
    creadas += 1;
    activas += 1;

    const palabra = PALABRAS_TENSION[Math.floor(Math.random() * PALABRAS_TENSION.length)];
    const burbuja = document.createElement('button');
    burbuja.type = 'button';
    burbuja.className = 'burbuja';
    burbuja.textContent = palabra;
    burbuja.setAttribute('aria-label', `Reventar burbuja: ${palabra}`);
    const tamano = 70 + Math.random() * 34;
    burbuja.style.width = `${tamano}px`;
    burbuja.style.height = `${tamano}px`;
    burbuja.style.left = `${5 + Math.random() * 76}%`;
    burbuja.style.animationDuration = `${6 + Math.random() * 2}s`;

    const quitar = () => {
      if (!burbuja.isConnected) return;
      burbuja.remove();
      activas -= 1;
      if (creadas >= TOTAL && activas === 0) finalizar();
    };

    burbuja.addEventListener('click', () => {
      estado.textContent = `Suelta un poco de ${palabra}.`;
      burbuja.classList.add('reventada');
      programar(quitar, 340);
    });

    burbuja.addEventListener('animationend', (evento) => {
      if (evento.animationName === 'subirBurbuja') quitar();
    });

    escena.append(burbuja);
    if (creadas < TOTAL) programar(crear, 2000);
  };

  crear();
  programar(() => {
    if (!terminado) {
      terminado = true;
      alTerminar();
    }
  }, 58000);
}

function juegoRespiracion({ escena, estado, programar, alTerminar }) {
  escena.classList.add('escena-respiracion');
  escena.innerHTML = `
    <div class="respiracion-escena">
      <div class="circulo-respiracion" id="circulo-respiracion"></div>
      <p class="respiracion-texto" id="respiracion-texto">Inhala</p>
    </div>
  `;
  const circulo = escena.querySelector('#circulo-respiracion');
  const texto = escena.querySelector('#respiracion-texto');
  const CICLOS = 4;
  let ciclo = 0;

  const exhalar = () => {
    texto.textContent = 'Exhala despacio';
    estado.textContent = 'Exhala despacio.';
    circulo.classList.remove('crece');
    circulo.classList.add('encoge');
    ciclo += 1;
    if (ciclo >= CICLOS) programar(alTerminar, 6000);
    else programar(inhalar, 6000);
  };

  const inhalar = () => {
    texto.textContent = 'Inhala por la nariz';
    estado.textContent = 'Inhala por la nariz.';
    circulo.classList.remove('encoge');
    circulo.classList.add('crece');
    programar(exhalar, 4000);
  };

  inhalar();
}

function juegoMemoria({ escena, estado, programar, senal, alTerminar }) {
  escena.classList.add('escena-memoria');
  const simbolos = SIMBOLOS_MEMORIA.slice(0, 8);
  const cartas = mezclar([...simbolos, ...simbolos]);
  const tablero = document.createElement('div');
  tablero.className = 'memoria-grid';
  escena.append(tablero);

  let primera = null;
  let bloqueado = false;
  let encontradas = 0;

  cartas.forEach((simbolo) => {
    const carta = document.createElement('button');
    carta.type = 'button';
    carta.className = 'carta';
    carta.dataset.simbolo = simbolo;
    carta.setAttribute('aria-label', 'Carta boca abajo');
    carta.innerHTML = '<span class="carta-cara" aria-hidden="true">?</span>';

    carta.addEventListener('click', () => {
      if (bloqueado || carta.classList.contains('visible') || carta.classList.contains('encontrada')) return;

      carta.classList.add('visible');
      carta.querySelector('.carta-cara').textContent = simbolo;
      carta.setAttribute('aria-label', `Carta ${simbolo}`);

      if (!primera) {
        primera = carta;
        return;
      }

      const segunda = carta;
      bloqueado = true;

      if (primera.dataset.simbolo === segunda.dataset.simbolo) {
        primera.classList.add('encontrada');
        segunda.classList.add('encontrada');
        encontradas += 1;
        estado.textContent = 'Encontraste una pareja.';
        primera = null;
        bloqueado = false;
        if (encontradas === simbolos.length) programar(alTerminar, 700);
      } else {
        programar(() => {
          [primera, segunda].forEach((item) => {
            item.classList.remove('visible');
            item.querySelector('.carta-cara').textContent = '?';
            item.setAttribute('aria-label', 'Carta boca abajo');
          });
          primera = null;
          bloqueado = false;
        }, 900);
      }
    }, { signal: senal });

    tablero.append(carta);
  });
}

const JUEGOS = {
  estrellas: juegoEstrellas,
  planta: juegoPlanta,
  burbujas: juegoBurbujas,
  respiracion: juegoRespiracion,
  memoria: juegoMemoria,
};

function prepararJuegosAnimo() {
  const grupo = document.getElementById('animo-grupo');
  const dialogo = document.getElementById('juego-dialogo');
  if (!grupo || !dialogo) return;

  const escena = document.getElementById('juego-escena');
  const estado = document.getElementById('juego-estado');
  const final = document.getElementById('juego-final');
  const mensaje = document.getElementById('juego-mensaje');
  const apoyo = document.getElementById('juego-apoyo');
  const titulo = document.getElementById('juego-titulo');
  const emocionTexto = document.getElementById('juego-emocion');
  const instruccion = document.getElementById('juego-instruccion');
  const repetirBoton = document.getElementById('juego-repetir');
  const volverBoton = document.getElementById('juego-volver');
  const salirBoton = document.getElementById('juego-salir');

  let emocionActual = null;
  let tiempos = [];
  let intervalos = [];
  let control = null;

  const programar = (fn, ms) => {
    const id = setTimeout(fn, ms);
    tiempos.push(id);
    return id;
  };

  const repetir = (fn, ms) => {
    const id = setInterval(fn, ms);
    intervalos.push(id);
    return id;
  };

  const detener = () => {
    tiempos.forEach((id) => clearTimeout(id));
    intervalos.forEach((id) => clearInterval(id));
    tiempos = [];
    intervalos = [];
    if (control) control.abort();
    control = null;
  };

  const terminar = () => {
    if (!emocionActual) return;
    detener();
    const datos = EMOCIONES[emocionActual];
    escena.hidden = true;
    mensaje.textContent = datos.mensajes[Math.floor(Math.random() * datos.mensajes.length)];
    apoyo.hidden = !datos.apoyo;
    final.hidden = false;
    repetirBoton.focus();
  };

  const iniciar = () => {
    detener();
    control = new AbortController();
    const datos = EMOCIONES[emocionActual];
    final.hidden = true;
    escena.hidden = false;
    escena.className = 'juego-escena';
    escena.innerHTML = '';
    estado.textContent = '';
    JUEGOS[datos.juego]({
      escena,
      estado,
      programar,
      repetir,
      senal: control.signal,
      alTerminar: terminar,
    });
  };

  const abrir = (clave) => {
    const datos = EMOCIONES[clave];
    if (!datos) return;
    emocionActual = clave;
    emocionTexto.textContent = `Elegiste: ${datos.label}`;
    titulo.textContent = TITULOS[datos.juego];
    instruccion.textContent = INSTRUCCIONES[datos.juego];
    final.hidden = true;
    escena.hidden = false;
    estado.textContent = '';
    if (!dialogo.open) dialogo.showModal();
    iniciar();
  };

  grupo.addEventListener('click', (evento) => {
    const boton = evento.target.closest('.animo-opcion');
    if (boton) abrir(boton.dataset.emocion);
  });

  salirBoton.addEventListener('click', () => dialogo.close());
  volverBoton.addEventListener('click', () => dialogo.close());
  repetirBoton.addEventListener('click', iniciar);
  dialogo.addEventListener('close', () => {
    detener();
    escena.innerHTML = '';
    emocionActual = null;
  });
}

prepararJuegosAnimo();
