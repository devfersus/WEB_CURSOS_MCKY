import { useActionState, useState } from 'react';
import Box from '@mui/material/Box';
import LinearProgress from '@mui/material/LinearProgress';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import type { IUsuario } from '../interface/IUsuario.interface';
import type { IPermisoCombo } from '../../Permiso/interface/IPermiso.interface';
import { createUsuarioForm } from '../api/getUsuarios.action';

interface Props {
    permisosCombo: IPermisoCombo[];
    onAddUsuario : (usuario: IUsuario) => void;
    onCancel?    : () => void;
}

export const AddUsuarioForm = ({ permisosCombo, onAddUsuario, onCancel }: Props) => {
    const [permisoId, setPermisoId] = useState('');

    const [_state, formAction, isPending] = useActionState(
        async (prevState: unknown, queryData: FormData) => {
            const usuario = await createUsuarioForm(prevState, queryData);
            onAddUsuario(usuario);
        },
        null
    );

    return (
        <Box
            component="form"
            action={formAction}
            sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}
        >
            {isPending && <LinearProgress sx={{ borderRadius: 1 }} />}

            <TextField
                name="codigo"
                label="Código"
                fullWidth
                autoFocus
                variant="outlined"
                inputProps={{ maxLength: 10 }}
            />
            <TextField
                name="dni"
                label="DNI"
                required
                fullWidth
                variant="outlined"
                inputProps={{ maxLength: 15 }}
            />
            <TextField
                name="nombre"
                label="Nombre"
                required
                fullWidth
                variant="outlined"
            />
            <TextField
                name="apellidoPaterno"
                label="Apellido Paterno"
                required
                fullWidth
                variant="outlined"
            />
            <TextField
                name="apellidoMaterno"
                label="Apellido Materno"
                fullWidth
                variant="outlined"
            />
            <TextField
                name="email"
                label="Email"
                type="email"
                required
                fullWidth
                variant="outlined"
            />
            <TextField
                name="contraseña"
                label="Contraseña"
                type="password"
                required
                fullWidth
                variant="outlined"
            />

            <FormControl fullWidth variant="outlined">
                <InputLabel>Permiso</InputLabel>
                <Select
                    name="permisoId"
                    label="Permiso"
                    value={permisoId}
                    onChange={(e) => setPermisoId(e.target.value)}
                >
                    <MenuItem value=""><em>Sin permiso</em></MenuItem>
                    {permisosCombo.map((p) => (
                        <MenuItem key={p.id} value={p.id}>{p.descripcion}</MenuItem>
                    ))}
                </Select>
            </FormControl>

            <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                <Button type="submit" variant="contained" disabled={isPending}>
                    Agregar
                </Button>
                {onCancel && (
                    <Button
                        type="button"
                        variant="outlined"
                        color="inherit"
                        onClick={onCancel}
                        disabled={isPending}
                    >
                        Cancelar
                    </Button>
                )}
            </Box>
        </Box>
    );
};
