import React from 'react';
import axios from 'axios';
import {
	Alert, Box, Button, Checkbox, Chip, Container, FormControlLabel, MenuItem,
	Paper, Stack, TextField, Typography
} from '@mui/material';
import { ProviderProfile, ProfileUpdate } from '../data/providers';
import { updateProfile } from '../services/ProviderService';
import { useToast } from '../contexts/ToastContext';
import { useCatProveedores } from '../hooks/Catalogues/useCatProveedores';

const days = ['Domingo', 'Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado'];
const availabilityOptions = ['Disponible', 'Cerrado', 'Alta demanda', 'Pocas citas', 'Alta', 'Baja', 'Normal'];

type ScheduleDraft = {
	id?: number;
	dia_semana: number;
	enabled: boolean;
	hora_apertura: string;
	hora_cierre: string;
	disponibilidad: string;
};

type ServiceDraft = { name: string; descripcion: string; duration: string; precio: string };

type Props = {
	provider: ProviderProfile;
	onCancel: () => void;
	onSaved: (provider: ProviderProfile) => void;
};

export default function ProfileEditor({ provider, onCancel, onSaved }: Props): React.JSX.Element {
	const { showToast } = useToast();
	const { getProveedores } = useCatProveedores();
	const [categories, setCategories] = React.useState<{ id: number; name: string }[]>([]);
	const [categoria, setCategoria] = React.useState(provider.categoria?.id ?? 0);
	const [details, setDetails] = React.useState({
		nombre_comercial: provider.nombre_comercial,
		descripcion: provider.descripcion ?? '',
		direccion: provider.direccion ?? '',
		telefono: provider.telefono ?? '',
		whatsapp: provider.whatsapp ?? ''
	});
	const [services, setServices] = React.useState<ServiceDraft[]>([]);
	const [schedules, setSchedules] = React.useState<ScheduleDraft[]>(() => days.map((_, day) => {
		const existing = provider.horario?.find((schedule) => schedule.dia_semana === day);
		return {
			id: existing?.id,
			dia_semana: day,
			enabled: Boolean(existing),
			hora_apertura: existing?.hora_apertura ?? '09:00',
			hora_cierre: existing?.hora_cierre ?? '18:00',
			disponibilidad: existing?.disponibilidad || 'Disponible'
		};
	}));
	const [saving, setSaving] = React.useState(false);
	const [error, setError] = React.useState('');

	React.useEffect(() => {
		void getProveedores()
			.then((response: any) => {
				const items = Array.isArray(response) ? response : Array.isArray(response?.data) ? response.data : [];
				setCategories(items
					.map((item: any) => {
						const id = Number(item?.id);
						const name = item?.nombre ?? item?.name;
						return Number.isFinite(id) && name ? { id, name: String(name) } : null;
					})
					.filter((item: { id: number; name: string } | null): item is { id: number; name: string } => item !== null));
			})
			.catch(() => setError('No se pudieron cargar las categorias.'));
	}, []);

	const updateSchedule = (day: number, patch: Partial<ScheduleDraft>) => {
		setSchedules((current) => current.map((schedule) =>
			schedule.dia_semana === day ? { ...schedule, ...patch } : schedule
		));
	};

	const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError('');
		if (!details.nombre_comercial.trim()) {
			setError('El nombre comercial es obligatorio.');
			return;
		}
		if (!categoria) {
			setError('Selecciona una categoria.');
			return;
		}
		if (schedules.some((schedule) => schedule.enabled && schedule.hora_apertura >= schedule.hora_cierre)) {
			setError('La hora de cierre debe ser posterior a la hora de apertura.');
			return;
		}
		if (services.some((service) => !service.name.trim() || !Number.isInteger(Number(service.duration)) ||
			Number(service.duration) <= 0 || !Number.isFinite(Number(service.precio)) || Number(service.precio) <= 0)) {
			setError('Completa cada servicio con un nombre, duracion y precio validos.');
			return;
		}

		const input: ProfileUpdate = {
			...details,
			nombre_comercial: details.nombre_comercial.trim(),
			categoria,
			servicios: services.map((service) => ({
				...service, name: service.name.trim(), duration: Number(service.duration), precio: Number(service.precio)
			})),
			horarios: schedules.filter((schedule) => schedule.enabled).map(({ enabled: _enabled, ...schedule }) => schedule)
		};

		setSaving(true);
		try {
			const updated = await updateProfile(provider.id, input);
			const selectedCategory = categories.find((category) => category.id === categoria);
			onSaved({
				...provider,
				...details,
				nombre_comercial: input.nombre_comercial,
				categoria: selectedCategory ?? provider.categoria,
				...updated
			});
			showToast({ message: 'Perfil actualizado correctamente.', severity: 'success' });
		} catch (saveError: unknown) {
			const message = axios.isAxiosError<{ message?: string }>(saveError)
				? saveError.response?.data?.message
				: undefined;
			setError(message || 'No se pudo guardar el perfil. Intentalo de nuevo.');
		} finally {
			setSaving(false);
		}
	};

	return (
		<Container maxWidth="lg" sx={{ py: 6 }}>
			<Box component="form" onSubmit={handleSave}>
				<Stack spacing={3}>
					<Typography variant="h4">Editar perfil</Typography>
					{error && <Alert severity="error">{error}</Alert>}
					<Paper elevation={0} sx={{ p: 3, borderRadius: '18px' }}>
						<Stack spacing={2}>
							<Typography variant="h6">Informacion del negocio</Typography>
							<TextField label="Nombre comercial" required fullWidth disabled={saving} value={details.nombre_comercial}
								slotProps={{ htmlInput: { maxLength: 100 } }}
								onChange={(event) => setDetails({ ...details, nombre_comercial: event.target.value })} />
							<TextField select label="Categoria" required fullWidth disabled={saving} value={categoria}
								onChange={(event) => setCategoria(Number(event.target.value))}>
								{categories.map((category) => (
									<MenuItem key={category.id} value={category.id}>{category.name}</MenuItem>
								))}
							</TextField>
							<TextField label="Descripcion" multiline rows={3} fullWidth disabled={saving} value={details.descripcion}
								slotProps={{ htmlInput: { maxLength: 500 } }}
								onChange={(event) => setDetails({ ...details, descripcion: event.target.value })} />
							<TextField label="Direccion" fullWidth disabled={saving} value={details.direccion}
								slotProps={{ htmlInput: { maxLength: 200 } }}
								onChange={(event) => setDetails({ ...details, direccion: event.target.value })} />
							<TextField label="Telefono" fullWidth disabled={saving} value={details.telefono}
								slotProps={{ htmlInput: { maxLength: 20 } }}
								onChange={(event) => setDetails({ ...details, telefono: event.target.value })} />
							<TextField label="WhatsApp" fullWidth disabled={saving} value={details.whatsapp}
								slotProps={{ htmlInput: { maxLength: 20 } }}
								onChange={(event) => setDetails({ ...details, whatsapp: event.target.value })} />
						</Stack>
					</Paper>
					<Paper elevation={0} sx={{ p: 3, borderRadius: '18px' }}>
						<Stack spacing={2}>
							<Typography variant="h6">Servicios</Typography>
							<Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
								{provider.servicios?.map((service) => <Chip key={service.id} label={service.name} />)}
							</Stack>
							{services.map((service, index) => (
								<Stack key={index} spacing={2} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 2 }}>
									<Typography>Nuevo servicio {index + 1}</Typography>
									{([
										['name', 'Nombre', 'text'],
										['descripcion', 'Descripcion', 'text'],
										['duration', 'Duracion (minutos)', 'number'],
										['precio', 'Precio', 'number']
									] as const).map(([field, label, type]) => (
										<TextField key={field} label={label} type={type} required={field !== 'descripcion'} disabled={saving}
											value={service[field]}
											slotProps={{ htmlInput: type === 'number' ? { min: field === 'duration' ? 1 : 0.01, step: field === 'duration' ? 1 : 'any' } : { maxLength: field === 'name' ? 100 : 500 } }}
											onChange={(event) => setServices((current) => current.map((item, itemIndex) =>
												itemIndex === index ? { ...item, [field]: event.target.value } : item
											))} />
									))}
									<Button type="button" disabled={saving} onClick={() => setServices((current) => current.filter((_, itemIndex) => itemIndex !== index))}>
										Quitar servicio
									</Button>
								</Stack>
							))}
							<Button type="button" variant="outlined" disabled={saving || services.length >= 50}
								onClick={() => setServices((current) => [...current, { name: '', descripcion: '', duration: '', precio: '' }])}>
								Agregar servicio
							</Button>
						</Stack>
					</Paper>
					<Paper elevation={0} sx={{ p: 3, borderRadius: '18px' }}>
						<Stack spacing={2}>
							<Typography variant="h6">Disponibilidad</Typography>
							{schedules.map((schedule) => (
								<Stack key={schedule.dia_semana} direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' } }}>
									<FormControlLabel sx={{ minWidth: 140 }} label={days[schedule.dia_semana]}
										control={<Checkbox checked={schedule.enabled} disabled={saving || schedule.id !== undefined}
											onChange={(event) => updateSchedule(schedule.dia_semana, { enabled: event.target.checked })} />} />
									{schedule.enabled && <>
										<TextField label="Apertura" type="time" required disabled={saving} value={schedule.hora_apertura}
											slotProps={{ inputLabel: { shrink: true } }}
											onChange={(event) => updateSchedule(schedule.dia_semana, { hora_apertura: event.target.value })} />
										<TextField label="Cierre" type="time" required disabled={saving} value={schedule.hora_cierre}
											slotProps={{ inputLabel: { shrink: true } }}
											onChange={(event) => updateSchedule(schedule.dia_semana, { hora_cierre: event.target.value })} />
										<TextField select label={`Disponibilidad ${days[schedule.dia_semana]}`} disabled={saving}
											value={schedule.disponibilidad} sx={{ minWidth: 180 }}
											onChange={(event) => updateSchedule(schedule.dia_semana, { disponibilidad: event.target.value })}>
											{[...new Set([...availabilityOptions, schedule.disponibilidad])].map((option) => (
												<MenuItem key={option} value={option}>{option}</MenuItem>
											))}
										</TextField>
									</>}
								</Stack>
							))}
						</Stack>
					</Paper>
					<Stack direction="row" spacing={2}>
						<Button type="submit" variant="contained" disabled={saving}>{saving ? 'Guardando...' : 'Guardar cambios'}</Button>
						<Button type="button" variant="outlined" disabled={saving} onClick={onCancel}>Cancelar</Button>
					</Stack>
				</Stack>
			</Box>
		</Container>
	);
}
