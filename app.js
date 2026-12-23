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
    // Reinicia la animación de entrada aunque el aviso ya estuviera visible.
    estado.hidden = true;
    void estado.offsetWidth;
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
