import { Alert, Box, Card, CardContent, Stack, Typography } from '@mui/material';

const plans = [
  {
    name: 'Free',
    price: '$0',
    features: ['Un negocio en la plataforma', 'Hasta 100 clientes']
  },
  {
    name: 'Business',
    price: '$200',
    features: ['Hasta 3,000 clientes']
  },
  {
    name: 'Premium',
    price: '$10,000',
    features: ['Clientes ilimitados', 'Primer lugar en búsquedas', 'Negocio marcado como recomendado']
  }
];

export default function PricingPlans(): React.JSX.Element {
  return (
    <Box component="section" aria-labelledby="pricing-plans-title" sx={{ mb: 3 }}>
      <Typography id="pricing-plans-title" variant="h5" gutterBottom>
        Planes para proveedores
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Conoce los planes para tu negocio.
      </Typography>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' } }}>
        {plans.map((plan) => (
          <Card key={plan.name} variant="outlined" sx={{ height: '100%' }}>
            <CardContent>
              <Stack spacing={1}>
                <Typography variant="h6">{plan.name}</Typography>
                <Typography variant="h5" component="p">
                  {plan.price} MXN
                  <Typography component="span" variant="body2" color="text.secondary"> / mes</Typography>
                </Typography>
                <Box component="ul" sx={{ pl: 2.5, my: 1 }}>
                  {plan.features.map((feature) => (
                    <Typography component="li" variant="body2" key={feature}>{feature}</Typography>
                  ))}
                </Box>
              </Stack>
            </CardContent>
          </Card>
        ))}
      </Box>
      <Alert severity="info" sx={{ mt: 2 }}>
        Los planes son informativos; su selección, facturación, funciones y límites aún no están disponibles.
      </Alert>
    </Box>
  );
}
