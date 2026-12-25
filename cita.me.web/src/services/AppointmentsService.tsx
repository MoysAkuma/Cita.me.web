import { api } from '../api/backendConfig';
import endpoints from '../config/endpoints.json';
import { AppointmentAction, AppointmentRecord, SolictudCitaForm } from '../data/appointments';

export type AvailabilityParams = {
  proveedor_id: string;
  servicio_id: string;
  fecha_solicitada: string;
  hora_solicitada: string;
  cita_id?: string;
};

const checkAvailability = async (params: AvailabilityParams): Promise<boolean> => {
  const { data } = await api.get<{ data: { available: boolean } }>(
    `${endpoints.appointments.base}/availability`, { params }
  );
  return data.data.available;
};

const getAppointments = async (scope: 'requested' | 'received', page: number): Promise<{
  data: AppointmentRecord[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}> => {
  const { data } = await api.get(endpoints.appointments.base, { params: { scope, page, limit: 20 } });
  return data;
};

const requestAppointment = async (appointmentData: SolictudCitaForm): Promise<{ id: string; url: string }> => {
  const { data } = await api.post(endpoints.appointments.base, appointmentData);
  return data.data;
};

const actOnAppointment = async (id: string, input: AppointmentAction): Promise<void> => {
  await api.post(`${endpoints.appointments.base}/${id}/actions`, input);
};

export const AppointmentsService = {
  checkAvailability,
  getAppointments,
  requestAppointment,
  actOnAppointment,
};