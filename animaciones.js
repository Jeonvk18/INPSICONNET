/* Animaciones progresivas del sitio público (sin librerías).
   Si el usuario pide menos movimiento o el navegador no lo soporta, no se oculta nada. */

(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  const SELECTOR = [
    '.publico article',
    '.funcion',
    '.pasos li',
    '.acceso-caja',
    '.cuenta-banner',
    '.pausas li',
    '.recursos article',
    '.form-contacto',
    '#cuenta-ajustes h2',
    '#cuenta-ajustes .intro',
  ].join(', ');

  let observador = null;

  function mostrarTodo() {
    document.querySelectorAll('.revelar').forEach((elemento) => elemento.classList.add('visible'));
  }

  function preparar(raiz = document) {
    if (!observador) return;
    const elementos = [...raiz.querySelectorAll(SELECTOR)].filter(
      (elemento) => !elemento.classList.contains('revelar')
    );

    elementos.forEach((elemento, indice) => {
      elemento.classList.add('revelar', `revelar-retraso-${(indice % 4) + 1}`);
      observador.observe(elemento);
    });
  }

  if (!reduce.matches && 'IntersectionObserver' in window) {
    observador = new IntersectionObserver(
      (entradas) => {
        for (const entrada of entradas) {
          if (entrada.isIntersecting) {
            entrada.target.classList.add('visible');
            observador.unobserve(entrada.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    preparar();
    document.addEventListener('contenido:actualizado', () => preparar());
    document.addEventListener('cuenta:mostrada', () => preparar());
  }

  if (typeof reduce.addEventListener === 'function') {
    reduce.addEventListener('change', (evento) => {
      if (evento.matches) mostrarTodo();
    });
  }

  // Barra de progreso de lectura.
  if (!reduce.matches) {
    const barra = document.createElement('div');
    barra.className = 'barra-progreso';
    barra.setAttribute('aria-hidden', 'true');
    document.body.append(barra);

    let pendiente = false;
    const actualizar = () => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      const progreso = total > 0 ? Math.min(window.scrollY / total, 1) : 0;
      barra.style.transform = `scaleX(${progreso})`;
      pendiente = false;
    };

    window.addEventListener(
      'scroll',
      () => {
        if (pendiente) return;
        pendiente = true;
        requestAnimationFrame(actualizar);
      },
      { passive: true }
    );

    window.addEventListener('resize', actualizar, { passive: true });
    actualizar();
  }
})();
