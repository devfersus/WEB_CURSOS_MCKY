# Handoff UI — Micky · Mantenimiento de Cursos

Diseño de referencia para implementar en el front las pantallas del módulo **CURSO**.
La especificación del backend está en `API_CURSO.md` (colócala en esta misma carpeta). Si algo del diseño contradice la API, **manda la API**.

## Archivos

| Archivo | Pantalla | Ruta sugerida |
|---|---|---|
| `Main.dc.html` | Listado de cursos | `/maestros/cursos` |
| `CursoForm.dc.html` | Registrar / editar curso | `/maestros/cursos/nuevo` y `/maestros/cursos/:id` |
| `Secciones.dc.html` | Secciones de un curso | `/maestros/cursos/:id/secciones` |
| `Guia.dc.html` | Guía UI (estándares visuales) | — (referencia) |

Los `.dc.html` son prototipos: el HTML dentro de `<x-dc>` es el marcado y los estilos reales; el `<script type="text/x-dc">` tiene lógica de ejemplo con datos de muestra. **No copiar el runtime** (`support.js`, `<x-dc>`, `{{ }}`, `<sc-for>`, `<sc-if>`): traducirlo a componentes del framework del proyecto (`<sc-for>` = bucle, `<sc-if>` = condicional, `{{ x }}` = binding). Los datos (Revit, AutoCAD, instructores…) son de muestra: reemplazar por la API.

## Estándares (ver `Guia.dc.html`)

**Tipografía:** solo **Inter**. 24/600 título de página · 18/600 título de diálogo · 16/600 título de tarjeta · 14/500 etiquetas, botones, menú · 14/400 texto y celdas · 12/400 ayudas, contadores, fechas (#6B7280).

**Color — neutros + un solo acento:**

| Token | Hex | Uso |
|---|---|---|
| text | `#111827` | Títulos y texto principal |
| text-2 | `#4B5563` | Subtítulos, descripciones |
| text-3 | `#6B7280` | Ayudas, cabeceras de tabla, ruta |
| border | `#E5E7EB` | Tarjetas, divisores |
| border-input | `#D1D5DB` | Inputs, botón secundario |
| bg | `#F7F8FA` | Fondo de la app |
| surface | `#FFFFFF` | Tarjetas, menú lateral |
| accent | `#2563EB` (hover `#1D4ED8`) | Botón principal, enlaces, foco, ítem activo (fondo `#EFF4FF`) |
| success | `#16A34A` | Punto “Publicado” |
| error | `#B91C1C` (borde campo `#DC2626`, fondo aviso `#FEF2F2`) | Errores, acción destructiva |
| warning | `#B45309` | Texto “(inactivo)” |

**Botones** (44px alto, radio 8, 14/500):
- **Principal** azul — una sola por pantalla.
- **Secundario** blanco con borde — Cancelar, Quitar filtros.
- **Terciario** sin fondo (hover `#F3F4F6`) — acciones por fila (Editar, ⋯).
- **Destructivo** `#B91C1C` — solo dentro del diálogo de confirmación.

**Campos:** etiqueta arriba (14/500); se marca “(opcional)”, no el obligatorio; error debajo del campo (12/500 rojo) + borde rojo; foco con outline azul 2px.

**Estados:** punto de 8px + texto (Publicado verde, Borrador gris). Nunca etiquetas de color.

**Espaciado:** escala 4 · 8 · 12 · 16 · 24 · 32 · 40. Tarjetas: padding 24, radio 8, borde, sin sombra. Página: 32/40. Entre tarjetas 24, entre campos 20.

**Reglas:** mismo menú lateral y ruta en todas las pantallas · una acción principal por pantalla · azul solo para lo clicable/activo · desactivar siempre confirma · nada de endpoints ni códigos en la UI · toda lista vacía dice qué hacer.

## Pantalla 1 — Listado (`Main.dc.html`)
- Ruta “Maestros / Cursos”, título + subtítulo, botón principal **Nuevo curso**.
- Barra: búsqueda por título + selects Categoría, Nivel, Estado (filtrado en cliente).
- Tabla: Curso (título + slug), Categoría, Nivel, Instructor, Duración (“X h Y min”), Estado (punto + texto + fecha), acciones **Editar** + menú **⋯** (Gestionar secciones, Desactivar curso).
- Desactivar abre diálogo de confirmación → `GET ?id=` → `PUT ?id=` con `activo:false` → recargar `/listar`.
- Estado vacío con botón “Quitar filtros”. Pie: “Mostrando N de M cursos activos”.
- Datos: `GET /api/curso/cursos/listar` + los tres `/combo` para traducir ids a nombres; id ausente → “(inactivo)”.

## Pantalla 2 — Formulario (`CursoForm.dc.html`)
Una columna (máx. 800px), tarjetas en orden de llenado:
1. **Información básica:** Título (contador /100), Dirección web/slug (prefijo `micky.pe/cursos/`, se genera del título hasta que el usuario lo edite), Categoría · Nivel · Instructor (selects desde `/combo`).
2. **Descripción:** Resumen (opcional, /300), Descripción completa (opcional).
3. **Imagen y video:** URLs opcionales.
4. **Publicación:** Duración en minutos (muestra equivalente en horas), switch Publicar curso, switch Curso activo.
- Barra de acciones fija al pie: Cancelar (secundario) + Guardar curso (principal).
- Al guardar con errores: aviso superior “No se pudo guardar. Revisa N campos” + error bajo cada campo. 409 del backend → error bajo Título o Slug según `detail`. Éxito: aviso verde con “Agregar secciones” y “Volver al listado”.
- Editar: si categoría/nivel/instructor está inactivo, mostrar “Nombre (inactivo)” y exigir uno activo. `fechaPublicacion` solo lectura. Strings vacíos → `null`. Nunca enviar auditoría.

Slug:
```js
t.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')
```

## Pantalla 3 — Secciones (`Secciones.dc.html`)
- Ruta “Cursos / {título}”, título del curso, línea de datos (categoría · nivel · instructor · duración · estado).
- Pestañas subrayadas: Datos generales | **Secciones (N)**.
- Lista ordenada por `orden`: número, título, descripción, **Editar** + ⋯ (Desactivar sección → confirmación). La fila en edición se resalta (`#F5F8FF`).
- Panel lateral: Título, Descripción (opcional, /500), Posición (≥1, sugerir siguiente). Botón principal “Agregar sección” / “Guardar cambios” (+ Cancelar al editar).
- API: `GET /api/curso/secciones/listar?idCurso=`, `POST`, `PUT ?id=`. El backend hoy responde 500 en validaciones: validar en cliente y mostrar mensaje genérico.
