/* Juegos breves de apoyo emocional para el área personal.
   Se abren al elegir una emoción en la sección "¿Cómo llegas hoy?".
   Sin dependencias: solo HTML, CSS y JavaScript. */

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
    apoyo: document.getElementById('juego-apoyo'),
    salir: document.getElementById('juego-salir'),
    otraVez: document.getElementById('juego-otra-vez'),
    volver: document.getElementById('juego-volver'),
  };

  /* ------------------------------ Utilidades ------------------------------ */

  const azar = (lista) => lista[Math.floor(Math.random() * lista.length)];

  function mezclar(lista) {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  }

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

  const SVG_GOTA = icono(
    '<path d="M12 3.4c3 3.6 6 7.2 6 10.3a6 6 0 0 1-12 0c0-3.1 3-6.7 6-10.3z"></path>'
  );

  const SVG_DORSO = icono(
    '<path d="M12 20v-6"></path><path d="M12 14c0-4 3-7 7-7 0 4-3 7-7 7z"></path><path d="M12 16c0-3-2.2-5.2-5.2-5.2 0 3 2.2 5.2 5.2 5.2z"></path>'
  );

  const ICONOS_MEMORIA = [
    {
      id: 'luna',
      nombre: 'luna',
      svg: icono('<path d="M20.4 13.4A8.4 8.4 0 1 1 10.6 3.6a6.8 6.8 0 0 0 9.8 9.8z"></path>'),
    },
    {
      id: 'hoja',
      nombre: 'hoja',
      svg: icono(
        '<path d="M5 19C5 10.5 10.5 5 19 5c0 8.5-5.5 14-14 14z"></path><path d="M5 19c3.2-5.2 6.8-8.8 11-11"></path>'
      ),
    },
    {
      id: 'sol',
      nombre: 'sol',
      svg: icono(
        '<circle cx="12" cy="12" r="4.2"></circle><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6"></path>'
      ),
    },
    {
      id: 'gota',
      nombre: 'gota',
      svg: icono(
        '<path d="M12 3.4c3 3.6 6 7.2 6 10.3a6 6 0 0 1-12 0c0-3.1 3-6.7 6-10.3z"></path>'
      ),
    },
  ];

  /* --------------------------- Emociones y juegos --------------------------- */

  const APOYO = {
    abrumado: 'Si el agobio sigue o se hace muy intenso, cuéntaselo a alguien de confianza o a un profesional.',
    frustrado: 'Si la frustración es muy fuerte o dura varios días, hablar con alguien de confianza o con un profesional puede aliviar.',
    culpa: 'Si la culpa pesa mucho o dura varios días, compartirlo con alguien de confianza o con un profesional puede ayudarte.',
    ira: 'Si el enojo se vuelve muy intenso o dura varios días, busca a alguien de confianza o a un profesional.',
    miedo: 'Si el miedo te bloquea o dura varios días, hablarlo con alguien de confianza o con un profesional puede ayudarte.',
    tristeza: 'Si la tristeza es muy fuerte o dura varios días, hablar con alguien de confianza o con un profesional puede sostenerte.',
  };

  const EMOCIONES = {
    tranquilo: {
      nombre: 'Tranquilo/a',
      juego: 'respiracion',
      mensajes: [
        'Qué bien que llegues en calma. Guárdala un momento más: respira a tu ritmo y llévate esta sensación contigo.',
        'Tu calma también acompaña a los niños. Sigue respirando suave; no hay prisa por volver.',
        'Ese equilibrio que traes hoy vale mucho. Disfrútalo sin culpa y compártelo con quien lo necesite.',
      ],
    },
    cansado: {
      nombre: 'Cansado/a',
      juego: 'memoria',
      mensajes: [
        'Descansar también es parte del trabajo. Hoy no tienes que con todo: elige una sola cosa y deja que el resto espere.',
        'Tu cansancio tiene sentido: acompañar consume mucha energía. Date una pausa pequeña, pero real.',
        'Encontraste los pares con calma. Ahora regálate otro par: una pausa y un vaso de agua.',
      ],
    },
    abrumado: {
      nombre: 'Abrumado/a',
      juego: 'respiracion',
      mensajes: [
        'No tienes que cargarlo todo a la vez. Una respiración, una cosa, luego la siguiente.',
        'Cuando todo se junta, volver al cuerpo ayuda. Ya lo hiciste: tu respiración es un lugar al que puedes volver.',
        'Pedir ayuda no es rendirte: es repartir el peso. Elige hoy una sola tarea y suelta lo demás un rato.',
      ],
    },
    frustrado: {
      nombre: 'Frustrado/a',
      juego: 'burbujas',
      mensajes: [
        'La frustración también es señal de que algo te importa. La soltaste un poco; ahora date margen.',
        'No significa que lo estés haciendo mal. Haz una pausa corta y vuelve con otra mirada.',
        'Nadie sostiene todo sin tensión. Cambia de entorno un minuto y respira antes de seguir.',
      ],
    },
    sorpresa: {
      nombre: 'Sorpresa',
      juego: 'burbujas',
      mensajes: [
        'Deja que lo inesperado te despierte la curiosidad, no la alarma. Respira y míralo con calma.',
        'Las sorpresas también abren puertas. Date un momento antes de decidir qué hacer con esto.',
        'Lo nuevo pide tiempo para procesarse. Está bien no saber todavía qué hacer.',
      ],
    },
    culpa: {
      nombre: 'Culpa',
      juego: 'planta',
      mensajes: [
        'Ser cuidadoso/a contigo también es cuidar a los demás. Regaste la planta; ahora riégate tú con paciencia.',
        'Hacer lo posible ya cuenta. Si algo salió mal, corrige lo que esté a tu alcance y suelta lo que no.',
        'La culpa avisa, pero no tiene que quedarse. Trátate con la misma ternura que darías a otra persona.',
      ],
    },
    asco: {
      nombre: 'Asco',
      juego: 'burbujas',
      mensajes: [
        'Esa sensación también avisa de algo que te sobrepasó. Aléjate un momento y busca un espacio tranquilo.',
        'Soltaste un poco de tensión. Toma aire fresco, agua, y dale tiempo a tu cuerpo para calmarse.',
        'No tienes que resolverlo ahora. Vuelve a algo que te resulte agradable y seguro.',
      ],
    },
    admiracion: {
      nombre: 'Admiración',
      juego: 'estrellas',
      mensajes: [
        'Notar lo bueno en otros también te fortalece. Cuéntale a esa persona qué admiras: le alegrarás el día.',
        'La admiración es una forma de gratitud. Guarda ese ejemplo y úsalo como impulso para ti.',
        'Qué bonito detenerte a mirar lo que valoras. Llénate de eso un rato más.',
      ],
    },
    seguridad: {
      nombre: 'Seguridad',
      juego: 'estrellas',
      mensajes: [
        'Confía en lo que sabes: tienes más herramientas de las que crees. Elige una y úsala con calma.',
        'Esa seguridad es tuya y se construye día a día. Apóyate en ella para el siguiente paso.',
        'Cuando te sientes en tierra firme, también puedes sostener a otros. Disfruta esa base.',
      ],
    },
    ira: {
      nombre: 'Ira',
      juego: 'burbujas',
      mensajes: [
        'La rabia también avisa. La soltaste sin dañar a nadie; ahora respira lento antes de responder.',
        'No la dirijas contra ti ni contra el niño. Un minuto de aire y vuelves con más claridad.',
        'Sentir enojo no te hace mala persona. Sal de escena un momento y date espacio para procesarlo.',
      ],
    },
    alegria: {
      nombre: 'Alegría',
      juego: 'estrellas',
      mensajes: [
        'Guarda este momento. Compártelo o anótalo: te servirá en los días menos ligeros.',
        'La alegría también se cultiva. Hoy tienes unas cuantas estrellas para recordarlo.',
        'Disfrútala sin culpa. Deja que se quede un rato más en tu día.',
      ],
    },
    miedo: {
      nombre: 'Miedo',
      juego: 'respiracion',
      mensajes: [
        'Pregúntate qué está bajo tu control ahora. Solo el siguiente paso pequeño; no todos a la vez.',
        'El miedo también protege. Ya volviste a tu respiración; desde ahí decide con calma.',
        'No tienes que enfrentarlo todo hoy. Busca compañía si la necesitas y avanza despacio.',
      ],
    },
    curiosidad: {
      nombre: 'Curiosidad',
      juego: 'memoria',
      mensajes: [
        'Esa pregunta vale. Sigue explorando con calma: observar, preguntar y probar sin prisa.',
        'Aprender también es descansar de otra forma. Disfruta el descubrimiento sin exigirte respuestas inmediatas.',
        'Qué bonito mirar las cosas como por primera vez. Llévate esa curiosidad al resto del día.',
      ],
    },
    tristeza: {
      nombre: 'Tristeza',
      juego: 'planta',
      mensajes: [
        'Permítete sentirla. No tienes que resolver todo hoy: agua, música, una persona de confianza o cinco minutos de pausa.',
        'Acompañar también pesa. Regaste algo hoy; ahora cuida de ti con la misma paciencia.',
        'Los días tristes también pasan. Haz algo pequeño que te consuele y no te quedes solo/a con esto.',
      ],
    },
  };

  /* --------------------------- Juego: estrellas --------------------------- */

  const GRATITUD = [
    'Una persona que te escucha',
    'Un momento de silencio',
    'La risa de un niño',
    'Un café calentito',
    'Un abrazo a tiempo',
    'La música que te calma',
    'Tu esfuerzo de hoy',
    'El descanso que viene',
    'Algo que salió bien',
  ];

  function jugarEstrellas(ctx) {
    const juego = crear('div', 'estrellas-juego');
    const cielo = crear('div', 'estrellas-cielo');
    const lista = crear('ul', 'estrellas-lista');
    lista.setAttribute('aria-live', 'polite');
    lista.setAttribute('aria-label', 'Motivos para agradecer');
    juego.append(cielo, lista);
    ctx.escena.append(juego);

    const frases = [...GRATITUD];
    let capturadas = 0;

    const lanzar = () => {
      if (!ctx.activo) return;

      const estrella = crear('button', 'estrella');
      estrella.type = 'button';
      estrella.setAttribute('aria-label', 'Atrapar una estrella');
      estrella.innerHTML = SVG_ESTRELLA;
      estrella.style.left = `${14 + Math.random() * 72}%`;
      estrella.style.top = `${16 + Math.random() * 68}%`;

      estrella.addEventListener(
        'click',
        () => {
          estrella.classList.add('atrapada');
          lista.append(crear('li', '', frases[capturadas]));
          capturadas += 1;
          ctx.tiempo(() => estrella.remove(), 600);

          if (capturadas >= frases.length) {
            ctx.tiempo(() => ctx.terminar(), 900);
          } else {
            ctx.tiempo(lanzar, 2200);
          }
        },
        { once: true }
      );

      cielo.append(estrella);
    };

    lanzar();
  }

  /* ----------------------------- Juego: planta ----------------------------- */

  function jugarPlanta(ctx) {
    const TOTAL = 10;

    const juego = crear('div', 'planta-juego');
    const pista = crear('p', 'planta-pista', 'Toca “Regar” con calma y mira cómo crece.');
    pista.setAttribute('aria-live', 'polite');

    const marco = crear('div', 'planta-marco');
    const maceta = crear('div', 'planta-maceta');
    const tierra = crear('div', 'planta-tierra');
    maceta.setAttribute('aria-hidden', 'true');
    tierra.setAttribute('aria-hidden', 'true');

    const tallo = crear('div', 'planta-tallo');
    tallo.setAttribute('aria-hidden', 'true');

    const flor = crear('div', 'planta-flor');
    for (let i = 0; i < 6; i += 1) {
      const petalo = crear('span', 'planta-petalo');
      petalo.style.setProperty('--giro', `${i * 60}deg`);
      flor.append(petalo);
    }
    flor.append(crear('span', 'planta-centro'));

    tallo.append(crear('span', 'planta-hoja planta-hoja-1'), crear('span', 'planta-hoja planta-hoja-2'), flor);
    marco.append(maceta, tierra, tallo);

    const boton = crear('button', 'planta-regar');
    boton.type = 'button';
    boton.innerHTML = `${SVG_GOTA}<span>Regar</span>`;
    const botonTexto = boton.querySelector('span');

    juego.append(pista, marco, boton);
    ctx.escena.append(juego);

    let nivel = 0;
    let bebiendo = false;

    const gotas = () => {
      for (let i = 0; i < 4; i += 1) {
        const gota = crear('span', 'planta-gota');
        gota.style.left = `calc(50% + ${(Math.random() - 0.5) * 70}px)`;
        gota.style.animationDelay = `${i * 90}ms`;
        marco.append(gota);
        ctx.tiempo(() => gota.remove(), 1100 + i * 90);
      }
    };

    boton.addEventListener('click', () => {
      if (bebiendo || nivel >= TOTAL) return;

      bebiendo = true;
      nivel += 1;
      gotas();
      tallo.style.setProperty('--altura', `${nivel * 11}px`);

      if (nivel >= 3) tallo.classList.add('con-hoja-1');
      if (nivel >= 6) tallo.classList.add('con-hoja-2');
      if (nivel >= 8) tallo.classList.add('con-capullo');

      if (nivel === TOTAL) {
        tallo.classList.add('con-flor');
        botonTexto.textContent = 'Floreció';
        pista.textContent = 'Floreció. Quédate un momento con ella.';
        ctx.tiempo(() => ctx.terminar(), 2600);
        return;
      }

      botonTexto.textContent = 'Bebiendo…';
      pista.textContent = nivel >= 8 ? '¡Casi florece!' : 'La planta crece. Sigue con calma.';
      ctx.tiempo(() => {
        bebiendo = false;
        botonTexto.textContent = 'Regar';
      }, 2000);
    });
  }

  /* ---------------------------- Juego: burbujas ---------------------------- */

  const TENSIONES = [
    'prisa',
    'ruido',
    '“debo”',
    'culpa',
    'multitarea',
    '“ya”',
    'cansancio',
    '“no llego”',
    'pantallas',
    'todo junto',
    'tensión',
    'la prisa de otros',
  ];

  const POSICIONES_BURBUJA = [
    { x: 22, y: 24 },
    { x: 50, y: 18 },
    { x: 78, y: 26 },
    { x: 20, y: 62 },
    { x: 50, y: 68 },
    { x: 80, y: 58 },
  ];

  function jugarBurbujas(ctx) {
    const MAX = 3;
    const TOTAL = TENSIONES.length;

    const juego = crear('div', 'burbujas-juego');
    ctx.escena.append(juego);

    const palabras = mezclar(TENSIONES);
    const ocupados = new Set();

    let aparecidas = 0;
    let reventadas = 0;

    const crearBurbuja = () => {
      if (aparecidas >= TOTAL) return;
      const libres = POSICIONES_BURBUJA.map((_, indice) => indice).filter((indice) => !ocupados.has(indice));
      if (!libres.length) return;

      const indice = azar(libres);
      const posicion = POSICIONES_BURBUJA[indice];
      const tamano = 74 + Math.round(Math.random() * 26);
      const palabra = palabras[aparecidas];

      const burbuja = crear('button', 'burbuja', palabra);
      burbuja.type = 'button';
      burbuja.setAttribute('aria-label', `Soltar la burbuja: ${palabra}`);
      burbuja.style.width = `${tamano}px`;
      burbuja.style.height = `${tamano}px`;
      burbuja.style.left = `${posicion.x}%`;
      burbuja.style.top = `${posicion.y}%`;
      burbuja.style.fontSize = tamano < 84 ? '.72rem' : '.82rem';
      burbuja.style.animationDelay = `${(Math.random() * 2).toFixed(2)}s`;

      ocupados.add(indice);
      aparecidas += 1;

      burbuja.addEventListener(
        'click',
        () => {
          burbuja.classList.add('reventada');
          ocupados.delete(indice);
          reventadas += 1;
          ctx.tiempo(() => burbuja.remove(), 400);

          if (reventadas >= TOTAL) ctx.tiempo(() => ctx.terminar(), 900);
        },
        { once: true }
      );

      juego.append(burbuja);
    };

    crearBurbuja();
    crearBurbuja();

    const reponer = () => {
      if (!ctx.activo) return;
      if (ocupados.size < MAX && aparecidas < TOTAL) crearBurbuja();
      ctx.tiempo(reponer, 2000);
    };

    ctx.tiempo(reponer, 2000);
  }

  /* --------------------------- Juego: respiración --------------------------- */

  function jugarRespiracion(ctx) {
    const CICLOS = 4;
    const FASES = [
      { texto: 'Inhala por la nariz', ms: 4000, escala: 1 },
      { texto: 'Sostén el aire', ms: 2000, escala: 1 },
      { texto: 'Exhala despacio', ms: 6000, escala: 0.55 },
    ];
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const juego = crear('div', 'respiracion-juego');
    const anillo = crear('div', 'respiracion-anillo');
    const circulo = crear('div', 'respiracion-circulo');
    const texto = crear('p', 'respiracion-texto', 'Acomódate…');
    texto.setAttribute('aria-live', 'polite');
    anillo.append(circulo, texto);

    const puntos = crear('div', 'respiracion-puntos');
    puntos.setAttribute('aria-hidden', 'true');
    const marcas = [];
    for (let i = 0; i < CICLOS; i += 1) {
      const marca = crear('span');
      puntos.append(marca);
      marcas.push(marca);
    }

    juego.append(anillo, puntos);
    ctx.escena.append(juego);

    let ciclo = 0;
    let fase = 0;

    const paso = () => {
      if (fase === FASES.length) {
        ciclo += 1;
        marcas.forEach((marca, indice) => marca.classList.toggle('hecho', indice < ciclo));

        if (ciclo >= CICLOS) {
          texto.textContent = 'Muy bien. Respira a tu ritmo.';
          ctx.tiempo(() => ctx.terminar(), 1500);
          return;
        }
        fase = 0;
      }

      const actual = FASES[fase];
      texto.textContent = actual.texto;
      circulo.style.transitionDuration = reducido ? '0ms' : `${actual.ms}ms`;
      circulo.style.transform = `scale(${actual.escala})`;

      fase += 1;
      ctx.tiempo(paso, actual.ms);
    };

    ctx.tiempo(paso, 1200);
  }

  /* ----------------------------- Juego: memoria ----------------------------- */

  function jugarMemoria(ctx) {
    const FRASES = ['Un par de calma.', 'Otro par. Vas bien.', 'Ya casi está.', 'Encontraste todos los pares.'];

    const juego = crear('div', 'memoria-juego');
    const tablero = crear('div', 'memoria-tablero');
    tablero.setAttribute('role', 'group');
    tablero.setAttribute('aria-label', 'Tablero de memoria con pares');
    const aviso = crear('p', 'memoria-aviso', 'Toca dos cartas para buscar un par.');
    aviso.setAttribute('aria-live', 'polite');
    juego.append(tablero, aviso);
    ctx.escena.append(juego);

    const cartas = mezclar(ICONOS_MEMORIA.flatMap((iconoMemoria) => [iconoMemoria, iconoMemoria]));
    let primera = null;
    let bloqueado = false;
    let pares = 0;

    const voltear = (carta) => {
      if (bloqueado || carta.classList.contains('volteada') || carta.classList.contains('encontrada')) return;

      carta.classList.add('volteada');
      carta.setAttribute('aria-label', `Carta con ${carta.dataset.nombre}`);

      if (!primera) {
        primera = carta;
        return;
      }

      const segunda = carta;
      bloqueado = true;

      if (primera.dataset.icono === segunda.dataset.icono) {
        primera.classList.add('encontrada');
        segunda.classList.add('encontrada');
        primera.setAttribute('aria-label', `Par encontrado: ${primera.dataset.nombre}`);
        segunda.setAttribute('aria-label', `Par encontrado: ${segunda.dataset.nombre}`);
        pares += 1;
        aviso.textContent = FRASES[Math.min(pares - 1, FRASES.length - 1)];

        ctx.tiempo(() => {
          primera = null;
          bloqueado = false;
          if (pares === ICONOS_MEMORIA.length) ctx.tiempo(() => ctx.terminar(), 1100);
        }, 900);
      } else {
        aviso.textContent = 'No era par. Sigue con calma.';
        ctx.tiempo(() => {
          primera.classList.remove('volteada');
          segunda.classList.remove('volteada');
          primera.setAttribute('aria-label', 'Carta oculta');
          segunda.setAttribute('aria-label', 'Carta oculta');
          primera = null;
          bloqueado = false;
        }, 1400);
      }
    };

    cartas.forEach((iconoMemoria) => {
      const carta = crear('button', 'memoria-carta');
      carta.type = 'button';
      carta.dataset.icono = iconoMemoria.id;
      carta.dataset.nombre = iconoMemoria.nombre;
      carta.setAttribute('aria-label', 'Carta oculta');

      const interior = crear('span', 'memoria-interior');
      const dorso = crear('span', 'memoria-cara memoria-dorso');
      dorso.innerHTML = SVG_DORSO;
      dorso.setAttribute('aria-hidden', 'true');
      const frente = crear('span', 'memoria-cara memoria-frente');
      frente.innerHTML = iconoMemoria.svg;
      frente.setAttribute('aria-hidden', 'true');

      interior.append(dorso, frente);
      carta.append(interior);
      carta.addEventListener('click', () => voltear(carta));
      tablero.append(carta);
    });
  }

  /* --------------------------- Registro de juegos --------------------------- */

  const JUEGOS = {
    estrellas: {
      titulo: 'Atrapa estrellas',
      guia: 'Toca cada estrella que aparece y guarda algo por lo que agradecer.',
      iniciar: jugarEstrellas,
    },
    planta: {
      titulo: 'Riega tu calma',
      guia: 'Toca “Regar” con calma, sin prisa, hasta que la planta florezca.',
      iniciar: jugarPlanta,
    },
    burbujas: {
      titulo: 'Suelta burbujas',
      guia: 'Toca las burbujas y deja ir un poco de tensión con cada una.',
      iniciar: jugarBurbujas,
    },
    respiracion: {
      titulo: 'Respira con el círculo',
      guia: 'Sigue el círculo: crece cuando inhalas y se encoge cuando exhalas.',
      iniciar: jugarRespiracion,
    },
    memoria: {
      titulo: 'Pares tranquilos',
      guia: 'Encuentra los pares a tu ritmo. No hay tiempo que perder.',
      iniciar: jugarMemoria,
    },
  };

  /* ------------------------------ Partida ------------------------------ */

  let partida = null;
  let emocionActual = null;
  const ultimoMensaje = {};

  function crearPartida() {
    let activo = true;
    let terminado = false;
    const esperas = new Set();

    const limpiar = () => {
      esperas.forEach((id) => clearTimeout(id));
      esperas.clear();
    };

    const ctx = {
      escena: refs.escena,
      get activo() {
        return activo;
      },
      tiempo(fn, ms) {
        const id = setTimeout(() => {
          esperas.delete(id);
          if (activo) fn();
        }, ms);
        esperas.add(id);
        return id;
      },
      terminar() {
        if (!activo || terminado) return;
        terminado = true;
        activo = false;
        limpiar();
        mostrarFinal();
      },
    };

    return {
      ctx,
      cancelar() {
        if (!activo) return;
        activo = false;
        limpiar();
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

    const apoyo = APOYO[emocionActual];
    refs.apoyo.textContent = apoyo || '';
    refs.apoyo.hidden = !apoyo;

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

    refs.etiqueta.textContent = `Elegiste: ${emocion.nombre}`;
    refs.titulo.textContent = juego.titulo;
    refs.guia.textContent = juego.guia;
    refs.escena.innerHTML = '';
    refs.final.hidden = true;
    refs.apoyo.hidden = true;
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
  refs.volver.addEventListener('click', cerrarJuego);
  refs.otraVez.addEventListener('click', iniciarPartida);

  dialogo.addEventListener('close', () => {
    if (partida) {
      partida.cancelar();
      partida = null;
    }
  });

  // Con JavaScript activo, los mensajes estáticos de la sección quedan como
  // respaldo sin JS: ahora la conversación sigue dentro del juego.
  seccion.classList.add('animo-con-juegos');
})();
