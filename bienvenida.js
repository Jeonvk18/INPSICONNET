/* Pantalla de bienvenida con respiración guiada.
   Se muestra una sola vez por sesión y no bloquea el sitio si algo falla. */

(() => {
  const CLAVE = 'inpsiconnet:bienvenida';
  const dialogo = document.getElementById('bienvenida');
  const texto = document.getElementById('bienvenida-texto');
  const saltar = document.getElementById('bienvenida-saltar');

  if (!dialogo || !texto || !saltar) return;

  const leerSesion = () => {
    try {
      return sessionStorage.getItem(CLAVE);
    } catch {
      return null;
    }
  };

  const marcarSesion = () => {
    try {
      sessionStorage.setItem(CLAVE, '1');
    } catch {
      // Sin almacenamiento disponible: se muestra igual en esta carga.
    }
  };

  if (leerSesion() === '1') return;
  if (typeof dialogo.showModal !== 'function') return;

  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const temporizadores = [];
  let saliendo = false;

  const programar = (accion, ms) => {
    temporizadores.push(window.setTimeout(accion, ms));
  };

  const limpiar = () => {
    while (temporizadores.length) window.clearTimeout(temporizadores.pop());
  };

  const mostrar = (frase) => {
    texto.textContent = frase;
  };

  const salir = () => {
    if (saliendo) return;
    saliendo = true;
    limpiar();
    dialogo.classList.add('saliendo');
    window.setTimeout(() => dialogo.close(), reducir ? 0 : 700);
  };

  dialogo.addEventListener('cancel', (evento) => {
    evento.preventDefault();
    salir();
  });

  dialogo.addEventListener('close', () => {
    document.body.classList.remove('bienvenida-abierta');
    dialogo.classList.remove('saliendo', 'fase-inhala', 'fase-exhala');
  });

  saltar.addEventListener('click', salir);

  document.body.classList.add('bienvenida-abierta');

  try {
    dialogo.showModal();
  } catch {
    document.body.classList.remove('bienvenida-abierta');
    return;
  }

  marcarSesion();

  if (reducir) {
    // Sin animación del círculo: solo cambia el texto, con pausas breves.
    programar(() => mostrar('Inhala'), 1400);
    programar(() => mostrar('Exhala'), 2800);
    programar(() => mostrar('Ahora sí, bienvenido/a'), 4200);
    programar(salir, 5400);
    return;
  }

  // Un solo ciclo: inhala 4 s, exhala 6 s.
  programar(() => {
    mostrar('Inhala');
    dialogo.classList.add('fase-inhala');
  }, 1600);

  programar(() => {
    mostrar('Exhala');
    dialogo.classList.remove('fase-inhala');
    dialogo.classList.add('fase-exhala');
  }, 1600 + 4000);

  programar(() => {
    mostrar('Ahora sí, bienvenido/a');
    dialogo.classList.remove('fase-exhala');
  }, 1600 + 4000 + 6000);

  programar(salir, 1600 + 4000 + 6000 + 1400);
})();
