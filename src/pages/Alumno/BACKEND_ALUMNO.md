# Módulo ALUMNO: qué necesita el front del backend

Propuesta de datos y endpoints para que el prototipo del módulo Alumno (`/alumno`) deje de usar datos de prueba (`data/alumno.mock.ts`).

> **Estado (etapa 1):** ya está implementado y conectado `GET /api/alumno/mis-cursos` (ver `API_ALUMNO.md`), con cada sección como una lección. **Sigue pendiente:** lecciones (punto 0), progreso (3.4, 3.5, "Continúa donde te quedaste", porcentajes), duraciones, recursos (3.6) y URLs de video firmadas.

**Cómo usar este documento:** el backend implementa lo que aquí se pide (puede cambiar nombres o rutas), y devuelve un `.md` con la especificación final con el mismo formato de `ux/API_CURSO.md`. El front se adapta a esa especificación.

---

## 0. Decisión previa: ¿lecciones dentro de las secciones?

El diseño muestra **secciones con varias lecciones**, y **cada lección tiene su propio video**, duración, descripción y recursos. Hoy en el backend el video está en la **sección** (`mky_seccion.video`).

| Opción | Qué implica | Recomendación |
|---|---|---|
| **A. Nueva tabla `mky_leccion`** | El video, la duración, la descripción y los recursos pasan a la lección. La sección queda como agrupador. | **Recomendada**: es lo que muestra el diseño. |
| B. Seguir con el video en la sección | Cada sección se muestra como una sola lección. El panel lateral pierde el nivel de lecciones. | Solo si no habrá más de un video por sección. |

El resto de este documento asume la **opción A**. Con la opción B, donde dice "lección" léase "sección" y se omiten las rutas de lecciones del admin.

Si se elige A, el admin también necesita un CRUD de lecciones (dentro de cada sección), igual al de secciones, y la subida de video a Cloudflare pasa a hacerse por lección (`/api/curso/videos/leccion/...`).

---

## 1. Modelo de datos sugerido

### `mky_leccion` (nueva)
| Columna | Tipo | Notas |
|---|---|---|
| `id_leccion` | uuid PK | |
| `id_seccion` | uuid FK | |
| `titulo` | varchar(150) | Obligatorio. Único dentro de la sección |
| `descripcion` | text | Opcional. Párrafos separados por salto de línea |
| `orden` | int | > 0 |
| `duracion_seg` | int | La toma el backend de Cloudflare cuando el video queda `LISTO` |
| `video_uid` / `video_estado` / `video_url` | | Igual que hoy en sección (Cloudflare Stream) |
| `activo` | bool | |
| auditoría | | Como el resto de tablas |

### `mky_leccion_recurso` (nueva): archivos descargables de la lección
| Columna | Tipo | Notas |
|---|---|---|
| `id_recurso` | uuid PK | |
| `id_leccion` | uuid FK | |
| `nombre` | varchar(200) | Nombre de archivo que ve el alumno, ej. `Vivienda_muros.rvt` |
| `extension` | varchar(10) | `PDF`, `RVT`, `DWG`, `ZIP`… |
| `tamano_bytes` | bigint | |
| `ruta_almacen` | varchar(500) | Clave en R2 / S3 / disco: **nunca se envía al front** |
| `orden` | int | |
| `activo` | bool | |

### `mky_progreso_leccion` (nueva): progreso por alumno
| Columna | Tipo | Notas |
|---|---|---|
| `id_usuario` | uuid | PK compuesta (`id_usuario`, `id_leccion`) |
| `id_leccion` | uuid | |
| `completada` | bool | |
| `fecha_completada` | timestamp? | |
| `posicion_seg` | int | Segundo donde se quedó |
| `fecha_ultima_vista` | timestamp | Para "Continúa donde te quedaste" |

### Lo que ya existe y se reutiliza
- `mky_curso`: título, `imagenUrl` (portada de la tarjeta), categoría, nivel e instructor.
- `mky_seccion`: título y orden.
- **Detalle de compra** (`/api/curso/detalles-compra`): define a qué cursos y secciones tiene acceso el alumno (`accesoTodosCurso`, `accesoTodosSecciones`, `listaCursoSecciones`) y hasta cuándo (`inicioFechaSub`, `finFechaSub`, `activo`).

---

## 2. Reglas de negocio (las aplica el backend)

1. **El alumno sale del token** (claim `codigo` / id de usuario). Ningún endpoint recibe `idUsuario`.
2. **Acceso a un curso:** el alumno tiene al menos un detalle de compra activo, vigente hoy (`inicioFechaSub <= hoy`) y que incluye el curso, ya sea por `accesoTodosCurso` o porque el curso aparece en `listaCursoSecciones`.
3. **Sección incluida:** `accesoTodosSecciones`, o `todasSecciones` del curso en `listaCursoSecciones`, o el id de la sección está en `secciones`. Si varias compras cubren el curso, se suman.
4. **Fin de acceso del curso (`finAcceso`):** el `finFechaSub` más lejano entre las compras que lo cubren. Si alguna no tiene fin, el valor es `null`.
5. **Acceso vencido:** `finAcceso < hoy`. El curso **sí** se lista (con `vencido: true`), pero no se pueden ver sus lecciones (403).
6. **Lección disponible para ver:** la sección está incluida, el curso no está vencido y el video está `LISTO`.
7. **Porcentaje del curso:** `round(lecciones completadas / total de lecciones activas del curso × 100)`. El total **incluye** las lecciones de secciones no incluidas, como en el diseño ("5 de 14 lecciones").
8. **Solo cuentan los registros activos** (curso publicado y activo, sección y lección activas).
9. **El video nunca se entrega si no hay acceso.** Recomendado: Cloudflare Stream con `requireSignedURLs` y token firmado de corta duración (1–2 h) generado por el backend.

---

## 3. Endpoints que necesita el front

Base `/api/alumno`. Todos requieren `Authorization: Bearer <token>`, devuelven JSON en camelCase y usan errores ProblemDetails como el resto.

### 3.1 `GET /api/alumno/mis-cursos`: pantalla "Mis cursos"

Una sola llamada para toda la pantalla: saludo, tarjeta "Continúa donde te quedaste" y tarjetas.

```json
{
  "alumno": { "nombre": "Jorge", "iniciales": "JH" },
  "continuar": {
    "idCurso": "uuid",
    "tituloCurso": "Revit desde cero",
    "idLeccion": "uuid",
    "tituloLeccion": "Muros compuestos y capas",
    "numSeccion": 2,
    "numLeccion": 3,
    "posicionSeg": 252,
    "duracionSeg": 750
  },
  "cursos": [
    {
      "idCurso": "uuid",
      "titulo": "Revit desde cero",
      "slug": "revit-desde-cero",
      "imagenUrl": "https://…/portada.jpg",
      "categoria": "BIM",
      "nivel": "Básico",
      "instructor": "Lucía Ramos Vega",
      "totalLecciones": 14,
      "leccionesCompletadas": 5,
      "porcentaje": 36,
      "totalSecciones": 4,
      "seccionesIncluidas": 3,
      "finAcceso": "2027-04-15",
      "vencido": false,
      "fechaUltimaVista": "2026-12-09T10:15:00"
    }
  ]
}
```

| Campo | Uso en pantalla |
|---|---|
| `alumno.nombre` / `iniciales` | "Hola, Jorge" y el avatar "JH" |
| `continuar` | Tarjeta grande. `null` si no hay ningún curso en progreso con lección vista. Es la lección con `fecha_ultima_vista` más reciente entre los cursos no completados y no vencidos |
| `posicionSeg` / `duracionSeg` | "Quedan 8 min" y la barra sobre la miniatura |
| `imagenUrl` | Portada de la tarjeta (`null`: el front pone un color) |
| `porcentaje`, `leccionesCompletadas`, `totalLecciones` | Barra y "36 % · 5 de 14 lecciones" |
| `seccionesIncluidas` < `totalSecciones` | Texto "3 secciones incluidas" |
| `finAcceso` (`YYYY-MM-DD` o `null`) | "Acceso hasta el 15/04/2027" / "Vence en 12 días" (el front calcula los días) / "Acceso sin fecha de fin" |
| `vencido` | Botón deshabilitado "Acceso vencido" |

- Las pestañas En curso / Completados / Todos las arma el front con `porcentaje` (< 100 o = 100).
- Orden sugerido: `fechaUltimaVista` descendente y después `titulo`.

### 3.2 `GET /api/alumno/cursos/{idCurso}/contenido`: barra superior y panel "Contenido del curso"

```json
{
  "idCurso": "uuid",
  "titulo": "Revit desde cero",
  "totalLecciones": 14,
  "leccionesCompletadas": 5,
  "porcentaje": 36,
  "finAcceso": "2027-04-15",
  "vencido": false,
  "ultimaLeccion": { "idLeccion": "uuid", "posicionSeg": 252 },
  "secciones": [
    {
      "idSeccion": "uuid",
      "titulo": "Muros, pisos y techos",
      "orden": 2,
      "incluida": true,
      "duracionSeg": 3420,
      "lecciones": [
        {
          "idLeccion": "uuid",
          "titulo": "Muros compuestos y capas",
          "orden": 3,
          "duracionSeg": 750,
          "videoListo": true,
          "completada": false,
          "posicionSeg": 252
        }
      ]
    }
  ]
}
```

| Campo | Uso en pantalla |
|---|---|
| `incluida: false` | Sección con "No incluida en tu acceso" y lecciones con candado |
| `videoListo: false` | Lección con reloj y "Video en preparación" (no se puede abrir) |
| `completada` | Check verde |
| `posicionSeg` > 0 y no completada | "Te quedaste en 4:12" |
| `duracionSeg` (sección) | "2/5 · 57 min" (el front calcula 2/5 con `completada`) |
| `ultimaLeccion` | Lección que se abre al entrar sin elegir una (`null`: primera pendiente disponible) |

- Las secciones y lecciones van ordenadas por `orden`.
- Las secciones no incluidas **sí** se devuelven, con sus títulos y duraciones, para mostrarlas bloqueadas.
- `404` si el curso no existe o no está publicado. `403` si el alumno no tiene ninguna compra que lo incluya.

### 3.3 `GET /api/alumno/lecciones/{idLeccion}`: reproductor y pestañas Descripción / Recursos

```json
{
  "idLeccion": "uuid",
  "idCurso": "uuid",
  "idSeccion": "uuid",
  "titulo": "Muros compuestos y capas",
  "numSeccion": 2,
  "numLeccion": 3,
  "totalLeccionesSeccion": 5,
  "descripcion": "Aprenderás a crear muros…\n\nAl terminar tendrás listo…",
  "duracionSeg": 750,
  "urlVideo": "https://customer-xxxx.cloudflarestream.com/<token-firmado>/iframe",
  "posicionSeg": 252,
  "completada": false,
  "idLeccionAnterior": "uuid",
  "idLeccionSiguiente": "uuid",
  "recursos": [
    { "idRecurso": "uuid", "nombre": "Vivienda_muros.rvt", "extension": "RVT", "tamanoBytes": 19293798 }
  ]
}
```

- `urlVideo` es una URL **firmada** que vence pronto: el front la pide cada vez que abre la lección y no la guarda.
- `idLeccionAnterior` / `idLeccionSiguiente`: la lección **disponible** anterior y siguiente del curso, saltando las bloqueadas y las que están en preparación. `null` si no hay.
- `403` si la sección no está incluida o el acceso venció. `409` (u otro código acordado) si el video aún no está `LISTO`.

### 3.4 `PUT /api/alumno/lecciones/{idLeccion}/progreso`: guardar dónde se quedó

```json
{ "posicionSeg": 252 }
```
- `204`. Hace upsert en `mky_progreso_leccion` y actualiza `fecha_ultima_vista`.
- El front lo llama al abrir la lección, al pausar, al buscar, al salir y cada ~15 s mientras reproduce.
- Validar `0 <= posicionSeg <= duracionSeg`.

### 3.5 `PUT /api/alumno/lecciones/{idLeccion}/completada`: marcar o desmarcar

```json
{ "completada": true }
```
- `204`. El botón "Marcar como completada" y el final del video lo llaman.
- Sugerido: marcarla también en el servidor cuando `posicionSeg >= 90 %` de la duración (opcional; decidir y documentar).

### 3.6 `GET /api/alumno/recursos/{idRecurso}/descarga`: descargar recurso

- Comprueba el acceso a la lección y responde `200 { "url": "https://…firmada…" }` con una URL temporal (5–10 min) del almacén.
- `403` sin acceso.

---

## 4. Lo que el front NO necesita (por ahora)

- Las pantallas **Explorar cursos** y **Certificados** se dejan para una segunda etapa (en el prototipo dicen "Próximamente").
- Velocidad, subtítulos y pantalla completa los resuelve el reproductor de Cloudflare.
- Las cuentas (días restantes, "2/5", porcentaje de la sección, "Quedan 8 min") las hace el front con los datos de arriba.

---

## 5. Lo que necesito en el `.md` de vuelta

Para conectar el front, el `.md` que generes debería traer:

1. La **decisión del punto 0** (lecciones sí o no) y, si es sí, la API del CRUD de lecciones y de recursos para el admin (mismo formato que Secciones en `ux/API_CURSO.md`).
2. Por cada endpoint de la sección 3: **método y ruta final**, **ejemplo real de respuesta** y **tabla de campos** (tipo, si puede ser `null`).
3. **Códigos de error** de cada uno (400 / 401 / 403 / 404 / 409) y el texto de `detail` cuando aplique.
4. Cómo se entrega el video: URL firmada o pública, cuánto dura y si hay que pedirla de nuevo.
5. Formato de fechas (`YYYY-MM-DD` / `YYYY-MM-DDTHH:mm:ss`) y zona horaria usada para "hoy" en los vencimientos.
6. Cualquier campo que hayas renombrado respecto a esta propuesta.

---

## Anexo: correspondencia con el prototipo

| Prototipo (`data/alumno.mock.ts`) | Endpoint real |
|---|---|
| `ALUMNO_DEMO` | `mis-cursos` → `alumno` |
| `CURSOS_MOCK[]` (resumen) | `mis-cursos` → `cursos[]` |
| `CURSOS_MOCK[].secciones[].lecciones[]` | `cursos/{id}/contenido` |
| `ILeccion.descripcion`, `recursos`, `video` | `lecciones/{id}` |
| `PROGRESO_MOCK` | Campos `completada` / `posicionSeg` de los endpoints + `PUT progreso` / `PUT completada` |
| `AlumnoProvider` (estado en memoria) | Se reemplaza por llamadas a estos endpoints |
