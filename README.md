# SAD-TH v2 — Sistema de Archivo Digital de Talento Humano

**API en producción:** `https://sad-th-api.digitalth.workers.dev`

SAD-TH v2 es una aplicación web para la **gestión del archivo documental de Talento Humano** de un hospital: crea y consulta expedientes de trabajadores, digitaliza y clasifica documentos con inteligencia artificial, audita el estado de cada carpeta física y genera reportes.

Todo funciona **sin servidor propio**: la API corre en Cloudflare Workers, los datos viven en D1 (SQLite) y los archivos escaneados se guardan en Backblaze B2 con URLs firmadas.

---

## Índice

1. [Stack tecnológico](#1-stack-tecnológico)
2. [Arquitectura](#2-arquitectura)
3. [Estructura del repositorio](#3-estructura-del-repositorio)
4. [Módulos del sistema](#4-módulos-del-sistema)
5. [Requisitos previos](#5-requisitos-previos)
6. [Instalación y ejecución en local](#6-instalación-y-ejecución-en-local)
7. [Variables de entorno](#7-variables-de-entorno)
8. [Base de datos](#8-base-de-datos)
9. [Guía de uso](#9-guía-de-uso)
10. [Referencia de la API](#10-referencia-de-la-api)
11. [Roles y permisos](#11-roles-y-permisos)
12. [Despliegue a producción](#12-despliegue-a-producción)
13. [Seguridad](#13-seguridad)
14. [Comandos útiles](#14-comandos-útiles)
15. [Notas conocidas](#15-notas-conocidas)

---

## 1. Stack tecnológico

| Capa | Tecnología |
| --- | --- |
| Frontend | React 19 + Vite 8 (JavaScript, JSX, estilos en línea con estética *glassmorphism*) |
| HTTP client | Axios |
| Iconografía | lucide-react |
| Exportación | jsPDF (ficha individual en PDF) |
| Backend | Cloudflare Workers + Hono 4 (TypeScript) |
| Base de datos | Cloudflare D1 (SQLite serverless) |
| Almacenamiento de archivos | Backblaze B2 (compatible S3, firmado con `aws4fetch`) |
| Inteligencia artificial | OpenRouter — modelo `google/gemini-2.5-flash-lite` (visión y auditoría) |
| Autenticación | JWT HS256 (24 h) + hash de contraseñas PBKDF2-SHA256 (100 000 iteraciones) |
| Despliegue | `wrangler` (API) + Cloudflare Pages o estático (frontend) |

---

## 2. Arquitectura

```mermaid
flowchart LR
    U["Navegador<br/>(React + Vite)"] -->|"HTTPS / JWT"| W["Cloudflare Workers<br/>API Hono"]
    W --> D1[(Cloudflare D1<br/>users / workers /<br/>worker_documents)]
    W -->|"subida y lectura"| B2[("Backblaze B2<br/>sad-th-docs")]
    W -->|"prompt de visión<br/>y auditoría"| AI["OpenRouter<br/>Gemini 2.5 Flash Lite"]
    B2 -->|"URL firmada (24 h)"| U
```

- El frontend nunca habla directamente con B2 ni con OpenRouter: todo pasa por la API.
- Los archivos se sirven mediante **URL firmadas** con caducidad de 24 horas (`X-Amz-Expires=86400`), y el botón **Ver** los abre en un **visor emergente dentro de la misma pestaña** (PDF e imágenes integrados, zoom 50–300 %) en lugar de abrir una ventana nueva.
- En desarrollo, Vite hace *proxy* de `/auth`, `/users`, `/workers` y `/documents` hacia `http://127.0.0.1:8787`.

---

## 3. Estructura del repositorio

```
sad_th_v2/
├── backend/
│   ├── src/
│   │   ├── index.ts              # App Hono: CORS + montaje de routers + health check
│   │   ├── types.ts              # Interfaces (Bindings, WorkerRecord, DocumentRecord...)
│   │   ├── lib/
│   │   │   ├── b2.ts             # Cliente B2: subir, borrar y firmar URL de descarga
│   │   │   ├── crypto.ts         # hashPassword / verifyPassword (PBKDF2-SHA256)
│   │   │   └── groq.ts           # analyzeWithVision() y auditWithAI() vía OpenRouter
│   │   └── routes/
│   │       ├── auth.ts           # Login y bootstrap del administrador
│   │       ├── users.ts          # CRUD de usuarios y permisos
│   │       ├── workers.ts        # Expedientes, documentos y auditoría IA
│   │       └── documents.ts      # Visor global de documentos
│   ├── schema.sql                # Esquema de la base de datos
│   ├── seed.sql                  # Datos de ejemplo (opcional)
│   ├── admin.sql                 # Insert histórico del administrador (obsoleto)
│   ├── wrangler.json             # Configuración del Worker (bindings, vars)
│   ├── .dev.vars                 # Secretos locales (NO se commitea, está en .gitignore)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx               # Toda la UI: login, sidebar, modales y gráficos
│   │   ├── main.jsx
│   │   └── assets/
│   ├── vite.config.js            # Puerto 5173 + proxy hacia la API local
│   ├── .env.development          # VITE_API_URL vacío (usa el proxy)
│   ├── .env.production           # VITE_API_URL = URL del Worker
│   └── package.json
└── README.md
```

---

## 4. Módulos del sistema

### 4.1 Backend (`backend/src`)

| Router | Archivo | Responsabilidad |
| --- | --- | --- |
| `/auth` | `routes/auth.ts` | Inicio de sesión y creación del administrador inicial |
| `/users` | `routes/users.ts` | Consulta de perfil, listado, creación, edición y borrado de usuarios (solo ADMIN) |
| `/workers` | `routes/workers.ts` | Expedientes, subida de documentos (manual e IA), auto-registro, auditoría IA y **validación de campos** (`NAME_PATTERN` `^[\p{L}][\p{L}\s'-]*$`, `CEDULA_PATTERN` `^[VEJ]-\d{5,10}$`, `PHONE_PATTERN` `^\d{7,15}$` aplicadas en alta estricta y en edición solo sobre los campos cambiados) |
| `/documents` | `routes/documents.ts` | Listado global, edición de metadatos, borrado y descarga binaria del archivo |
| `/admin` | `routes/backup.ts` | Respaldos de la BD en `.sql` o `.json` y healthcheck D1/B2 (solo ADMIN) |

Librerías internas:

- **`lib/b2.ts`** — `getB2Client`, `uploadToB2`, `deleteFromB2`, `getSignedDownloadUrl`.
- **`lib/crypto.ts`** — hash y verificación de contraseñas con sal de 16 bytes.
- **`lib/groq.ts`** — dos funciones de IA:
  - `analyzeWithVision(apiKey, base64, mime)` → extrae datos estructurados de una imagen/PDF (nombres, cédula, cargo, categoría, título sugerido, `has_signature`…).
  - `auditWithAI(apiKey, workStatus, documentList)` → devuelve `document_status` (`COMPLETO` / `PENDIENTE` / `CRITICO`) y `remarks`.

### 4.2 Frontend (`frontend/src/App.jsx`)

La interfaz se organiza en un **menú lateral (sidebar)** interactivo con despliegue, visible tras iniciar sesión. La navegación entre secciones se realiza desde ese menú:

| Sección | `id` | Descripción | Visibilidad |
| --- | --- | --- | --- |
| **Digitalización** | `archive` | *Bóveda Digital* a 100 % de ancho: barra unificada (búsqueda, **+ Nuevo Expediente**, **📎 Subir Archivo**), tabla de alta densidad y modal de expediente (nuevo/modificar) | ADMIN y GUEST |
| **Visor de Documentos** | `pdf_scans` | Selector de expedientes con sus documentos, visor con zoom y descarga de carpeta .ZIP | ADMIN y GUEST |
| **Estadísticas** | `stats` | Conteo total de expedientes + 2 tablas de gráficos de barras (demografía laboral con Fallecidos y estado documental) | ADMIN y GUEST |
| **Configuración** | `settings` | Centro de Administración: respaldo SQL/JSON, healthcheck D1/B2 y directorio de usuarios con permisos en línea | Solo ADMIN |
| Asistente IA | `ai` | Chat de consulta normativa (la sección está oculta; su lógica permanece intacta) | Oculta |

**Menú lateral:** el sidebar contiene la marca **Archivo Digital** (presente una sola vez en la aplicación: se eliminó la repetición del header), el listado de secciones (con icono y etiqueta, resaltando la activa con un degradado azul institucional) y, abajo, el **menú de usuario estilo ChatGPT**: toda la tarjeta (avatar inicial, **nombre y rol en la misma fila horizontal** —`[Avatar] [Jose] [ADMIN] […]`—, con el rol como **badge compacto** `10 px` a la derecha del nombre y alineado al centro vertical, más el icono `MoreHorizontal`) es un **único botón interactivo** con hover `rgba(30,41,59,0.6)` y esquinas `rounded-xl` que muestra el icono de menú a la derecha; al hacer clic despliega hacia arriba un **popover flotante compacto** (`position: fixed`, anclado a la tarjeta, ancho `192 px` = `w-48`, fondo `slate-900/95`, borde `slate-700/70`, `rounded-xl`, `shadow-2xl`, `backdrop-blur-md`, `z-index: 9600`, `padding: 6 px` = `p-1.5`, animación de entrada, **sin altura fija**) que **ya no repite el nombre ni el rol** (se eliminó el encabezado *"Jose / Administrador"*, que se ven justo abajo en la tarjeta) y contiene solo dos botones del mismo ancho y estilo: **Notificaciones** (campana `Bell` 16 px en cian `#22d3ee` + texto, con contador rojo de peticiones de restablecimiento cuando hay pendientes, que abre la ventanita anclada sobre la tarjeta) y, tras un **separador fino** (`border-t` `slate-800/80` con `margin: 4px 0`), **Cerrar sesión** (icono `LogOut` 16 px en rojo, con su modal de confirmación); ambos con `padding: 8px 12px`, `gap: 10 px`, radio `8 px` y tipografía de `12 px`. El menú **se cierra solo** al hacer clic fuera, al pulsar **Escape** o al elegir una opción. Debajo va el botón **Contraer/Expandir menú** que alterna entre la vista expandida (250 px, **icono `PanelLeft`** + texto «Contraer menú») y la colapsada (76 px, solo el **icono `PanelLeft`**, sin texto): el chevron `‹` / `›` original se sustituyó por el icono de panel de lucide **en los dos estados**, para que se lea como un botón de *toggle* de la sidebar). **Viene colapsado por defecto** y responde a las **teclas de flecha**: ↑/↓ cambian de sección cíclicamente, ← contrae y → expande el menú (inactivo mientras haya modales, visor abierto, campos de texto en foco o el menú de usuario abierto). En pantallas ≤768 px el sidebar se convierte en un **cajón deslizante** desde la izquierda que se abre con el botón ☰ del header y se cierra tocando el fondo o una sección. El header queda reducido al botón ☰ (visible solo en móvil y oculto en escritorio), ya que el nombre de usuario, las notificaciones y el cierre de sesión viven ahora en el menú desplegable de la tarjeta de usuario del sidebar.

**Animaciones de entrada:** las cuatro pestañas visibles (Digitalización, Visor de Documentos, Estadísticas y Configuración) comparten una animación de *fade* + desplazamiento ascendente de 0,5 s que se repite cada vez que se cambia de pestaña, escalonada por bloques: primero la cabecera, barra de herramientas o panel/lista izquierdo y **90 ms después** la tabla, el panel derecho o la rejilla de tarjetas (en Estadísticas el escalonado propio de tarjeta y tablas está descrito en §9.6).

### 4.3 Inteligencia artificial

| Función | Endpoint | Qué hace |
| --- | --- | --- |
| **Auto-registro de expediente** | `POST /workers/auto-register` | A partir de un PDF/imagen crea el trabajador **y** su primer documento |
| **Subida asistida de escaneos** | `POST /workers/:id/documents/auto?mode=…` | Clasifica el documento (categoría + título) y detecta firmas |
| **Auditoría de expediente** | `POST /workers/:id/audit` | Evalúa los documentos digitalizados contra el estatus laboral |

---

## 5. Requisitos previos

- **Node.js 20 o superior** y `npm`.
- Cuenta de **Cloudflare** con Workers, D1 y acceso a un dominio `*.workers.dev`.
- Bucket de **Backblaze B2** con su *application key id* y *application key*.
- Clave de API de **OpenRouter**.
- (Opcional) `wrangler` instalado globalmente: `npm i -g wrangler`.

---

## 6. Instalación y ejecución en local

### 6.1 Backend

```bash
cd backend
npm install
```

Crea el archivo `backend/.dev.vars` (ya está ignorado por Git):

```env
JWT_SECRET=alguna-clave-larga-y-aleatoria
B2_APPLICATION_KEY_ID=tu_key_id
B2_APPLICATION_KEY=tu_application_key
OPENROUTER_API_KEY=tu_clave_de_openrouter
```

Inicializa la base de datos local y arranca el servidor en el puerto **8787**:

```bash
npx wrangler d1 execute sad_th_db --local --file=./schema.sql
npx wrangler d1 execute sad_th_db --local --file=./seed.sql   # datos de ejemplo (opcional)
npm run dev
```

Verifica que responda:

```bash
curl http://127.0.0.1:8787/
# {"status":"online","system":"SAD-TH v2 API","architecture":"..."}
```

### 6.2 Frontend

```bash
cd frontend
npm install
npm run dev
```

Abre **http://localhost:5173**. Las rutas `/auth`, `/users`, `/workers` y `/documents` se proyectan automáticamente hacia `127.0.0.1:8787` (ver `vite.config.js`).

> Para compilar la versión de producción: `npm run build` (genera `frontend/dist`).

---

## 7. Variables de entorno

### Backend

| Variable | Dónde se define | Descripción |
| --- | --- | --- |
| `JWT_SECRET` | `.dev.vars` / secreto del Worker | Firma HMAC del token JWT (HS256) |
| `B2_APPLICATION_KEY_ID` | `.dev.vars` / secreto del Worker | ID de la llave de Backblaze B2 |
| `B2_APPLICATION_KEY` | `.dev.vars` / secreto del Worker | Llave de aplicación de B2 |
| `OPENROUTER_API_KEY` | `.dev.vars` / secreto del Worker | Clave de OpenRouter para visión y auditoría |
| `B2_BUCKET_NAME` | `wrangler.json` (`vars`) | Nombre del bucket (`sad-th-docs`) |
| `B2_ENDPOINT` | `wrangler.json` (`vars`) | Endpoint regional S3 de B2 |
| `DB` | `wrangler.json` (`d1_databases`) | Binding de la base D1 `sad_th_db` |

### Frontend

| Variable | Descripción |
| --- | --- |
| `VITE_API_URL` | URL base de la API. **Vacía en desarrollo** (usa el proxy de Vite) y apunta al Worker en producción. |

---

## 8. Base de datos

Esquema definido en `backend/schema.sql`:

| Tabla | Campos principales |
| --- | --- |
| `users` | `username`, `hashed_password`, `role` (`ADMIN`/`GUEST`), `permissions` (JSON), `is_active` |
| `workers` | `first_name`, `last_name`, `cedula` (única), `cargo`, `birth_date`, `medical_history`, `updated_at` |
| `worker_documents` | `worker_id` (FK → `workers`, borrado en cascada), `file_name`, `b2_key`, `category`, `folder_number`, `document_status`, `uploaded_by` (FK → `users`) |

Índices: `idx_users_username`, `idx_workers_cedula`, `idx_documents_worker`.

**Formato de `workers.medical_history`:**

```
[ESTADO: ACTIVO] [DOCS: COMPLETO] - Observaciones de la última auditoría
```

El campo `ESTADO` guarda el estatus laboral y `DOCS` el resultado de la auditoría IA. El sistema lee ambos con expresiones regulares, por lo que **conviene conservar ese formato** al editar a mano.

**Categorías documentales disponibles:** `Cédula`, `Contrato`, `Constancia`, `Certificado`, `Título`, `Seguro Social`, `Otros`.

**Estatus laborales:** `ACTIVO`, `EGRESADO`, `SEGURO SOCIAL`, `JUBILADO`, `VACACIONES`, `FALLECIDO`.

---

## 9. Guía de uso

> **Cierre de modales:** todos los modales (nuevo/modificar expediente, diálogo de confirmación, editar documento, visor de archivos y *Expediente Laboral*) usan ahora el mismo botón **X circular de vidrio traslúcido** (fondo `rgba(255, 255, 255, 0.06)`, borde tenue y hover iluminado con halo cian), en lugar del antiguo cuadro rojo.

> **Paleta de color armonizada:** la interfaz se basa en fondos azul marino/pizarra (`#0b1329`, `#0f172a`, `rgba(15, 23, 42, 0.75)`), acentos **azul institucional `#0052cc`** y **teal `#0d9488`** (hover `#14b8a6`), textos y enlaces en **blanco `#ffffff`**, **cian `#38bdf8`** y **pizarra `#94a3b8` / `#cbd5e1`**, y badges de estado en **esmeralda `#34d399`** (COMPLETO), **ámbar `#fbbf24`** (PENDIENTE/JUBILADO) y **rojo claro `#f87171`** (CRÍTICO). El **morado fue eliminado** de la interfaz: el botón de auto-registro es ahora **solo un icono 📎 de adjuntar, sin texto, con fondo translúcido `rgba(0, 61, 153, 0.35)`** (hover `0.6`), la píldora *Analizando...* usa teal/cian y los avisos GUEST fueron a pizarra. Las **acciones primarias de Digitalización** (**+ Nuevo Expediente**, **Guardar Expediente / Guardar Cambios** del modal y del editor de documentos) usan un **azul sereno `#003d99`** con hover institucional `#0052cc` y brillo sutil, **sin el resplandor eléctrico** anterior, para que no desentonen con la interfaz; en **Configuración**, **Guardar Cambios** y **Crear Usuario** mantienen el **verde teal `#0d9488`**. El **rojo fuerte `#ef4444` queda reservado** para acciones y errores — **Confirmar**, **Eliminar**, los **iconos y textos PDF**, el **toast de error**, *Sin conexión* e *Inactivo*—, mientras que la ficha **! CRÍTICO de la tabla de la Bóveda** usa un **rojo claro `#f87171`** (`rgba(248, 113, 113, 0.12)` con borde `0.4`, conservando el `! CRÍTICO`), menos chillón, que cierra la escalada verde → ámbar → rojo suave.

### 9.1 Iniciar sesión

La pantalla de acceso usa un **layout split screen** (al estilo de ZeroTier):

- **Lado izquierdo (50 % del ancho):** el formulario de acceso **plano y sin caja** —sin tarjeta, bordes, fondo ni sombra— integrado directamente sobre el degradado oscuro de la columna, con toda su funcionalidad intacta (usuario, clave con visor, "¿Olvido su contraseña?", "Solicitar acceso" y modal de restablecimiento). Los campos se mantienen en un contenedor cómodo de ancho máximo centrado (`width: 100%; max-width: 28rem; margin: 0 auto`, equivalente a `max-w-md mx-auto`), los enlaces inferiores **"¿Olvido su contraseña?" y "Solicitar acceso" están centrados** bajo el botón INGRESAR (`text-center` / `items-center`, con `margin-top: 16px`), y el **pie de página** `@ 2026 Desarrollado por José Ochoa | All Rights Reserved` vive **dentro del mismo contenedor del formulario** (ancho `100%` del bloque `max-w-md`, `text-center`, `margin-top: auto` + `padding-top: 24px`), de modo que queda **centrado simétricamente justo debajo de los campos de acceso** en lugar de pegado al borde de la pantalla.
- **Lado derecho (50 % del ancho):** panel visual con la imagen `bg-medical.jpg` (capa de oscurecimiento para legibilidad), el **logo oficial** del *Hospital General del Sur* (`/Logo.png`) renderizado como una **`<img>` simple y directa** con la clase **`.login-hero-logo`** —`width/height: 166 px` (+30 % sobre los 128 px anteriores), `object-fit: contain` (sin recorte circular ni deformación), `margin-bottom: 1.5rem` (`mb-6`), `display: block` (`block`) y `cursor: pointer` (`cursor-pointer`)—; el **halo cian interactivo** se maneja por CSS: en reposo **`filter: drop-shadow(0 0 25px rgba(56, 189, 248, 0.4))`** con **`transition: all 0.3s ease-out`** (`transition-all duration-300 ease-out`) y en **`:hover`** el resplandor crece a **`drop-shadow(0 0 55px rgba(56, 189, 248, 0.9))`** + **`transform: scale(1.05)`** (`hover:drop-shadow-[0_0_55px_…]` + `hover:scale-105`), y el bloque de texto del proyecto con tipografía moderna y *glow* suave:
  - **Título:** `SAD-TH` (blanco, grande y en negrita),
  - **Subtítulo:** `Sistema de Gestión Documental` (celeste `#67e8f9`),
  - **Descripción:** *"Sistema centralizado de expedientes laborales con auditoría automatizada y preservación de archivos fisicos."*
- **Logo:** tamaño de `166×166 px` (un **+30 %** sobre el anterior `128×128 px`) en **`object-fit: contain`** gestionado por la clase **`.login-hero-logo`** (estilos movidos de atributos *inline* a CSS para poder animarlos); en reposo halo cian suave (`drop-shadow 25 px @ 40 %`) y **en *hover* el resplandor se reactiva**: sube a `drop-shadow 55 px @ 90 %` y escala a `1.05×` con transición de `300 ms ease-out` —se mantienen eliminados el contenedor circular y el `scale(1.12)` que había distorsionado la vista de escritorio—. En móvil (≤768 px) este panel está **oculto por completo**, por lo que no requiere ajustes.
- En pantallas **≤768 px** el panel visual derecho (`.login-split-right`) se **oculta por completo** (`display: none !important`) y el panel de formulario (`.login-split-left`) ocupa **toda la pantalla del teléfono** (`width: 100%`, `min-height: 100vh`, centrado con flex y `padding: 1.5rem`), de modo que el acceso se ve directamente centrado sin scroll ni paneles apilados.

Pasos de autenticación:

1. Abre la aplicación y introduce usuario y contraseña.
2. El backend devuelve un token **JWT de 24 horas** que se guarda en `localStorage` y se envía en la cabecera `Authorization: Bearer …` de cada petición.
3. Si es la primera vez que se instala el sistema, inicializa la cuenta administradora:

   ```http
   POST /auth/setup-admin
   ```

   La respuesta indica la clave inicial con la que queda creada. **Cámbiala de inmediato** desde *Configuración → Administrar Usuarios*.

**Recuperación de contraseña y notificaciones:**

- **"¿Olvido su contraseña?"**: es un enlace de texto que abre el modal de *Restablecer Contraseña* para solicitar el cambio.
- **"Solicitar acceso"**: es un botón interactivo con animación hover que abre el mismo modal. Solo este botón tiene interacción con el modal; el enlace "¿Olvido su contraseña?" es texto plano.
- **Modal de restablecimiento**: al escribir el nombre de usuario y pulsar **Enviar Petición** (o presionar **Enter**), se envía una notificación al administrador. El modal se cierra automáticamente y muestra un toast de confirmación.
- **Notificación para el ADMIN**: dentro del **menú desplegable de la tarjeta de usuario** del sidebar (estilo ChatGPT), la opción **Notificaciones** —siempre presente en el menú— muestra un **icono de campana Bell** en cian y, para los ADMIN con solicitudes pendientes, un **numerito rojo** (`#ef4444`) que indica el número de solicitudes pendientes. Al hacer clic **siempre se abre la ventanita** anclada sobre la tarjeta (antes se cerraba el menú sin mostrar nada cuando no había pendientes), con:
  - Título **"Notificación"**
  - **Estado vacío**: si no hay peticiones, un icono `Bell` cian centrado con el texto **"No hay notificaciones pendientes."** en lugar de la lista
  - Lista de peticiones (solo si las hay): *"El usuario [nombre] solicitó restablecer su contraseña."*
  - Botón **"Marcar como leído"** (verde) que borra el contador y cierra el popup —**solo se muestra cuando hay peticiones**—
  - Botón **"Cerrar"** que solo cierra el popup (siempre visible, junto con el clic fuera y `Escape`)
- **Privacidad**: el botón **Notificaciones** es **siempre visible** en el menú de usuario (reemplazó al antiguo encabezado nombre/rol) y **la ventanita se abre para cualquier rol** aunque no haya nada pendiente (muestra el estado vacío); el **contador rojo** solo aparece para usuarios **ADMIN con solicitudes pendientes** y el botón **"Marcar como leído"** solo se pinta cuando la lista no está vacía (los GUEST ven la caja vacía, sin datos de otros usuarios); el encabezado con el nombre y el rol se quitó del interior del menú porque ya se muestran en la tarjeta de usuario justo debajo.
- **Click fuera cierra**: al hacer clic en cualquier parte de la pantalla (fuera de la ventanita de notificación), esta se cierra automáticamente.

**Toasts de sesión:**

- **Al iniciar sesión** aparece un toast verde de éxito con el texto **"Sesión iniciada como Administrador"** o **"Sesión iniciada como Guest"**, según el rol devuelto por `/users/me`.
- **Al cerrar sesión** la opción **"Cerrar sesión"** del menú desplegable de la tarjeta de usuario del sidebar (icono `LogOut` en rojo) ya no cierra directamente: abre un **modal de confirmación** con el título **"Cerrar Sesión"** y el mensaje **"¿Está seguro de cerrar sesión?"**, con los botones **Cancelar** y **Confirmar**. Solo al confirmar se borra el token y se vuelve a la pantalla de inicio, mostrando entonces un toast informativo con el texto **"Sesión cerrada"**. **En móvil (≤768 px) este diálogo ya no ocupa toda la pantalla**: queda **centrado en el medio del viewport** con ancho máximo de 420 px, altura automática (`max-height: 88vh` con scroll interno) y `padding` de 12 px en el fondo, gracias a las clases `.modal-overlay-center` + `.modal-sm` (mismo tratamiento recibe el modal **Modificar Documento**, el otro modal pequeño de 420 px).
- Ambos toasts se apagan automáticamente a los 4 segundos y pueden cerrarse manualmente con la ✕.

### 9.2 Pestaña *Digitalización*

La pestaña ocupa ahora el **100 % del ancho**: una única barra de acción superior y, debajo, la tabla institucional de alta densidad. El formulario de ingreso pasó a ser un modal bajo demanda.

**Paginación de la bóveda:** para soportar bases de datos con muchos registros, la tabla muestra **10 expedientes por página**. Al pie de la tarjeta aparece una barra con el rango visible (*"Mostrando 1–10 de 152 expedientes"*), el indicador **"Página X de Y"** y los botones **‹ Anterior** / **Siguiente ›** (estilo *glass*, deshabilitados en los extremos). La página se recalcula automáticamente si la búsqueda filtra menos páginas y vuelve a la 1 al escribir en el buscador; la barra solo se renderiza cuando hay más de una página.

**Vista de tarjetas en móvil (≤480 px):** como en pantallas pequeñas la tabla se oculta, la bóveda renderiza además un contenedor `.vault-cards` —oculto en escritorio (`display: none`), activado por `mobile.css`— con **tarjetas simples adaptadas al móvil** por cada registro de la página actual: avatar circular con las iniciales, nombre completo y **C.I.** (con elipsis y tooltip si son largos), y fila inferior con el cargo y la píldora de estatus laboral. Las acciones se resuelven con **un único botón ⋮ (`MoreVertical`) idéntico al de escritorio** (mismo `toggleDownloadMenu`, mismo `data-download-menu`): al pulsarlo abre el **menú completo de acciones** (Archivos, Análisis, Imprimir Ficha, Ficha en PDF, Carpeta Completa .ZIP y, para ADMIN, Editar/Eliminar) anclado a la tarjeta, con la misma lógica de apertura hacia arriba cuando no hay espacio abajo, cierre con `Esc`/clic fuera y reapertura al hacer scroll; el menú lleva `max-height: 60vh` con scroll interno para **no desbordarse en pantallas pequeñas** (en ≤480 px además se limita a `max-width: 250px`). Mientras se empaqueta un .ZIP, el botón ⋮ se sustituye por el spinner de carga (igual que en la tabla). Las tarjetas comparten la paginación de 10 en 10 y el estado vacío (*"Sin expedientes en la bóveda"*).

**Scroll horizontal de la tabla (481–768 px):** entre ambos breakpoints la tabla **se mantiene visible** dentro de su contenedor `.vault-scroll` con **scroll horizontal suave** (`overflow-x: auto` + `-webkit-overflow-scrolling: touch` y `overscroll-behavior-x: contain` para que el arrastre no mueva la página), y la tabla tiene **`min-width: 930px`** para que las columnas *Estatus Laboral* (píldora de 130 px), *Auditoría* (174 px con el chip **Nota**) y *Acciones* (menú ⋮) **nunca se corten ni se oculten**: se desplaza la tabla con el dedo hasta verlas. La columna de acciones ya no necesita `whitespace-nowrap` adicional porque el menú **⋮** es un único botón accesible (también agrupado en las tarjetas ≤480 px).

**Inputs con icono izquierdo (modal Nuevo/Modificar Expediente):** cada campo envuelto en `.input-with-icon` (Correo, Fecha, Teléfono, Dirección…) recibe en móvil **`padding-left: 40px !important`** —regla específica que vence al `padding: 10px !important` genérico del breakpoint— de modo que **ningún texto ni placeholder se solapa con el icono**; el icono queda centrado verticalmente (`top: 50%`, `translateY(-50%)`), anclado a `left: 14px`, con **`pointer-events: none`** (no intercepta el toque) y color `#94a3b8`. El campo de contraseña añade `padding-right: 40px !important` (clase `.login-pass`) para no chocar con el ojo de visor.

**Barra de acción unificada.**

| Posición | Contenido |
| --- | --- |
| **Izquierda** | Título **Bóveda Digital** en una sola línea tipográfica sobria: blanco `#ffffff`, 18 px, bold (sin contador en vivo: el total de registros se consulta en la pestaña *Estadísticas*) |
| **Centro** | Búsqueda en tiempo real **Buscar por Cédula o Nombre...** (ancho máximo 440 px) |
| **Derecha (solo ADMIN)** | **+ Nuevo Expediente** en azul sereno `#003d99` con hover institucional `#0052cc` (abre el modal de ingreso con los campos en blanco) y **📎 Subir Archivo** —solo icono de adjuntar, sin texto, **fondo translúcido** `rgba(0, 61, 153, 0.35)` con hover `0.6`— (auto-registro con IA; muestra un spinner mientras analiza) |

**Modal de expediente (nuevo / modificar).** El formulario vive en un modal Glassmorphism institucional (`rgba(15, 23, 42, 0.9)`, `backdrop-filter: blur(20px)`, borde sutil, **X** en la esquina superior derecha):

1. Rellena nombres, apellidos, cédula, correo, fecha, teléfono, dirección y cargo.
2. Selecciona el **Estatus Laboral** y el **Estado Documental** (`COMPLETO`, `PENDIENTE`, `CRITICO`).
3. Escribe las observaciones de archivo.
4. Pulsa **Guardar Expediente** para crear el registro: al guardarse, el modal se cierra y la lista se refresca.
5. Para editar, pulsa el **✎ lápiz** de cualquier fila: el modal se abre con el título **Modificar Expediente: [Nombre]**, los campos precargados y el botón **Guardar Cambios**. La **X**, **Cancelar** o el clic fuera de la tarjeta cierran sin guardar.
6. **Menús desplegables sin cierre por scroll:** los campos **Estatus Laboral** y **Estado Documental** (y los demás desplegables del sistema: *Categoría* y *Estado Documental* del editor de metadatos, y *Rol* en Usuarios) usan un desplegable propio estilo vidrio que **no se cierra al hacer scroll con la rueda del ratón**: la rueda desplaza la lista por dentro mientras el fondo permanece fijo. Se cierra con un clic fuera, con `Esc` o eligiendo una opción; se navega con las flechas `↑` `↓` y se confirma con `Enter`.

**Navegación con el teclado:** dentro del modal las flechas **↓** y **↑** mueven el foco de un campo al siguiente o al anterior (Nombres → Apellidos → Cédula → Correo → Fecha → Teléfono → Dirección → Cargo → Estatus Laboral → Estado Documental → Observaciones → botones), y el contenido del campo queda seleccionado para sobrescribirlo. En **Observaciones** las flechas mueven el cursor dentro del texto; en la primera o última línea pasan al campo contiguo. Sobre un **desplegable**, las flechas abren y navegan su lista en lugar de moverse entre campos.

**Validaciones de campo (frontend + backend):**

- **Nombres y Apellidos**: aceptan **solo letras** (con espacios, apóstrofes y guiones), máximo 80 caracteres. El valor se sanea en tiempo real mientras se escribe —cualquier número o símbolo se descarta al instante— y se revalida antes de enviar con el patrón `^[\p{L}][\p{L}\s'-]*$` (Unicode, `/u`), devolviendo el toast *"Los Nombres y Apellidos solo pueden contener letras, espacios, apóstrofes o guiones."* si no cumple.
- **Cédula con prefijo desplegable**: el campo se compone de un **`<select>` nativo** con las opciones **`V-` / `E-` / `J-`** (74 px, popup oscuro del sistema vía `colorScheme: "dark"`) y un input **solo numérico** (`inputMode="numeric"`, máximo 10 dígitos, placeholder *"Cédula (solo números)"*): el usuario solo teclea los números. Al guardar se envía la forma combinada `V-12345678` y se valida con `^(V|E|J)-\d{5,10}$`; al editar un registro existente el valor almacenado se parsea para separar prefijo y dígitos (formatos legados sin guion se normalizan al guardarse).
- **Teléfono**: **solo números** (`inputMode="numeric"`, máximo 15 dígitos, se limpia en tiempo real) y vacío permitido; si se envía debe cumplir `^\d{7,15}$` — *"El Teléfono solo puede contener entre 7 y 15 números (sin letras)."*.
- **Fecha de Ingreso**: obligatoria (ya marcada con `required` en el formulario).
- El backend vuelve a validar todo en `POST /workers` y, en `PUT /workers/:id`, **solo los campos modificados** respecto de los valores almacenados —para no bloquear datos legados que no cumplan el patrón actual—, normalizando mayúsculas del prefijo y `trim()`, con mensajes de error específicos en `detail`.

**Subida automática con IA:** el botón **📎 Subir Archivo** de la barra —solo icono de adjuntar, sin texto, con fondo translúcido `rgba(0, 61, 153, 0.35)`; mientras analiza muestra un spinner en lugar del icono— abre el selector de archivos (PDF o imagen). La API extrae los datos con visión artificial, crea el expediente **y** su primer documento —los nombres se sanean eliminando números y símbolos, y la cédula extraída se normaliza a la forma `V-/E-/J-` + dígitos (o se genera un `V-########` aleatorio si la IA no la devuelve)—. Durante el proceso, la barra muestra un aviso inline **Analizando...** en cian junto al botón —sin bloquear la pantalla ni cubrirla con un velo oscuro, que era innecesario— y al terminar aparece un toast de confirmación.

> Los usuarios **GUEST** ven solo la barra (sin los botones de creación) y la tabla: modo consulta, sin modificar registros.

**Tabla institucional de alta densidad (100 % de ancho).** La tabla vive en un contenedor Glassmorphism (`rgba(15, 23, 42, 0.75)`, `backdrop-filter: blur(12px)`, radio 12 px, borde `rgba(255, 255, 255, 0.1)`) con altura máxima de **560 px**, scroll vertical suave y **cabecera pegajosa** (`position: sticky`, `top: 0`). El encabezado de columnas (Trabajador, Cargo & Contacto, Estatus Laboral, Auditoría, Acciones) usa un **fondo más oscuro** `rgba(2, 6, 23, 0.98)` que lo separa claramente de las filas, con filete `rgba(255, 255, 255, 0.12)` debajo; cada fila de datos lleva a su vez su **línea divisoria leve** `borderBottom: 1px solid rgba(255, 255, 255, 0.1)` para diferenciar una tarjeta de la siguiente (sin bandas alternas: fondo uniforme y traslúcido, y realce suave al pasar el cursor). Al ocupar todo el ancho, **ningún texto se trunca con puntos suspensivos**: nombre, cargo y correo se muestran completos (solo envuelven si la ventana es muy estrecha).

| Columna | Contenido |
| --- | --- |
| **Trabajador** | Nombre completo en blanco `#ffffff` (14 px, bold) y, debajo, la cédula en cian institucional `#38bdf8` (12 px) |
| **Cargo & Contacto** | Cargo en `#cbd5e1` (13 px) y correo en `#94a3b8` (12 px) |
| **Estatus Laboral** | Píldora con punto indicador `• ESTADO` y tono por estatus: `ACTIVO`, `VACACIONES` y `EGRESADO` en cian (fondo `rgba(14, 165, 233, 0.12)`, borde `rgba(14, 165, 233, 0.3)`, texto `#38bdf8`); `JUBILADO` en ámbar (fondo `rgba(245, 158, 11, 0.12)`, borde `rgba(245, 158, 11, 0.3)`, texto `#fbbf24`); el resto de estatus hereda el tono cian. **Métricas uniformes** (igual que la columna *Auditoría*): altura fija 22 px, radio 999 px y **ancho uniforme de 130 px** (`min-width` + centrado) para que todos los sellos queden alineados y del mismo tamaño |
| **Auditoría** | Píldora de contorno 1 px estandarizado: **✓ COMPLETO** verde (borde `rgba(16, 185, 129, 0.4)`, fondo `rgba(16, 185, 129, 0.1)`, texto `#34d399`), **◷ PENDIENTE** ámbar (`rgba(245, 158, 11, 0.4)` / `0.1`, `#fbbf24`) y **! CRÍTICO** rojo claro (`rgba(248, 113, 113, 0.4)` / `0.12`, `#f87171`). Junto a ella, el chip **Nota** abre al pasar el cursor un recuadro flotante con el texto completo de la observación del expediente (se cierra al salir, con `Esc` o al desplazar la tabla); el recuadro se ancla **debajo del chip** o se despliega **hacia arriba** cuando la fila está cerca del borde inferior de la pantalla (se mide la altura real del texto y el espacio disponible), de modo que **nunca se corta** ni en las últimas filas. Tanto los badges como el chip **Nota** —y la píldora de estatus de la fila— comparten métricas idénticas: altura fija 22 px con `box-sizing: border-box`, radio 999 px, fuente 11 px, `line-height: 1` y centrado vertical, con el badge de auditoría en **ancho uniforme de 104 px** (`min-width` + centrado) de modo que el chip **Nota** queda perfectamente alineado en todas las filas; además, el **contenido de la celda Auditoría está centrado** en la columna (`justify-content: center`) en lugar de pegado a la izquierda |
| **Acciones** | Columna estrecha (80 px) con **un único botón desplegable ⋮** que agrupa todas las acciones (ver tabla siguiente) |

**Acciones de cada fila.** Todas las acciones se agrupan en **un único botón desplegable** ⋮ (icono `MoreVertical`, patrón Glassmorphism `btn-glass-icon`: fondo blanco al 5 %, borde al 10 %, texto `#cbd5e1`, hover teal) alineado **centrado** en su columna de 80 px fijos (antes a la derecha), de modo que el resto de columnas ganan espacio horizontal. El menú se ancla al botón **hacia abajo** o **hacia arriba** cuando la fila está cerca del borde inferior de la pantalla (se mide el espacio disponible y se despliega hacia arriba para que ningún ítem se corte), **sigue a su fila al desplazar** con la rueda del ratón o el scroll de la página en lugar de cerrarse (si la fila sale de la tabla, el menú se cierra), y se cierra con `Esc` o al pulsar fuera; agrupa tres bloques separados por filetes: consulta/análisis, descargas y edición/eliminación.

| Menú **Acciones** | Función |
| --- | --- |
| **📎 Archivos** | Abre el modal de documentos escaneados (ver 9.3) |
| **🧠 Análisis** | Ejecuta la auditoría documental con IA (ver 9.4); al pulsarlo, la columna **Auditoría** de esa fila muestra una píldora *Analizando…* con icono de carga girando hasta que termina (solo ADMIN) |
| **🖨 Imprimir Ficha** | **Restaurado:** abre la ficha de personal en una ventana lista para imprimir |
| **⬇ Ficha en PDF** | **Restaurado:** exporta la ficha del expediente en PDF con jsPDF |
| **📦 Carpeta Completa (.ZIP)** | Empaqueta el dossier completo descrito más abajo; mientras se genera, el botón **⋮ de esa fila se sustituye por un icono de carga girando** (mismo tamaño, sin desplazar la columna) y el botón del Visor muestra *Empaquetando…* |
| **✎ Editar** | Abre el modal **Modificar Expediente: [Nombre]** con los datos del trabajador precargados (solo ADMIN) |
| **🗑 Eliminar** | Elimina el expediente tras el diálogo de confirmación (hover rojo; solo ADMIN) |

Usa el campo de búsqueda central para filtrar por nombre o cédula en tiempo real; el estado vacío (*Sin expedientes en la bóveda*) sigue al resultado. En **ambos buscadores** (Bóveda Digital y Visor de Documentos), al enfocar el campo el icono lupa **se atenúa al 40 %** con una transición de 0,2 s en lugar de desaparecer (queda siempre visible por encima del fondo del input).

**Carpeta Completa (.ZIP) — Dossier Digital.** La opción **Carpeta Completa (.ZIP)** del menú **Acciones** (y el botón **Descargar Carpeta Completa (.ZIP)** del Visor, ver 9.5) empaqueta en un solo archivo comprimido:

```
Expediente_V-12456789.zip
└── Expediente_V-12456789/
    ├── Ficha_SAD-TH_V-12456789.pdf      ← ficha generada al vuelo con jsPDF
    ├── Cedula/…
    ├── Contrato/…
    └── Seguro Social/…
```

- Los escaneos se agrupan por **categoría** y conservan su nombre original (si se repite se numeran ` (2)`, ` (3)`…).
- El paquete se arma **en el navegador** con `fflate` (almacenado, sin recomprimir) y los bytes viajan por el nuevo endpoint autenticado `GET /documents/:id/file`, de modo que no depende de la configuración CORS de B2.
- Mientras dura el empaquetado el botón muestra un icono de carga girando junto al texto *Empaquetando…* y queda bloqueado para evitar dobles descargas.

### 9.3 Modal *Expediente Laboral* (archivos del trabajador)

1. Se abre desde **Acciones (⋮) → Archivos** de un trabajador. La cabecera muestra, a la izquierda, un **icono de carpeta cian** (26 px) centrado verticalmente con los dos textos: el título **Expediente Laboral** en blanco y, debajo, el nombre completo y la cédula también en cian (`#38bdf8`, 13 px); a la derecha, un botón **X circular de vidrio traslúcido** con hover iluminado (sustituye al antiguo cuadro rojo).
2. El cuerpo del modal se organiza en **dos columnas separadas por una leve línea divisoria vertical** (`rgba(255, 255, 255, 0.08)`): a la **izquierda** la zona de carga (los usuarios no administradores ven en su lugar una tarjeta de permisos con icono de escudo) y a la **derecha** el listado de documentos. **En móvil (≤768 px)** el modal pasa a **una sola columna vertical** —clase `.docs-modal`: `flex-direction: column`, ancho al 100 %, `max-height: 90vh` con scroll vertical propio y `padding: 1rem`—, con el área de subida **Sección de carga** a ancho completo (botón *Seleccionar Archivo* a `width: 100%` centrado) y **Documentos en Bóveda** debajo también al 100 %; el scroll interno de 240 px se desactiva para que todo lo maneje el modal, las filas pasan a `flex-wrap` (nombre en varias líneas sin elipsis y botones **Ver**/papelera en su propia línea alineada a la derecha), de modo que **ninguna carpeta ni transcriptor se trunca** ("Co…", "Tran…"). La zona de carga es un **panel limpio** con fondo `rgba(15, 23, 42, 0.6)`, `backdrop-filter: blur(8px)` y borde fino `rgba(255, 255, 255, 0.08)` (reemplaza al antiguo recuadro punteado y al input nativo sin estilizar):
   - Botón **📎 Seleccionar Archivo (PDF, JPG, PNG)** con el `<input type="file">` oculto; al elegir un archivo aparece a su derecha una **píldora cian** con el nombre del archivo y un **✕ pequeño** para deseleccionarlo si te equivocaste.
   - Campo **Descripción o título del documento (Opcional)** a ancho completo.
   - **Modo de Análisis** con botones-píldora **Rápido** / **Completo** (borde sutil, activo resaltado en azul institucional `#0052cc`):
     - **Rápido** — analiza con IA y, si el servicio falla, registra el documento con metadatos de respaldo.
     - **Completo** — exige el análisis de IA; si falla, devuelve un error explicativo.
   - Botón **Subir** a ancho completo (`#0052cc`, texto blanco en negrita, padding 11 px, radio 8 px) que cambia a **Analizando...** mientras `isUploading`.
3. Pulsa **Subir**. La IA decide la **categoría** y un **título sugerido**, y si detecta firmas o sellos el documento queda como `validado`, si no como `digitalizado`.
4. La **columna derecha** contiene el listado **Documentos en Bóveda**: su cabecera lleva el contador en una **píldora** con un **subrayado blanco leve** como en la Bóveda Digital, y el scroll vertical interno suave (`max-height: 240px`); cada documento es una **fila compacta** con separador inferior blanco leve `rgba(255, 255, 255, 0.1)` (el mismo de las filas de la Bóveda Digital) e hover azul: icono de documento **rojo sutil si es PDF y cian si es imagen**, título en blanco (13 px, negrita) y, en una sola línea sutil, el badge de **Categoría**, el badge de **Estado Documental** (`• validado` en verde o `• digitalizado` en cian, con el estado real en el tooltip), la **carpeta física** y el **transcriptor**; a la derecha, el botón **Ver** en vidrio oscuro con icono `ExternalLink` y la **papelera** con hover rojo sutil (solo ADMIN). El documento aparece **inmediatamente** en la lista con su botón **Ver** (URL firmada), sin recargar la ventana.
5. **Ver** abre el documento en un **visor emergente en la misma pestaña** (sin ventanas nuevas del navegador), con animación de entrada y estas herramientas internas:

| Herramienta | Cómo |
| --- | --- |
| Acercar / Alejar | Botones `+` / `−` del encabezado, teclas `+` `−`, o **Ctrl + rueda** del ratón |
| Zoom continuo | **Ctrl + rueda** sobre el documento (paso del 15 %) |
| Restablecer al 100 % | Botón de encuadre o tecla `0` |
| Pantalla completa | Botón del encabezado o tecla `F`; **Esc** sale de pantalla completa (un segundo **Esc** cierra el visor) |
| Rango | 50 % a 300 %, con desplazamiento por barras de scroll cuando se amplía |
| Desplazar con el ratón (imágenes) | Mantén pulsado el botón izquierdo sobre el documento y arrástralo; el cursor cambia a ✋ y el arrastre sigue aunque salgas del visor |
| Desplazar con el teclado | Flechas **↑ ↓ ← →** dentro del visor (≈ 30 % de la vista por pulsación) |
| Cerrar | Botón `X`, **Esc**, o pulsando fuera del visor |
| Tipos admitidos | PDF (lector integrado) e imágenes `jpg/png/webp/gif/bmp/avif/svg`; el resto muestra un aviso con enlace para abrir el archivo |

- El visor se superpone al modal de *Expediente Laboral*: al cerrarlo sigues en la lista del trabajador.
- Un enlace secundario **Pestaña nueva** queda disponible en el pie por si prefieres la vista nativa del navegador.
- **Visor en móvil (≤768 px):** se **ocultan las instrucciones de ratón y teclado** del pie (clase `.preview-hints`, `display: none`) para liberar pantalla —el enlace **Pestaña nueva** sigue visible, centrado en el pie—; la imagen/documento se limita a **`max-height: 65vh`, `width: 100%` y `object-fit: contain`** (sin deformarse ni empujar los controles); la barra superior (Zoom, pantalla completa, **X**) se compacta con `gap: 6px` (`gap-1.5`) y puede envolver la fila para **no solaparse con el título del documento**.

### 9.4 Auditoría IA

Desde **Acciones (⋮) → Análisis** (🧠) de cada fila de la Bóveda Digital (solo visible para **ADMIN**):

1. La API lee los documentos del trabajador (`category` + `file_name`) y su estatus laboral.
2. La IA reconoce los documentos de forma **semántica**, evaluando la categoría *o* el nombre del archivo (p. ej. `Otros` + *"Cedula de identidad…"* cuenta como Cédula).
3. Reglas de calificación:
   - **ACTIVO / VACACIONES** → Cédula + Contrato + Seguro Social.
   - **EGRESADO** → Cédula + Contrato + Constancia.
   - **JUBILADO** → Cédula + Contrato + Certificado.
   - **CRITICO** si falta Cédula o Contrato; **PENDIENTE** si falta el tercer documento.
4. El resultado (`[DOCS: …]` y observaciones detalladas) se guarda en `medical_history` y el expediente se refresca en pantalla.

### 9.5 Pestaña *Visor de Documentos*

- Lista **maestro–detallada** de todos los documentos del sistema, con buscador global.
- Al seleccionar un documento se muestran sus metadatos y la vista previa del archivo (URL firmada); el botón **Ver** abre el mismo **visor emergente con zoom** descrito en §9.3, sin salir de la pestaña.
- **Ficha del expediente (Data Grid compacto):** cabecera con degradado azul institucional `rgba(0, 82, 204, 0.32)` → translúcido, **avatar circular de 40 px** con las iniciales, nombre en blanco a 15 px con la **C.I.** en cian `#38bdf8` debajo, píldora de estatus con punto (`• ACTIVO`, tono cian/ámbar) y padding de cabecera reducido a `10px 14px`. Los seis datos (Nombres, Apellidos, Cédula, Cargo, **Teléfono**, Correo Electrónico) se presentan como una **cuadrícula de 3 columnas × 2 filas** —`repeat(3, minmax(0, 1fr))`, gap de 10 px (`gap-2.5`), filas [Nombres, Apellidos, Cédula] y [Cargo, Teléfono, Correo Electrónico]— al estilo *data grid* SaaS: fondo sutil `rgba(15, 23, 42, 0.4)`, borde `rgba(30, 41, 59, 0.7)` (hover `slate-700/80`), radio 8 px (`rounded-lg`), **padding `8px 14px`** (`px-3.5 py-2`) y **altura automática** (sin alturas mínimas fijas). Cada celda lleva **etiqueta superior** de 10 px en mayúsculas, *medium*, `tracking-wider`, gris `#94a3b8` con icono de 12 px —con el ancho de 3 columnas la etiqueta completa **Correo Electrónico** ya no se corta— y **valor** de 12 px en móvil / 14 px en escritorio, *medium* `#f1f5f9`, con **`truncate` + `title`** de seguridad (con el doble de ancho por celda los nombres, la cédula y el correo se muestran completos en lugar de partirse en dos renglones). El conjunto mantiene el aspecto de ficha técnica profesional y **reduce la altura de la sección ≈25 %** frente al diseño original de fichas grandes, dejando más espacio para el visor de documentos inferior. Responsive: **3 columnas** en escritorio, y **2 columnas** en ≤768 px **y también en ≤480 px** (gap de 10 px a 8 px y valor a 12 px para que las dos columnas quepan sin cortes en un teléfono). Teléfono y correo siguen siendo enlaces `tel:` / `mailto:` en cian (o *No registrado* en gris itálica); el estatus laboral sigue visible en la píldora de la cabecera.
- **Vista maestro–detalle en móvil (≤768 px):** en pantallas pequeñas el split deja de apilar lista + detalle (que obligaba a mucho scroll vertical) y muestra **una sola sección a la vez** mediante la clase `has-selection` en `.split-layout`: sin selección se ve únicamente el **Selector de Expedientes** (`.left-col`); al tocar un expediente se oculta el selector y se muestra solo el panel de detalle (`.right-col`). En la cabecera del detalle aparece un botón **← Volver a la lista de expedientes** (clase `.visor-back-btn`, oculta en escritorio y `display: flex` en móvil, a ancho completo y centrado) que llama a `setVisorSelectedId(null)` —seguro: todos los `fetch` de documentos están protegidos por un `visorSelectedId` verdadero—. La ficha técnica se compacta a **2 columnas simples** (`gap: 8px`, valores de 12 px) para que ocupe solo la parte superior sin empujar los documentos hacia abajo.
- **Selección animada:** al elegir un expediente (ratón o flechas ↑/↓ del teclado) el panel derecho reentra con la animación de *fade* + desplazamiento (nueva `key` por identificador de selección) y el ítem seleccionado hace un leve *pop* de escala y opacidad (`selectPop`, 0,3 s) que se repite en cada cambio de selección.
- **Sin conflicto con el sidebar:** mientras el foco esté dentro del área del Visor (`.split-layout`), el atajo global de flechas del menú lateral queda desactivado —las ↑/↓ se destinan a recorrer las **tarjetas de expedientes** del selector (más Home/End para saltar al inicio/fin), y ←/→ no contraen el sidebar—, de modo que la navegación por teclado de las cards ya no se superpone con la del sidebar.
- **Descargar Carpeta Completa (.ZIP)**: botón **compacto** situado bajo la ficha del expediente seleccionado (`padding: 8px 16px`, texto de 12 px, radio 8 px, margen superior 12 px); genera el mismo dossier descrito en §9.2 (todos los escaneos agrupados por categoría + la Ficha de Personal en PDF).
- Como **ADMIN** puedes editar nombre, categoría, número de carpeta y estatus del documento, o eliminarlo (el objeto también se borra de B2).

### 9.6 Pestaña *Estadísticas*

- La pestaña se compone de **un contador total y dos tablas de gráficos de barras**; se eliminaron las ruedas gráficas (donuts) y la leyenda de conteos suelta.
- **Conteo total**: tarjeta centrada en disposición **horizontal compacta**: icono de base de datos, cifra grande, **filete vertical** y a su lado la etiqueta en mayúsculas (el valor ya no se apila encima del texto).
- Las dos tablas comparten tres columnas: **Categoría**, **Distribución** (barra horizontal proporcional al estatus más numeroso, con mínimo visible) y **Expedientes** (conteo absoluto en **16 px negrita** y porcentaje en **12,5 px seminegrita**, ambos ampliados para que sean más visibles).
- Las barras usan el **degradado global del sistema**, del azul institucional `#0052cc` al verde teal `#0d9488`, en ambas tablas.
- **Demografía Laboral**: lista **todos** los estatus (`ACTIVO`, `VACACIONES`, `EGRESADO`, `JUBILADO`, `SEGURO SOCIAL`, **`FALLECIDO`**, `SIN ESTADO`) con su traducción (Activos, Vacaciones, Egresados, Jubilados, Seguro Social, Fallecidos, Sin estado); **Fallecidos aparece siempre como fila**, aunque su conteo sea 0, y cualquier estatus no catalogado se añade al final.
- **Estado Físico del Archivo**: `Completos`, `Pendientes` y `Críticos`, siempre visibles con la misma paleta azul-verde global.
- **Animaciones de entrada**: al entrar en la pestaña, la tarjeta del contador y las dos tablas aparecen con un desplazamiento ascendente escalonado (0 / 120 / 240 ms) y cada barra crece desde la izquierda (`scaleX`) con un retardo de 70 ms por fila, en cascada.
- **Hover**: al pasar el ratón sobre una fila se resalta el fondo en azul institucional y la barra se ilumina con brillo y resplandor cian. La etiqueta flotante que aparecía al hacer *hover* se **eliminó** por innecesaria: esa información (categoría, valor y porcentaje) ya está en las columnas **Categoría** y **Expedientes**.
- Los datos se recargan desde D1 automáticamente al entrar en la pestaña; si aún no hay registros se muestra un indicador de carga.

### 9.7 Pestaña *Configuración* (solo ADMIN)

La pestaña se abre como **Centro de Administración** a dos columnas (35 % / 65 %), sin modales flotantes:

**Columna izquierda**

| Tarjeta | Contenido |
| --- | --- |
| **Respaldo y Continuidad** | Estado en vivo de **D1 · Base de datos** y **B2 · Almacenamiento** (insignia *Conectado* / *Verificando…* / *Sin conexión*), selector de formato **SQL \| JSON** y botón teal **Exportar Respaldo SQL / JSON** |
| **Crear Nuevo Usuario** | Formulario integrado: nombre de usuario, clave, selector de rol (`ADMIN` / `GUEST`) y botón **Crear Usuario** en verde teal `#0d9488` |

- La verificación de servicios es **real**: `SELECT 1` contra D1 y una petición firmada al bucket de B2; el botón **Verificar servicios** de la cabecera la repite bajo demanda.
- El resultado de crear o actualizar un usuario aparece en el banner verde superior del panel.

**Columna derecha**

- **Tarjeta «Directorio de Usuarios y Accesos»**: la tabla se renderiza directamente (sin modal), con las columnas **Usuario**, **Rol** (insignia sobria translúcida), **Estado** (`Activo` / `Inactivo`) y **Acciones** (Editar / Eliminar). En móvil (≤768 px) el contenedor `.admin-table-wrap` pierde su borde (las filas ya llevan el suyo), se oculta la cabecera `.admin-table-head` y cada fila pasa a ser **compacta y auto-altura** —`flex`, `justify-between`, `height: auto`, sin estiramiento vertical—: a la izquierda el usuario (avatar + nombre), en el centro las insignias de rol y estado, y a la derecha los botones de acción compactos, todo en una sola línea que se ajusta al ancho disponible.
- Al pulsar **Editar** se despliega con animación el **subpanel de permisos granulares** para usuarios `GUEST`:
  - **Pestañas visibles** (`permissions.tabs`): `archive`, `pdf_scans`, `stats`, `settings`.
  - **Estatus laborales permitidos** (`permissions.allowed_work_statuses`): filtra las opciones del selector de estatus.
  - Además de usuario, contraseña opcional y rol.
- El usuario administrador principal (`id = 1`) no puede degradarse ni eliminarse.

**Respaldos (Disaster Recovery)** — el botón descarga `respaldo_sad_th_AAAA-MM-DD.sql` o `.json` con el esquema completo (tablas + índices) y **todos** los datos de `users`, `workers` y `worker_documents`:

- **SQL** (formato por defecto): incluye `PRAGMA foreign_keys=OFF;`, `BEGIN TRANSACTION;` … `COMMIT;` y sentencias `INSERT OR REPLACE` con los `id` originales, por lo que **no crea duplicados**.
- **JSON**: objeto `{ system, generated_at, schema, tables }` con las sentencias DDL y cada tabla como lista de filas, pensado para migraciones externas.
- En ambos formatos las tablas se emiten con `CREATE … IF NOT EXISTS`, así que el archivo puede aplicarse **sobre una base que ya exista** y se excluyen las tablas internas de D1 (`_cf_METADATA`, …). Restauración del SQL:
  ```bash
  npx wrangler d1 execute sad_th_db --remote --file respaldo_sad_th_AAAA-MM-DD.sql
  ```
- Los archivos en B2 **no** van dentro del respaldo: el dump repone la base y las `b2_key` siguen apuntando a los objetos del bucket.

---

### 9.8 Vista responsive para móviles y tablets

La interfaz se adapta automáticamente a pantallas pequeñas mediante un sistema de breakpoints en `frontend/src/mobile.css`, importado en `App.jsx`. **La vista de escritorio (≥769px) no se ve afectada.**

**Breakpoints implementados:**

| Breakpoint | Dispositivo | Comportamiento principal |
|---|---|---|
| **≤768px** | Tablets landscape | Sidebar convertido en **cajón deslizante** (260 px) abierto con ☰, header **`sticky` arriba con fondo glass** para que el botón ☰ **nunca se vaya con el scroll**, header visible solo con el botón ☰ (marca, usuario y acciones viven en el sidebar), split-layout en una columna con **vista maestro–detalle** (solo lista o solo detalle + botón *← Volver*), tabla de bóveda con **scroll horizontal** (`min-width: 930px`), modal *Expediente Laboral* a **una columna** (`.docs-modal`, `max-height: 90vh` con scroll), visor de archivos con instrucciones ocultas e imagen a **`max-height: 65vh`**, cuadrícula de la ficha del Visor a **2 columnas**, tablas admin en filas compactas `flex` (cabecera oculta), login a pantalla completa (hero oculto), inputs con icono con `padding-left: 40px`, modales con scroll vertical, **diálogos pequeños centrados** (`.modal-overlay-center` + `.modal-sm`, ancho máx. 420 px), **sidebar con el pie de usuario siempre visible** (cajón a `100dvh`, `.sidebar-nav` con scroll interno y `.sidebar-foot` anclado abajo), `.dashboard-container` sin alturas forzadas (`min-height: 0; height: auto`) |
| **≤480px** | Smartphones landscape | Header ☰ compacto, cajón de 240 px, tabla de bóveda oculta y sustituida por **tarjetas simples** `.vault-cards` (avatar, nombre, C.I., cargo, estatus y **menú ⋮ de acciones** completo), cuadrícula de la ficha del Visor a **2 columnas**, modales a pantalla completa (100vw/100vh —el de *Expediente Laboral* a una columna con `max-height: 90vh`—, **excepción:** los dos modales pequeños de 420 px —diálogo de confirmación y *Modificar Documento*— quedan **centrados** con `width: 100 %`/`max-width: 420 px`, `height: auto`, `max-height: 88vh` y fondo con `padding: 12 px`), botones full-width |
| **≤360px** | Smartphones portrait | Cajón de 224 px con tipografía y targets reducidos, popover de usuario con ancho máximo `calc(100vw - 20px)`, paddings mínimos, search-input compacto |

**Detalles técnicos:**
- Todas las reglas mobile usan `!important` para superar los estilos inline de React **solo** dentro de los media queries.
- Se agregaron clases semánticas (`app-container`, `header`, `app-sidebar`, `vault-card`, `vault-cards`, `vault-card-item`, `vault-card-status`, `visor-data-grid`, `visor-field`, `visor-back-btn`, `split-layout` + `has-selection`, `input-with-icon`, `login-split-left`, `login-hero`, `login-hero-logo`, `login-pass`, `admin-table-wrap`, `docs-modal`, `doc-row-name`, `doc-row-trans`, `preview-panel`, `preview-toolbar`, `preview-hints`, `preview-footer`, `modal-content`, `modal-overlay-center`, `modal-sm`, `admin-card`, etc.) a los componentes principales para permitir el targeting CSS.
- Utilidades reutilizables: `.hide-on-desktop`, `.show-on-mobile`, `.touch-target` (44×44px mínimo para táctil).
- El drawer del sidebar se controla con la clase `is-open` y el overlay `.sidebar-overlay.is-visible`.
- Previene zoom automático en inputs iOS (`font-size: 16px`).
- Resalta táctil deshabilitado en botones (`-webkit-tap-highlight-color: transparent`).

---

### 9.9 Menú lateral, layout a pantalla completa y modal compacto

- **Layout sin contenedores limitados**: se eliminó el ancho máximo de 1126 px de `#root` y el padding externo del contenedor de la app. El panel principal (`dashboard`) ocupa el **100 % del viewport** como un SPA, sin bordes redondeados ni sombra exterior, conservando el fondo glassmorphism sobre la imagen médica.
- **Sidebar en lugar de la barra de pestañas**: la barra superior de pestañas fue reemplazada por un **menú lateral** con:
  - marca **Archivo Digital** arriba (eliminada del header del dashboard, que ahora existe una sola vez),
  - las secciones visibles (Digitalización, Visor de Documentos, Estadísticas y Configuración solo ADMIN) filtradas por permisos GUEST, con la activa resaltada en azul institucional `#0052cc`,
  - **menú de usuario estilo ChatGPT**: toda la tarjeta (avatar inicial, **nombre y rol en fila horizontal** `[Avatar] [Jose] [ADMIN]` con el rol como badge compacto de 10 px al centro vertical, + icono `MoreHorizontal`) es un **único botón** con hover que despliega hacia arriba un **popover flotante compacto** anclado (`position: fixed`, ancho `192 px` = `w-48`, fondo `slate-900/95`, borde `slate-700/70`, `rounded-xl`, `shadow-2xl`, `backdrop-blur-md`, `z-index: 9600`, `padding: 6 px` = `p-1.5`) de **altura automática** (`height: auto`, sin alturas fijas, `min-h` ni `justify-between` que lo estiren) **y sin cabecera** —se eliminaron los textos internos *"Jose"* y *"Administrador"*, que se leen en la tarjeta justo debajo, eliminando el espacio muerto— con solo dos opciones del mismo ancho: **Notificaciones** (`Bell` 16 px en cian `#22d3ee`, con badge rojo de peticiones pendientes solo para ADMIN; su popup **siempre se abre** anclado sobre la tarjeta —con capa de cierre al hacer clic fuera— y, sin pendientes, muestra el estado vacío *«No hay notificaciones pendientes.»* con icono `Bell`) y **Cerrar sesión** (`LogOut` 16 px, modal de confirmación), separadas por un **separador fino** `slate-800/80`, cada una con `padding: 8px 12px`, `gap: 10 px`, radio `8 px` y tipografía `12 px`. El popover se cierra automáticamente al hacer clic fuera, con **Escape** o al seleccionar una opción,
  - botón **Contraer/Expandir** que alterna entre 250 px (**icono `PanelLeft`** + texto «Contraer menú») y 76 px (solo el **icono `PanelLeft`**, sin texto —antes mostraba `›`/`‹`—), animado con transición de ancho, **colapsado por defecto** al iniciar sesión.
- **Navegación por teclado**: las **teclas de flecha** mueven el foco entre secciones — **↑/↓** recorren el listado de forma cíclica (cambiando la pestaña activa), **← contrae** y **→ expande** el sidebar. El handler se desactiva automáticamente cuando hay un campo de texto en foco, un `GlassSelect` abierto, el visor de documentos, modales, la ventana de notificaciones o el menú de usuario desplegado.
- **Header minimalista**: el nombre de usuario, el badge de rol, la campana y el botón de cerrar sesión se eliminaron del header del dashboard (donde además se quitó la marca "Archivo Digital"); el header ahora solo conserva el botón **☰** para abrir el cajón móvil y queda **oculto en escritorio** (`display: none`), de modo que los elementos del dashboard se escalan hacia arriba. **En móvil (≤768 px) el header es `position: sticky; top: 0`** con fondo `rgba(15, 23, 42, 0.92)` + `backdrop-filter: blur(12px)`, margen negativo a sangre (`-14px` para cubrir el padding del contenedor) y `box-shadow` inferior, de modo que **el botón ☰ "Abrir menú" siempre permanece visible en la esquina superior izquierda** al hacer scroll (antes se desplazaba con la página y había que subir para volver a verlo); su `z-index: 500` lo mantiene por encima del contenido pero por debajo del cajón (6000) y de los modales (9999+).
- **Cajón deslizante en móvil**: con `width ≤ 768px` el sidebar pasa a `position: fixed` y se oculta con `translateX(-100%)`; el botón **☰** del header lo abre, y el fondo oscuro o el tap sobre una sección lo cierran. El botón de contraer queda oculto en móvil para no ocupar espacio. **La tarjeta de usuario del pie (avatar, nombre, rol y menú ⋮ para *Notificaciones* / *Cerrar sesión*) queda siempre visible en pantalla**: el cajón deja de medir `100vh` —que en móviles equivale al viewport *grande* y escondía el pie bajo la barra de direcciones, obligando a hacer scroll para alcanzarlo— y pasa a **`100dvh`** (con `100vh` como respaldo y `max-height: 100dvh`), `.sidebar-foot` se ancla con `flex: 0 0 auto` + `margin-top: auto` y el listado `.sidebar-nav` es el **único** área con scroll interno (`flex: 1 1 auto`, `min-height: 0`, `overflow-y: auto`, `overscroll-behavior: contain`), de modo que si el contenido crece (o en pantalla apaisada) el pie nunca se sale del viewport. Se añade además `padding-bottom: env(safe-area-inset-bottom)` para no chocar con la barra de gestos de iPhone.
- **Modal de expediente compacto**: el formulario de *Nuevo Expediente / Modificar* pasó de 8 filas a **6 filas**, agrupando los campos en rejillas de dos columnas (Cédula + Correo, Fecha + Teléfono, Dirección + Cargo, Estatus + Estado Documental). La clase `.form-compact` reduce el padding vertical de los inputs a 9 px, el gap del formulario a 9 px y la nota a 48 px de alto; el modal sube su ancho máximo a 620 px para que el contenido respire. En móvil las mismas rejillas caen a una columna y los inputs mantienen 44 px de alto mínimo para el táctil.
- **Diálogos pequeños centrados en móvil**: en `@media (max-width: 768px)` los modales de **confirmación** (Cerrar Sesión, Eliminar usuario/expediente/documento) y el de **Modificar Documento** —los dos únicos con `max-width: 420px`— dejan de estirarse a pantalla completa: el fondo `.modal-overlay.modal-overlay-center` impone `padding: 12px` y `align-items: center` (anulando el `align-items: flex-start` y el `padding: 0` genéricos) y el contenido `.modal-content.modal-sm` fija `width: 100 %`, `max-width: 420px`, `height: auto`, `max-height: 88vh` con `overflow-y: auto` y `border-radius: 14px`, de modo que **quedan centrados en medio de la pantalla** con scroll propio. Los formularios grandes (Agregar/Modificar expediente a 620 px, *Expediente Laboral*, visor) conservan su comportamiento a pantalla completa en ≤480 px, igual que los modales propios del login (Restablecer contraseña a 340 px y Modo invitado a 360 px), que ya usaban su propio overlay centrado y no dependen de `.modal-content`.

---

## 10. Referencia de la API

Todas las respuestas de error usan el formato `{ "detail": "mensaje" }`. Salvo `login` y `setup-admin`, **todas las rutas requieren** la cabecera `Authorization: Bearer <token>`. Las rutas con barra final (`/documents/`) son equivalentes a las que no la llevan.

### `/auth`

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/auth/login` | Acepta JSON o `x-www-form-urlencoded`. Devuelve `{ access_token, token_type }` |
| `POST` | `/auth/setup-admin` | Crea o resetea la cuenta administradora inicial |

### `/users`

| Método | Ruta | Rol | Descripción |
| --- | --- | --- | --- |
| `GET` | `/users/me` | Cualquiera | Perfil del usuario autenticado |
| `GET` | `/users` | ADMIN | Lista todos los usuarios |
| `POST` | `/users` | ADMIN | Crea usuario: `{ username, password, role, permissions }` |
| `PUT` | `/users/:id` | ADMIN | Actualiza usuario (rol, permisos, contraseña) |
| `DELETE` | `/users/:id` | ADMIN | Elimina usuario |

### `/workers`

| Método | Ruta | Rol | Descripción |
| --- | --- | --- | --- |
| `GET` | `/workers` | Cualquiera | Lista expedientes |
| `POST` | `/workers` | ADMIN | Crea expediente |
| `PUT` | `/workers/:id` | ADMIN | Actualiza expediente |
| `DELETE` | `/workers/:id` | ADMIN | Elimina el expediente (sus documentos caen en cascada en D1) |
| `POST` | `/workers/auto-register` | ADMIN | Crea expediente + documento desde archivo (`multipart: file`) |
| `GET` | `/workers/:workerId/documents` | Cualquiera | Documentos del trabajador (con URL firmada) |
| `POST` | `/workers/:workerId/documents` | ADMIN | Subida manual: `file`, `description`/`file_name`, `category`, `folder_number`, `document_status` |
| `POST` | `/workers/:workerId/documents/auto?mode=fast\|full` | ADMIN | Subida con IA: `file` (devuelve 201 con `file_path` firmado) |
| `POST` | `/workers/:id/audit` | Autenticado | Auditoría IA del expediente (el botón en la interfaz es de ADMIN) |

### `/documents`

| Método | Ruta | Rol | Descripción |
| --- | --- | --- | --- |
| `GET` | `/documents/all` | Cualquiera | Todos los documentos con datos del trabajador y subidor |
| `GET` | `/documents/:id/file` | Cualquiera | Descarga binaria del archivo (streaming desde B2 con `Content-Disposition`; base de la carpeta .ZIP) |
| `PUT` | `/documents/:id` | ADMIN | Actualiza metadatos (`file_name`, `category`, `folder_number`, `document_status`) |
| `DELETE` | `/documents/:id` | ADMIN | Borra el documento en D1 **y** el objeto en B2 |

### `/admin`

| Método | Ruta | Rol | Descripción |
| --- | --- | --- | --- |
| `GET` | `/admin/backup?format=sql` | ADMIN | Respaldo completo de la BD como archivo `.sql` (esquema + datos, `application/sql`). Es el valor por defecto del parámetro `format` |
| `GET` | `/admin/backup?format=json` | ADMIN | Mismo respaldo como archivo `.json` con `{ system, generated_at, schema, tables }` (`application/json`) |
| `GET` | `/admin/health` | ADMIN | Salud de la plataforma: `{ d1, b2 }` con valor `"ok"` o `"error"` (consulta real en D1 y petición firmada a B2) |

**Ejemplo de login:**

```bash
curl -X POST https://sad-th-api.digitalth.workers.dev/auth/login \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=USUARIO&password=CLAVE"
```

**Ejemplo de subida asistida:**

```bash
curl -X POST "https://sad-th-api.digitalth.workers.dev/workers/1/documents/auto?mode=fast" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@escaneo.png;type=image/png"
```

---

## 11. Roles y permisos

| Capacidad | ADMIN | GUEST |
| --- | :---: | :---: |
| Consultar expedientes y documentos | ✅ | ✅ |
| Descargar la ficha individual en PDF | ✅ | ✅ |
| Ver estadísticas y visor de documentos | ✅ | según `permissions.tabs` |
| Crear / editar / eliminar expedientes | ✅ | ❌ |
| Subir y borrar documentos | ✅ | ❌ |
| Ejecutar auditoría IA | ✅ | ❌ |
| Gestionar usuarios | ✅ | ❌ |

---

## 12. Despliegue a producción

### 12.1 API (Cloudflare Workers)

```bash
cd backend
npx wrangler deploy
```

Configura los secretos **una sola vez** (no viajan en el código):

```bash
npx wrangler secret put JWT_SECRET
npx wrangler secret put B2_APPLICATION_KEY_ID
npx wrangler secret put B2_APPLICATION_KEY
npx wrangler secret put OPENROUTER_API_KEY
```

Si la base de datos de producción aún no existe, aplica el esquema con `--remote`:

```bash
npx wrangler d1 execute sad_th_db --remote --file=./schema.sql
```

### 12.2 Frontend

1. Define `VITE_API_URL` en `frontend/.env.production` con la URL del Worker.
2. Compila: `npm run build`.
3. Publica la carpeta `frontend/dist` en **Cloudflare Pages** (o cualquier hosting estático).

---

## 13. Seguridad

- **Contraseñas** guardadas como `sal:hash` con PBKDF2-SHA256 y 100 000 iteraciones; nunca en texto plano.
- **JWT HS256** con caducidad de 24 h; las rutas de negocio lo validan antes de ejecutarse.
- **URLs firmadas** de B2 con expiración: los archivos no son públicos ni permanentes.
- **`.dev.vars`** está en `.gitignore`; nunca debe subirse a Git.
- **CORS** habilitado globalmente en `src/index.ts`.
- Recomendaciones:
  - Cambia la contraseña del administrador inicial apenas se instale el sistema.
  - Usa un `JWT_SECRET` largo y aleatorio, distinto entre entornos.
  - Protege o elimina `POST /auth/setup-admin` una vez creada la cuenta admin, ya que **resetea** dicha cuenta.

---

## 14. Comandos útiles

| Comando | Ubicación | Descripción |
| --- | --- | --- |
| `npm run dev` | `backend` | API local en `http://127.0.0.1:8787` |
| `npm run deploy` / `npx wrangler deploy` | `backend` | Despliega la API |
| `npx tsc --noEmit` | `backend` | Verifica la compilación TypeScript |
| `npx wrangler d1 execute sad_th_db --local --command "SELECT …"` | `backend` | Consulta la D1 local |
| `npm run dev` | `frontend` | Frontend local en `http://localhost:5173` |
| `npm run build` | `frontend` | Compila producción en `frontend/dist` |
| `npm run lint` | `frontend` | Análisis estático con ESLint |

---

*Proyecto desarrollado para el Hospital General del Sur — Talento Humano.*
