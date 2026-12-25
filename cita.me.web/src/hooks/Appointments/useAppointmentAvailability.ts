import React from 'react';
import { AppointmentsService, AvailabilityParams } from '../../services/AppointmentsService';

type Availability = 'idle' | 'checking' | 'available' | 'occupied' | 'error';

export function useAppointmentAvailability(params: AvailabilityParams | null): {
  availability: Availability;
  retry: () => void;
} {
  const key = params ? JSON.stringify(params) : '';
  const [result, setResult] = React.useState<{ key: string; value: Availability }>({ key: '', value: 'idle' });
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    if (!key) return;
    let active = true;
    setResult({ key, value: 'checking' });
    const timer = window.setTimeout(() => {
      const requestParams: AvailabilityParams = JSON.parse(key);
      void AppointmentsService.checkAvailability(requestParams)
        .then((available) => {
          if (active) setResult({ key, value: available ? 'available' : 'occupied' });
        })
        .catch(() => {
          if (active) setResult({ key, value: 'error' });
        });
    }, 250);
    return () => { active = false; window.clearTimeout(timer); };
  }, [key, attempt]);

  return {
    availability: !key ? 'idle' : result.key === key ? result.value : 'checking',
    retry: () => { setResult({ key, value: 'checking' }); setAttempt((value) => value + 1); },
  };
}
