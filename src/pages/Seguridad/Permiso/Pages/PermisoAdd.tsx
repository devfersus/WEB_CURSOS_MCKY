import { useActionState, useState } from 'react';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import { createPermisoForm } from '../api/getPermisos.action';

interface Props {
  onAddPermiso: () => void;
  onCancel?: () => void;
}

export const AddPermisoForm = ({ onAddPermiso, onCancel }: Props) => {
  const [esAdministrador, setEsAdministrador] = useState(false);

  const [_state, formAction, isPending] = useActionState(
    async (prevState: unknown, queryData: FormData) => {
      await new Promise((r) => setTimeout(r, 4000));
      await createPermisoForm(prevState, queryData);
      onAddPermiso();
    },
    null
  );

  return (
    <Box component="form" action={formAction} sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
      {isPending && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <CircularProgress size={20} />
          <Typography variant="body2" color="text.secondary">Procesando...</Typography>
        </Box>
      )}
      <TextField
        label="Descripción"
        name="descripcion"
        fullWidth
        required
        autoFocus
      />

      <input type="hidden" name="esAdministrador" value={esAdministrador ? 'true' : 'false'} />
      <FormControlLabel
        control={
          <Checkbox
            checked={esAdministrador}
            onChange={(e) => setEsAdministrador(e.target.checked)}
            color="warning"
          />
        }
        label="Es Administrador (acceso total)"
      />

      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
        <Button
          type="submit"
          variant="contained"
          disabled={isPending}
        >
          Agregar Permiso
        </Button>
        {onCancel && (
          <Button type="button" variant="outlined" color="inherit" onClick={onCancel} disabled={isPending}>
            Cancelar
          </Button>
        )}
      </Box>
    </Box>
  );
};
