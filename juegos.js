/* Minijuegos breves de apoyo emocional para el área personal.
   Son experiencias de arte, creación y puzles simples, sin competencia. */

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

  function crearSvg(etiqueta, atributos = {}) {
    const elemento = document.createElementNS('http://www.w3.org/2000/svg', etiqueta);
    Object.entries(atributos).forEach(([nombre, valor]) => elemento.setAttribute(nombre, valor));
    return elemento;
  }

  const icono = (contenido) =>
    `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${contenido}</svg>`;

  const SVG_ESTRELLA =
    '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5-4.8-4.6 6.6-.9z"></path></svg>';

  const EMOCIONES = {
    tranquilo: {
      nombre: 'Tranquilo/a',
      juego: 'dibujo',
      mensajes: [
        'Qué bien que llegues en calma. Guárdala un momento más y llévala contigo sin prisa.',
        'Tu calma también acompaña. Disfruta este espacio y vuelve a él cuando lo necesites.',
        'Ese equilibrio que traes hoy vale mucho. Puedes descansar en él sin tener que hacer nada más.',
      ],
    },
    cansado: {
      nombre: 'Cansado/a',
      juego: 'constelacion',
      mensajes: [
        'Descansar también es parte del trabajo. Hoy puedes dejar que algo espere.',
        'Tu cansancio tiene sentido: acompañar consume mucha energía. Date una pausa pequeña y real.',
        'No tienes que con todo ahora. Un momento de quietud también cuenta como cuidado.',
      ],
    },
    abrumado: {
      nombre: 'Abrumado/a',
      juego: 'bandeja',
      mensajes: [
        'No tienes que cargarlo todo a la vez. Una respiración, una cosa y luego la siguiente.',
        'Cuando todo se junta, volver al cuerpo ayuda. Ya encontraste un pequeño espacio para ti.',
        'Pedir ayuda no es rendirte: es repartir el peso. Hoy puedes soltar una parte.',
      ],
    },
    frustrado: {
      nombre: 'Frustrado/a',
      juego: 'desliza',
      mensajes: [
        'La frustración también señala que algo te importa. Date margen antes de volver a intentarlo.',
        'No significa que lo estés haciendo mal. Una pausa puede darte otra mirada.',
        'Nadie sostiene todo sin tensión. Cambia de ritmo un momento y trátate con paciencia.',
      ],
    },
    sorpresa: {
      nombre: 'Sorprendido/a',
      juego: 'collage',
      mensajes: [
        'Lo inesperado puede necesitar un momento para acomodarse. No tienes que responder de inmediato.',
        'Date permiso para procesar la sorpresa a tu ritmo. Lo nuevo también puede esperar.',
        'Está bien no saber todavía qué hacer con lo que pasó. Respira y observa con calma.',
      ],
    },
    culpa: {
      nombre: 'Culpa',
      juego: 'origami',
      mensajes: [
        'Hacer lo posible ya cuenta. Corrige lo que esté a tu alcance y suelta lo que no.',
        'Ser cuidadoso/a contigo también es cuidar a los demás. Mereces la misma paciencia que ofreces.',
        'La culpa puede avisar sin quedarse a vivir contigo. Hoy puedes empezar de nuevo con amabilidad.',
      ],
    },
    asco: {
      nombre: 'Repulsión',
      juego: 'esponja',
      mensajes: [
        'Esa sensación avisa de algo que te sobrepasó. Aléjate un momento y busca un espacio tranquilo.',
        'No tienes que resolverlo ahora. Toma aire y vuelve a lo que te haga sentir seguro/a.',
        'Tu cuerpo merece sentirse a salvo. Date distancia, agua o silencio, según lo que necesites.',
      ],
    },
    admiracion: {
      nombre: 'Admiración',
      juego: 'galeria',
      mensajes: [
        'Notar lo bueno en otras personas también te fortalece. Guarda ese ejemplo cerca.',
        'La admiración puede convertirse en gratitud. Quédate con aquello que te inspira.',
        'Qué bonito detenerte a mirar lo que valoras. Deja que esa luz te acompañe hoy.',
      ],
    },
    seguridad: {
      nombre: 'Seguro/a',
      juego: 'construccion',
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
      juego: 'pintura',
      mensajes: [
        'Guarda este momento. Puede acompañarte en los días menos ligeros.',
        'Disfruta la alegría sin culpa. También mereces los momentos que se sienten livianos.',
        'La alegría se puede compartir, pero no tienes que hacer nada con ella: déjala estar contigo.',
      ],
    },
    miedo: {
      nombre: 'Miedo',
      juego: 'camino',
      mensajes: [
        'Pregúntate qué está bajo tu control ahora. Solo necesitas dar el siguiente paso pequeño.',
        'El miedo también intenta protegerte. Puedes escucharlo y avanzar despacio, acompañado/a.',
        'No tienes que enfrentarlo todo hoy. Busca compañía si la necesitas.',
      ],
    },
    curiosidad: {
      nombre: 'Curiosidad',
      juego: 'explora',
      mensajes: [
        'Esa pregunta vale. Sigue explorando con calma, sin exigirte respuestas inmediatas.',
        'Aprender también puede ser una pausa. Disfruta el descubrimiento a tu propio ritmo.',
        'Qué bonito mirar algo como por primera vez. Llévate esa curiosidad al resto del día.',
      ],
    },
    tristeza: {
      nombre: 'Tristeza',
      juego: 'lluvia',
      mensajes: [
        'Permítete sentirla. No tienes que resolver todo hoy; una pausa pequeña también puede sostenerte.',
        'Acompañar también pesa. Cuida de ti con la misma paciencia que ofrecerías a otra persona.',
        'Los días tristes también pasan. Busca algo pequeño que te consuele y no te quedes solo/a con esto.',
      ],
    },
  };

  /* ------------------------------ Minijuegos ------------------------------ */

  function jugarDibujo(ctx) {
    const juego = crear('div', 'dibujo-juego');
    const marco = crear('div', 'dibujo-marco');
    const svg = crearSvg('svg', {
      viewBox: '0 0 320 210',
      role: 'img',
      'aria-label': 'Lienzo para dibujar un trazo suave',
      tabindex: '0',
    });
    const fondo = crearSvg('path', {
      d: 'M26 160 C 82 42, 142 180, 204 70 S 278 72, 296 36',
      class: 'dibujo-guia',
    });
    const trazo = crearSvg('path', {
      class: 'dibujo-trazo',
      d: '',
    });
    svg.append(fondo, trazo);

    const boton = crear('button', 'dibujo-boton', 'Crear trazo suave');
    boton.type = 'button';
    boton.setAttribute('aria-label', 'Crear un trazo suave');

    let puntos = [];
    let dibujando = false;

    const puntoEnLienzo = (evento) => {
      const rectangulo = svg.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(320, ((evento.clientX - rectangulo.left) / rectangulo.width) * 320)),
        y: Math.max(0, Math.min(210, ((evento.clientY - rectangulo.top) / rectangulo.height) * 210)),
      };
    };

    const pintar = () => {
      trazo.setAttribute(
        'd',
        puntos.map((punto, indice) => `${indice ? 'L' : 'M'} ${punto.x.toFixed(1)} ${punto.y.toFixed(1)}`).join(' ')
      );
    };

    const finalizar = () => {
      if (!puntos.length) {
        puntos = [
          { x: 34, y: 154 },
          { x: 88, y: 88 },
          { x: 152, y: 142 },
          { x: 218, y: 70 },
          { x: 286, y: 44 },
        ];
        pintar();
      }
      trazo.classList.add('terminado');
      ctx.terminar();
    };

    svg.addEventListener('pointerdown', (evento) => {
      dibujando = true;
      puntos = [puntoEnLienzo(evento)];
      svg.setPointerCapture?.(evento.pointerId);
      pintar();
      evento.preventDefault();
    });

    svg.addEventListener('pointermove', (evento) => {
      if (!dibujando) return;
      puntos.push(puntoEnLienzo(evento));
      pintar();
    });

    const soltarTrazo = (evento) => {
      if (!dibujando) return;
      dibujando = false;
      svg.releasePointerCapture?.(evento.pointerId);
      finalizar();
    };

    svg.addEventListener('pointerup', soltarTrazo);
    svg.addEventListener('pointercancel', () => {
      dibujando = false;
    });
    svg.addEventListener('keydown', (evento) => {
      if (evento.key === 'Enter' || evento.key === ' ') {
        evento.preventDefault();
        finalizar();
      }
    });
    boton.addEventListener('click', finalizar);

    marco.append(svg);
    juego.append(marco, boton);
    ctx.escena.append(juego);
  }

  function jugarConstelacion(ctx) {
    const juego = crear('div', 'constelacion-juego');
    const cielo = crear('div', 'constelacion-cielo');
    const posiciones = [
      { x: 18, y: 28 },
      { x: 38, y: 72 },
      { x: 53, y: 22 },
      { x: 70, y: 63 },
      { x: 84, y: 30 },
    ];
    let pendientes = posiciones.length;

    posiciones.forEach((posicion, indice) => {
      const linea = crear('span', 'constelacion-linea');
      const deltaX = posicion.x - 50;
      const deltaY = posicion.y - 50;
      const distancia = Math.sqrt(deltaX ** 2 + deltaY ** 2);
      linea.style.left = '50%';
      linea.style.top = '50%';
      linea.style.width = `${distancia}%`;
      linea.style.transform = `translateY(-50%) rotate(${Math.atan2(deltaY, deltaX) * (180 / Math.PI)}deg)`;

      const estrella = crear('button', 'constelacion-estrella');
      estrella.type = 'button';
      estrella.innerHTML = SVG_ESTRELLA;
      estrella.style.left = `${posicion.x}%`;
      estrella.style.top = `${posicion.y}%`;
      estrella.setAttribute('aria-label', `Encender estrella ${indice + 1}`);

      estrella.addEventListener('click', () => {
        if (estrella.classList.contains('encendida')) return;
        estrella.classList.add('encendida');
        linea.classList.add('visible');
        estrella.setAttribute('aria-label', 'Estrella encendida');
        pendientes -= 1;
        if (!pendientes) ctx.terminar();
      });

      cielo.append(linea, estrella);
    });

    juego.append(cielo);
    ctx.escena.append(juego);
  }

  function jugarBandeja(ctx) {
    const juego = crear('div', 'bandeja-juego');
    const pila = crear('div', 'bandeja-pila');
    const bandeja = crear('div', 'bandeja-descanso');
    bandeja.setAttribute('aria-label', 'Espacio de descanso');
    const palabras = ['prisa', 'pendientes', 'ruido', 'todo junto'];
    let pendientes = palabras.length;

    palabras.forEach((palabra) => {
      const nube = crear('button', 'nube-pensamiento', palabra);
      nube.type = 'button';
      nube.setAttribute('aria-label', `Llevar ${palabra} al espacio de descanso`);
      nube.addEventListener('click', () => {
        if (nube.classList.contains('guardada')) return;
        nube.classList.add('guardada');
        nube.setAttribute('aria-label', `${palabra} en el espacio de descanso`);
        bandeja.append(nube);
        pendientes -= 1;
        if (!pendientes) ctx.terminar();
      });
      pila.append(nube);
    });

    juego.append(pila, bandeja);
    ctx.escena.append(juego);
  }

  function jugarDesliza(ctx) {
    const juego = crear('div', 'desliza-juego');
    const tablero = crear('div', 'desliza-tablero');
    tablero.setAttribute('role', 'group');
    tablero.setAttribute('aria-label', 'Puzle de cuatro piezas');

    const nombres = ['cielo', 'hoja', 'sol'];
    const piezas = nombres.map((nombre) => {
      const pieza = crear('button', `desliza-pieza pieza-${nombre}`);
      pieza.type = 'button';
      pieza.dataset.pieza = nombre;
      pieza.setAttribute('aria-label', `Mover pieza de ${nombre}`);
      return pieza;
    });
    const vacio = crear('span', 'desliza-vacio');
    vacio.setAttribute('aria-label', 'Espacio vacío');
    tablero.append(...piezas, vacio);

    let estado = [null, 'cielo', 'sol', 'hoja'];
    const vecinos = {
      0: [1, 2],
      1: [0, 3],
      2: [0, 3],
      3: [1, 2],
    };

    const pintar = () => {
      piezas.forEach((pieza) => {
        pieza.style.order = String(estado.indexOf(pieza.dataset.pieza));
      });
      vacio.style.order = String(estado.indexOf(null));
    };

    piezas.forEach((pieza) => {
      pieza.addEventListener('click', () => {
        const posicion = estado.indexOf(pieza.dataset.pieza);
        const posicionVacia = estado.indexOf(null);
        if (!vecinos[posicion].includes(posicionVacia)) return;
        [estado[posicion], estado[posicionVacia]] = [estado[posicionVacia], estado[posicion]];
        pintar();
        if (estado.join('|') === 'cielo|hoja|sol|') ctx.terminar();
      });
    });

    pintar();
    juego.append(tablero);
    ctx.escena.append(juego);
  }

  function jugarCollage(ctx) {
    const juego = crear('div', 'collage-juego');
    const tablero = crear('div', 'collage-tablero');
    const piezas = [
      { nombre: 'cielo', clase: 'collage-cielo' },
      { nombre: 'hoja', clase: 'collage-hoja' },
      { nombre: 'sol', clase: 'collage-sol' },
      { nombre: 'camino', clase: 'collage-camino' },
    ];
    let pendientes = piezas.length;

    piezas.forEach((piezaDatos) => {
      const pieza = crear('button', 'collage-pieza');
      pieza.type = 'button';
      pieza.setAttribute('aria-label', `Descubrir pieza ${piezaDatos.nombre}`);
      const frente = crear('span', 'collage-frente');
      const dorso = crear('span', `collage-dorso ${piezaDatos.clase}`);
      pieza.append(frente, dorso);
      pieza.addEventListener('click', () => {
        if (pieza.classList.contains('descubierta')) return;
        pieza.classList.add('descubierta');
        pieza.setAttribute('aria-label', `Pieza ${piezaDatos.nombre} descubierta`);
        pendientes -= 1;
        if (!pendientes) ctx.terminar();
      });
      tablero.append(pieza);
    });

    juego.append(tablero);
    ctx.escena.append(juego);
  }

  function jugarOrigami(ctx) {
    const juego = crear('div', 'origami-juego');
    const papel = crear('div', 'origami-papel');
    const pliegues = ['izquierdo', 'central', 'derecho'];
    let pendientes = pliegues.length;

    pliegues.forEach((nombre) => {
      const pliegue = crear('button', `origami-pliegue origami-${nombre}`);
      pliegue.type = 'button';
      pliegue.setAttribute('aria-label', `Doblar el pliegue ${nombre}`);
      pliegue.addEventListener('click', () => {
        if (pliegue.classList.contains('doblado')) return;
        pliegue.classList.add('doblado');
        pliegue.setAttribute('aria-label', `Pliegue ${nombre} doblado`);
        pendientes -= 1;
        if (!pendientes) {
          papel.classList.add('figura-terminada');
          ctx.terminar();
        }
      });
      papel.append(pliegue);
    });

    juego.append(papel);
    ctx.escena.append(juego);
  }

  function activarArrastre(elemento, alSoltar) {
    let puntero = null;
    let origenX = 0;
    let origenY = 0;
    let seMovio = false;
    let ignorarClick = false;

    elemento.addEventListener('pointerdown', (evento) => {
      if (evento.pointerType === 'mouse' && evento.button !== 0) return;
      puntero = evento.pointerId;
      origenX = evento.clientX;
      origenY = evento.clientY;
      seMovio = false;
      elemento.setPointerCapture?.(evento.pointerId);
      elemento.classList.add('arrastrando');
      evento.preventDefault();
    });

    elemento.addEventListener('pointermove', (evento) => {
      if (puntero !== evento.pointerId) return;
      const deltaX = evento.clientX - origenX;
      const deltaY = evento.clientY - origenY;
      if (Math.abs(deltaX) + Math.abs(deltaY) > 5) seMovio = true;
      elemento.style.translate = `${deltaX}px ${deltaY}px`;
    });

    elemento.addEventListener('pointerup', (evento) => {
      if (puntero !== evento.pointerId) return;
      elemento.releasePointerCapture?.(evento.pointerId);
      elemento.classList.remove('arrastrando');
      elemento.style.translate = '';
      puntero = null;
      ignorarClick = true;
      alSoltar(seMovio);
    });

    elemento.addEventListener('pointercancel', (evento) => {
      if (puntero !== evento.pointerId) return;
      elemento.releasePointerCapture?.(evento.pointerId);
      elemento.classList.remove('arrastrando');
      elemento.style.translate = '';
      puntero = null;
      ignorarClick = false;
    });

    elemento.addEventListener('click', () => {
      if (ignorarClick) {
        ignorarClick = false;
        return;
      }
      alSoltar(false);
    });
  }

  function jugarEsponja(ctx) {
    const juego = crear('div', 'esponja-juego');
    const tablero = crear('div', 'esponja-tablero');
    const esponja = crear('button', 'esponja-boton', 'Esponja');
    esponja.type = 'button';
    esponja.setAttribute('aria-label', 'Arrastrar la esponja');
    const manchas = [];
    let siguiente = 0;

    for (let indice = 0; indice < 5; indice += 1) {
      const mancha = crear('span', `esponja-mancha mancha-${indice + 1}`);
      mancha.setAttribute('aria-hidden', 'true');
      manchas.push(mancha);
      tablero.append(mancha);
    }

    const limpiarSiguiente = () => {
      if (siguiente >= manchas.length) return;
      manchas[siguiente].classList.add('limpia');
      siguiente += 1;
      if (siguiente === manchas.length) {
        esponja.classList.add('limpia');
        esponja.setAttribute('aria-label', 'Tablero limpio');
        ctx.terminar();
      }
    };

    activarArrastre(esponja, limpiarSiguiente);
    tablero.append(esponja);
    juego.append(tablero);
    ctx.escena.append(juego);
  }

  function jugarGaleria(ctx) {
    const juego = crear('div', 'galeria-juego');
    const marco = crear('div', 'galeria-marcos');
    const obras = ['escucha', 'paciencia', 'cuidado'];
    let pendientes = obras.length;

    obras.forEach((obra) => {
      const cuadro = crear('button', 'galeria-cuadro');
      cuadro.type = 'button';
      cuadro.setAttribute('aria-label', `Llenar el marco con ${obra}`);
      const imagen = crear('span', `galeria-obra obra-${obra}`);
      cuadro.append(imagen);
      cuadro.addEventListener('click', () => {
        if (cuadro.classList.contains('lleno')) return;
        cuadro.classList.add('lleno');
        cuadro.setAttribute('aria-label', `${obra} en el marco`);
        pendientes -= 1;
        if (!pendientes) ctx.terminar();
      });
      marco.append(cuadro);
    });

    juego.append(marco);
    ctx.escena.append(juego);
  }

  function jugarConstruccion(ctx) {
    const juego = crear('div', 'construccion-juego');
    const casa = crear('div', 'construccion-casa');
    const materiales = crear('div', 'construccion-materiales');
    const partes = [
      { nombre: 'base', texto: 'Base' },
      { nombre: 'pared', texto: 'Pared' },
      { nombre: 'techo', texto: 'Techo' },
      { nombre: 'luz', texto: 'Luz' },
    ];
    let pendientes = partes.length;

    partes.forEach((parte) => {
      const material = crear('button', `material material-${parte.nombre}`, parte.texto);
      material.type = 'button';
      material.setAttribute('aria-label', `Colocar ${parte.texto.toLowerCase()} en el refugio`);
      material.addEventListener('click', () => {
        if (material.classList.contains('colocado')) return;
        material.classList.add('colocado');
        casa.classList.add(`tiene-${parte.nombre}`);
        material.setAttribute('aria-label', `${parte.texto} colocado`);
        pendientes -= 1;
        if (!pendientes) {
          casa.classList.add('terminada');
          ctx.terminar();
        }
      });
      materiales.append(material);
    });

    juego.append(casa, materiales);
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

  function jugarPintura(ctx) {
    const juego = crear('div', 'pintura-juego');
    const lienzo = crear('div', 'pintura-lienzo');
    const figuras = ['circulo', 'hoja', 'sol'];
    let pendientes = figuras.length;

    figuras.forEach((figura, indice) => {
      const forma = crear('button', `pintura-forma forma-${figura}`);
      forma.type = 'button';
      forma.setAttribute('aria-label', `Colorear la figura ${figura}`);
      forma.addEventListener('click', () => {
        if (!forma.classList.contains('coloreada')) {
          pendientes -= 1;
          forma.classList.add('coloreada', `color-${indice + 1}`);
          forma.setAttribute('aria-label', `Figura ${figura} coloreada`);
          if (!pendientes) ctx.terminar();
        } else {
          forma.classList.toggle('brillante');
        }
      });
      lienzo.append(forma);
    });

    juego.append(lienzo);
    ctx.escena.append(juego);
  }

  function jugarCamino(ctx) {
    const juego = crear('div', 'camino-juego');
    const pista = crear('div', 'camino-pista');
    const pasos = [18, 40, 62, 84];
    const huellas = pasos.map((posicion, indice) => {
      const huella = crear('span', 'camino-huella');
      huella.style.left = `${posicion}%`;
      huella.setAttribute('aria-hidden', 'true');
      if (indice === 0) huella.classList.add('iluminada');
      pista.append(huella);
      return huella;
    });
    const luz = crear('button', 'camino-luz', 'Luz');
    luz.type = 'button';
    luz.setAttribute('aria-label', 'Acompañar la luz por el camino');
    let paso = 0;

    luz.addEventListener('click', () => {
      if (paso >= pasos.length - 1) return;
      paso += 1;
      luz.style.left = `${pasos[paso]}%`;
      huellas[paso].classList.add('iluminada');
      if (paso === pasos.length - 1) {
        luz.setAttribute('aria-label', 'Camino iluminado');
        ctx.terminar();
      }
    });

    pista.append(luz);
    juego.append(pista);
    ctx.escena.append(juego);
  }

  function jugarExplora(ctx) {
    const juego = crear('div', 'explora-juego');
    const paisaje = crear('div', 'explora-paisaje');
    const detalles = [
      { nombre: 'hoja', izquierda: 18, arriba: 65 },
      { nombre: 'nube', izquierda: 72, arriba: 25 },
      { nombre: 'piedra', izquierda: 44, arriba: 72 },
      { nombre: 'luz', izquierda: 78, arriba: 72 },
    ];
    let pendientes = detalles.length;

    detalles.forEach((detalle) => {
      const zona = crear('button', `explora-detalle detalle-${detalle.nombre}`, '＋');
      zona.type = 'button';
      zona.style.left = `${detalle.izquierda}%`;
      zona.style.top = `${detalle.arriba}%`;
      zona.setAttribute('aria-label', `Mirar el detalle ${detalle.nombre}`);
      zona.addEventListener('click', () => {
        if (zona.classList.contains('visto')) return;
        zona.classList.add('visto');
        zona.textContent = '✦';
        zona.setAttribute('aria-label', `Detalle ${detalle.nombre} observado`);
        pendientes -= 1;
        if (!pendientes) ctx.terminar();
      });
      paisaje.append(zona);
    });

    juego.append(paisaje);
    ctx.escena.append(juego);
  }

  function jugarLluvia(ctx) {
    const juego = crear('div', 'lluvia-juego');
    const cielo = crear('div', 'lluvia-cielo');
    const suelo = crear('div', 'lluvia-suelo');
    const posiciones = [18, 39, 61, 82];
    let pendientes = posiciones.length;

    posiciones.forEach((posicion, indice) => {
      const flor = crear('span', `lluvia-flor flor-${indice + 1}`);
      flor.style.left = `${posicion}%`;
      suelo.append(flor);

      const gota = crear('button', 'lluvia-gota', '•');
      gota.type = 'button';
      gota.style.left = `${posicion}%`;
      gota.setAttribute('aria-label', 'Dejar caer una gota sobre una flor');
      gota.addEventListener('click', () => {
        if (gota.classList.contains('caida')) return;
        gota.classList.add('caida');
        flor.classList.add('crecida');
        gota.textContent = '';
        gota.setAttribute('aria-label', 'Gota caída');
        pendientes -= 1;
        if (!pendientes) ctx.terminar();
      });
      cielo.append(gota);
    });

    juego.append(cielo, suelo);
    ctx.escena.append(juego);
  }

  const JUEGOS = {
    dibujo: {
      titulo: 'Dibujo tranquilo',
      guia: 'Sigue el trazo con tu dedo, mouse o una tecla.',
      iniciar: jugarDibujo,
    },
    constelacion: {
      titulo: 'Constelación de descanso',
      guia: 'Toca las estrellas para formar una constelación.',
      iniciar: jugarConstelacion,
    },
    bandeja: {
      titulo: 'Dejar espacio',
      guia: 'Toca cada nube para llevarla a un espacio de descanso.',
      iniciar: jugarBandeja,
    },
    desliza: {
      titulo: 'Puzle sin prisa',
      guia: 'Toca una pieza junto al espacio vacío para formar la imagen.',
      iniciar: jugarDesliza,
    },
    collage: {
      titulo: 'Collage inesperado',
      guia: 'Toca las piezas para descubrir un pequeño collage.',
      iniciar: jugarCollage,
    },
    origami: {
      titulo: 'Doblar y crear',
      guia: 'Toca cada pliegue y crea una forma amable.',
      iniciar: jugarOrigami,
    },
    esponja: {
      titulo: 'Espacio limpio',
      guia: 'Arrastra la esponja por el tablero y deja ir las manchas.',
      iniciar: jugarEsponja,
    },
    galeria: {
      titulo: 'Galería de admiración',
      guia: 'Toca cada marco para llenarlo de algo que admiras.',
      iniciar: jugarGaleria,
    },
    construccion: {
      titulo: 'Construir un refugio',
      guia: 'Toca los materiales para construir un refugio.',
      iniciar: jugarConstruccion,
    },
    burbujas: {
      titulo: 'Burbujas que se van',
      guia: 'Toca las burbujas y deja ir un poco de tensión con cada una.',
      iniciar: jugarBurbujas,
    },
    pintura: {
      titulo: 'Pequeño cuadro de colores',
      guia: 'Toca cada figura y dale un color diferente.',
      iniciar: jugarPintura,
    },
    camino: {
      titulo: 'Un paso iluminado',
      guia: 'Toca la luz para acompañarla por el camino.',
      iniciar: jugarCamino,
    },
    explora: {
      titulo: 'Detalles por descubrir',
      guia: 'Toca cada detalle para mirarlo más de cerca.',
      iniciar: jugarExplora,
    },
    lluvia: {
      titulo: 'Jardín bajo la lluvia',
      guia: 'Toca cada gota para ayudar al jardín a florecer.',
      iniciar: jugarLluvia,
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

  seccion.classList.add('animo-con-juegos');
})();
