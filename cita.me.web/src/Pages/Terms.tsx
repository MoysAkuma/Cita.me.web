import React from 'react';
import { Box, Container, Paper, Typography } from '@mui/material';

export default function Terms(): React.JSX.Element {
  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 6 } }}>
      <Paper elevation={0} sx={{ p: { xs: 3, md: 4 }, borderRadius: 4 }}>
        <Box>
          <Typography variant="h4" gutterBottom>
            Términos y Condiciones
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
            Texto de marcador de posición. Pendiente de redacción y revisión legal.
          </Typography>
          <Typography variant="body1">
            Al utilizar Cita.me aceptas las condiciones de uso de la plataforma, incluyendo el registro de tu cuenta, la
            veracidad de tu información y el uso responsable de los servicios de citas.
          </Typography>
        </Box>
      </Paper>
    </Container>
  );
}
