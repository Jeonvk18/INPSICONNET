/* Menú hamburguesa para el sitio público en pantallas pequeñas.
   Se mejora progresivamente: si este script no carga, el menú normal sigue visible. */

(() => {
  const header = document.querySelector('header');
  const nav = header?.querySelector('nav');
  if (!header || !nav) return;

  if (!nav.id) nav.id = 'menu-principal';
  header.classList.add('menu-js');

  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'menu-boton';
  boton.setAttribute('aria-controls', nav.id);
  boton.setAttribute('aria-expanded', 'false');
  boton.setAttribute('aria-label', 'Abrir menú');
  boton.innerHTML =
    '<span class="menu-icono" aria-hidden="true"><span></span><span></span><span></span></span>';

  header.querySelector('.contenedor').insertBefore(boton, nav);

  const estaAbierto = () => header.classList.contains('menu-abierto');

  const cerrar = () => {
    header.classList.remove('menu-abierto');
    boton.setAttribute('aria-expanded', 'false');
    boton.setAttribute('aria-label', 'Abrir menú');
  };

  const abrir = () => {
    header.classList.add('menu-abierto');
    boton.setAttribute('aria-expanded', 'true');
    boton.setAttribute('aria-label', 'Cerrar menú');
  };

  boton.addEventListener('click', () => {
    if (estaAbierto()) cerrar();
    else abrir();
  });

  nav.addEventListener('click', (evento) => {
    if (evento.target.closest('a')) cerrar();
  });

  document.addEventListener('click', (evento) => {
    if (!header.contains(evento.target)) cerrar();
  });

  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && estaAbierto()) {
      cerrar();
      boton.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 760) cerrar();
  });
})();
