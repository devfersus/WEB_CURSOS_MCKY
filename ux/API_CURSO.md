# API del módulo CURSO (maestros)

Especificación de los endpoints del módulo **CURSO** del backend `API_MICKY` (.NET 8, PostgreSQL), para construir las pantallas de mantenimiento (maestros) en el front.

## Convenciones generales

- **Base URL (desarrollo):** `http://localhost:5179` (o `https://localhost:7092`).
- **Autenticación:** todos los endpoints requieren `Authorization: Bearer <token>`. El token se obtiene con `POST /api/seguridad/auth/login`. El backend toma el usuario de auditoría del claim `codigo` del token: **nunca** enviar `usuarioCreacion`, `fechaCreacion`, `usuarioModificacion` ni `fechaModificacion` en el body.
- **JSON en camelCase** (`idCategoria`, `descripcionCorta`, …). Los `id` son `uuid` (string).
- **Mismo patrón en todos los maestros:**

| Acción | Método y ruta | Body | Respuesta OK |
|---|---|---|---|
| Listar | `GET {ruta}/listar` | — | `200` con array (solo `activo = true`) |
| Obtener por id | `GET {ruta}?id={uuid}` | — | `200` con objeto detalle (sin `id`) |
| Registrar | `POST {ruta}` | JSON | `201` sin body |
| Actualizar | `PUT {ruta}?id={uuid}` | JSON | `204` sin body |
| Combo | `GET {ruta}/combo` | — | `200` con `[{ "id", "descripcion" }]` (solo activos) |

- **Combo** (solo en Niveles de curso, Categorías e Instructores): versión liviana del listado, solo registros activos, con `id` + `descripcion`. Es lo que se usa para llenar los `select` de los maestros dependientes (p. ej. Cursos) y del proceso core. **No usar `/listar` para combos.**

- **No hay endpoint DELETE:** para "eliminar" se hace `PUT` con `activo: false` (desaparece del listar).
- **Listar solo devuelve activos**, así que un registro inactivo solo se ve si ya tienes su id (`GET ?id=`).
- **POST/PUT no devuelven el registro:** tras guardar, volver a llamar a `listar`.
- **Strings opcionales:** enviar `null` o `""`; el backend los guarda como `null`. Todos los strings se recortan (`trim`).

### Errores (formato ProblemDetails)

```json
{ "status": 400, "title": "Datos inválidos", "detail": "El título es obligatorio." }
```

| Status | Cuándo | Qué mostrar |
|---|---|---|
| `400` | Validación (obligatorio, longitud, formato, referencia inexistente) | `detail` junto al formulario |
| `401` | Token ausente/vencido o sin claim `codigo` | Redirigir a login |
| `404` | `id` no existe (GET por id / PUT) | Mensaje + volver al listado |
| `409` | Registro duplicado | `detail` (indica el campo repetido) |

---

## APIs de combos (para `select`)

Todos requieren `Authorization: Bearer <token>`, no reciben parámetros y devuelven **solo registros activos** con la misma forma:

```json
[{ "id": "uuid", "descripcion": "texto a mostrar" }]
```

| Combo | Método y ruta | `descripcion` contiene | Orden | Se usa en |
|---|---|---|---|---|
| Niveles de curso | `GET /api/curso/niveles-curso/combo` | `descripcion` del nivel | `orden` | Cursos → `idNivelCurso` |
| Categorías | `GET /api/curso/categorias/combo` | `nombre` de la categoría | `orden` | Cursos → `idCategoria` |
| Instructores | `GET /api/curso/instructores/combo` | Nombre completo del usuario (`nombre apellidoPaterno apellidoMaterno`); solo instructores activos con usuario activo | nombre | Cursos → `idInstructor` |

**Ejemplos de respuesta (`200`):**

```json
// GET /api/curso/niveles-curso/combo
[{ "id": "3f1c…", "descripcion": "Básico" }, { "id": "8a2d…", "descripcion": "Intermedio" }]

// GET /api/curso/categorias/combo
[{ "id": "b71e…", "descripcion": "Desarrollo Web" }, { "id": "c03f…", "descripcion": "Data Science" }]

// GET /api/curso/instructores/combo
[{ "id": "e94a…", "descripcion": "Juan Pérez García" }]
```

**Uso en el front:**
- El `value` del `select` es `id` y el texto visible es `descripcion`.
- Cargar los combos al abrir el formulario del maestro dependiente (Cursos).
- Para mostrar nombres en la tabla de Cursos, cruzar `idCategoria` / `idNivelCurso` / `idInstructor` con el `id` de cada combo.
- Si un registro asociado se desactiva, ya no aparece en el combo: mostrarlo como "(inactivo)" al editar.
- Cursos y Secciones **no** tienen endpoint combo.

---

## 1. Niveles de curso — `/api/curso/niveles-curso`

Tabla `mky_nivel_curso`. Se usa como combo obligatorio en **Cursos**.

**Registrar / Actualizar (body):**
```json
{ "codigo": "BAS", "descripcion": "Básico", "orden": 1, "activo": true }
```

**Combo — `GET /api/curso/niveles-curso/combo` (`200`, activos, ordenado por `orden`):**
```json
[{ "id": "uuid", "descripcion": "Básico" }]
```

**Listar (`200`, array, ordenado por `orden`):**
```json
[{ "idNivelCurso": "uuid", "codigo": "BAS", "descripcion": "Básico", "orden": 1, "activo": true }]
```
**Obtener por id:** igual que un ítem del listar, sin `idNivelCurso`.

| Campo | Tipo | Reglas |
|---|---|---|
| `codigo` | string | Obligatorio, máx. 20. **Único** (sin distinguir mayúsculas) → 409 |
| `descripcion` | string | Obligatorio, máx. 100. **Único** (sin distinguir mayúsculas) → 409 |
| `orden` | int | Obligatorio, > 0 |
| `activo` | bool | Obligatorio |

---

## 2. Categorías — `/api/curso/categorias`

Tabla `mky_categoria`. Se usa como combo obligatorio en **Cursos**.

**Registrar / Actualizar (body):**
```json
{
  "nombre": "Desarrollo Web",
  "slug": "desarrollo-web",
  "descripcion": "Cursos de front y back",
  "iconoUrl": "https://.../icono.png",
  "orden": 1,
  "activo": true
}
```

**Combo — `GET /api/curso/categorias/combo` (`200`, activas, ordenado por `orden`):** `descripcion` = `nombre` de la categoría.
```json
[{ "id": "uuid", "descripcion": "Desarrollo Web" }]
```

**Listar (`200`, ordenado por `orden`):**
```json
[{ "idCategoria": "uuid", "nombre": "Desarrollo Web", "slug": "desarrollo-web",
   "descripcion": "…", "iconoUrl": "…", "orden": 1, "activo": true }]
```
**Obtener por id:** igual, sin `idCategoria`.

| Campo | Tipo | Reglas |
|---|---|---|
| `nombre` | string | Obligatorio, máx. 100. **Único** (sin distinguir mayúsculas) → 409 |
| `slug` | string | Obligatorio, máx. 120. Se pasa a minúsculas. Formato `^[a-z0-9]+(-[a-z0-9]+)*$` (sin tildes ni espacios, guiones simples). **Único** → 409 |
| `descripcion` | string? | Opcional, máx. 500 |
| `iconoUrl` | string? | Opcional, máx. 500 |
| `orden` | int | Obligatorio, > 0 |
| `activo` | bool | Obligatorio |

> Front: sugerir el `slug` automáticamente a partir de `nombre` (minúsculas, quitar tildes, espacios → `-`), editable.

---

## 3. Instructores — `/api/curso/instructores`

Tabla `mky_instructor`. Se usa como combo obligatorio en **Cursos**.

**Registrar / Actualizar (body):**
```json
{
  "idUsuario": "uuid",
  "tituloProfesional": "Ingeniero de Software",
  "especialidad": "Backend .NET",
  "numeroColegiatura": "CIP-12345",
  "biografiaCorta": "…",
  "biografia": "…",
  "fotoUrl": "https://…",
  "linkedinUrl": "https://linkedin.com/in/…",
  "portafolioUrl": "https://…",
  "aniosExperiencia": 5,
  "verificado": false,
  "activo": true
}
```

**Combo — `GET /api/curso/instructores/combo` (`200`, ordenado por nombre):** `descripcion` = nombre completo del usuario (`nombre apellidoPaterno apellidoMaterno`). Solo instructores activos cuyo usuario también está activo.
```json
[{ "id": "uuid-del-instructor", "descripcion": "Juan Pérez García" }]
```

**Listar (`200`, ordenado por fecha de creación):** mismos campos más `idInstructor` y **sin** `biografia`.
**Obtener por id:** todos los campos del body (incluye `biografia`), sin `idInstructor`.

| Campo | Tipo | Reglas |
|---|---|---|
| `idUsuario` | uuid | Obligatorio. **Un usuario solo puede ser instructor una vez** → 409 |
| `tituloProfesional` | string? | Opcional, máx. 150 |
| `especialidad` | string? | Opcional, máx. 150 |
| `numeroColegiatura` | string? | Opcional, máx. 20 |
| `biografiaCorta` | string? | Opcional, máx. 300 |
| `biografia` | string? | Opcional, máx. 10000 (textarea) |
| `fotoUrl` / `linkedinUrl` / `portafolioUrl` | string? | Opcional, máx. 500 c/u |
| `aniosExperiencia` | int? | Opcional, ≥ 0 |
| `verificado` | bool | Obligatorio |
| `activo` | bool | Obligatorio |

> `/listar` no trae el nombre de la persona, solo `idUsuario`; para el nombre usar `/combo`. El `idUsuario` del formulario se elige con el combo de usuarios de SEGURIDAD.

---

## 4. Cursos — `/api/curso/cursos`

Tabla `mky_curso`. Depende de **Categorías**, **Niveles de curso** e **Instructores** (los tres combos son obligatorios).

**Registrar — `POST /api/curso/cursos` (body):**
```json
{
  "idCategoria": "uuid",
  "idNivelCurso": "uuid",
  "idInstructor": "uuid",
  "titulo": "Angular desde cero",
  "slug": "angular-desde-cero",
  "descripcionCorta": "Aprende Angular paso a paso",
  "descripcion": "Texto largo…",
  "imagenUrl": "https://…/portada.jpg",
  "videoPromoUrl": "https://…/promo.mp4",
  "duracionTotalMin": 600,
  "publicado": false,
  "activo": true
}
```
> `idCategoria` es **obligatorio** al registrar: si no se envía → `400 "La categoría es obligatoria."`; si no existe → `400 "No existe una categoría con el id '…'."`. Lo mismo aplica a `idNivelCurso` e `idInstructor`.

**Actualizar — `PUT /api/curso/cursos?id={uuid}` (body, mismos campos):**
```json
{
  "idCategoria": "uuid",
  "idNivelCurso": "uuid",
  "idInstructor": "uuid",
  "titulo": "Angular desde cero",
  "slug": "angular-desde-cero",
  "descripcionCorta": "Aprende Angular paso a paso",
  "descripcion": "Texto largo…",
  "imagenUrl": "https://…/portada.jpg",
  "videoPromoUrl": "https://…/promo.mp4",
  "duracionTotalMin": 600,
  "publicado": false,
  "activo": true
}
```

**Listar (`200`, ordenado por `titulo`):**
```json
[{
  "idCurso": "uuid", "idCategoria": "uuid", "idNivelCurso": "uuid", "idInstructor": "uuid",
  "titulo": "Angular desde cero", "slug": "angular-desde-cero",
  "descripcionCorta": "…", "imagenUrl": "…", "duracionTotalMin": 600,
  "publicado": true, "fechaPublicacion": "2026-11-20T10:15:00", "activo": true
}]
```
**Obtener por id:** todos los campos del body (incluye `descripcion` y `videoPromoUrl`) más `fechaPublicacion`, sin `idCurso`.

| Campo | Tipo | Reglas |
|---|---|---|
| `idCategoria` | uuid | Obligatorio. Debe existir → 400 |
| `idNivelCurso` | uuid | Obligatorio. Debe existir → 400 |
| `idInstructor` | uuid | Obligatorio. Debe existir → 400 |
| `titulo` | string | Obligatorio, máx. 100. **Único** (sin distinguir mayúsculas) → 409 |
| `slug` | string | Obligatorio, máx. 250. Se pasa a minúsculas. Formato `^[a-z0-9]+(-[a-z0-9]+)*$`. **Único** → 409 |
| `descripcionCorta` | string? | Opcional, máx. 300 |
| `descripcion` | string? | Opcional, sin límite (textarea / editor) |
| `imagenUrl` | string? | Opcional, máx. 500 |
| `videoPromoUrl` | string? | Opcional, máx. 500. Si el video promo se subió a Cloudflare, se ignora en el PUT (ver `API_VIDEOS_FRONT.md`) |
| `duracionTotalMin` | int | Obligatorio, ≥ 0 (por defecto 0) |
| `publicado` | bool | Obligatorio |
| `activo` | bool | Obligatorio |

- `fechaPublicacion` **no se envía**: el backend la fija al pasar `publicado` a `true` y la limpia al pasarlo a `false`. Mostrarla solo como dato de lectura.
- Front: los combos de categoría, nivel e instructor se cargan con `GET /api/curso/categorias/combo`, `/niveles-curso/combo` e `/instructores/combo`. En la tabla de cursos, mostrar los nombres cruzando `idCategoria`/`idNivelCurso`/`idInstructor` con el `id` de esos combos.
- Al editar un curso cuyo nivel/categoría/instructor fue desactivado, ese id no vendrá en el combo: mostrar el valor actual como "(inactivo)" y obligar a elegir uno activo antes de guardar.
- Front: sugerir `slug` a partir de `titulo`, igual que en Categorías.

---

## 5. Secciones — `/api/curso/secciones`

Tabla `mky_seccion`. Es un detalle de **Cursos** (se gestiona dentro de un curso).

| Acción | Método y ruta |
|---|---|
| Listar por curso | `GET /api/curso/secciones/listar?idCurso={uuid}` (activos, ordenado por `orden`) |
| Obtener por id | `GET /api/curso/secciones?id={uuid}` |
| Registrar | `POST /api/curso/secciones` → 201 |
| Actualizar | `PUT /api/curso/secciones?id={uuid}` → 204 |

**Registrar / Actualizar (body):**
```json
{ "idCurso": "uuid", "titulo": "Introducción", "descripcion": "…", "video": "https://…", "orden": 1, "activo": true }
```

**Listar:** `[{ "idSeccion", "idCurso", "titulo", "descripcion", "video", "orden", "activo" }]`.
**Obtener por id:** igual, sin `idSeccion`.

| Campo | Tipo | Reglas |
|---|---|---|
| `idCurso` | uuid | Obligatorio |
| `titulo` | string | Obligatorio, máx. 100. Único (sin distinguir mayúsculas) |
| `descripcion` | string? | Opcional, máx. 500 |
| `video` | string? | Opcional, máx. 500. Si el video se subió a Cloudflare, se ignora en el PUT (ver `API_VIDEOS_FRONT.md`) |
| `orden` | int | Obligatorio, > 0 |
| `activo` | bool | Obligatorio |

> ⚠️ Hoy los errores de validación, duplicado y no encontrado de Secciones responden **500** (aún no están registrados en el manejador de excepciones). Pendiente en el backend para que devuelvan 400/409/404 como el resto.

---

## Orden sugerido de pantallas en el front

1. **Niveles de curso**, **Categorías** e **Instructores**: maestros independientes.
2. **Cursos**: requiere los tres anteriores para sus combos.
3. **Secciones**: dentro del detalle/edición de un curso, usando su `idCurso`.
