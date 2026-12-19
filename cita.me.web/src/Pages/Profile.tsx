import React from 'react';
import { Link, useParams } from 'react-router-dom';
import {
	Avatar,
	Alert,
	Box,
	Button,
	Chip,
	Container,
	Divider,
	Paper,
	Skeleton,
	Stack,
	Typography
} from '@mui/material';
import { useGetProvider } from '../hooks/Provider/useGetProvider';
import { useAuth } from '../contexts/AuthContext';
import ProfileEditor from './ProfileEditor';

const dayLabels = ['Dom', 'Lun', 'Mar', 'Mie', 'Jue', 'Vie', 'Sab'];

const formatServicePrice = (price: string | number): string => {
	const numericPrice = typeof price === 'number' ? price : Number(price);
	if (String(price).trim() !== '' && Number.isFinite(numericPrice)) {
		return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(numericPrice);
	}
	return String(price);
};

const formatServiceDuration = (duration: string | number): string => {
	const value = String(duration).trim();
	return /^\d+(\.\d+)?$/.test(value) ? `${value} min` : value;
};

function ProfileSkeleton(): React.JSX.Element {
	return (
		<Container maxWidth="lg" sx={{ pt: 6, pb: 8 }} role="status" aria-label="Cargando perfil" aria-busy="true">
			<Paper
				elevation={0}
				sx={{
					p: '28px',
					borderRadius: '20px',
					background: 'linear-gradient(120deg, #ffe7c4 0%, #fff3dc 45%, #f7fbff 100%)'
				}}
			>
				<Stack spacing={3} direction={{ xs: 'column', md: 'row' }} sx={{ alignItems: 'center' }}>
					<Skeleton variant="circular" width={96} height={96} />
					<Box sx={{ flex: 1, width: '100%' }}>
						<Skeleton variant="text" width="60%" height={56} />
						<Skeleton variant="text" width="80%" height={32} />
						<Stack direction="row" spacing={1} sx={{ mt: '14px' }}>
							{[0, 1, 2].map((item) => (
								<Skeleton key={item} variant="rounded" width={100} height={32} />
							))}
						</Stack>
					</Box>
					<Stack spacing={1.5} sx={{ width: { xs: '100%', md: 180 } }}>
						<Skeleton variant="rounded" height={42} />
						<Skeleton variant="rounded" height={36} />
					</Stack>
				</Stack>
			</Paper>

			<Box sx={{ mt: 4, display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3 }}>
				<Paper elevation={0} sx={{ flex: 1, p: '24px', borderRadius: '18px' }}>
					<Skeleton variant="text" width="55%" height={36} />
					<Skeleton variant="text" width="100%" />
					<Skeleton variant="text" width="75%" />
					<Divider sx={{ my: 3 }} />
					<Skeleton variant="text" width={120} height={32} />
					<Stack spacing={1.5} sx={{ mt: '12px' }}>
						{[0, 1].map((item) => (
							<Paper key={item} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
								<Skeleton variant="text" width="50%" height={28} />
								<Skeleton variant="text" width="80%" />
								<Skeleton variant="text" width="60%" />
							</Paper>
						))}
					</Stack>
					<Divider sx={{ my: 3 }} />
					<Skeleton variant="text" width={150} height={32} />
					<Stack spacing={1.5} sx={{ mt: 2 }}>
						{dayLabels.map((day) => (
							<Box key={day} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
								<Skeleton variant="text" width={35} />
								<Skeleton variant="text" width={110} />
								<Skeleton variant="rounded" width={80} height={24} />
							</Box>
						))}
					</Stack>
				</Paper>
				<Paper elevation={0} sx={{ width: { xs: '100%', md: 320 }, boxSizing: 'border-box', p: '24px', borderRadius: '18px' }}>
					<Skeleton variant="text" width="90%" height={36} />
					<Stack spacing={1.5}>
						{[0, 1, 2].map((item) => <Skeleton key={item} variant="text" width="85%" />)}
					</Stack>
					<Divider sx={{ my: 3 }} />
					<Skeleton variant="text" width={100} height={32} />
					<Stack spacing={1.5} sx={{ mt: '12px' }}>
						{[0, 1, 2].map((item) => <Skeleton key={item} variant="text" width="75%" />)}
					</Stack>
					<Skeleton variant="rounded" height={36} sx={{ mt: 3 }} />
				</Paper>
			</Box>
		</Container>
	);
}

export default function Profile(): React.JSX.Element {
	const { id } = useParams<{ id: string }>();
	const { provider, loading, error, success, setProvider } = useGetProvider(id ?? '');
	const { user, isLoading: authLoading } = useAuth();
	const [editing, setEditing] = React.useState(false);

	React.useEffect(() => {
		setEditing(false);
	}, [id, user?.id]);

	if (loading || (id && provider && provider.id !== id && !error) || (id && !provider && !error && !success)) {
		return <ProfileSkeleton />;
	}

	if (error) {
		return (
			<Container maxWidth="lg" sx={{ py: 6 }}>
				<Alert severity="error">{error}</Alert>
			</Container>
		);
	}

	if (!provider) {
		return (
			<Container maxWidth="lg" sx={{ py: 6 }}>
				<Alert severity="warning">No se encontro informacion del proveedor.</Alert>
			</Container>
		);
	}

	const isOwner = !authLoading && Boolean(user?.id && user.id === provider.adminId);
	if (isOwner && editing) {
		return (
			<ProfileEditor
				key={provider.id}
				provider={provider}
				onCancel={() => setEditing(false)}
				onSaved={(updated) => {
					setProvider(updated);
					setEditing(false);
				}}
			/>
		);
	}

	const scheduleByDay = new Map(
		(provider.horario ?? []).map((slot) => [slot.dia_semana, slot])
	);

	return (
		<Container 
			maxWidth="lg" 
			style={{ paddingTop: '48px', paddingBottom: '64px' }}>
			<Paper
				elevation={0}
				style={{
					padding: '28px',
					borderRadius: '20px',
					background: 'linear-gradient(120deg, #ffe7c4 0%, #fff3dc 45%, #f7fbff 100%)'
				}}
			>
				<Stack 
					spacing={3} 
					direction={{ xs: 'column', md: 'row' }} 
					sx={{ alignItems: 'center' }}>
					<Avatar
						sx={{ width: 96, height: 96, 
							bgcolor: '#ffb74d', 
							color: '#3e2723', 
							fontSize: '32px' }}
					>
						{provider.nombre_comercial
							.split(' ')
							.map((part) => part[0])
							.join('')}
					</Avatar>
					<Box sx={{ flex: 1 }}>
						<Typography
							variant="h3"
							style={{ fontWeight: 700, color: '#2b2b2b', fontFamily: 'Playfair Display' }}
						>
							{provider.nombre_comercial}
						</Typography>
						<Typography variant="h6" style={{ color: '#555', marginTop: '6px' }}>
							{provider.descripcion || 'Sin descripcion disponible.'}
						</Typography>
						<Stack direction="row" spacing={1} style={{ marginTop: '14px', flexWrap: 'wrap' }}>
							<Chip label={`Calificacion ${provider.rating}`} style={{ backgroundColor: '#ffe0b2' }} />
							<Chip label={`${provider.ciudad.name}, ${provider.estado.name}`} />
							<Chip label={provider.categoria.name} />
						</Stack>
					</Box>
					<Stack spacing={1.5} style={{ minWidth: '180px' }}>
						{isOwner ? (
							<Button variant="contained" color="primary" size="large" onClick={() => setEditing(true)}>
								Editar perfil
							</Button>
						) : (
							<Button variant="contained" color="primary" size="large" component={Link} to={`/request-appointment/${provider.id}`}>
								Solicitar cita
							</Button>
						)}
						<Button variant="outlined" color="primary" component={Link} to="/search">
							Ver mas proveedores
						</Button>
					</Stack>
				</Stack>
			</Paper>

			<Box sx={{ mt: 4, display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 3 }}>
				<Paper elevation={0} style={{ flex: 1, padding: '24px', borderRadius: '18px' }}>
					<Typography variant="h5" gutterBottom style={{ fontWeight: 700 }}>
						Acerca de {provider.nombre_comercial}
					</Typography>
					<Typography 
						variant="body1" 
						style={{ color: '#555', lineHeight: 1.7 }}>
						{provider.descripcion || 'Sin descripcion disponible.'}
					</Typography>
					<Divider style={{ margin: '24px 0' }} />
					<Typography variant="h6" style={{ fontWeight: 700 }}>
						Servicios
					</Typography>
					<Stack spacing={1.5} sx={{ mt: '12px' }}>
						{provider.servicios?.map((service) => (
							<Paper key={service.id} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
								<Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
									{service.name}
								</Typography>
								<Typography variant="body2" sx={{ color: '#555', mt: 0.5 }}>
									{service.descripcion || 'Sin descripcion disponible.'}
								</Typography>
								<Stack direction="row" sx={{ gap: 2, flexWrap: 'wrap', mt: 1 }}>
									<Typography variant="body2">Precio: {formatServicePrice(service.precio)}</Typography>
									<Typography variant="body2">Duracion: {formatServiceDuration(service.duration)}</Typography>
								</Stack>
							</Paper>
						))}
						{!provider.servicios?.length && (
							<Typography variant="body2" sx={{ color: '#777' }}>No hay servicios registrados.</Typography>
						)}
					</Stack>
					<Divider style={{ margin: '24px 0' }} />
					<Typography variant="h6" style={{ fontWeight: 700 }}>
						Disponibilidad
					</Typography>
					<Stack spacing={1.5} style={{ marginTop: '16px' }}>
						{dayLabels.map((dayLabel, dayIndex) => {
							const slot = scheduleByDay.get(dayIndex);
							const isRetrieved = Boolean(slot);
							const availability = slot?.disponibilidad || (isRetrieved ? 'Disponible' : 'Sin datos');
							const hours = isRetrieved
								? `${slot?.hora_apertura} - ${slot?.hora_cierre}`
								: 'No disponible';

							return (
							<Box
								key={dayLabel}
								sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
							>
								<Typography variant="body1" style={{ fontWeight: 600 }}>
									{dayLabel}
								</Typography>
								<Typography variant="body1" style={{ color: '#555' }}>
									{hours}
								</Typography>
								<Chip
									label={availability}
									size="small"
									style={{
										backgroundColor:
											availability === 'Cerrado'
												? '#eeeeee'
												: availability === 'Alta demanda'
												? '#ffccbc'
												: availability === 'Pocas citas'
												? '#ffe0b2'
												: availability === 'Sin datos'
												? '#eeeeee'
												: '#dcedc8'
									}}
								/>
							</Box>
							);
						})}
						{(!provider.horario || provider.horario.length === 0) && (
							<Typography variant="body2" style={{ color: '#777' }}>
								No hay horarios registrados. Se muestran los dias con estado por defecto.
							</Typography>
						)}
					</Stack>
				</Paper>

				<Paper elevation={0} style={{ width: '320px', padding: '24px', borderRadius: '18px' }}>
					<Typography variant="h5" gutterBottom style={{ fontWeight: 700 }}>
						Informacion de contacto
					</Typography>
					<Stack spacing={1.5}>
						<Typography variant="body1">
							Direccion: {provider.direccion || 'No especificada'}
						</Typography>
						<Typography variant="body1">Telefono: {provider.telefono || 'No especificado'}</Typography>
						<Typography variant="body1">WhatsApp: {provider.whatsapp}</Typography>
					</Stack>
					<Divider style={{ margin: '24px 0' }} />
					<Typography variant="h6" style={{ fontWeight: 700 }}>
						Ubicacion
					</Typography>
					<Stack spacing={1.5} style={{ marginTop: '12px' }}>
						<Typography variant="body2" style={{ color: '#555' }}>Ciudad: {provider.ciudad.name}</Typography>
						<Typography variant="body2" style={{ color: '#555' }}>Estado: {provider.estado.name}</Typography>
						<Typography variant="body2" style={{ color: '#555' }}>Categoria: {provider.categoria.name}</Typography>
					</Stack>
					{!isOwner && <Button
						variant="contained"
						color="primary"
						fullWidth
						component={Link}
						to={`/request-appointment/${provider.id}`}
						style={{ marginTop: '24px' }}
					>
						Reservar ahora
					</Button>}
				</Paper>
			</Box>
		</Container>
	);
}
