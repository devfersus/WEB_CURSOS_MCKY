import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import type { ILoginCredentials } from '../interface/IAuth.interface';
import { useAuth } from '../hooks/useAuth';
import { CampoTexto } from '../../../../shared/ui/ui';
import { tokens } from '../../../../shared/theme/theme';
import logoCompleto from '../../../../assets/logo-tio-micky-completo.png';

interface Props {
  onLoginSuccess: () => void;
}

export const LoginPage = ({ onLoginSuccess }: Props) => {
  const { login, isLoading, error } = useAuth();

  const [email,      setEmail]      = useState('');
  const [contraseña, setContraseña] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const credentials: ILoginCredentials = { email, contraseña };
    const success = await login(credentials);
    if (success) {
      onLoginSuccess();
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: tokens.bg, p: 3 }}>
      <Paper variant="outlined" sx={{ width: '100%', maxWidth: 400, p: { xs: 3, sm: 4 } }}>
        <Box component="img" src={logoCompleto} alt="El Tío Micky" sx={{ display: 'block', width: 160, height: 160, mx: 'auto', mt: -1 }} />
        <Typography component="h1" variant="h1" sx={{ mt: 2 }}>Inicia sesión</Typography>
        <Typography variant="body2" sx={{ color: tokens.text2, mt: 0.5 }}>
          Ingresa con tu correo y contraseña para continuar.
        </Typography>

        <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5, mt: 3 }}>
          <CampoTexto
            label="Correo electrónico"
            type="email"
            autoComplete="email"
            placeholder="nombre@empresa.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
          />
          <CampoTexto
            label="Contraseña"
            type="password"
            autoComplete="current-password"
            value={contraseña}
            onChange={(e) => setContraseña(e.target.value)}
            required
          />

          {error && <Alert severity="error">{error}</Alert>}

          <Button type="submit" variant="contained" fullWidth disabled={isLoading}>
            {isLoading ? <CircularProgress size={20} color="inherit" /> : 'Iniciar sesión'}
          </Button>
        </Box>
      </Paper>
    </Box>
  );
};
