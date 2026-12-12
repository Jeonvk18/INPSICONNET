# INPSICONNET

Aplicación web de apoyo para **docentes, terapeutas, cuidadores y familias** que acompañan a personas con discapacidad. Reúne estrategias inclusivas, pausas de autocuidado, recursos y un canal de contacto, con cuentas de usuario y un panel de administración para gestionar todo el contenido.

El proyecto incluye backend, base de datos, sitio público, área personal y panel de administración, sin frameworks de frontend ni dependencias nativas.

---

## Índice

- [Características](#características)
- [Tecnologías](#tecnologías)
- [Requisitos](#requisitos)
- [Instalación y arranque](#instalación-y-arranque)
- [Configuración](#configuración)
- [Credenciales iniciales](#credenciales-iniciales)
- [Páginas y rutas](#páginas-y-rutas)
- [Roles y permisos](#roles-y-permisos)
- [Panel de administración](#panel-de-administración)
- [Área personal](#área-personal)
- [Reloj de pausas](#reloj-de-pausas)
- [Animaciones y responsive](#animaciones-y-responsive)
- [API](#api)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Base de datos](#base-de-datos)
- [Seguridad](#seguridad)
- [Flujos principales](#flujos-principales)
- [Comandos](#comandos)
- [Producción](#producción)
- [Mantenimiento](#mantenimiento)

---

## Características

### Sitio público
- **Landing** de presentación de INPSICONNET con secciones informativas, llamados a la acción y un ícono discreto de acceso al panel en el pie.
- **Iniciar sesión** y **crear cuenta** en páginas separadas.
- **Área personal** (`/cuenta`) con todo el contenido del sitio:
  - Chequeo de ánimo con mensajes según cómo llega la persona.
  - Estrategias inclusivas por tipo de discapacidad.
  - Pausas de autocuidado con **reloj guiado**.
  - Recursos de apoyo.
  - Formulario de contacto.
  - Cambio de contraseña y cierre de sesión.

### Panel de administración
- Resumen con estadísticas y últimos mensajes.
- Gestión de usuarios y roles.
- CRUD de estrategias, pausas y recursos.
- Bandeja de mensajes (marcar leído / eliminar).
- Cambio de contraseña de la propia cuenta.

### Experiencia
- Diseño responsive completo.
- Menú hamburguesa en móvil.
- Animaciones con JavaScript (aparición al hacer scroll, contadores, transiciones de vista, reloj circular).
- Respeta `prefers-reduced-motion`.

---

## Tecnologías

| Capa | Tecnología |
| --- | --- |
| Servidor | Node.js + Express 5 |
| Base de datos | SQLite mediante `node:sqlite` (incluido en Node) |
| Autenticación | Sesiones con cookie + CSRF |
| Contraseñas | `scrypt` de `node:crypto` |
| Frontend | HTML, CSS y JavaScript puro (sin frameworks) |
| Administración | SPA en JavaScript puro servida en `/admin` |

No hay dependencias nativas: el único paquete de producción es `express`.

---

## Requisitos

- **Node.js 22.13 o superior** (necesario para `node:sqlite` sin flags; probado con Node 26).
- npm.

---

## Instalación y arranque

```bash
npm install
npm start
```

El servidor arranca en `http://localhost:3000` y crea automáticamente la base de datos en `data/inpsiconnet.db`, con el contenido de ejemplo y el usuario administrador inicial.

### URLs principales

| URL | Descripción |
| --- | --- |
| `http://localhost:3000/` | Landing pública |
| `http://localhost:3000/login` | Iniciar sesión |
| `http://localhost:3000/registro` | Crear cuenta |
| `http://localhost:3000/cuenta` | Área personal (requiere sesión) |
| `http://localhost:3000/admin` | Panel de administración |
| `http://localhost:3000/api/salud` | Comprobación de la API |

---

## Configuración

Copia `.env.example` a `.env` para cambiar la configuración. El archivo `.env` se carga automáticamente al arrancar.

| Variable | Por defecto | Descripción |
| --- | --- | --- |
| `PORT` | `3000` | Puerto del servidor |
| `HOST` | `localhost` | Host donde escucha |
| `DATABASE_FILE` | `./data/inpsiconnet.db` | Ruta del archivo SQLite |
| `SESSION_TTL_HOURS` | `8` | Duración de la sesión en horas |
| `NODE_ENV` | — | `production` activa cookies `Secure` y HSTS |
| `ADMIN_NAME` | `Administrador` | Nombre del admin inicial |
| `ADMIN_EMAIL` | `admin@inpsiconnet.org` | Correo del admin inicial |
| `ADMIN_PASSWORD` | sin valor | Contraseña del admin inicial. Obligatoria en producción; en desarrollo se genera una aleatoria si falta |
| `TRUST_PROXY` | — | `1` si hay un proxy inverso delante |

Las variables del administrador inicial **solo se usan si la base de datos no tiene usuarios**.

---

## Credenciales iniciales

El usuario administrador se crea con `ADMIN_EMAIL` (por defecto `admin@inpsiconnet.org`).

- **Producción**: `ADMIN_PASSWORD` es obligatoria y no puede ser una clave conocida. Si falta o es una clave de ejemplo, el servidor no arranca.
- **Desarrollo**: si no defines `ADMIN_PASSWORD`, se genera una clave aleatoria y se muestra una sola vez en la consola al crear el administrador.

> Cambia la contraseña desde **Mi cuenta** en el panel después del primer acceso. Las bases de datos ya existentes conservan la contraseña actual del administrador hasta que se cambie.

---

## Páginas y rutas

### Públicas
- `/` → landing (`index.html`).
- `/login` → inicio de sesión (`login.html`).
- `/registro` → creación de cuenta (`registro.html`).
- `/cuenta` → área personal; si no hay sesión redirige a `/login` (`cuenta.html`).
- `/admin` → panel de administración (`admin/index.html`).

### Recursos estáticos servidos
`style.css`, `app.js`, `animaciones.js`, `menu.js`, `acceso.css`, `acceso.js` y los archivos del panel en `/admin`.

El servidor **no expone todo el proyecto**: solo sirve los archivos públicos conocidos, para no filtrar código fuente, configuración ni la base de datos.

---

## Roles y permisos

| Rol | Acceso |
| --- | --- |
| `admin` | Todo: panel, usuarios, contenido, mensajes, estadísticas. |
| `editor` | Panel, contenido, mensajes y estadísticas. No gestiona usuarios. |
| `usuario` | Solo su área personal (`/cuenta`). No entra al panel. |

- Las cuentas creadas desde `/registro` reciben siempre el rol **`usuario`**.
- Un administrador puede promoverlas a `editor` o `admin` desde el panel.
- El panel bloquea el acceso de las cuentas `usuario` mostrando un aviso.
- Siempre debe quedar **al menos un administrador activo**.

---

## Panel de administración

SPA en `/admin` con las vistas:

- **Resumen**: contadores de usuarios y contenido, mensajes sin leer y últimos mensajes.
- **Usuarios**: crear, editar, cambiar contraseña, activar/desactivar y eliminar.
- **Estrategias / Pausas / Recursos**: CRUD con visibilidad y orden.
- **Mensajes**: leer, marcar como leído/no leído y eliminar.
- **Mi cuenta**: datos de la sesión y cambio de contraseña.

El panel funciona con sesión y token CSRF. En móvil usa un menú lateral deslizante.

---

## Área personal

La cuenta `/cuenta` se muestra solo después de validar la sesión (`/api/auth/me`). Contiene:

- Saludo personalizado con nombre, correo y rol.
- Las secciones del sitio (ánimo, estrategias, pausas, recursos y contacto).
- Cambio de contraseña y cierre de sesión.

El contenido de estrategias, pausas y recursos se carga desde `/api/public/contenido`, que requiere sesión; el HTML de `/cuenta` no incluye ese contenido estático. El formulario de contacto envía mensajes a `/api/mensajes`, que aparecen en el panel.

---

## Reloj de pausas

Cada pausa de autocuidado tiene un botón **Iniciar** que abre un reloj guiado:

- Cuenta atrás en formato `mm:ss`.
- Anillo de progreso circular.
- Círculo de respiración animado.
- Controles de **Pausar / Reanudar** y **Terminar**.
- Estado **¡Completado!** con animación al terminar.

La duración se deduce del texto de la pausa (`1 minuto`, `2 minutos`, `3 minutos`, `90 segundos`, etc.). Está implementado con `requestAnimationFrame` en `app.js`.

---

## Animaciones y responsive

- **`animaciones.js`**: aparición progresiva de secciones al hacer scroll con `IntersectionObserver`, barra de progreso de lectura y soporte de `prefers-reduced-motion`.
- **`menu.js`**: menú hamburguesa en móvil con apertura animada, cierre con Escape, clic fuera o al pulsar un enlace, y atributos ARIA. Se mejora progresivamente: sin JavaScript el menú normal sigue visible.
- **Panel admin**: transición entre vistas, filas y tarjetas escalonadas, contadores animados, apertura de diálogos y bloqueo del scroll con el menú móvil abierto.
- **CSS responsive**: puntos de corte en 760px, 620px, 480px y 900px para el panel; grillas de una columna, formularios y botones a ancho completo, navegación adaptada y tablas con scroll táctil.

---

## API

La API responde JSON. Los errores tienen la forma:

```json
{ "error": "Mensaje descriptivo" }
```

Las peticiones que modifican datos deben enviar la cabecera **`X-CSRF-Token`** con el token obtenido del login o de `/api/auth/me`.

### Autenticación

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/api/auth/login` | `{ email, password }` → crea sesión |
| `POST` | `/api/auth/registro` | `{ nombre, email, password, password2 }` → crea cuenta `usuario` e inicia sesión |
| `POST` | `/api/auth/logout` | Cierra la sesión |
| `GET` | `/api/auth/me` | Usuario actual y token CSRF |
| `POST` | `/api/auth/cambiar-password` | `{ actual, nueva }` |

### Usuarios (solo admin)

| Método | Ruta |
| --- | --- |
| `GET` | `/api/users` |
| `POST` | `/api/users` |
| `PUT` | `/api/users/:id` |
| `PUT` | `/api/users/:id/password` |
| `DELETE` | `/api/users/:id` |

### Contenido (admin y editor)

| Método | Ruta |
| --- | --- |
| `GET`, `POST` | `/api/estrategias` |
| `PUT`, `DELETE` | `/api/estrategias/:id` |
| `GET`, `POST` | `/api/pausas` |
| `PUT`, `DELETE` | `/api/pausas/:id` |
| `GET`, `POST` | `/api/recursos` |
| `PUT`, `DELETE` | `/api/recursos/:id` |

- **Estrategias**: `categoria` (`autismo`, `intelectual`, `visual`, `auditiva`, `motriz`, `tdah`), `titulo`, `descripcion`, `orden`, `activo`.
- **Pausas**: `titulo`, `descripcion`, `duracion`, `orden`, `activo`.
- **Recursos**: `titulo`, `descripcion`, `url` (http/https o vacío), `orden`, `activo`.

### Contenido del área personal

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/public/contenido` | Estrategias, pausas y recursos activos (requiere sesión) |

### Mensajes

| Método | Ruta | Acceso |
| --- | --- | --- |
| `POST` | `/api/mensajes` | Público, con límite por IP |
| `GET` | `/api/mensajes` | Equipo |
| `PATCH` | `/api/mensajes/:id/leido` | Equipo |
| `DELETE` | `/api/mensajes/:id` | Equipo |

### Estadísticas y salud

| Método | Ruta | Acceso |
| --- | --- | --- |
| `GET` | `/api/stats` | Equipo |
| `GET` | `/api/salud` | Público |

---

## Estructura del proyecto

```
INPSICONNET/
├── server.js                 Arranque del servidor y cierre ordenado
├── package.json
├── Dockerfile                Imagen portable de despliegue
├── render.yaml               Blueprint para Render
├── fly.toml                  Configuración para Fly.io
├── .node-version             Versión de Node para la plataforma
├── .dockerignore
├── .env.example
├── .gitignore
├── README.md
│
├── src/
│   ├── app.js                Configuración de Express, rutas y estáticos
│   ├── config.js             Variables de entorno
│   ├── db.js                 Conexión SQLite, esquema y migraciones
│   ├── password.js           Hash y verificación con scrypt
│   ├── sessions.js           Sesiones, cookies y tokens
│   ├── middleware.js         Seguridad, CSRF, límites y errores
│   ├── validate.js           Validaciones y errores HTTP
│   ├── seed.js               Datos iniciales idempotentes
│   └── routes/
│       ├── auth.js           Login, registro, logout, sesión y contraseña
│       ├── users.js          CRUD de usuarios (admin)
│       ├── content.js        CRUD de contenido + API pública
│       ├── messages.js       Mensajes de contacto
│       └── stats.js          Resumen del panel
│
├── admin/
│   ├── index.html            Panel de administración
│   ├── admin.css
│   └── admin.js
│
├── index.html                Landing pública
├── style.css                 Estilos del sitio y responsive
├── app.js                    Contenido dinámico, contacto y reloj
├── animaciones.js            Animaciones de scroll y progreso
├── menu.js                   Menú hamburguesa móvil
├── login.html
├── registro.html
├── cuenta.html               Área personal
├── acceso.css
├── acceso.js                 Login, registro, cuenta y contraseña
│
└── data/
    └── inpsiconnet.db        Base de datos (se crea sola; ignorada por git)
```

---

## Base de datos

SQLite en un solo archivo. Tablas:

| Tabla | Contenido |
| --- | --- |
| `users` | Usuarios: nombre, correo único, hash de contraseña, rol, estado, último acceso |
| `sessions` | Sesiones: hash del token, token CSRF, expiración |
| `login_attempts` | Intentos de acceso para limitar fuerza bruta |
| `estrategias` | Estrategias por categoría |
| `pausas` | Pausas de autocuidado con duración |
| `recursos` | Recursos y enlaces |
| `mensajes` | Mensajes enviados desde el sitio |

### Datos iniciales

Al arrancar por primera vez se crean:

- El usuario administrador.
- Las estrategias, pausas y recursos que tenía el sitio original.

El proceso es idempotente: no duplica datos si ya existen. También se puede ejecutar a mano con `npm run seed`.

### Migraciones

La base se actualiza sola al arrancar. Por ejemplo, si una base antigua solo permitía los roles `admin`/`editor`, se recrea la tabla de usuarios para admitir `usuario` conservando los datos y las sesiones.

---

## Seguridad

- **Contraseñas**: `scrypt` con sal aleatoria y comparación en tiempo constante.
- **Sesiones**: token aleatorio de 32 bytes; en la base solo se guarda su hash SHA-256.
- **Cookies**: `HttpOnly`, `SameSite=Strict`, `Secure` en producción y caducidad configurable.
- **CSRF**: token por sesión en la cabecera `X-CSRF-Token` + validación de `Origin`.
- **Fuerza bruta**: límite de intentos por IP y bloqueo temporal tras fallos repetidos. Si el sitio está detrás de un proxy, define `TRUST_PROXY=1` para que se use la IP real del cliente.
- **Límites de peticiones**: general de la API, login, registro, cambio de contraseña y mensajes públicos.
- **Sesiones**: al iniciar sesión se cierran las sesiones anteriores del usuario; también se cierran al cambiar la contraseña.
- **Registro**: el error no confirma si el correo existe. Queda como riesgo aceptado que el código de estado aún puede inferirlo; eliminarlo del todo requiere verificación por correo.
- **SQL**: consultas preparadas y parametrizadas.
- **Validación**: todos los datos de entrada (longitudes, correos, contraseñas, roles, URLs, números).
- **Cabeceras**: Content-Security-Policy, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` y HSTS en producción.
- **Roles**: comprobación en cada ruta y protección del último administrador activo.
- **Exposición**: solo se sirven archivos públicos conocidos.

---

## Flujos principales

### Crear cuenta
1. La persona completa nombre, correo y contraseña en `/registro`.
2. `POST /api/auth/registro` valida los datos y crea el usuario con rol `usuario`.
3. Se crea la sesión automáticamente y se redirige a `/cuenta`.

### Iniciar sesión
1. `POST /api/auth/login` verifica correo y contraseña.
2. Se genera una sesión y se guarda el token en una cookie `HttpOnly`.
3. Se redirige a `/cuenta` (el panel se abre directamente en `/admin`).

### Publicar contenido
1. El equipo entra a `/admin` y crea o edita contenido.
2. Se guarda en SQLite con `activo` y `orden`.
3. `/api/public/contenido` entrega los elementos activos y el área personal los muestra.

### Mensajes
1. Cualquier visitante envía el formulario de contacto.
2. El mensaje aparece en el panel.
3. El equipo puede marcarlo como leído o eliminarlo.

---

## Comandos

```bash
npm start     # servidor en producción/desarrollo normal
npm run dev   # servidor con recarga automática (node --watch)
npm run seed  # carga datos iniciales (idempotente)
```

---

## Producción

```bash
NODE_ENV=production ADMIN_PASSWORD="una-clave-larga" npm start
```

Recomendaciones:

- Servir bajo **HTTPS**: en producción la cookie es `Secure` y no viaja por HTTP.
- **GitHub Pages** solo sirve archivos estáticos: las páginas se abren con `login.html`, `registro.html`, etc., pero el inicio de sesión, el registro, el área personal y el panel necesitan el servidor Node desplegado (Render, Fly.io) o `npm start` en local.
- Definir `ADMIN_PASSWORD` con una clave larga y única antes del primer arranque.
- Definir `TRUST_PROXY=1` si hay nginx, Caddy u otro proxy inverso. Sin él, todas las peticiones parecen venir de la misma IP y los límites de intentos afectan a todos los usuarios a la vez.
- Cambiar la contraseña inicial desde el panel.
- Hacer copias de seguridad de `data/inpsiconnet.db` (incluye usuarios y contenido).
- Mantener `data/` y `.env` fuera del control de versiones (ya están en `.gitignore`).

---

## Mantenimiento

- La base se migra automáticamente al arrancar; conviene hacer copia antes de actualizar.
- Las sesiones expiradas se limpian durante los inicios de sesión.
- Los intentos de acceso antiguos se depuran periódicamente.
- Para reiniciar el contenido de ejemplo, vacía las tablas de contenido o el archivo de base de datos (se vuelve a sembrar al arrancar).
