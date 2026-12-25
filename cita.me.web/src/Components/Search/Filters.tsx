import { useEffect, useState } from 'react';
import { Delete, FilterList } from "@mui/icons-material";
import LocationOnIcon from '@mui/icons-material/LocationOn';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import { FiltersFetch } from '../../data/providers';
import { useCatProveedores } from '../../hooks/Catalogues/useCatProveedores';
import { 
    TextField, 
    Typography, 
    IconButton, 
    Button,
    Box,
    Divider,
    MenuItem
} from "@mui/material";

interface FilterValues {
    categoria: string;
    state: string;
    city: string;
    availabilityDate: string;
}

type FiltersProps = {
    onSearch?: (filters: FiltersFetch) => void | Promise<void>;
};

type CategoryOption = {
    id: number;
    name: string;
};

const toOptionalNumber = (value: string | number | null | undefined): number | undefined => {
    if (value === '' || value === null || value === undefined) {
        return undefined;
    }

    const numberValue = Number(String(value).trim());
    return Number.isFinite(numberValue) ? numberValue : undefined;
};

export default function Filters({ onSearch }: FiltersProps): React.JSX.Element {
    const [showFilters, setShowFilters] = useState(false);
    const { getProveedores, loading, error } = useCatProveedores();
    const [categories, setCategories] = useState<CategoryOption[]>([]);
    const [filters, setFilters] = useState<FilterValues>({
        categoria: '',
        state: '',
        city: '',
        availabilityDate: ''
    });

    useEffect(() => {
        void getProveedores()
            .then((response: any) => {
                const items = Array.isArray(response)
                    ? response
                    : Array.isArray(response?.data)
                        ? response.data
                        : [];

                setCategories(items
                    .map((item: any): CategoryOption | null => {
                        const id = Number(item?.id);
                        const name = item?.nombre ?? item?.name;
                        return Number.isFinite(id) && name
                            ? { id, name: String(name) }
                            : null;
                    })
                    .filter((item: CategoryOption | null): item is CategoryOption => item !== null));
            })
            .catch(() => setCategories([]));
    }, []);

    const handleFilterChange = (field: keyof FilterValues, value: string) => {
        setFilters(prev => ({ ...prev, [field]: value }));
    };

    const handleClearFilters = () => {
        setFilters({
            categoria: '',
            state: '',
            city: '',
            availabilityDate: ''
        });
        void onSearch?.({});
    };

    const handleApplyFilters = () => {
        const payload: FiltersFetch = {
            categoria: toOptionalNumber(filters.categoria),
            estado: toOptionalNumber(filters.state),
            ciudad: toOptionalNumber(filters.city)
        };

        void onSearch?.(payload);
    };

    return (
        <Box sx={{ width: '100%' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="h6">Filtros</Typography>
                <IconButton 
                    onClick={() => setShowFilters(!showFilters)}
                    color="primary"
                >
                    <FilterList />
                </IconButton>
            </Box>

            {showFilters && (
                <Box sx={{ p: 2, border: '1px solid #e0e0e0', borderRadius: 2, backgroundColor: '#fafafa' }}>
                    <Box sx={{ mb: 3 }}>
                        <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                            Categoría
                        </Typography>
                        <TextField
                            fullWidth
                            select
                            variant="outlined"
                            size="small"
                            label="Categoría"
                            value={filters.categoria}
                            disabled={loading}
                            helperText={error ?? undefined}
                            onChange={(e) => handleFilterChange('categoria', e.target.value)}
                        >
                            <MenuItem value="">Todas las categorías</MenuItem>
                            {categories.map((category) => (
                                <MenuItem key={category.id} value={category.id}>
                                    {category.name}
                                </MenuItem>
                            ))}
                        </TextField>
                    </Box>

                    <Divider sx={{ my: 2 }} />

                    {/* Location Section */}
                    <Box sx={{ mb: 3 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                            <LocationOnIcon sx={{ mr: 1, color: 'primary.main' }} />
                            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                                Ubicación
                            </Typography>
                        </Box>
                        <Box
                            sx={{
                                display: 'grid',
                                gap: 2,
                                gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }
                            }}
                        >
                            <Box>
                                <TextField
                                    fullWidth
                                    variant="outlined"
                                    size="small"
                                    label="Estado/Provincia"
                                    placeholder="Ingrese estado/provincia"
                                    value={filters.state}
                                    onChange={(e) => handleFilterChange('state', e.target.value)}
                                />
                            </Box>
                            <Box>
                                <TextField
                                    fullWidth
                                    variant="outlined"
                                    size="small"
                                    label="Ciudad"
                                    placeholder="Ingrese ciudad"
                                    value={filters.city}
                                    onChange={(e) => handleFilterChange('city', e.target.value)}
                                />
                            </Box>
                        </Box>
                    </Box>

                    <Divider sx={{ my: 2 }} />

                    {/* Date of Availability */}
                    <Box sx={{ mb: 3 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                            <CalendarTodayIcon sx={{ mr: 1, color: 'primary.main' }} />
                            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                                Fecha de Disponibilidad
                            </Typography>
                        </Box>
                        <TextField
                            fullWidth
                            variant="outlined"
                            size="small"
                            type="date"
                            value={filters.availabilityDate}
                            onChange={(e) => handleFilterChange('availabilityDate', e.target.value)}
                            slotProps={{
                                inputLabel: { shrink: true },
                            }}
                        />
                    </Box>

                    {/* Action Buttons */}
                    <Box sx={{ display: 'flex', gap: 2, mt: 3 }}>
                        <Button 
                            type="button"
                            variant="contained" 
                            color="primary"
                            fullWidth
                            onClick={handleApplyFilters}
                        >
                            Buscar
                        </Button>
                        <Button 
                            variant="outlined" 
                            color="secondary"
                            startIcon={<Delete />}
                            onClick={handleClearFilters}
                        >
                            Limpiar
                        </Button>
                    </Box>
                </Box>
            )}
        </Box>
    );
}