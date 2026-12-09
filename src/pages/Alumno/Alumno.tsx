import { Navigate, Route, Routes } from 'react-router-dom';
import Paper from '@mui/material/Paper';
import { ThemeProvider } from '@mui/material/styles';
import { alumnoTema } from './theme/alumnoTema';
import { EstadoVacio } from '../../shared/ui/ui';
import { AlumnoProvider } from './context/AlumnoProvider';
import { LayoutAlumno } from './components/AlumnoUi';
import { MisCursos } from './Pages/MisCursos';
import { CursoLeccion } from './Pages/CursoLeccion';
import { ExplorarCursos } from './Pages/ExplorarCursos';
import { FichaCurso } from './Pages/FichaCurso';

/**
 * Módulo Alumno (ver API_ALUMNO.md). Datos: GET /api/alumno/mis-cursos.
 *   /alumno                              → Mis cursos
 *   /alumno/curso/:idCurso[/:idLeccion]  → Reproductor de lecciones
 *   /alumno/explorar                     → Catálogo (GET /api/alumno/cursos)
 *   /alumno/explorar/:idCurso            → Ficha del curso: presentación, temario, Ir al curso / Comprar
 *   /alumno/certificados                 → pendiente
 */
export default function Alumno() {
    return (
        <ThemeProvider theme={alumnoTema}>
        <AlumnoProvider>
            <Routes>
                <Route index element={<LayoutAlumno><MisCursos /></LayoutAlumno>} />
                <Route path="curso/:idCurso/:idLeccion?" element={<CursoLeccion />} />
                <Route path="explorar" element={<LayoutAlumno><ExplorarCursos /></LayoutAlumno>} />
                <Route path="explorar/:idCurso" element={<LayoutAlumno><FichaCurso /></LayoutAlumno>} />
                <Route path="certificados" element={<LayoutAlumno><Proximamente titulo="Certificados" /></LayoutAlumno>} />
                <Route path="*" element={<Navigate to="/alumno" replace />} />
            </Routes>
        </AlumnoProvider>
        </ThemeProvider>
    );
}

const Proximamente = ({ titulo }: { titulo: string }) => (
    <Paper variant="outlined">
        <EstadoVacio titulo={`${titulo}: próximamente`} texto="Esta pantalla aún no forma parte del prototipo." />
    </Paper>
);
