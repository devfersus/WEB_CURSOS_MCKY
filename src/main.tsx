import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ThemeProvider } from '@mui/material/styles'
import CssBaseline from '@mui/material/CssBaseline'
import { theme } from './shared/theme/theme'
import DrawerDemo from './pages/main/drawer_demo/DrawerDemo.tsx'
import { ErrorBoundary } from './shared/ErrorBoundary.tsx'
import { LoginPage } from './pages/Seguridad/Auth/Pages/LoginPage.tsx'
import Alumno from './pages/Alumno/Alumno.tsx'
import { AccesoProvider } from './shared/context/AccesoContext.tsx'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    () => !!localStorage.getItem('token')
  );

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('permisoId');
    setIsAuthenticated(false);
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            isAuthenticated
              ? <Navigate to="/" replace />
              : <LoginPage onLoginSuccess={() => setIsAuthenticated(true)} />
          }
        />
        {/* Módulo Alumno: usa GET /api/alumno/mis-cursos, requiere sesión. */}
        <Route
          path="/alumno/*"
          element={isAuthenticated ? <AccesoProvider><Alumno /></AccesoProvider> : <Navigate to="/login" replace />}
        />
        <Route
          path="/*"
          element={
            isAuthenticated
              ? <AccesoProvider><DrawerDemo onLogout={handleLogout} /></AccesoProvider>
              : <Navigate to="/login" replace />
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ErrorBoundary fallback={<div>Ha ocurrido un error inesperado.</div>}>
        <App />
      </ErrorBoundary>
    </ThemeProvider>
  </StrictMode>,
)
