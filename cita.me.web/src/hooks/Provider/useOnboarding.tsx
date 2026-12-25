import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createProvider } from '../../services/ProviderService';
import { useAsyncStatus } from '../common/useAsyncStatus';
import { useAuth } from '../../contexts/AuthContext';

export const useOnboarding = (userId: string) => {
    const { loading, error, success, start, succeed, fail, finish } = useAsyncStatus();
    const [providerId, setProviderId] = useState<string | null>(null);
    const navigate = useNavigate();
    const { updateUser } = useAuth();

    const onboard = async (input: any) => {
        start();
        try {
            const response = await createProvider(userId, input);
            const id = response?.id;

            setProviderId(id ?? null);
            succeed();

            if (id) {
                updateUser({ is_provider: true, proveedor_id: id });
                navigate(`/provider/${id}`);
                return;
            }

            navigate('/search');
        } catch (err: unknown) {
            fail(err, 'An error occurred');
        } finally {
            finish();
        }
    };

    return { loading, error, success, providerId, onboard };
};
