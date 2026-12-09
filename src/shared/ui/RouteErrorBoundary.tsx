import { Component, type ErrorInfo, type ReactNode } from 'react';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import { mensajeError } from '../api/errores';
import { tokens } from '../theme/theme';

interface Props {
    children  : ReactNode;
    onReintentar: () => void;
}

interface State {
    error: unknown;
}

/**
 * Error de una sola pantalla (p. ej. falla su /listar): muestra el motivo y "Reintentar"
 * sin tumbar el resto de la aplicación ni el menú.
 */
export class RouteErrorBoundary extends Component<Props, State> {
    state: State = { error: null };

    static getDerivedStateFromError(error: unknown): State {
        return { error };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error(error, info.componentStack);
    }

    render() {
        if (this.state.error === null) return this.props.children;
        return (
            <Paper variant="outlined" sx={{ p: 3, maxWidth: 560 }}>
                <Typography variant="h3" component="h2">No se pudo cargar esta pantalla</Typography>
                <Typography variant="body2" sx={{ color: tokens.text2, mt: 1 }}>
                    {mensajeError(this.state.error, 'El servidor no respondió correctamente. Inténtalo nuevamente en unos segundos.')}
                </Typography>
                <Box sx={{ mt: 2.5 }}>
                    <Button variant="contained" onClick={() => { this.setState({ error: null }); this.props.onReintentar(); }}>
                        Reintentar
                    </Button>
                </Box>
            </Paper>
        );
    }
}
