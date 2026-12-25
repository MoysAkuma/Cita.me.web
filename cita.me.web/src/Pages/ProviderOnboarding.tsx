import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Container,
  FormControlLabel,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import { useCatProveedores } from '../hooks/Catalogues/useCatProveedores';
import { useCatEstados } from '../hooks/Catalogues/useCatEstados';
import { useCatCiudad } from '../hooks/Catalogues/useCatCiudad';
import { useOnboarding } from '../hooks/Provider/useOnboarding';
import { useAuth } from '../contexts/AuthContext';
import PricingPlans from '../Components/PricingPlans';

type CatalogueOption = {
  id: number;
  name: string;
  estadoId?: number | undefined;
};

type OnboardingService = {
  nombre: string;
  descripcion: string;
  duracion: string;
  precio: string;
  es_destacado: boolean;
  orden: number;
};

type OnboardingForm = {
  nombre_comercial: string;
  categoria: CatalogueOption;
  descripcion: string;
  ciudad: CatalogueOption;
  estado: CatalogueOption;
  direccion: string;
  codigo_postal: string;
  telefono: string;
  whatsapp: string;
  email: string;
  nombre_legal: string;
  representante_legal: string;
  rfc: string;
  horarios: Horario[];
  servicios: OnboardingService[];
};

type Horario = {
  dia: number;
  activo: boolean;
  hora_apertura: string;
  hora_cierre: string;
  disponibilidad: string;
};

const weekDays = [
  { dia: 1, label: 'Lunes' },
  { dia: 2, label: 'Martes' },
  { dia: 3, label: 'Miércoles' },
  { dia: 4, label: 'Jueves' },
  { dia: 5, label: 'Viernes' },
  { dia: 6, label: 'Sábado' },
  { dia: 0, label: 'Domingo' }
];

const disponibilidadOptions = ['Alta', 'Baja', 'Normal'];

const toMinutes = (time: string): number => {
  const [hours, minutes] = time.split(':').map(Number);
  return (hours ?? 0) * 60 + (minutes ?? 0);
};

const emptyService: OnboardingService = {
  nombre: '',
  descripcion: '',
  duracion: '',
  precio: '',
  es_destacado: false,
  orden: 1
};

const emptyCatalogueOption: CatalogueOption = {
  id: 0,
  name: ''
};

export default function ProviderOnboarding(): React.JSX.Element {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <Container maxWidth="md" sx={{ py: 6, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress aria-label="Comprobando sesión" />
      </Container>
    );
  }

  if (!isAuthenticated) {
    return (
      <Container maxWidth="sm" sx={{ py: { xs: 3, md: 6 } }}>
        <Paper elevation={0} sx={{ p: { xs: 2.5, md: 4 }, borderRadius: 4 }}>
          <Stack spacing={2}>
            <Typography variant="h4">Registra tu negocio</Typography>
            <Typography color="text.secondary">
              Crea una cuenta o inicia sesión para registrarte como proveedor.
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <Button component={Link} to="/register" variant="contained">Crear cuenta</Button>
              <Button component={Link} to="/login" variant="outlined">Iniciar sesión</Button>
            </Stack>
          </Stack>
        </Paper>
      </Container>
    );
  }

  return <ProviderOnboardingForm />;
}

function ProviderOnboardingForm(): React.JSX.Element {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { onboard, loading, error } = useOnboarding(user?.id ?? '');
  const { getProveedores } = useCatProveedores();
  const { getEstados } = useCatEstados();
  const { getCiudades } = useCatCiudad();
  const hasLoadedCatalogues = React.useRef(false);
  const [form, setForm] = React.useState<OnboardingForm>({
    nombre_comercial: '',
    categoria: emptyCatalogueOption,
    descripcion: '',
    ciudad: emptyCatalogueOption,
    estado: emptyCatalogueOption,
    direccion: '',
    telefono: '',
    email: '',
    whatsapp: '',
    nombre_legal: '',
    representante_legal: '',
    rfc: '',
    codigo_postal: '',
    servicios: [{ ...emptyService }],
    horarios: weekDays.map((day) => ({
      dia: day.dia,
      activo: true,
      hora_apertura: '09:00',
      hora_cierre: '18:00',
      disponibilidad: 'Normal'
    }))
  });
  const [acceptTerms, setAcceptTerms] = React.useState(false);
  const [confirmCompliance, setConfirmCompliance] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState('');
  const [providerCategories, setProviderCategories] = React.useState<CatalogueOption[]>([]);
  const [states, setStates] = React.useState<CatalogueOption[]>([]);
  const [cities, setCities] = React.useState<CatalogueOption[]>([]);

  const toCatalogueItems = React.useCallback((response: any): any[] => {
    if (Array.isArray(response)) {
      return response;
    }

    if (Array.isArray(response?.data)) {
      return response.data;
    }

    if (Array.isArray(response?.items)) {
      return response.items;
    }

    if (Array.isArray(response?.results)) {
      return response.results;
    }

    return [];
  }, []);

  const toCatalogueOptions = React.useCallback(
    (response: any): CatalogueOption[] =>
      toCatalogueItems(response)
        .map((item: any): CatalogueOption | null => {
          const rawValue = item?.id ?? item?.value;
          const value = Number(rawValue);
          const label =
            item?.nombre ??
            item?.name ??
            item?.label ??
            item?.text ??
            item?.descripcion;

          if (!Number.isFinite(value) || !label) {
            return null;
          }

          return {
            id: value,
            name: String(label),
            estadoId: item?.estadoid != null ? Number(item.estadoid) : undefined
          };
        })
        .filter((item: CatalogueOption | null): item is CatalogueOption => item !== null),
    [toCatalogueItems]
  );

  const loadCatalogues = React.useCallback(async () => {
    try {
      const [providersResponse, statesResponse, citiesResponse] = await Promise.all([
        getProveedores(),
        getEstados(),
        getCiudades()
      ]);

      setProviderCategories(toCatalogueOptions(providersResponse));
      setStates(toCatalogueOptions(statesResponse));
      setCities(toCatalogueOptions(citiesResponse));
    } catch (error: any) {
      setErrorMessage(error.message || 'No se pudieron cargar los catálogos iniciales.');
    }
  }, [getProveedores, getEstados, getCiudades, toCatalogueOptions]);

  React.useEffect(() => {
    if (hasLoadedCatalogues.current) {
      return;
    }

    hasLoadedCatalogues.current = true;
    void loadCatalogues();
  }, [loadCatalogues]);

  React.useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const updateForm =
    (field: keyof OnboardingForm) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm((current) => ({
        ...current,
        [field]: event.target.value
      }));
    };

  const updateNumericForm =
    (field: 'categoria' | 'estado' | 'ciudad') => (event: React.ChangeEvent<HTMLInputElement>) => {
      const selectedId = Number(event.target.value);
      const optionsByField: Record<'categoria' | 'estado' | 'ciudad', CatalogueOption[]> = {
        categoria: providerCategories,
        estado: states,
        ciudad: cities
      };
      const selectedOption = optionsByField[field].find((option) => option.id === selectedId) ?? {
        id: selectedId,
        name: ''
      };

      setForm((current) => ({
        ...current,
        [field]: selectedOption,
        ...(field === 'estado' ? { ciudad: emptyCatalogueOption } : {})
      }));
    };

  const updateService =
    (index: number, field: keyof OnboardingService) => (event: React.ChangeEvent<HTMLInputElement>) => {
      setForm((current) => ({
        ...current,
        servicios: current.servicios.map((service, serviceIndex) =>
          serviceIndex === index
            ? {
                ...service,
                [field]: event.target.value
              }
            : service
        )
      }));
    };

  const updateServiceHighlight = (index: number) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((current) => ({
      ...current,
      servicios: current.servicios.map((service, serviceIndex) =>
        serviceIndex === index
          ? {
              ...service,
              es_destacado: event.target.checked
            }
          : service
      )
    }));
  };

  const toggleDayActive = (dia: number) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((current) => ({
      ...current,
      horarios: current.horarios.map((horario) =>
        horario.dia === dia ? { ...horario, activo: event.target.checked } : horario
      )
    }));
  };

  const updateHorario =
    (dia: number, field: 'hora_apertura' | 'hora_cierre' | 'disponibilidad') =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { value } = event.target;
      setForm((current) => ({
        ...current,
        horarios: current.horarios.map((horario) =>
          horario.dia === dia ? { ...horario, [field]: value } : horario
        )
      }));
    };

  const addService = () => {
    setForm((current) => ({
      ...current,
      servicios: [
        ...current.servicios,
        {
          ...emptyService,
          orden: current.servicios.length + 1
        }
      ]
    }));
  };

  const removeService = (index: number) => () => {
    setForm((current) => ({
      ...current,
      servicios: current.servicios
        .filter((_, serviceIndex) => serviceIndex !== index)
        .map((service, serviceIndex) => ({
          ...service,
          orden: serviceIndex + 1
        }))
    }));
  };

  const activeHorarios = form.horarios.filter((horario) => horario.activo);

  const hasValidHorarios =
    activeHorarios.length > 0 &&
    activeHorarios.every((horario) => horario.hora_apertura !== '' && horario.hora_cierre !== '');

  const isBaseInfoComplete =
    form.nombre_comercial.trim() !== '' &&
    form.categoria.id !== 0 &&
    form.ciudad.id !== 0 &&
    form.estado.id !== 0 &&
    form.direccion.trim() !== '' &&
    form.codigo_postal.trim() !== '' &&
    form.telefono.trim() !== '' &&
    form.email.trim() !== '' &&
    hasValidHorarios;

  const isLegalInfoComplete =
    form.nombre_legal.trim() !== '' &&
    form.rfc.trim() !== '' &&
    acceptTerms &&
    confirmCompliance;

  const hasValidServices =
    form.servicios.length > 0 &&
    form.servicios.every(
      (service) =>
        service.nombre.trim() !== '' &&
        Number(service.duracion) > 0 &&
        Number(service.precio) > 0
    );

  const canSubmit = isBaseInfoComplete && isLegalInfoComplete && hasValidServices;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!user?.id) {
      setErrorMessage('Debes iniciar sesión para completar el onboarding.');
      return;
    }

    if (!canSubmit) {
      setErrorMessage('Completa todos los campos obligatorios, servicios y validaciones legales.');
      return;
    }

    const invalidHorario = activeHorarios.find(
      (horario) => toMinutes(horario.hora_cierre) <= toMinutes(horario.hora_apertura)
    );

    if (invalidHorario) {
      const dayLabel = weekDays.find((day) => day.dia === invalidHorario.dia)?.label ?? '';
      setErrorMessage(`La hora de cierre debe ser mayor a la hora de apertura (${dayLabel}).`);
      return;
    }

    const mappedServices = form.servicios.map((service) => ({
      nombre: service.nombre.trim(),
      descripcion: service.descripcion.trim(),
      duracion: Number(service.duracion),
      precio: Number(service.precio)
    }));

    await onboard({
      nombre_comercial: form.nombre_comercial.trim(),
      categoria: form.categoria.id,
      descripcion: form.descripcion.trim(),
      ciudad: form.ciudad.id,
      estado: form.estado.id,
      direccion: form.direccion.trim(),
      codigo_postal: form.codigo_postal.trim(),
      telefono: form.telefono.trim(),
      whatsapp: form.whatsapp.trim(),
      email: form.email.trim(),
      horarios: activeHorarios.map((horario) => ({
        dia_semana: horario.dia,
        hora_apertura: horario.hora_apertura,
        hora_cierre: horario.hora_cierre,
        disponibilidad: horario.disponibilidad
      })),
      servicios: mappedServices,
      datos_legales: {
        razon_social: form.nombre_legal.trim(),
        representante_legal: form.representante_legal.trim(),
        rfc: form.rfc.trim()
      }
    });
  };

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 6 } }}>
      <PricingPlans />
      <Paper elevation={0} sx={{ p: { xs: 2.5, md: 4 }, borderRadius: 4 }}>
        <Stack spacing={3} component="form" onSubmit={handleSubmit}>
          <Box>
            <Typography variant="h4" gutterBottom>
              Registrarme como proveedor
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Unete a Citame como proveedor y administra tus citas, sucursales y servicios de manera fácil y eficiente.
            </Typography>
          </Box>

          {(errorMessage || error) && <Alert severity="error">{errorMessage || error}</Alert>}

          <Typography variant="h6">Información del negocio</Typography>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <TextField label="Nombre comercial" value={form.nombre_comercial} onChange={updateForm('nombre_comercial')} fullWidth required />
            <TextField select label="Categoría de servicio" value={form.categoria.id} onChange={updateNumericForm('categoria')} fullWidth required>
              <MenuItem value={0} disabled>
                Selecciona una categoría
              </MenuItem>
              {providerCategories.map((category) => (
                <MenuItem key={category.id} value={category.id}>
                  {category.name}
                </MenuItem>
              ))}
            </TextField>
          </Stack>

          <TextField label="Descripción del negocio" value={form.descripcion} onChange={updateForm('descripcion')} multiline minRows={3} fullWidth />

          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <TextField select label="Estado" value={form.estado.id} onChange={updateNumericForm('estado')} fullWidth required>
              <MenuItem value={0} disabled>
                Selecciona un estado
              </MenuItem>
              {states.map((state) => (
                <MenuItem key={state.id} value={state.id}>
                  {state.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Ciudad"
              value={form.ciudad.id}
              onChange={updateNumericForm('ciudad')}
              fullWidth
              required
              disabled={form.estado.id === 0}
            >
              <MenuItem value={0} disabled>
                {form.estado.id === 0 ? 'Selecciona un estado primero' : 'Selecciona una ciudad'}
              </MenuItem>
              {cities
                .filter((city) => city.estadoId === form.estado.id)
                .map((city) => (
                  <MenuItem key={city.id} value={city.id}>
                    {city.name}
                  </MenuItem>
                ))}
            </TextField>
          </Stack>

          <TextField label="Dirección" value={form.direccion} onChange={updateForm('direccion')} fullWidth required />

          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <TextField label="Teléfono" value={form.telefono} onChange={updateForm('telefono')} fullWidth required />
            <TextField label="Email" type="email" value={form.email} onChange={updateForm('email')} fullWidth required />
            <TextField label="WhatsApp" value={form.whatsapp} onChange={updateForm('whatsapp')} fullWidth />
          </Stack>

          <TextField label="Código postal" value={form.codigo_postal} onChange={updateForm('codigo_postal')} fullWidth required />

          <Box>
            <Typography variant="h6" gutterBottom>
              Horario de atención
            </Typography>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Día</TableCell>
                    <TableCell align="center">Abierto</TableCell>
                    <TableCell>Apertura</TableCell>
                    <TableCell>Cierre</TableCell>
                    <TableCell>Disponibilidad</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {form.horarios.map((horario) => (
                    <TableRow key={horario.dia}>
                      <TableCell>{weekDays.find((day) => day.dia === horario.dia)?.label}</TableCell>
                      <TableCell align="center">
                        <Checkbox checked={horario.activo} onChange={toggleDayActive(horario.dia)} />
                      </TableCell>
                      <TableCell>
                        <TextField
                          type="time"
                          size="small"
                          value={horario.hora_apertura}
                          onChange={updateHorario(horario.dia, 'hora_apertura')}
                          disabled={!horario.activo}
                          required={horario.activo}
                          slotProps={{ inputLabel: { shrink: true } }}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          type="time"
                          size="small"
                          value={horario.hora_cierre}
                          onChange={updateHorario(horario.dia, 'hora_cierre')}
                          disabled={!horario.activo}
                          required={horario.activo}
                          slotProps={{ inputLabel: { shrink: true } }}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          select
                          size="small"
                          value={horario.disponibilidad}
                          onChange={updateHorario(horario.dia, 'disponibilidad')}
                          disabled={!horario.activo}
                          sx={{ minWidth: 120 }}
                        >
                          {disponibilidadOptions.map((option) => (
                            <MenuItem key={option} value={option}>
                              {option}
                            </MenuItem>
                          ))}
                        </TextField>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>

          <Typography variant="h6">Servicios y precios</Typography>
          <Stack spacing={2}>
            {form.servicios.map((service, index) => (
              <Paper key={`${index + 1}-service`} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                <Stack spacing={2}>
                  <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                    <TextField
                      label="Nombre del servicio"
                      value={service.nombre}
                      onChange={updateService(index, 'nombre')}
                      fullWidth
                      required
                    />
                    <TextField
                      label="Precio"
                      type="number"
                      value={service.precio}
                      onChange={updateService(index, 'precio')}
                      placeholder="500"
                      fullWidth
                      required
                    />
                  </Stack>

                  <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                    <TextField
                      label="Duración (minutos)"
                      type="number"
                      value={service.duracion}
                      onChange={updateService(index, 'duracion')}
                      placeholder="60"
                      fullWidth
                      required
                    />
                  </Stack>

                  <TextField
                    label="Descripción del servicio"
                    value={service.descripcion}
                    onChange={updateService(index, 'descripcion')}
                    multiline
                    minRows={2}
                    fullWidth
                  />

                  <Tooltip title="Los servicios destacados aparecen al inicio de la lista de servicios">
                    <FormControlLabel
                      control={<Checkbox checked={service.es_destacado} onChange={updateServiceHighlight(index)} />}
                      label="Servicio destacado"
                    />
                  </Tooltip>

                  <Box>
                    <Button variant="text" color="error" disabled={form.servicios.length === 1} onClick={removeService(index)}>
                      Eliminar servicio
                    </Button>
                  </Box>
                </Stack>
              </Paper>
            ))}

            <Button variant="outlined" onClick={addService}>
              Agregar otro servicio
            </Button>
          </Stack>

          <Typography variant="h6">Datos legales y cumplimiento</Typography>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <TextField label="Nombre legal" value={form.nombre_legal} onChange={updateForm('nombre_legal')} fullWidth required />
            <TextField label="RFC o identificación fiscal" value={form.rfc} onChange={updateForm('rfc')} fullWidth required />
            <TextField label="Representante legal" value={form.representante_legal} onChange={updateForm('representante_legal')} fullWidth />
          </Stack>

          <Stack>
            <FormControlLabel
              control={<Checkbox checked={acceptTerms} onChange={(event) => setAcceptTerms(event.target.checked)} />}
              label={
                <>
                  Acepto los{' '}
                  <Link to="/terminos" target="_blank" rel="noopener noreferrer">Términos y Condiciones</Link>{' '}
                  del marketplace y el Aviso de Privacidad y tratamiento de datos personales.
                </>
              }
            />
            <FormControlLabel
              control={<Checkbox checked={confirmCompliance} onChange={(event) => setConfirmCompliance(event.target.checked)} />}
              label="Declaro que tengo autorización legal para ofrecer estos servicios y emitir comprobantes cuando aplique."
            />
          </Stack>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <Button variant="contained" type="submit" disabled={!canSubmit || loading} fullWidth>
              Crear perfil de proveedor
            </Button>
            <Button variant="outlined" onClick={() => navigate('/search')} fullWidth>
              Cancelar
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </Container>
  );
}
