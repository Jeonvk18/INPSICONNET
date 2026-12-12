/* Acceso público: login, creación de cuenta y área personal. */

const $ = (selector, raiz = document) => raiz.querySelector(selector);

// GitHub Pages solo sirve archivos estáticos: allí no existe la API del servidor.
const esSitioEstatico = location.hostname.endsWith('github.io');
const avisoSinServidor =
  'Esta copia en GitHub Pages es solo informativa. Para iniciar sesión o crear una cuenta necesitas el servidor de INPSICONNET (npm start o la URL del servidor desplegado).';

async function api(ruta, { method = 'GET', body, csrf } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (csrf) headers['X-CSRF-Token'] = csrf;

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

  if (!respuesta.ok) throw new Error(datos?.error || `Error ${respuesta.status}`);
  return datos;
}

function mostrarError(mensaje) {
  const caja = $('#acceso-error');
  if (!caja) return;
  caja.textContent = mensaje;
  caja.hidden = false;

  const exito = $('#acceso-exito');
  if (exito) exito.hidden = true;
}

function mostrarExito(mensaje) {
  const caja = $('#acceso-exito');
  if (!caja) return;
  caja.textContent = mensaje;
  caja.hidden = false;

  const error = $('#acceso-error');
  if (error) error.hidden = true;
}

function iniciarLogin() {
  const formulario = $('#form-login');
  if (!formulario) return;

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const datos = new FormData(formulario);
    const email = String(datos.get('email') || '').trim();
    const password = String(datos.get('password') || '');

    if (!email || !password) {
      mostrarError('Completa tu correo y contraseña.');
      return;
    }

    if (esSitioEstatico) {
      mostrarError(avisoSinServidor);
      return;
    }

    const boton = formulario.querySelector('button[type="submit"]');
    boton.disabled = true;
    try {
      const resultado = await api('/auth/login', { method: 'POST', body: { email, password } });
      window.location.assign('cuenta.html');
    } catch (error) {
      mostrarError(error.message);
      boton.disabled = false;
    }
  });
}

function iniciarRegistro() {
  const formulario = $('#form-registro');
  if (!formulario) return;

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const datos = new FormData(formulario);
    const cuerpo = {
      nombre: String(datos.get('nombre') || '').trim(),
      email: String(datos.get('email') || '').trim(),
      password: String(datos.get('password') || ''),
      password2: String(datos.get('password2') || ''),
    };

    if (!cuerpo.nombre || !cuerpo.email || !cuerpo.password) {
      mostrarError('Completa todos los campos.');
      return;
    }
    if (cuerpo.password !== cuerpo.password2) {
      mostrarError('Las contraseñas no coinciden.');
      return;
    }

    if (esSitioEstatico) {
      mostrarError(avisoSinServidor);
      return;
    }

    const boton = formulario.querySelector('button[type="submit"]');
    boton.disabled = true;
    try {
      await api('/auth/registro', { method: 'POST', body: cuerpo });
      window.location.assign('cuenta.html');
    } catch (error) {
      mostrarError(error.message);
      boton.disabled = false;
    }
  });
}

async function iniciarCuenta() {
  const contenido = $('#contenido-privado');
  if (!contenido) return;

  if (esSitioEstatico) {
    $('#cuenta-cargando').innerHTML =
      '<div class="acceso-caja"><p>Esta copia en GitHub Pages es solo informativa. El área personal necesita el servidor de INPSICONNET.</p></div>';
    return;
  }

  let csrf = '';
  try {
    const datos = await api('/auth/me');
    if (!datos.user) {
      window.location.replace('login.html');
      return;
    }

    csrf = datos.csrfToken || '';
    $('#cuenta-nombre').textContent = datos.user.nombre;
    $('#cuenta-email').textContent = datos.user.email;
    $('#cuenta-rol').textContent =
      datos.user.rol === 'admin' ? 'Administrador' : datos.user.rol === 'editor' ? 'Editor' : 'Usuario';

    $('#cuenta-cargando').hidden = true;
    contenido.hidden = false;
    document.dispatchEvent(new CustomEvent('cuenta:mostrada'));
  } catch {
    window.location.replace('login.html');
    return;
  }

  const formPassword = $('#form-password');
  formPassword.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const datos = new FormData(formPassword);

    if (datos.get('nueva') !== datos.get('repetir')) {
      mostrarError('La nueva contraseña y su repetición no coinciden.');
      return;
    }

    const boton = formPassword.querySelector('button[type="submit"]');
    boton.disabled = true;
    try {
      await api('/auth/cambiar-password', {
        method: 'POST',
        csrf,
        body: { actual: datos.get('actual'), nueva: datos.get('nueva') },
      });
      formPassword.reset();
      mostrarExito('Contraseña actualizada.');
    } catch (error) {
      mostrarError(error.message);
    } finally {
      boton.disabled = false;
    }
  });

  $('#btn-salir').addEventListener('click', async () => {
    try {
      await api('/auth/logout', { method: 'POST', csrf });
    } catch {
      // aunque falle en el servidor, se vuelve al inicio de sesión
    }
    window.location.assign('login.html');
  });
}

iniciarLogin();
iniciarRegistro();
iniciarCuenta();
