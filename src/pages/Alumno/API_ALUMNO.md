# API del módulo ALUMNO: "Mis cursos"

Especificación del endpoint que alimenta la pantalla **Mis cursos** del alumno (`/alumno`): saludo, tarjetas de cursos y, dentro de cada curso, sus secciones con video.

> **Alcance de esta etapa.** Todavía **no existen** lecciones, progreso ni recursos. Lo que dependa de ellos sigue con datos de prueba en el front (ver [Lo que aún no existe](#lo-que-aún-no-existe)). En esta etapa, **cada sección se muestra como una lección con un video**.

## Convenciones

- **Base URL (desarrollo):** `http://localhost:5179`.
- **Autenticación:** `Authorization: Bearer <token>` (de `POST /api/seguridad/auth/login`). **El alumno sale del token:** ningún endpoint recibe `idUsuario`.
- **JSON en camelCase.** Los `id` son `uuid` (string).
- **Fechas:** `YYYY-MM-DDTHH:mm:ss` (a veces con fracciones de segundo), **sin zona horaria**, en hora del servidor. Para "hoy" en los vencimientos se usa la hora del servidor.

---

## `GET /api/alumno/mis-cursos`

Una sola llamada para toda la pantalla: el alumno, sus cursos y las secciones de cada curso.

**Respuesta `200`** (ejemplo):

```json
{
  "alumno": {
    "nombre": "Jorge Luis Huamán Ríos",
    "primerNombre": "Jorge",
    "iniciales": "JH"
  },
  "cursos": [
    {
      "idCurso": "5bd68d92-c310-4736-b0aa-ab7301ddc231",
      "titulo": "Revit desde cero",
      "slug": "revit-desde-cero",
      "descripcionCorta": "Aprende Revit paso a paso",
      "imagenUrl": "https://…/portada.jpg",
      "categoria": "BIM",
      "nivel": "Básico",
      "instructor": "Lucía Ramos Vega",
      "finAcceso": "2027-01-09T01:55:00",
      "totalSecciones": 3,
      "seccionesIncluidas": 2,
      "secciones": [
        {
          "idSeccion": "52317553-2fce-46a2-ac36-910bd6eb587c",
          "titulo": "Introducción",
          "descripcion": null,
          "orden": 1,
          "incluida": false,
          "videoEstado": null,
          "urlVideo": null
        },
        {
          "idSeccion": "9ea856fa-1675-4c8d-9c9f-ff7cb9892fb3",
          "titulo": "Muros compuestos y capas",
          "descripcion": "Crea muros con varias capas…",
          "orden": 2,
          "incluida": true,
          "videoEstado": "LISTO",
          "urlVideo": "https://customer-xxxx.cloudflarestream.com/18c0d8e01ef2a6c621d3ed95f074be63/iframe"
        },
        {
          "idSeccion": "4baed5b2-082f-4943-8b66-604b0ecb1e48",
          "titulo": "Techos",
          "descripcion": null,
          "orden": 3,
          "incluida": true,
          "videoEstado": "PROCESANDO",
          "urlVideo": null
        }
      ]
    }
  ]
}
```

### `alumno`

`null` si el usuario del token no existe en la tabla de usuarios. En ese caso, mostrar un saludo genérico.

| Campo | Tipo | Uso en pantalla |
|---|---|---|
| `nombre` | string | Nombre completo (nombres y apellidos) |
| `primerNombre` | string | "Hola, Jorge" |
| `iniciales` | string | Avatar "JH": primera letra del primer nombre y del apellido paterno |

### `cursos[]`

Solo cursos **activos y publicados** que cubre alguna compra **activa y vigente** del alumno, ordenados por `titulo`. Sin compras vigentes llega `[]`: mostrar el estado vacío ("Aún no tienes cursos").

| Campo | Tipo | Uso en pantalla |
|---|---|---|
| `idCurso` | uuid | |
| `titulo` | string | Título de la tarjeta |
| `slug` | string | Para la URL del curso en el front |
| `descripcionCorta` | string \| null | Subtítulo opcional |
| `imagenUrl` | string \| null | Portada. Con `null`, el front pone un color |
| `categoria` | string \| null | Ej. "BIM" |
| `nivel` | string \| null | Ej. "Básico" |
| `instructor` | string \| null | Nombre completo del instructor |
| `finAcceso` | fecha \| null | "Acceso hasta el 09/01/2027" o "Vence en 12 días" (el front calcula los días). Con `null`: "Acceso sin fecha de fin" |
| `totalSecciones` | int | Secciones activas del curso |
| `seccionesIncluidas` | int | Si es menor que `totalSecciones`: "3 de 4 secciones incluidas" |
| `secciones` | array | Ver abajo |

### `cursos[].secciones[]`

Todas las secciones **activas** del curso, ordenadas por `orden`, **incluso las que el alumno no compró**, para mostrarlas bloqueadas.

| Campo | Tipo | Uso en pantalla |
|---|---|---|
| `idSeccion` | uuid | |
| `titulo` | string | |
| `descripcion` | string \| null | Pestaña "Descripción" |
| `orden` | int | Número de la sección/lección. **No siempre es correlativo** (puede ser 1, 2, 12): para "Sección 2" usar la posición en el array |
| `incluida` | bool | `false`: candado y "No incluida en tu acceso" |
| `videoEstado` | string \| null | `LISTO`, `PROCESANDO`, `PENDIENTE`, `ERROR`, o `null` (sin video en Cloudflare) |
| `urlVideo` | string \| null | URL del reproductor (`<iframe>`). Solo llega si la sección está incluida y el video está listo |

**Cómo mostrar cada sección:**

| Caso | Mostrar |
|---|---|
| `incluida: false` | Candado, "No incluida en tu acceso", no se abre |
| `incluida: true` y `urlVideo` con valor | Se puede reproducir |
| `incluida: true`, `urlVideo: null` y `videoEstado` `PENDIENTE` o `PROCESANDO` | Reloj, "Video en preparación", no se abre |
| `incluida: true`, `urlVideo: null` y `videoEstado` `ERROR` o `null` | "Video no disponible", no se abre |

### Reproducir el video

```html
<iframe
  src="URL_VIDEO"
  style="border: none; width: 100%; aspect-ratio: 16 / 9"
  allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
  allowfullscreen>
</iframe>
```

- La velocidad, la calidad y la pantalla completa las resuelve el reproductor de Cloudflare.
- **Por ahora la URL es pública y no vence:** se puede guardar mientras dure la sesión. Cuando se activen las URLs firmadas, va a vencer y habrá que pedirla de nuevo. Se avisará.

### Errores

| Status | Cuándo | Qué hacer |
|---|---|---|
| `401` | Token ausente, vencido, sesión cerrada en otro lado, o token sin id de usuario | Redirigir a login |

No hay `403` ni `404`: si el alumno no tiene acceso, el curso simplemente no aparece en la lista.

---

## Reglas de acceso (las aplica el backend)

Se calculan con la tabla de compras (`/api/curso/detalles-compra`) del usuario del token.

1. **Compra vigente:** `activo = true`, `inicioFechaSub` vacío o ya pasado, y `finFechaSub` vacío o todavía no pasado. Las compras vencidas, inactivas o que aún no empiezan no cuentan.
2. **Cursos que cubre una compra:**
   - Con `accesoTodosCurso = true`, todos los cursos activos y publicados.
   - Si no, los cursos que aparecen en `listaCursoSecciones`.
3. **Secciones incluidas de un curso:**
   - Todas, si la compra tiene `accesoTodosSecciones = true` o `"todasSecciones": true` para ese curso en la lista.
   - Si no, solo las que aparecen en `"secciones"`.
4. **Varias compras sobre el mismo curso suman sus accesos.** `finAcceso` es el fin más lejano entre ellas, y `null` si alguna no tiene fin.
5. **Cursos inactivos o no publicados no se muestran**, aunque estén comprados.

### Formato de `listaCursoSecciones` (para el admin de compras)

El campo `listaCursoSecciones` de `POST/PUT /api/curso/detalles-compra` debe guardarse como **JSON en texto**:

```json
[
  { "idCurso": "uuid-curso-1", "todasSecciones": true },
  { "idCurso": "uuid-curso-2", "todasSecciones": false, "secciones": ["uuid-seccion-a", "uuid-seccion-b"] }
]
```

- En el body va como string: `"listaCursoSecciones": "[{\"idCurso\":\"…\",\"todasSecciones\":true}]"` (usar `JSON.stringify(lista)`).
- Los ids salen del combo `GET /api/curso/detalles-compra/combo-cursos`, que ya devuelve cada curso con sus secciones.
- Si el texto no es un JSON válido, la compra no da acceso a ningún curso por lista (no da error). Con `accesoTodosCurso = true` la lista no hace falta.

---

## Lo que aún no existe

Estos elementos del diseño **no tienen datos en el backend todavía**: dejarlos con mock, ocultos o en cero.

| Elemento del diseño | Estado |
|---|---|
| Tarjeta "Continúa donde te quedaste" | Requiere la tabla de progreso: pendiente |
| "36 % completado", "5 de 14 lecciones", barras de progreso | Requiere la tabla de progreso: pendiente |
| Pestañas "En curso" / "Completados" | Dependen del porcentaje. Por ahora mostrar todos en "En curso" o solo "Todos" |
| Varias lecciones por sección | No hay lecciones: cada sección es una lección |
| Duración del video y "Quedan 8 min" | Pendiente |
| Recursos descargables | Pendiente |
| Explorar cursos / Certificados | Siguiente etapa |

## Correspondencia con el prototipo

| Prototipo (`data/alumno.mock.ts`) | Dato real |
|---|---|
| `ALUMNO_DEMO` | `alumno` |
| `CURSOS_MOCK[]` (resumen) | `cursos[]` |
| `CURSOS_MOCK[].secciones[]` | `cursos[].secciones[]` (cada sección = una lección) |
| `ILeccion.video` | `cursos[].secciones[].urlVideo` |
| `PROGRESO_MOCK` | Sigue en mock (pendiente) |

---

# `GET /api/alumno/cursos`: "Explorar cursos"

Catálogo con **todos los cursos activos y publicados**, aunque el alumno no los haya comprado. Requiere `Authorization: Bearer <token>`. No recibe parámetros: el alumno sale del token (para `tieneAcceso`).

**Respuesta `200`:**
```json
[
  {
    "idCurso": "8a1c…",
    "titulo": "Revit desde cero",
    "slug": "revit-desde-cero",
    "descripcionCorta": "Modela tu primer proyecto BIM",
    "descripcion": "Curso completo de Revit…",
    "imagenUrl": "https://pub-….r2.dev/cursos/8a1c…/portada-….webp",
    "videoPromoUrl": "https://customer-….cloudflarestream.com/…/iframe",
    "duracionTotalMin": 320,
    "categoria": "BIM",
    "categoriaIconoUrl": "https://…/bim.png",
    "nivel": "Básico",
    "instructor": "Lucía Ramos Vega",
    "instructorFotoUrl": "https://…/lucia.jpg",
    "tieneAcceso": true,
    "totalSecciones": 2,
    "secciones": [
      { "idSeccion": "cf21…", "titulo": "Intro", "descripcion": "Qué vas a aprender", "imagenUrl": null, "orden": 1 },
      { "idSeccion": "058e…", "titulo": "Muros", "descripcion": null, "imagenUrl": "https://pub-….r2.dev/…/secciones/….jpg", "orden": 2 }
    ]
  }
]
```

| Campo | Tipo | Descripción |
|---|---|---|
| `idCurso` | uuid | |
| `titulo` / `slug` | string | |
| `descripcionCorta` / `descripcion` | string \| null | Resumen y descripción completa |
| `imagenUrl` | string \| null | Portada |
| `videoPromoUrl` | string \| null | Video de presentación (`<iframe>`). `null` si no hay video o aún se procesa |
| `duracionTotalMin` | number | Minutos |
| `categoria` / `categoriaIconoUrl` | string \| null | |
| `nivel` | string \| null | |
| `instructor` / `instructorFotoUrl` | string \| null | |
| `tieneAcceso` | boolean | `true`: "Ir al curso". `false`: "Comprar" |
| `totalSecciones` | number | Secciones activas |
| `secciones[]` | array | Temario **sin videos**: `idSeccion`, `titulo`, `descripcion`, `imagenUrl`, `orden` |

- Cursos ordenados por título; secciones por `orden` (incluye todas, compradas o no).
- Sin cursos publicados: `[]`.
- Errores: `401` → redirigir a login.
