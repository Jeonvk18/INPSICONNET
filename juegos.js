/* Minijuegos breves de apoyo emocional para el área personal.
   Cada emoción tiene una experiencia propia, sin competencia ni cronómetros. */

(() => {
  'use strict';

  const seccion = document.getElementById('animo');
  const dialogo = document.getElementById('juego-emocion');
  if (!seccion || !dialogo || typeof dialogo.showModal !== 'function') return;

  const refs = {
    etiqueta: document.getElementById('juego-etiqueta'),
    titulo: document.getElementById('juego-titulo'),
    guia: document.getElementById('juego-guia'),
    escena: document.getElementById('juego-escena'),
    final: document.getElementById('juego-final'),
    mensaje: document.getElementById('juego-mensaje'),
    salir: document.getElementById('juego-salir'),
    terminar: document.getElementById('juego-terminar'),
    otraVez: document.getElementById('juego-otra-vez'),
  };

  const azar = (lista) => lista[Math.floor(Math.random() * lista.length)];

  function crear(etiqueta, clase, texto) {
    const elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
  }

  const icono = (contenido) =>
    `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${contenido}</svg>`;

  const SVG_ESTRELLA =
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5-4.8-4.6 6.6-.9z"></path></svg>';

  const EMOCIONES = {
    tranquilo: {
      nombre: 'Tranquilo/a',
      juego: 'calma',
      mensajes: [
        'Qué bien que llegues en calma. Guárdala un momento más y llévala contigo sin prisa.',
        'Tu calma también acompaña. Disfruta este espacio y vuelve a él cuando lo necesites.',
        'Ese equilibrio que traes hoy vale mucho. Puedes descansar en él sin tener que hacer nada más.',
      ],
    },
    cansado: {
      nombre: 'Cansado/a',
      juego: 'estrellas',
      mensajes: [
        'Descansar también es parte del trabajo. Hoy puedes dejar que algo espere.',
        'Tu cansancio tiene sentido: acompañar consume mucha energía. Date una pausa pequeña y real.',
        'No tienes que con todo ahora. Un momento de quietud también cuenta como cuidado.',
      ],
    },
    abrumado: {
      nombre: 'Abrumado/a',
      juego: 'aire',
      mensajes: [
        'No tienes que cargarlo todo a la vez. Una respiración, una cosa y luego la siguiente.',
        'Cuando todo se junta, volver al cuerpo ayuda. Ya encontraste un pequeño espacio para ti.',
        'Pedir ayuda no es rendirte: es repartir el peso. Hoy puedes soltar una parte.',
      ],
    },
    frustrado: {
      nombre: 'Frustrado/a',
      juego: 'hilo',
      mensajes: [
        'La frustración también señala que algo te importa. Date margen antes de volver a intentarlo.',
        'No significa que lo estés haciendo mal. Una pausa puede darte otra mirada.',
        'Nadie sostiene todo sin tensión. Cambia de ritmo un momento y trátate con paciencia.',
      ],
    },
    sorpresa: {
      nombre: 'Sorprendido/a',
      juego: 'ventana',
      mensajes: [
        'Lo inesperado puede necesitar un momento para acomodarse. No tienes que responder de inmediato.',
        'Date permiso para procesar la sorpresa a tu ritmo. Lo nuevo también puede esperar.',
        'Está bien no saber todavía qué hacer con lo que pasó. Respira y observa con calma.',
      ],
    },
    culpa: {
      nombre: 'Culpa',
      juego: 'semilla',
      mensajes: [
        'Hacer lo posible ya cuenta. Corrige lo que esté a tu alcance y suelta lo que no.',
        'Ser cuidadoso/a contigo también es cuidar a los demás. Merezcas la misma paciencia que ofreces.',
        'La culpa puede avisar sin quedarse a vivir contigo. Hoy puedes empezar de nuevo con amabilidad.',
      ],
    },
    asco: {
      nombre: 'Repulsión',
      juego: 'distancia',
      mensajes: [
        'Esa sensación avisa de algo que te sobrepasó. Aléjate un momento y busca un espacio tranquilo.',
        'No tienes que resolverlo ahora. Toma aire y vuelve a lo que te haga sentir seguro/a.',
        'Tu cuerpo merece sentirse a salvo. Date distancia, agua o silencio, según lo que necesites.',
      ],
    },
    admiracion: {
      nombre: 'Admiración',
      juego: 'reconocer',
      mensajes: [
        'Notar lo bueno en otras personas también te fortalece. Guarda ese ejemplo cerca.',
        'La admiración puede convertirse en gratitud. Quédate con aquello que te inspira.',
        'Qué bonito detenerte a mirar lo que valoras. Deja que esa luz te acompañe hoy.',
      ],
    },
    seguridad: {
      nombre: 'Seguro/a',
      juego: 'refugio',
      mensajes: [
        'Confía en lo que sabes: tienes más herramientas de las que crees.',
        'Esa seguridad es tuya y se construye día a día. Apóyate en ella para el siguiente paso.',
        'Cuando te sientes en tierra firme, también puedes sostenerte mejor. Disfruta esa base.',
      ],
    },
    ira: {
      nombre: 'Enojado/a',
      juego: 'burbujas',
      mensajes: [
        'La rabia también avisa. La soltaste sin dañarte ni dañar a nadie; respira antes de responder.',
        'Sentir enojo no te hace mala persona. Date espacio para procesarlo sin dirigirte contra ti.',
        'No necesitas actuar desde la rabia ahora. Un poco de distancia puede devolverte claridad.',
      ],
    },
    alegria: {
      nombre: 'Alegría',
      juego: 'colores',
      mensajes: [
        'Guarda este momento. Puede acompañarte en los días menos ligeros.',
        'Disfruta la alegría sin culpa. También mereces los momentos que se sienten livianos.',
        'La alegría se puede compartir, pero no tienes que hacer nada con ella: déjala estar contigo.',
      ],
    },
    miedo: {
      nombre: 'Miedo',
      juego: 'linterna',
      mensajes: [
        'Pregúntate qué está bajo tu control ahora. Solo necesitas dar el siguiente paso pequeño.',
        'El miedo también intenta protegerte. Puedes escucharlo y avanzar despacio, acompañado/a.',
        'No tienes que enfrentarlo todo hoy. Busca compañía si la necesitas.',
      ],
    },
    curiosidad: {
      nombre: 'Curiosidad',
      juego: 'lupa',
      mensajes: [
        'Esa pregunta vale. Sigue explorando con calma, sin exigirte respuestas inmediatas.',
        'Aprender también puede ser una pausa. Disfruta el descubrimiento a tu propio ritmo.',
        'Qué bonito mirar algo como por primera vez. Llévate esa curiosidad al resto del día.',
      ],
    },
    tristeza: {
      nombre: 'Tristeza',
      juego: 'jardin',
      mensajes: [
        'Permítete sentirla. No tienes que resolver todo hoy; una pausa pequeña también puede sostenerte.',
        'Acompañar también pesa. Cuida de ti con la misma paciencia que ofrecerías a otra persona.',
        'Los días tristes también pasan. Busca algo pequeño que te consuele y no te quedes solo/a con esto.',
      ],
    },
  };

  /* ------------------------------ Minijuegos ------------------------------ */

  function jugarCalma(ctx) {
    const juego = crear('div', 'calma-juego');
    const halo = crear('div', 'calma-halo');
    const boton = crear('button', 'calma-centro', 'Pausa suave');
    boton.type = 'button';
    boton.setAttribute('aria-label', 'Tocar el centro de calma');
    boton.setAttribute('aria-pressed', 'false');

    boton.addEventListener('click', () => {
      boton.classList.add('sereno');
      halo.classList.add('sereno');
      boton.setAttribute('aria-pressed', 'true');
      boton.textContent = 'Calma';
      ctx.terminar();
    });

    juego.append(halo, boton);
    ctx.escena.append(juego);
  }

  function jugarEstrellas(ctx) {
    const juego = crear('div', 'estrellas-juego');
    const cielo = crear('div', 'estrellas-cielo');
    const estrella = crear('button', 'estrella-cansancio');
    estrella.type = 'button';
    estrella.innerHTML = SVG_ESTRELLA;
    estrella.setAttribute('aria-label', 'Encender la estrella');

    estrella.addEventListener('click', () => {
      estrella.classList.add('encendida');
      estrella.setAttribute('aria-label', 'Estrella encendida');
      ctx.terminar();
    });

    cielo.append(estrella);
    juego.append(cielo);
    ctx.escena.append(juego);
  }

  function jugarAire(ctx) {
    const juego = crear('div', 'aire-juego');
    const circulo = crear('button', 'aire-circulo', 'Tocar');
    circulo.type = 'button';
    circulo.setAttribute('aria-label', 'Inflar y desinflar el círculo');
    circulo.setAttribute('aria-pressed', 'false');

    let inflado = false;
    circulo.addEventListener('click', () => {
      inflado = !inflado;
      circulo.classList.toggle('inflado', inflado);
      circulo.setAttribute('aria-pressed', String(inflado));
      circulo.textContent = inflado ? 'Suelta' : 'Tocar';
      if (!inflado) ctx.terminar();
    });

    juego.append(circulo);
    ctx.escena.append(juego);
  }

  function jugarHilo(ctx) {
    const juego = crear('div', 'hilo-juego');
    const boton = crear('button', 'hilo-boton');
    boton.type = 'button';
    boton.setAttribute('aria-label', 'Desenredar el hilo');

    const hilo = crear('span', 'hilo-forma');
    const nudo = crear('span', 'hilo-nudo');
    const extremo = crear('span', 'hilo-extremo');
    hilo.append(nudo, extremo);
    boton.append(hilo);

    boton.addEventListener('click', () => {
      boton.classList.add('desenredado');
      boton.setAttribute('aria-label', 'Hilo desenredado');
      ctx.terminar();
    });

    juego.append(boton);
    ctx.escena.append(juego);
  }

  function jugarVentana(ctx) {
    const juego = crear('div', 'ventana-juego');
    const ventana = crear('button', 'ventana-boton');
    ventana.type = 'button';
    ventana.setAttribute('aria-label', 'Abrir la ventana');

    const marco = crear('span', 'ventana-marco');
    const cielo = crear('span', 'ventana-cielo');
    const cortinaIzquierda = crear('span', 'ventana-cortina ventana-cortina-izquierda');
    const cortinaDerecha = crear('span', 'ventana-cortina ventana-cortina-derecha');
    marco.append(cielo, cortinaIzquierda, cortinaDerecha);
    ventana.append(marco);

    ventana.addEventListener('click', () => {
      ventana.classList.add('abierta');
      ventana.setAttribute('aria-label', 'Ventana abierta');
      ctx.terminar();
    });

    juego.append(ventana);
    ctx.escena.append(juego);
  }

  function jugarSemilla(ctx) {
    const juego = crear('div', 'semilla-juego');
    const maceta = crear('div', 'semilla-maceta');
    const tierra = crear('span', 'semilla-tierra');
    const semilla = crear('button', 'semilla-boton', 'Semilla');
    semilla.type = 'button';
    semilla.setAttribute('aria-label', 'Plantar la semilla');
    maceta.append(tierra, semilla);

    semilla.addEventListener('click', () => {
      semilla.classList.add('plantada');
      semilla.textContent = 'Brote';
      semilla.setAttribute('aria-label', 'Semilla plantada');
      ctx.terminar();
    });

    juego.append(maceta);
    ctx.escena.append(juego);
  }

  function jugarDistancia(ctx) {
    const juego = crear('div', 'distancia-juego');
    const aire = crear('div', 'distancia-aire');
    const objeto = crear('button', 'distancia-objeto', 'Aléjalo');
    objeto.type = 'button';
    objeto.setAttribute('aria-label', 'Alejar lo que incomoda');

    objeto.addEventListener('click', () => {
      objeto.classList.add('alejado');
      objeto.textContent = 'Más espacio';
      objeto.setAttribute('aria-label', 'Hay más espacio');
      ctx.terminar();
    });

    juego.append(aire, objeto);
    ctx.escena.append(juego);
  }

  function jugarReconocer(ctx) {
    const juego = crear('div', 'reconocer-juego');
    const marco = crear('button', 'reconocer-marco');
    marco.type = 'button';
    marco.setAttribute('aria-label', 'Iluminar algo que admiras');

    const brillo = crear('span', 'reconocer-brillo');
    const figura = crear('span', 'reconocer-figura');
    const destello = crear('span', 'reconocer-destello');
    marco.append(brillo, figura, destello);

    marco.addEventListener('click', () => {
      marco.classList.add('iluminado');
      marco.setAttribute('aria-label', 'Algo valioso iluminado');
      ctx.terminar();
    });

    juego.append(marco);
    ctx.escena.append(juego);
  }

  function jugarRefugio(ctx) {
    const juego = crear('div', 'refugio-juego');
    const casa = crear('button', 'refugio-casa');
    casa.type = 'button';
    casa.setAttribute('aria-label', 'Encender el refugio');

    const techo = crear('span', 'refugio-techo');
    const pared = crear('span', 'refugio-pared');
    const puerta = crear('span', 'refugio-puerta');
    const ventana = crear('span', 'refugio-ventana');
    pared.append(puerta, ventana);
    casa.append(techo, pared);

    casa.addEventListener('click', () => {
      casa.classList.add('encendido');
      casa.setAttribute('aria-label', 'Refugio encendido');
      ctx.terminar();
    });

    juego.append(casa);
    ctx.escena.append(juego);
  }

  function jugarBurbujas(ctx) {
    const juego = crear('div', 'burbujas-juego');
    const palabras = ['prisa', 'ruido', 'culpa', 'tensión', 'todo junto'];
    const posiciones = [
      { izquierda: 20, arriba: 25 },
      { izquierda: 48, arriba: 18 },
      { izquierda: 76, arriba: 28 },
      { izquierda: 33, arriba: 68 },
      { izquierda: 69, arriba: 67 },
    ];
    let pendientes = palabras.length;

    palabras.forEach((palabra, indice) => {
      const burbuja = crear('button', 'burbuja', palabra);
      burbuja.type = 'button';
      burbuja.setAttribute('aria-label', `Soltar la burbuja: ${palabra}`);
      burbuja.style.left = `${posiciones[indice].izquierda}%`;
      burbuja.style.top = `${posiciones[indice].arriba}%`;
      burbuja.addEventListener('click', () => {
        if (burbuja.disabled) return;
        burbuja.disabled = true;
        burbuja.classList.add('soltada');
        burbuja.setAttribute('aria-label', 'Burbuja soltada');
        pendientes -= 1;
        if (!pendientes) ctx.terminar();
      });
      juego.append(burbuja);
    });

    ctx.escena.append(juego);
  }

  function jugarColores(ctx) {
    const juego = crear('div', 'colores-juego');
    const figura = crear('button', 'colores-figura');
    figura.type = 'button';
    figura.setAttribute('aria-label', 'Colorear la figura');

    const parteUno = crear('span', 'colores-parte colores-parte-uno');
    const parteDos = crear('span', 'colores-parte colores-parte-dos');
    const parteTres = crear('span', 'colores-parte colores-parte-tres');
    figura.append(parteUno, parteDos, parteTres);

    figura.addEventListener('click', () => {
      figura.classList.add('coloreada');
      figura.setAttribute('aria-label', 'Figura coloreada');
      ctx.terminar();
    });

    juego.append(figura);
    ctx.escena.append(juego);
  }

  function jugarLinterna(ctx) {
    const juego = crear('div', 'linterna-juego');
    const fondo = crear('div', 'linterna-fondo');
    const luz = crear('span', 'linterna-luz');
    const camino = crear('span', 'linterna-camino');
    const boton = crear('button', 'linterna-boton', 'Encender');
    boton.type = 'button';
    boton.setAttribute('aria-label', 'Encender la linterna');
    juego.append(fondo, camino, luz, boton);

    boton.addEventListener('click', () => {
      juego.classList.add('iluminada');
      boton.textContent = 'Luz encendida';
      boton.setAttribute('aria-label', 'Linterna encendida');
      ctx.terminar();
    });

    ctx.escena.append(juego);
  }

  function jugarLupa(ctx) {
    const juego = crear('div', 'lupa-juego');
    const tarjeta = crear('button', 'lupa-tarjeta');
    tarjeta.type = 'button';
    tarjeta.setAttribute('aria-label', 'Mirar más de cerca');

    const pregunta = crear('span', 'lupa-pregunta', '?');
    const hallazgo = crear('span', 'lupa-hallazgo');
    const mango = crear('span', 'lupa-mango');
    tarjeta.append(pregunta, hallazgo, mango);

    tarjeta.addEventListener('click', () => {
      tarjeta.classList.add('descubierta');
      tarjeta.setAttribute('aria-label', 'Descubrimiento visible');
      ctx.terminar();
    });

    juego.append(tarjeta);
    ctx.escena.append(juego);
  }

  function jugarJardin(ctx) {
    const juego = crear('div', 'jardin-juego');
    const suelo = crear('div', 'jardin-suelo');
    const posiciones = [
      { izquierda: 20, abajo: 28 },
      { izquierda: 42, abajo: 18 },
      { izquierda: 64, abajo: 30 },
      { izquierda: 80, abajo: 20 },
    ];
    let pendientes = posiciones.length;

    posiciones.forEach((posicion, indice) => {
      const flor = crear('button', 'jardin-semilla', '•');
      flor.type = 'button';
      flor.setAttribute('aria-label', 'Plantar una flor');
      flor.style.left = `${posicion.izquierda}%`;
      flor.style.bottom = `${posicion.abajo}%`;
      flor.addEventListener('click', () => {
        if (flor.disabled) return;
        flor.disabled = true;
        flor.classList.add('florecida', `flor-color-${indice + 1}`);
        flor.textContent = '';
        flor.setAttribute('aria-label', 'Flor plantada');
        pendientes -= 1;
        if (!pendientes) ctx.terminar();
      });
      suelo.append(flor);
    });

    const base = crear('span', 'jardin-base');
    suelo.append(base);
    juego.append(suelo);
    ctx.escena.append(juego);
  }

  const JUEGOS = {
    calma: {
      titulo: 'Un centro de calma',
      guia: 'Toca el centro y regálate un momento de quietud.',
      iniciar: jugarCalma,
    },
    estrellas: {
      titulo: 'Una estrella para descansar',
      guia: 'Toca la estrella y deja que ilumine tu pausa.',
      iniciar: jugarEstrellas,
    },
    aire: {
      titulo: 'Aire que entra y sale',
      guia: 'Toca el círculo para inflarlo y volver a soltarlo.',
      iniciar: jugarAire,
    },
    hilo: {
      titulo: 'Desenreda con suavidad',
      guia: 'Toca el nudo y deja que el hilo encuentre su camino.',
      iniciar: jugarHilo,
    },
    ventana: {
      titulo: 'Una ventana abierta',
      guia: 'Toca la ventana y deja entrar un poco de aire nuevo.',
      iniciar: jugarVentana,
    },
    semilla: {
      titulo: 'Un comienzo pequeño',
      guia: 'Toca la semilla y dale permiso para empezar de nuevo.',
      iniciar: jugarSemilla,
    },
    distancia: {
      titulo: 'Un poco más de espacio',
      guia: 'Toca lo que incomoda y aléjalo con suavidad.',
      iniciar: jugarDistancia,
    },
    reconocer: {
      titulo: 'Una luz para reconocer',
      guia: 'Toca el marco y deja brillar aquello que admiras.',
      iniciar: jugarReconocer,
    },
    refugio: {
      titulo: 'Tu lugar seguro',
      guia: 'Toca la casa y enciende un refugio para este momento.',
      iniciar: jugarRefugio,
    },
    burbujas: {
      titulo: 'Burbujas que se van',
      guia: 'Toca las burbujas y deja ir un poco de tensión con cada una.',
      iniciar: jugarBurbujas,
    },
    colores: {
      titulo: 'Colores que acompañan',
      guia: 'Toca la figura y deja que aparezca un color amable.',
      iniciar: jugarColores,
    },
    linterna: {
      titulo: 'Una luz cercana',
      guia: 'Toca la linterna y alumbra solamente el siguiente paso.',
      iniciar: jugarLinterna,
    },
    lupa: {
      titulo: 'Mira más de cerca',
      guia: 'Toca la lupa y descubre un detalle sin prisa.',
      iniciar: jugarLupa,
    },
    jardin: {
      titulo: 'Un jardín que crece',
      guia: 'Toca cada semilla y deja que el jardín se llene de flores.',
      iniciar: jugarJardin,
    },
  };

  let partida = null;
  let emocionActual = null;
  const ultimoMensaje = {};

  function crearPartida() {
    let activo = true;
    let terminado = false;

    const ctx = {
      escena: refs.escena,
      get activo() {
        return activo;
      },
      terminar() {
        if (!activo || terminado) return;
        terminado = true;
        activo = false;
        mostrarFinal();
      },
    };

    return {
      ctx,
      cancelar() {
        activo = false;
      },
    };
  }

  function mostrarFinal() {
    const emocion = EMOCIONES[emocionActual];
    if (!emocion) return;

    const opciones = emocion.mensajes.filter((mensaje) => mensaje !== ultimoMensaje[emocionActual]);
    const mensaje = azar(opciones.length ? opciones : emocion.mensajes);
    ultimoMensaje[emocionActual] = mensaje;
    refs.mensaje.textContent = mensaje;
    refs.final.hidden = false;
    refs.final.focus();
  }

  function iniciarPartida() {
    if (partida) {
      partida.cancelar();
      partida = null;
    }

    const emocion = EMOCIONES[emocionActual];
    if (!emocion) return;
    const juego = JUEGOS[emocion.juego];
    if (!juego) return;

    refs.etiqueta.textContent = `Elegiste: ${emocion.nombre}`;
    refs.titulo.textContent = juego.titulo;
    refs.guia.textContent = juego.guia;
    refs.escena.innerHTML = '';
    refs.final.hidden = true;
    refs.mensaje.textContent = '';

    partida = crearPartida();
    juego.iniciar(partida.ctx);
  }

  function abrirJuego(id) {
    if (!EMOCIONES[id] || dialogo.open) return;
    emocionActual = id;
    dialogo.showModal();
    iniciarPartida();
  }

  function cerrarJuego() {
    if (partida) {
      partida.cancelar();
      partida = null;
    }
    if (dialogo.open) dialogo.close();
  }

  /* ------------------------------ Eventos ------------------------------ */

  const grupo = seccion.querySelector('.animo-grupo');

  if (grupo) {
    grupo.addEventListener('click', (evento) => {
      const etiqueta = evento.target.closest('label[for]');
      const destino = etiqueta ? document.getElementById(etiqueta.getAttribute('for')) : evento.target;
      if (destino && destino.dataset && destino.dataset.emocion) abrirJuego(destino.dataset.emocion);
    });

    grupo.addEventListener('change', (evento) => {
      const entrada = evento.target;
      if (entrada.matches('input[name="animo"]') && entrada.dataset.emocion) abrirJuego(entrada.dataset.emocion);
    });
  }

  refs.salir.addEventListener('click', cerrarJuego);
  refs.terminar.addEventListener('click', () => {
    if (partida) partida.ctx.terminar();
  });
  refs.otraVez.addEventListener('click', iniciarPartida);

  dialogo.addEventListener('close', () => {
    if (partida) {
      partida.cancelar();
      partida = null;
    }
  });

  // Con JavaScript activo, los mensajes estáticos quedan como respaldo sin JS.
  seccion.classList.add('animo-con-juegos');
})();
