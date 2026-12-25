import React from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Container,
  Dialog, DialogActions, DialogContent, DialogTitle, Pagination, Paper, Stack,
  Tab, Tabs, TextField, Typography
} from '@mui/material';
import { useAuth } from '../contexts/AuthContext';
import { AppointmentAction, AppointmentRecord } from '../data/appointments';
import { AppointmentsService } from '../services/AppointmentsService';
import { useAppointmentAvailability } from '../hooks/Appointments/useAppointmentAvailability';

type Scope = 'requested' | 'received';

function formatDate(value: string): string {
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString('es-MX', {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric'
  });
}

function actionErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 409) return 'La cita cambió. Actualiza la lista e inténtalo de nuevo.';
    if (error.response?.status === 400) return 'La fecha y hora propuestas deben estar en el futuro.';
  }
  return 'No se pudo actualizar la cita. Inténtalo de nuevo.';
}

export default function Appointments(): React.JSX.Element {
  const { user, isLoading } = useAuth();
  const [scope, setScope] = React.useState<Scope>('requested');
  const [page, setPage] = React.useState(1);
  const [appointments, setAppointments] = React.useState<AppointmentRecord[]>([]);
  const [totalPages, setTotalPages] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [actionError, setActionError] = React.useState('');
  const [actionMessage, setActionMessage] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [reload, setReload] = React.useState(0);
  const [proposalId, setProposalId] = React.useState<string | null>(null);
  const [proposalDate, setProposalDate] = React.useState('');
  const [proposalTime, setProposalTime] = React.useState('');
  const [proposalError, setProposalError] = React.useState('');

  const proposedAppointment = appointments.find((appointment) => appointment.id === proposalId);
  const { availability: proposalAvailability, retry: retryProposalAvailability } = useAppointmentAvailability(
    proposedAppointment && proposalDate && proposalTime
      ? {
          proveedor_id: proposedAppointment.proveedor_id,
          servicio_id: proposedAppointment.servicio_id,
          fecha_solicitada: proposalDate,
          hora_solicitada: proposalTime,
          cita_id: proposedAppointment.id,
        }
      : null
  );

  React.useEffect(() => {
    setScope(user?.is_provider ? 'received' : 'requested');
    setPage(1);
  }, [user?.id, user?.is_provider]);

  React.useEffect(() => {
    if (!user?.id) return;
    let active = true;
    setLoading(true);
    setError('');
    void AppointmentsService.getAppointments(scope, page)
      .then((response) => {
        if (!active) return;
        setAppointments(response.data);
        setTotalPages(response.pagination.totalPages);
      })
      .catch(() => {
        if (active) setError('No se pudieron cargar las citas. Inténtalo de nuevo.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [user?.id, scope, page, reload]);

  const performAction = async (id: string, input: AppointmentAction) => {
    setBusy(true);
    setActionError('');
    setActionMessage('');
    try {
      await AppointmentsService.actOnAppointment(id, input);
      setProposalId(null);
      setActionMessage(input.action === 'propose'
        ? 'Propuesta enviada. El solicitante puede responder desde sus citas.'
        : 'La cita se actualizó correctamente.');
      setReload((current) => current + 1);
    } catch (requestError: unknown) {
      setActionError(actionErrorMessage(requestError));
      if (axios.isAxiosError(requestError) && requestError.response?.status === 409) {
        setProposalId(null);
        setReload((current) => current + 1);
      }
    } finally {
      setBusy(false);
    }
  };

  const submitProposal = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const proposed = new Date(`${proposalDate}T${proposalTime}`);
    if (!proposalDate || !proposalTime || Number.isNaN(proposed.getTime()) || proposed.getTime() <= Date.now()) {
      setProposalError('Selecciona una fecha y hora futuras.');
      return;
    }
    if (proposalAvailability !== 'available') {
      setProposalError('Comprueba que el horario esté disponible.');
      return;
    }
    if (proposalId) {
      setProposalError('');
      void performAction(proposalId, {
        action: 'propose', fecha_propuesta: proposalDate, hora_propuesta: proposalTime
      });
    }
  };

  if (isLoading) {
    return <Container sx={{ py: 6 }}><CircularProgress aria-label="Cargando sesión" /></Container>;
  }

  if (!user) {
    return (
      <Container maxWidth="md" sx={{ py: 6 }}>
        <Alert severity="info">
          <Link to="/login">Inicia sesión</Link> para consultar tus citas.
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 6 } }}>
      <Paper elevation={0} sx={{ p: { xs: 2.5, md: 4 }, borderRadius: 4 }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h4" gutterBottom>Mis citas</Typography>
            <Typography variant="body1" color="text.secondary">
              {scope === 'received' ? 'Solicitudes recibidas por tus negocios.' : 'Citas que has solicitado.'}
            </Typography>
          </Box>

          {user.is_provider && (
            <Tabs value={scope} onChange={(_, value: Scope) => {
              setScope(value); setPage(1); setActionMessage(''); setActionError('');
            }} aria-label="Tipo de citas">
              <Tab value="received" label="Citas de mi negocio" />
              <Tab value="requested" label="Mis solicitudes" />
            </Tabs>
          )}

          {actionError && <Alert severity="error">{actionError}</Alert>}
          {actionMessage && <Alert severity="success">{actionMessage}</Alert>}
          {loading && <Box sx={{ textAlign: 'center' }}><CircularProgress aria-label="Cargando citas" /></Box>}
          {error && <Alert severity="error">{error}</Alert>}
          {!loading && !error && appointments.length === 0 && (
            <Alert severity="info">
              {scope === 'received' ? 'Aún no tienes solicitudes de cita.' : 'Aún no has solicitado citas.'}
            </Alert>
          )}

          {!loading && !error && (
            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
              {appointments.map((appointment) => {
                const pending = appointment.status_nombre === 'Pendiente';
                const hasProposal = Boolean(appointment.fecha_propuesta && appointment.hora_propuesta);
                return (
                  <Card key={appointment.id} elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3 }}>
                    <CardContent>
                      <Stack spacing={1.2}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                          <Typography variant="h6">{appointment.servicio_nombre}</Typography>
                          <Chip label={hasProposal && pending ? 'Cambio propuesto' : appointment.status_nombre}
                            size="small" color={pending ? 'warning' : 'default'} />
                        </Box>
                        <Typography variant="body2" color="text.secondary">Proveedor: {appointment.proveedor_nombre}</Typography>
                        <Typography variant="body2" color="text.secondary">
                          Fecha: {formatDate(appointment.fecha_solicitada)} · {appointment.hora_solicitada}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">Solicitante: {appointment.nombre_solicitante}</Typography>
                        <Typography variant="body2" color="text.secondary">Teléfono: {appointment.whatsapp_solicitante}</Typography>
                        {appointment.correo_solicitante && <Typography variant="body2" color="text.secondary">Email: {appointment.correo_solicitante}</Typography>}
                        {appointment.notas && <Typography variant="body2" color="text.secondary">Notas: {appointment.notas}</Typography>}
                        {hasProposal && (
                          <Alert severity="info">
                            Nueva fecha propuesta: {formatDate(appointment.fecha_propuesta!)} · {appointment.hora_propuesta}
                            {scope === 'received' && ' (esperando respuesta del solicitante)'}
                          </Alert>
                        )}
                        {pending && !hasProposal && appointment.propuesta_rechazada && (
                          <Alert severity="warning">
                            {scope === 'received'
                              ? 'El solicitante rechazó la fecha propuesta. La solicitud original sigue pendiente.'
                              : 'Rechazaste la fecha propuesta. Tu solicitud original sigue pendiente.'}
                          </Alert>
                        )}
                        {scope === 'received' && pending && !hasProposal && (
                          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                            <Button variant="contained" disabled={busy} onClick={() => void performAction(appointment.id, { action: 'accept' })}>Aceptar</Button>
                            <Button variant="outlined" color="error" disabled={busy} onClick={() => void performAction(appointment.id, { action: 'reject' })}>Rechazar</Button>
                            <Button variant="outlined" disabled={busy} onClick={() => {
                              setProposalDate(''); setProposalTime(''); setProposalError(''); setActionError(''); setProposalId(appointment.id);
                            }}>Proponer otra fecha</Button>
                          </Stack>
                        )}
                        {scope === 'requested' && pending && hasProposal && (
                          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                            <Button variant="contained" disabled={busy} onClick={() => void performAction(appointment.id, { action: 'accept_proposal' })}>Aceptar nueva fecha</Button>
                            <Button variant="outlined" color="error" disabled={busy} onClick={() => void performAction(appointment.id, { action: 'reject_proposal' })}>Rechazar propuesta</Button>
                          </Stack>
                        )}
                      </Stack>
                    </CardContent>
                  </Card>
                );
              })}
            </Box>
          )}

          {!loading && !error && totalPages > 1 && (
            <Pagination count={totalPages} page={page} onChange={(_, value) => setPage(value)} />
          )}
          <Button component={Link} to="/search" variant="outlined">Ver proveedores</Button>
        </Stack>
      </Paper>
      <Dialog open={proposalId !== null} onClose={() => { if (!busy) setProposalId(null); }} fullWidth maxWidth="xs">
        <Box component="form" onSubmit={submitProposal}>
          <DialogTitle>Proponer otra fecha</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <Typography variant="body2">El solicitante podrá aceptar o rechazar la propuesta desde sus citas.</Typography>
              {proposalError && <Alert severity="error">{proposalError}</Alert>}
              {actionError && <Alert severity="error">{actionError}</Alert>}
              <Stack direction="row" spacing={2} sx={{ '& > *': { minWidth: 0 } }}>
                <TextField label="Nueva fecha" type="date" required fullWidth value={proposalDate}
                  onChange={(event) => setProposalDate(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
                <TextField label="Nueva hora" type="time" required fullWidth value={proposalTime}
                  onChange={(event) => setProposalTime(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
              </Stack>
              {proposalAvailability === 'checking' && <Alert severity="info">Comprobando disponibilidad...</Alert>}
              {proposalAvailability === 'occupied' && <Alert severity="warning">El horario se cruza con otra cita. Elige otra hora.</Alert>}
              {proposalAvailability === 'error' && (
                <Alert severity="error" action={<Button color="inherit" onClick={retryProposalAvailability}>Reintentar</Button>}>
                  No se pudo comprobar la disponibilidad.
                </Alert>
              )}
              {proposalAvailability === 'available' && <Alert severity="success">Horario disponible.</Alert>}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button disabled={busy} onClick={() => setProposalId(null)}>Cancelar</Button>
            <Button disabled={busy || proposalAvailability !== 'available'} type="submit" variant="contained">Enviar propuesta</Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Container>
  );
}
