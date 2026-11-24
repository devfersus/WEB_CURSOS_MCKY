<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>Secciones del curso</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&amp;family=Space+Grotesk:wght@500;600;700&amp;display=swap" rel="stylesheet">
<style>
body{margin:0;background:#F4F5F7}
a{color:#2648C9}a:hover{color:#1A3497}
input,textarea,button{font:inherit;color:inherit}
.f{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:600;color:#2D3442}
.f input,.f textarea{font-weight:400;font-size:14px;border:1px solid #D5D9E1;border-radius:10px;padding:10px 12px;min-height:44px;box-sizing:border-box;background:#FFFFFF;width:100%}
.h{font-weight:400;font-size:12px;color:#5B6270}
</style>
</helmet>
<div style="min-height: 100vh; font-family: Inter, system-ui, sans-serif; color: #14181F; background: #F4F5F7; padding: 32px 40px; box-sizing: border-box">
  <div style="max-width: 1240px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px">
    <header style="background: #FFFFFF; border: 1px solid #E3E6EC; border-radius: 14px; padding: 20px 24px; display: flex; flex-wrap: wrap; gap: 20px; align-items: center">
      <div aria-hidden="true" style="width: 112px; height: 72px; border-radius: 10px; background: #D9D3F2; flex: none"></div>
      <div style="flex: 1 1 320px; min-width: 0">
        <a href="Main.dc.html" style="font-size: 13px; text-decoration: none">← Cursos</a>
        <h1 style="margin: 4px 0 0; font-family: 'Space Grotesk', sans-serif; font-size: 28px; font-weight: 600">Revit desde cero</h1>
        <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; font-size: 12px">
          <span style="font-weight: 600; padding: 3px 10px; border-radius: 999px; background: #EEF1F6">BIM</span>
          <span style="font-weight: 600; padding: 3px 10px; border-radius: 999px; background: #EEF1F6">Básico</span>
          <span style="font-weight: 600; padding: 3px 10px; border-radius: 999px; background: #E3F4EA; color: #1C6B3D">● Publicado</span>
          <span style="color: #5B6270; padding: 3px 0">Lucía Ramos Vega · 10 h</span>
        </div>
      </div>
      <nav aria-label="Pestañas del curso" style="display: flex; gap: 4px; background: #F4F5F7; padding: 4px; border-radius: 10px">
        <a href="CursoForm.dc.html" style="padding: 10px 16px; border-radius: 8px; font-size: 14px; font-weight: 600; color: #5B6270; text-decoration: none">Datos del curso</a>
        <a href="#" aria-current="page" style="padding: 10px 16px; border-radius: 8px; font-size: 14px; font-weight: 600; background: #FFFFFF; color: #14181F; text-decoration: none; box-shadow: 0 1px 2px rgba(20,24,31,0.08)">Secciones</a>
      </nav>
    </header>

    <div style="display: flex; flex-wrap: wrap; gap: 24px; align-items: flex-start">
      <section style="flex: 999 1 560px; min-width: 0; background: #FFFFFF; border: 1px solid #E3E6EC; border-radius: 14px; overflow: hidden">
        <div style="padding: 18px 20px; border-bottom: 1px solid #E3E6EC; display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 8px">
          <h2 style="margin: 0; font-family: 'Space Grotesk', sans-serif; font-size: 18px; font-weight: 600">Secciones ({{ total }})</h2>
          <code style="font-size: 12px; color: #5B6270">GET /api/curso/secciones/listar?idCurso=…</code>
        </div>
        <ol style="list-style: none; margin: 0; padding: 0">
          <sc-for list="{{ secciones }}" as="s" hint-placeholder-count="4">
            <li style="display: flex; gap: 16px; align-items: flex-start; padding: 16px 20px; border-top: 1px solid #EDEFF3">
              <div style="width: 36px; height: 36px; border-radius: 10px; background: #EEF2FE; color: #2648C9; font-family: 'Space Grotesk', sans-serif; font-weight: 700; display: flex; align-items: center; justify-content: center; flex: none">{{ s.orden }}</div>
              <div style="flex: 1; min-width: 0">
                <div style="font-weight: 600; font-size: 15px">{{ s.titulo }}</div>
                <div style="font-size: 13px; color: #5B6270; margin-top: 2px">{{ s.descripcion }}</div>
              </div>
              <div style="display: flex; gap: 12px; white-space: nowrap; font-size: 13px; font-weight: 600">
                <button type="button" onClick="{{ s.editar }}" style="background: none; border: 0; color: #2648C9; cursor: pointer; padding: 0">Editar</button>
                <button type="button" onClick="{{ s.quitar }}" style="background: none; border: 0; color: #B3261E; cursor: pointer; padding: 0">Desactivar</button>
              </div>
            </li>
          </sc-for>
        </ol>
      </section>

      <aside style="flex: 1 1 320px; max-width: 400px; background: #FFFFFF; border: 1px solid #E3E6EC; border-radius: 14px; padding: 24px; display: flex; flex-direction: column; gap: 16px">
        <h2 style="margin: 0; font-family: 'Space Grotesk', sans-serif; font-size: 18px; font-weight: 600">{{ formTitle }}</h2>
        <label class="f">Título *
          <input type="text" value="{{ titulo }}" onChange="{{ onTitulo }}" maxlength="100" placeholder="Ej. Familias paramétricas">
          <span class="h">Máx. 100 · único</span>
        </label>
        <label class="f">Descripción
          <textarea rows="3" value="{{ desc }}" onChange="{{ onDesc }}" maxlength="500" style="resize: vertical"></textarea>
          <span class="h" style="text-align: right">{{ descLen }}/500</span>
        </label>
        <label class="f">Orden *
          <input type="number" min="1" value="{{ orden }}" onChange="{{ onOrden }}">
          <span class="h">Entero mayor que 0</span>
        </label>
        <label style="display: flex; gap: 10px; align-items: center; font-size: 14px; font-weight: 600; min-height: 44px">
          <input type="checkbox" checked style="width: 18px; height: 18px; accent-color: #2F5BEA"> Activo
        </label>
        <sc-if value="{{ hayError }}" hint-placeholder-val="{{ false }}">
          <div role="alert" style="font-size: 13px; color: #7A1F17; background: #FDECEA; border: 1px solid #F3B9B3; border-radius: 8px; padding: 10px 12px">{{ error }}</div>
        </sc-if>
        <button type="button" onClick="{{ guardar }}" style="min-height: 44px; border-radius: 10px; border: 0; background: #2F5BEA; color: #FFFFFF; font-weight: 600; font-size: 14px; cursor: pointer">{{ btn }}</button>
        <p class="h" style="margin: 0">POST /api/curso/secciones · PUT ?id= al editar. Hoy el backend responde 500 en errores de validación: mostrar mensaje genérico.</p>
      </aside>
    </div>
  </div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1440,"height":980}}'>
class Component extends DCLogic {
  constructor(p) {
    super(p);
    this.state = {
      items: [
        { id: 1, orden: 1, titulo: 'Introducción a Revit', descripcion: 'Interfaz, plantillas y configuración del proyecto.' },
        { id: 2, orden: 2, titulo: 'Muros, pisos y techos', descripcion: 'Elementos de modelado básico y sus propiedades de tipo.' },
        { id: 3, orden: 3, titulo: 'Puertas, ventanas y escaleras', descripcion: 'Componentes cargables y ubicación en planta.' },
        { id: 4, orden: 4, titulo: 'Planos y láminas', descripcion: 'Vistas, cortes, etiquetado y exportación a PDF.' }
      ],
      editId: null, titulo: '', desc: '', orden: 5, error: ''
    };
  }
  guardar() {
    const s = this.state;
    const t = s.titulo.trim(); const o = Number(s.orden);
    if (!t) return this.setState({ error: 'No se pudo guardar la sección. Revisa que el título no esté vacío.' });
    if (!(o > 0)) return this.setState({ error: 'No se pudo guardar la sección. El orden debe ser mayor que 0.' });
    if (s.items.some((i) => i.id !== s.editId && i.titulo.toLowerCase() === t.toLowerCase())) return this.setState({ error: 'No se pudo guardar la sección. Ya existe una con ese título.' });
    let items;
    if (s.editId) items = s.items.map((i) => i.id === s.editId ? { ...i, titulo: t, descripcion: s.desc.trim(), orden: o } : i);
    else items = s.items.concat({ id: Date.now(), titulo: t, descripcion: s.desc.trim(), orden: o });
    items = items.slice().sort((a, b) => a.orden - b.orden);
    this.setState({ items, editId: null, titulo: '', desc: '', orden: items.length + 1, error: '' });
  }
  renderVals() {
    const s = this.state;
    return {
      total: s.items.length,
      secciones: s.items.map((i) => ({ ...i,
        editar: () => this.setState({ editId: i.id, titulo: i.titulo, desc: i.descripcion, orden: i.orden, error: '' }),
        quitar: () => this.setState({ items: s.items.filter((x) => x.id !== i.id) }) })),
      titulo: s.titulo, desc: s.desc, orden: s.orden, descLen: s.desc.length,
      onTitulo: (e) => this.setState({ titulo: e.target.value }),
      onDesc: (e) => this.setState({ desc: e.target.value }),
      onOrden: (e) => this.setState({ orden: e.target.value }),
      hayError: !!s.error, error: s.error,
      formTitle: s.editId ? 'Editar sección' : 'Nueva sección',
      btn: s.editId ? 'Guardar cambios' : 'Agregar sección',
      guardar: () => this.guardar()
    };
  }
}
</script>
</body>
</html>
