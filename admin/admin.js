/* Panel de administración · INPSICONNET
   SPA en JavaScript puro que consume la API del backend. */

const $ = (selector, raiz = document) => raiz.querySelector(selector);
const $$ = (selector, raiz = document) => [...raiz.querySelectorAll(selector)];

const CATEGORIAS = {
  autismo: 'Autismo',
  intelectual: 'Discapacidad intelectual',
  visual: 'Visual',
  auditiva: 'Auditiva',
  motriz: 'Motriz',
  tdah: 'TDAH',
};

const ETIQUETAS_ROL = {
  admin: 'Administrador',
  editor: 'Editor',
  usuario: 'Usuario',
};

const state = {
  user: null,
  csrf: null,
  vista: 'panel',
  filtroCategoria: 'todas',
  datos: { usuarios: [], estrategias: [], pausas: [], recursos: [], mensajes: [] },
};

const el = {
  vistaLogin: $('#vista-login'),
  vistaApp: $('#vista-app'),
  formLogin: $('#form-login'),
  loginEmail: $('#login-email'),
  loginPassword: $('#login-password'),
  loginBoton: $('#login-boton'),
  loginError: $('#login-error'),
  sidebar: $('#sidebar'),
  nav: $('#nav'),
  main: $('#main'),
  tituloVista: $('#titulo-vista'),
  usuarioNombre: $('#usuario-nombre'),
  usuarioRol: $('#usuario-rol'),
  btnSalir: $('#btn-salir'),
  btnMenu: $('#btn-menu'),
  fondoMenu: $('#fondo-menu'),
  toasts: $('#toasts'),
  dialogo: $('#dialogo'),
  formDialogo: $('#form-dialogo'),
  dialogoTitulo: $('#dialogo-titulo'),
  dialogoCuerpo: $('#dialogo-cuerpo'),
  dialogoAccion: $('#dialogo-accion'),
};

/* -------------------------------- Utilidades ------------------------------ */

const esc = (valor) =>
  String(valor ?? '').replace(
    /[&<>"']/g,
    (caracter) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[caracter]
  );

function fecha(iso) {
  if (!iso) return '—';
  const texto = String(iso);
  const normalizado = texto.includes('T') ? texto : `${texto.replace(' ', 'T')}Z`;
  const fechaObj = new Date(normalizado);
  if (Number.isNaN(fechaObj.getTime())) return esc(texto);
  return fechaObj.toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' });
}

function toast(mensaje, tipo = 'exito') {
  const nodo = document.createElement('div');
  nodo.className = `toast toast-${tipo}`;
  nodo.textContent = mensaje;
  el.toasts.append(nodo);
  setTimeout(() => nodo.remove(), 4200);
}

/* ---------------------------------- API ----------------------------------- */

async function api(ruta, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (state.csrf && !['GET', 'HEAD'].includes(method)) headers['X-CSRF-Token'] = state.csrf;

  const respuesta = await fetch(`/api${ruta}`, {
    method,
    headers,
    credentials: 'same-origin',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  let datos = null;
  try {
    datos = await respuesta.json();
  } catch {
    // respuesta sin JSON
  }

  if (respuesta.status === 401 && state.user) {
    sesionExpirada();
    throw new Error('Tu sesión expiró. Vuelve a iniciar sesión.');
  }
  if (!respuesta.ok) {
    throw new Error(datos?.error || `Error ${respuesta.status}`);
  }
  return datos;
}

/* ------------------------------- Sesión ----------------------------------- */

async function iniciar() {
  try {
    const datos = await api('/auth/me');
    if (datos.user) {
      if (datos.user.rol === 'usuario') {
        state.user = null;
        state.csrf = null;
        mostrarLogin();
        mostrarErrorLogin(
          'Esta cuenta no tiene acceso al panel. Inicia sesión con una cuenta del equipo o ve a tu cuenta.'
        );
        return;
      }
      entrarApp(datos.user, datos.csrfToken);
      return;
    }
  } catch {
    // sin sesión
  }
  mostrarLogin();
}

function mostrarLogin() {
  el.vistaApp.hidden = true;
  el.vistaLogin.hidden = false;
  ocultarErrorLogin();
  el.loginEmail.focus();
}

function entrarApp(user, csrfToken) {
  state.user = user;
  state.csrf = csrfToken;

  el.usuarioNombre.textContent = user.nombre;
  el.usuarioRol.textContent = user.rol === 'admin' ? 'Admin' : user.rol === 'editor' ? 'Editor' : 'Usuario';
  el.usuarioRol.className = `chip chip-${user.rol}`;

  const enlaceUsuarios = $('a[data-vista="usuarios"]', el.nav);
  enlaceUsuarios.hidden = user.rol !== 'admin';

  el.vistaLogin.hidden = true;
  el.vistaApp.hidden = false;

  const nombreVista = location.hash.replace(/^#\/?/, '');
  if (!nombreVista || !VISTAS[nombreVista]) {
    history.replaceState(null, '', '#/panel');
  }
  navegar();
}

function cerrarSesionLocal() {
  state.user = null;
  state.csrf = null;
  state.datos = { usuarios: [], estrategias: [], pausas: [], recursos: [], mensajes: [] };
  el.vistaApp.hidden = true;
  el.vistaLogin.hidden = false;
  el.formLogin.reset();
  ocultarErrorLogin();
  history.replaceState(null, '', '/admin/');
  el.loginEmail.focus();
}

function sesionExpirada() {
  if (!state.user) return;
  toast('Tu sesión expiró. Inicia sesión de nuevo.', 'error');
  cerrarSesionLocal();
}

function mostrarErrorLogin(mensaje) {
  el.loginError.textContent = mensaje;
  el.loginError.hidden = false;
}

function ocultarErrorLogin() {
  el.loginError.hidden = true;
  el.loginError.textContent = '';
}

/* -------------------------------- Router ---------------------------------- */

const VISTAS = {
  panel: { titulo: 'Resumen', render: renderPanel },
  usuarios: { titulo: 'Usuarios', render: renderUsuarios, soloAdmin: true },
  estrategias: { titulo: 'Estrategias', render: (contenedor) => renderContenido(contenedor, 'estrategias') },
  pausas: { titulo: 'Pausas', render: (contenedor) => renderContenido(contenedor, 'pausas') },
  recursos: { titulo: 'Recursos', render: (contenedor) => renderContenido(contenedor, 'recursos') },
  mensajes: { titulo: 'Mensajes', render: renderMensajes },
  cuenta: { titulo: 'Mi cuenta', render: renderCuenta },
};

async function navegar() {
  if (!state.user) return;

  const nombre = location.hash.replace(/^#\/?/, '') || 'panel';
  const vista = VISTAS[nombre] || VISTAS.panel;

  if (vista.soloAdmin && state.user.rol !== 'admin') {
    location.hash = '#/panel';
    return;
  }

  state.vista = nombre;
  $$('a[data-vista]', el.nav).forEach((enlace) => {
    if (enlace.dataset.vista === nombre) enlace.setAttribute('aria-current', 'page');
    else enlace.removeAttribute('aria-current');
  });

  el.tituloVista.textContent = vista.titulo;
  document.title = `INPSICONNET · ${vista.titulo} | Panel`;
  cerrarMenu();

  el.main.innerHTML = '<p class="cargando">Cargando…</p>';
  try {
    await vista.render(el.main);
  } catch (error) {
    el.main.innerHTML = `<div class="alerta">${esc(error.message)}</div>`;
  }

  // Reinicia la animación de entrada en cada cambio de vista.
  el.main.classList.remove('vista-animada');
  void el.main.offsetWidth;
  el.main.classList.add('vista-animada');

  el.main.focus({ preventScroll: true });
}

/* ------------------------------- Menú móvil -------------------------------- */

function cerrarMenu() {
  el.vistaApp.classList.remove('menu-abierto');
  el.btnMenu.setAttribute('aria-expanded', 'false');
  el.fondoMenu.hidden = true;
  document.body.classList.remove('sin-scroll');
}

/* -------------------------------- Diálogo --------------------------------- */

let dialogoAlCerrar = null;

function abrirDialogo({ titulo, cuerpo, accion = 'Guardar', peligro = false, onGuardar, onCerrar }) {
  el.dialogoTitulo.textContent = titulo;
  el.dialogoCuerpo.innerHTML = cuerpo;
  el.dialogoAccion.textContent = accion;
  el.dialogoAccion.className = `boton ${peligro ? 'boton-peligro' : 'boton-primario'}`;
  el.dialogoAccion.disabled = false;
  dialogoAlCerrar = onCerrar || null;

  el.formDialogo.onsubmit = async (evento) => {
    evento.preventDefault();
    el.dialogoAccion.disabled = true;
    try {
      const resultado = await onGuardar(new FormData(el.formDialogo));
      if (resultado !== false) el.dialogo.close();
    } catch (error) {
      // El toast quedaría detrás del <dialog>; el error se muestra dentro.
      let alerta = $('#dialogo-error', el.dialogoCuerpo);
      if (!alerta) {
        alerta = document.createElement('div');
        alerta.id = 'dialogo-error';
        alerta.className = 'alerta';
        alerta.setAttribute('role', 'alert');
        el.dialogoCuerpo.prepend(alerta);
      }
      alerta.textContent = error.message;
      el.dialogoCuerpo.scrollTop = 0;
    } finally {
      el.dialogoAccion.disabled = false;
    }
  };

  el.dialogo.showModal();
}

function confirmar({ titulo, mensaje, accion = 'Eliminar' }) {
  return new Promise((resolver) => {
    abrirDialogo({
      titulo,
      cuerpo: `<p>${mensaje}</p>`,
      accion,
      peligro: true,
      onGuardar: async () => {
        resolver(true);
      },
      onCerrar: () => resolver(false),
    });
  });
}

/* --------------------------- Campos de formulario -------------------------- */

function campo({ nombre, etiqueta, valor = '', tipo = 'text', requerido = true, max, min, ayuda = '', soloLectura = false }) {
  return `<label class="campo">${etiqueta}
    <input name="${nombre}" type="${tipo}" value="${esc(valor)}"
      ${requerido ? 'required' : ''}
      ${max ? `maxlength="${max}"` : ''}
      ${min !== undefined ? `min="${min}"` : ''}
      ${soloLectura ? 'readonly' : ''}>
    ${ayuda ? `<span class="ayuda">${ayuda}</span>` : ''}
  </label>`;
}

function campoArea({ nombre, etiqueta, valor = '', max = 1000, filas = 4 }) {
  return `<label class="campo">${etiqueta}
    <textarea name="${nombre}" rows="${filas}" maxlength="${max}" required>${esc(valor)}</textarea>
  </label>`;
}

function campoNumero({ nombre, etiqueta, valor = 0 }) {
  return `<label class="campo">${etiqueta}
    <input name="${nombre}" type="number" min="0" max="9999" step="1" value="${esc(valor)}">
  </label>`;
}

function campoCheck({ nombre, etiqueta, marcado = true }) {
  return `<label class="campo-check">
    <input type="checkbox" name="${nombre}" ${marcado ? 'checked' : ''}> ${etiqueta}
  </label>`;
}

function campoSelect({ nombre, etiqueta, opciones, valor }) {
  return `<label class="campo">${etiqueta}
    <select name="${nombre}">
      ${opciones
        .map(
          ([v, t]) =>
            `<option value="${esc(v)}" ${String(valor) === String(v) ? 'selected' : ''}>${esc(t)}</option>`
        )
        .join('')}
    </select>
  </label>`;
}

/* -------------------------------- Resumen --------------------------------- */

function tarjetaStat(etiqueta, valor, nota, aviso = false) {
  return `<div class="stat ${aviso ? 'stat-aviso' : ''}">
    <p class="stat-etiqueta">${etiqueta}</p>
    <p class="stat-valor" data-valor="${valor}">0</p>
    <p class="stat-nota">${nota}</p>
  </div>`;
}

function animarContadores(contenedor) {
  const nodos = contenedor.querySelectorAll('[data-valor]');
  const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  nodos.forEach((nodo) => {
    const objetivo = Number(nodo.dataset.valor) || 0;
    if (sinMovimiento || objetivo === 0) {
      nodo.textContent = String(objetivo);
      return;
    }

    const inicio = performance.now();
    const duracion = 700;
    const paso = (ahora) => {
      const avance = Math.min((ahora - inicio) / duracion, 1);
      const suavizado = 1 - Math.pow(1 - avance, 3);
      nodo.textContent = String(Math.round(objetivo * suavizado));
      if (avance < 1) requestAnimationFrame(paso);
      else nodo.textContent = String(objetivo);
    };
    requestAnimationFrame(paso);
  });
}

async function renderPanel(contenedor) {
  const stats = await api('/stats');
  const mensajes = stats.ultimosMensajes ?? [];
  const saludo = state.user.nombre.split(' ')[0];

  contenedor.innerHTML = `
    <div class="cabecera-vista">
      <div>
        <h2>Hola, ${esc(saludo)}</h2>
        <p>Esto es lo que está pasando en el sitio.</p>
      </div>
      ${state.user.rol === 'admin' ? '<a class="boton boton-primario" href="#/usuarios">Gestionar usuarios</a>' : ''}
    </div>

    <div class="rejilla-stats">
      ${tarjetaStat('Usuarios', stats.usuarios.total, `${stats.usuarios.admins} admin · ${stats.usuarios.activos} activos`)}
      ${tarjetaStat('Estrategias', stats.contenido.estrategiasActivas, `${stats.contenido.estrategias} en total · publicadas en el sitio`)}
      ${tarjetaStat('Pausas', stats.contenido.pausasActivas, `${stats.contenido.pausas} en total · ejercicios de autocuidado`)}
      ${tarjetaStat('Recursos', stats.contenido.recursosActivos, `${stats.contenido.recursos} en total · enlaces y materiales`)}
      ${tarjetaStat('Mensajes sin leer', stats.mensajes.noLeidos, `${stats.mensajes.total} en total`, stats.mensajes.noLeidos > 0)}
    </div>

    <div class="tarjeta">
      <div class="tarjeta-cabecera">
        <h3>Últimos mensajes</h3>
        <a class="boton boton-fantasma boton-pequeno" href="#/mensajes">Ver todos</a>
      </div>
      ${
        mensajes.length
          ? `<div class="lista-mensajes lista-mensajes-panel">${mensajes
              .map(
                (mensaje) => `
                <article class="mensaje ${mensaje.leido ? '' : 'mensaje-no-leido'}">
                  <div class="mensaje-cabecera">
                    <span class="mensaje-nombre">${esc(mensaje.nombre)}</span>
                    <span class="mensaje-email">${esc(mensaje.email)}</span>
                    <span class="mensaje-fecha">${fecha(mensaje.created_at)}</span>
                  </div>
                  <p class="mensaje-texto">${esc(mensaje.mensaje)}</p>
                </article>`
              )
              .join('')}</div>`
          : `<div class="estado-vacio"><strong>No hay mensajes todavía</strong>Cuando alguien escriba desde el sitio, aparecerá aquí.</div>`
      }
    </div>
  `;

  animarContadores(contenedor);
}

/* -------------------------------- Usuarios -------------------------------- */

async function renderUsuarios(contenedor) {
  const { items } = await api('/users');
  state.datos.usuarios = items;

  const filas = items
    .map(
      (usuario) => `
      <tr>
        <td>
          <span class="celda-titulo">${esc(usuario.nombre)}</span>
          ${usuario.id === state.user.id ? '<span class="chip chip-editor">tú</span>' : ''}
        </td>
        <td>${esc(usuario.email)}</td>
        <td><span class="chip chip-${usuario.rol}">${ETIQUETAS_ROL[usuario.rol] || usuario.rol}</span></td>
        <td><span class="chip ${usuario.activo ? 'chip-ok' : 'chip-off'}">${usuario.activo ? 'Activo' : 'Inactivo'}</span></td>
        <td>${usuario.lastLoginAt ? fecha(usuario.lastLoginAt) : 'Nunca'}</td>
        <td class="texto-derecha">
          <div class="acciones-tabla">
            <button class="boton boton-fantasma boton-pequeno" data-accion="editar" data-id="${usuario.id}">Editar</button>
            <button class="boton boton-fantasma boton-pequeno" data-accion="password" data-id="${usuario.id}">Contraseña</button>
            ${
              usuario.id !== state.user.id
                ? `<button class="boton boton-peligro boton-pequeno" data-accion="eliminar" data-id="${usuario.id}">Eliminar</button>`
                : ''
            }
          </div>
        </td>
      </tr>`
    )
    .join('');

  contenedor.innerHTML = `
    <div class="cabecera-vista">
      <div>
        <h2>Usuarios</h2>
        <p>Quienes pueden entrar al panel. Los editores gestionan contenido; los administradores también gestionan usuarios.</p>
      </div>
      <button class="boton boton-primario" id="nuevo-usuario">Nuevo usuario</button>
    </div>
    <div class="tarjeta">
      <div class="tabla-scroll">
        <table class="tabla">
          <thead>
            <tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Último acceso</th><th class="texto-derecha">Acciones</th></tr>
          </thead>
          <tbody>
            ${filas || '<tr><td colspan="6"><div class="estado-vacio"><strong>No hay usuarios</strong></div></td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;

  $('#nuevo-usuario', contenedor).addEventListener('click', () => formularioUsuario());

  contenedor.onclick = async (evento) => {
    const boton = evento.target.closest('button[data-accion]');
    if (!boton) return;
    const usuario = state.datos.usuarios.find((u) => u.id === Number(boton.dataset.id));
    if (!usuario) return;
    if (boton.dataset.accion === 'editar') formularioUsuario(usuario);
    else if (boton.dataset.accion === 'password') formularioPassword(usuario);
    else if (boton.dataset.accion === 'eliminar') await eliminarUsuario(usuario);
  };
}

function formularioUsuario(usuario = null) {
  const esNuevo = !usuario;
  const esYo = usuario?.id === state.user.id;

  abrirDialogo({
    titulo: esNuevo ? 'Nuevo usuario' : 'Editar usuario',
    accion: esNuevo ? 'Crear usuario' : 'Guardar cambios',
    cuerpo: `
      ${campo({ nombre: 'nombre', etiqueta: 'Nombre completo', valor: usuario?.nombre ?? '', max: 120 })}
      ${campo({
        nombre: 'email',
        etiqueta: 'Correo electrónico',
        valor: usuario?.email ?? '',
        tipo: 'email',
        soloLectura: esYo,
        ayuda: esYo ? 'No puedes cambiar tu propio correo desde aquí.' : '',
      })}
      ${campoSelect({
        nombre: 'rol',
        etiqueta: 'Rol',
        opciones: [
          ['usuario', 'Usuario · solo área personal'],
          ['editor', 'Editor · gestiona contenido'],
          ['admin', 'Administrador · acceso total'],
        ],
        valor: usuario?.rol ?? 'editor',
      })}
      ${
        esNuevo
          ? campo({
              nombre: 'password',
              etiqueta: 'Contraseña inicial',
              tipo: 'password',
              ayuda: 'Mínimo 8 caracteres, con al menos una letra y un número.',
            })
          : campoCheck({ nombre: 'activo', etiqueta: 'Cuenta activa (puede iniciar sesión)', marcado: Boolean(usuario.activo) })
      }
    `,
    onGuardar: async (datos) => {
      if (esNuevo) {
        await api('/users', {
          method: 'POST',
          body: {
            nombre: datos.get('nombre'),
            email: datos.get('email'),
            rol: datos.get('rol'),
            password: datos.get('password'),
          },
        });
        toast('Usuario creado.');
      } else {
        await api(`/users/${usuario.id}`, {
          method: 'PUT',
          body: {
            nombre: datos.get('nombre'),
            email: datos.get('email'),
            rol: datos.get('rol'),
            activo: datos.get('activo') === 'on',
          },
        });
        toast('Usuario actualizado.');
      }
      navegar();
    },
  });
}

function formularioPassword(usuario) {
  abrirDialogo({
    titulo: `Contraseña de ${usuario.nombre}`,
    accion: 'Cambiar contraseña',
    cuerpo: `
      ${campo({
        nombre: 'password',
        etiqueta: 'Nueva contraseña',
        tipo: 'password',
        ayuda: 'Mínimo 8 caracteres, con letra y número. Se cerrarán sus sesiones abiertas.',
      })}
    `,
    onGuardar: async (datos) => {
      await api(`/users/${usuario.id}/password`, {
        method: 'PUT',
        body: { password: datos.get('password') },
      });
      toast('Contraseña actualizada.');
    },
  });
}

async function eliminarUsuario(usuario) {
  const seguro = await confirmar({
    titulo: 'Eliminar usuario',
    mensaje: `¿Seguro que quieres eliminar a <strong>${esc(usuario.nombre)}</strong> (${esc(usuario.email)})? Esta acción no se puede deshacer.`,
    accion: 'Sí, eliminar',
  });
  if (!seguro) return;
  try {
    await api(`/users/${usuario.id}`, { method: 'DELETE' });
    toast('Usuario eliminado.');
    navegar();
  } catch (error) {
    toast(error.message, 'error');
  }
}

/* -------------------------------- Contenido -------------------------------- */

const DEFS_CONTENIDO = {
  estrategias: {
    etiqueta: 'Estrategias',
    singular: 'estrategia',
    api: '/estrategias',
    descripcion: 'Ideas prácticas por tipo de discapacidad, tal como se muestran en el sitio.',
    cabeceraExtra: 'Categoría',
    filtros: true,
    extra: (item) => `<span class="chip">${esc(CATEGORIAS[item.categoria] || item.categoria)}</span>`,
    campos: (item) => `
      ${campoSelect({
        nombre: 'categoria',
        etiqueta: 'Categoría',
        opciones: Object.entries(CATEGORIAS),
        valor: item?.categoria ?? 'autismo',
      })}
      ${campo({ nombre: 'titulo', etiqueta: 'Título', valor: item?.titulo ?? '', max: 160 })}
      ${campoArea({ nombre: 'descripcion', etiqueta: 'Descripción', valor: item?.descripcion ?? '' })}
      <div class="campo-fila">
        ${campoNumero({ nombre: 'orden', etiqueta: 'Orden', valor: item?.orden ?? 0 })}
        ${campoCheck({ nombre: 'activo', etiqueta: 'Visible en el sitio', marcado: item ? Boolean(item.activo) : true })}
      </div>
    `,
    payload: (datos) => ({
      categoria: datos.get('categoria'),
      titulo: datos.get('titulo'),
      descripcion: datos.get('descripcion'),
      orden: Number(datos.get('orden') || 0),
      activo: datos.get('activo') === 'on',
    }),
  },
  pausas: {
    etiqueta: 'Pausas',
    singular: 'pausa',
    api: '/pausas',
    descripcion: 'Ejercicios breves de autocuidado para docentes, terapeutas y cuidadores.',
    cabeceraExtra: 'Duración',
    extra: (item) => `<span class="chip">${esc(item.duracion)}</span>`,
    campos: (item) => `
      ${campo({ nombre: 'titulo', etiqueta: 'Título', valor: item?.titulo ?? '', max: 160 })}
      ${campoArea({ nombre: 'descripcion', etiqueta: 'Descripción', valor: item?.descripcion ?? '' })}
      <div class="campo-fila">
        ${campo({ nombre: 'duracion', etiqueta: 'Duración', valor: item?.duracion ?? '1 minuto', max: 40 })}
        ${campoNumero({ nombre: 'orden', etiqueta: 'Orden', valor: item?.orden ?? 0 })}
      </div>
      ${campoCheck({ nombre: 'activo', etiqueta: 'Visible en el sitio', marcado: item ? Boolean(item.activo) : true })}
    `,
    payload: (datos) => ({
      titulo: datos.get('titulo'),
      descripcion: datos.get('descripcion'),
      duracion: datos.get('duracion'),
      orden: Number(datos.get('orden') || 0),
      activo: datos.get('activo') === 'on',
    }),
  },
  recursos: {
    etiqueta: 'Recursos',
    singular: 'recurso',
    api: '/recursos',
    descripcion: 'Enlaces, guías y contactos de apoyo que aparecen en la sección de recursos.',
    cabeceraExtra: 'Enlace',
    extra: (item) =>
      item.url
        ? `<a href="${esc(item.url)}" target="_blank" rel="noopener">Abrir enlace ↗</a>`
        : '<span class="ayuda">Sin enlace</span>',
    campos: (item) => `
      ${campo({ nombre: 'titulo', etiqueta: 'Título', valor: item?.titulo ?? '', max: 160 })}
      ${campoArea({ nombre: 'descripcion', etiqueta: 'Descripción', valor: item?.descripcion ?? '' })}
      ${campo({ nombre: 'url', etiqueta: 'URL (opcional)', valor: item?.url ?? '', tipo: 'url', requerido: false, max: 500, ayuda: 'Debe empezar por http:// o https://' })}
      <div class="campo-fila">
        ${campoNumero({ nombre: 'orden', etiqueta: 'Orden', valor: item?.orden ?? 0 })}
        ${campoCheck({ nombre: 'activo', etiqueta: 'Visible en el sitio', marcado: item ? Boolean(item.activo) : true })}
      </div>
    `,
    payload: (datos) => ({
      titulo: datos.get('titulo'),
      descripcion: datos.get('descripcion'),
      url: datos.get('url') || null,
      orden: Number(datos.get('orden') || 0),
      activo: datos.get('activo') === 'on',
    }),
  },
};

function botonesFiltro() {
  const botones = [
    ['todas', 'Todas'],
    ...Object.entries(CATEGORIAS),
  ];
  return botones
    .map(
      ([valor, etiqueta]) =>
        `<button type="button" class="filtro" data-categoria="${valor}" aria-pressed="${state.filtroCategoria === valor}">${etiqueta}</button>`
    )
    .join('');
}

function filaContenido(item, def) {
  return `<tr>
    <td>
      <span class="celda-titulo">${esc(item.titulo)}</span>
      <span class="celda-sub">${esc(item.descripcion)}</span>
    </td>
    <td>${def.extra(item)}</td>
    <td>${item.orden}</td>
    <td><span class="chip ${item.activo ? 'chip-ok' : 'chip-off'}">${item.activo ? 'Visible' : 'Oculto'}</span></td>
    <td class="texto-derecha">
      <div class="acciones-tabla">
        <button class="boton boton-fantasma boton-pequeno" data-accion="editar" data-id="${item.id}">Editar</button>
        <button class="boton boton-peligro boton-pequeno" data-accion="eliminar" data-id="${item.id}">Eliminar</button>
      </div>
    </td>
  </tr>`;
}

async function renderContenido(contenedor, tipo) {
  const def = DEFS_CONTENIDO[tipo];
  const { items } = await api(def.api);
  state.datos[tipo] = items;

  const visibles =
    def.filtros && state.filtroCategoria !== 'todas'
      ? items.filter((item) => item.categoria === state.filtroCategoria)
      : items;

  contenedor.innerHTML = `
    <div class="cabecera-vista">
      <div>
        <h2>${def.etiqueta}</h2>
        <p>${def.descripcion}</p>
      </div>
      <button class="boton boton-primario" id="nuevo-contenido">Nueva ${def.singular}</button>
    </div>
    ${def.filtros ? `<div class="filtros">${botonesFiltro()}</div>` : ''}
    <div class="tarjeta">
      <div class="tabla-scroll">
        <table class="tabla">
          <thead>
            <tr><th>Título</th><th>${def.cabeceraExtra}</th><th>Orden</th><th>Estado</th><th class="texto-derecha">Acciones</th></tr>
          </thead>
          <tbody>
            ${
              visibles.map((item) => filaContenido(item, def)).join('') ||
              '<tr><td colspan="5"><div class="estado-vacio"><strong>No hay registros</strong>Crea el primero con el botón de arriba.</div></td></tr>'
            }
          </tbody>
        </table>
      </div>
    </div>
  `;

  $('#nuevo-contenido', contenedor).addEventListener('click', () => formularioContenido(tipo));

  $$('.filtro', contenedor).forEach((boton) => {
    boton.addEventListener('click', () => {
      state.filtroCategoria = boton.dataset.categoria;
      renderContenido(contenedor, tipo);
    });
  });

  contenedor.onclick = async (evento) => {
    const boton = evento.target.closest('button[data-accion]');
    if (!boton) return;
    const item = state.datos[tipo].find((i) => i.id === Number(boton.dataset.id));
    if (!item) return;
    if (boton.dataset.accion === 'editar') formularioContenido(tipo, item);
    else if (boton.dataset.accion === 'eliminar') await eliminarContenido(tipo, item);
  };
}

function formularioContenido(tipo, item = null) {
  const def = DEFS_CONTENIDO[tipo];
  const esNuevo = !item;

  abrirDialogo({
    titulo: esNuevo ? `Nueva ${def.singular}` : `Editar ${def.singular}`,
    accion: esNuevo ? 'Crear' : 'Guardar cambios',
    cuerpo: def.campos(item),
    onGuardar: async (datos) => {
      const body = def.payload(datos);
      if (esNuevo) await api(def.api, { method: 'POST', body });
      else await api(`${def.api}/${item.id}`, { method: 'PUT', body });
      toast(esNuevo ? 'Registro creado.' : 'Registro actualizado.');
      navegar();
    },
  });
}

async function eliminarContenido(tipo, item) {
  const def = DEFS_CONTENIDO[tipo];
  const seguro = await confirmar({
    titulo: `Eliminar ${def.singular}`,
    mensaje: `¿Seguro que quieres eliminar «${esc(item.titulo)}»? Esta acción no se puede deshacer.`,
    accion: 'Sí, eliminar',
  });
  if (!seguro) return;
  try {
    await api(`${def.api}/${item.id}`, { method: 'DELETE' });
    toast('Registro eliminado.');
    navegar();
  } catch (error) {
    toast(error.message, 'error');
  }
}

/* -------------------------------- Mensajes -------------------------------- */

function tarjetaMensaje(mensaje) {
  return `<article class="mensaje ${mensaje.leido ? '' : 'mensaje-no-leido'}">
    <div class="mensaje-cabecera">
      <span class="mensaje-nombre">${esc(mensaje.nombre)}</span>
      <span class="mensaje-email">${esc(mensaje.email)}</span>
      <span class="mensaje-fecha">${fecha(mensaje.created_at)}</span>
    </div>
    <p class="mensaje-texto">${esc(mensaje.mensaje)}</p>
    <div class="mensaje-acciones">
      <button class="boton boton-fantasma boton-pequeno" data-accion="leido" data-id="${mensaje.id}">
        ${mensaje.leido ? 'Marcar como no leído' : 'Marcar como leído'}
      </button>
      <button class="boton boton-peligro boton-pequeno" data-accion="eliminar" data-id="${mensaje.id}">Eliminar</button>
    </div>
  </article>`;
}

async function renderMensajes(contenedor) {
  const { items, noLeidos } = await api('/mensajes');
  state.datos.mensajes = items;

  contenedor.innerHTML = `
    <div class="cabecera-vista">
      <div>
        <h2>Mensajes</h2>
        <p>${noLeidos} sin leer de ${items.length} en total.</p>
      </div>
    </div>
    ${
      items.length
        ? `<div class="lista-mensajes">${items.map(tarjetaMensaje).join('')}</div>`
        : `<div class="tarjeta"><div class="estado-vacio"><strong>No hay mensajes</strong>Cuando alguien escriba desde el sitio, aparecerá aquí.</div></div>`
    }
  `;

  contenedor.onclick = async (evento) => {
    const boton = evento.target.closest('button[data-accion]');
    if (!boton) return;
    const mensaje = state.datos.mensajes.find((m) => m.id === Number(boton.dataset.id));
    if (!mensaje) return;

    try {
      if (boton.dataset.accion === 'leido') {
        await api(`/mensajes/${mensaje.id}/leido`, {
          method: 'PATCH',
          body: { leido: !mensaje.leido },
        });
        navegar();
      } else if (boton.dataset.accion === 'eliminar') {
        const seguro = await confirmar({
          titulo: 'Eliminar mensaje',
          mensaje: `¿Seguro que quieres eliminar el mensaje de <strong>${esc(mensaje.nombre)}</strong>?`,
          accion: 'Sí, eliminar',
        });
        if (!seguro) return;
        await api(`/mensajes/${mensaje.id}`, { method: 'DELETE' });
        toast('Mensaje eliminado.');
        navegar();
      }
    } catch (error) {
      toast(error.message, 'error');
    }
  };
}

/* -------------------------------- Mi cuenta -------------------------------- */

async function renderCuenta(contenedor) {
  const user = state.user;

  contenedor.innerHTML = `
    <div class="cabecera-vista">
      <div>
        <h2>Mi cuenta</h2>
        <p>Datos de tu sesión y cambio de contraseña.</p>
      </div>
    </div>

    <div class="tarjeta">
      <div class="tarjeta-cabecera">
        <h3>Datos</h3>
        <span class="chip chip-${user.rol}">${user.rol === 'admin' ? 'Administrador' : 'Editor'}</span>
      </div>
      <div class="tarjeta-cuerpo">
        <p><strong>${esc(user.nombre)}</strong></p>
        <p class="ayuda">${esc(user.email)}</p>
      </div>
    </div>

    <div class="tarjeta tarjeta-separada">
      <div class="tarjeta-cabecera"><h3>Cambiar contraseña</h3></div>
      <div class="tarjeta-cuerpo">
        <form id="form-password" novalidate>
          <div id="password-error" class="alerta" role="alert" hidden></div>
          ${campo({ nombre: 'actual', etiqueta: 'Contraseña actual', tipo: 'password' })}
          ${campo({ nombre: 'nueva', etiqueta: 'Nueva contraseña', tipo: 'password', ayuda: 'Mínimo 8 caracteres, con letra y número.' })}
          ${campo({ nombre: 'repetir', etiqueta: 'Repite la nueva contraseña', tipo: 'password' })}
          <button class="boton boton-primario" type="submit">Actualizar contraseña</button>
        </form>
      </div>
    </div>
  `;

  $('#form-password', contenedor).addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);
    const error = $('#password-error', contenedor);
    error.hidden = true;

    if (datos.get('nueva') !== datos.get('repetir')) {
      error.textContent = 'La nueva contraseña y su repetición no coinciden.';
      error.hidden = false;
      return;
    }

    const boton = $('button[type="submit"]', formulario);
    boton.disabled = true;
    try {
      await api('/auth/cambiar-password', {
        method: 'POST',
        body: { actual: datos.get('actual'), nueva: datos.get('nueva') },
      });
      formulario.reset();
      toast('Contraseña actualizada.');
    } catch (fallo) {
      error.textContent = fallo.message;
      error.hidden = false;
    } finally {
      boton.disabled = false;
    }
  });
}

/* ------------------------------ Eventos base ------------------------------- */

el.formLogin.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  ocultarErrorLogin();

  const email = el.loginEmail.value.trim();
  const password = el.loginPassword.value;
  if (!email || !password) {
    mostrarErrorLogin('Completa tu correo y contraseña.');
    return;
  }

  el.loginBoton.disabled = true;
  el.loginBoton.textContent = 'Entrando…';
  try {
    const datos = await api('/auth/login', { method: 'POST', body: { email, password } });
    el.formLogin.reset();
    entrarApp(datos.user, datos.csrfToken);
  } catch (error) {
    mostrarErrorLogin(error.message);
  } finally {
    el.loginBoton.disabled = false;
    el.loginBoton.textContent = 'Entrar';
  }
});

el.btnSalir.addEventListener('click', async () => {
  try {
    await api('/auth/logout', { method: 'POST' });
    toast('Sesión cerrada.');
  } catch {
    // aunque falle, se cierra localmente
  }
  cerrarSesionLocal();
});

el.btnMenu.addEventListener('click', () => {
  const abierto = !el.vistaApp.classList.contains('menu-abierto');
  el.vistaApp.classList.toggle('menu-abierto', abierto);
  el.btnMenu.setAttribute('aria-expanded', String(abierto));
  el.fondoMenu.hidden = !abierto;
  document.body.classList.toggle('sin-scroll', abierto);
});

el.fondoMenu.addEventListener('click', cerrarMenu);

$$('[data-cerrar]', el.dialogo).forEach((boton) => {
  boton.addEventListener('click', () => el.dialogo.close());
});

el.dialogo.addEventListener('close', () => {
  const callback = dialogoAlCerrar;
  dialogoAlCerrar = null;
  el.formDialogo.onsubmit = null;
  if (callback) callback();
});

window.addEventListener('hashchange', navegar);

iniciar();
