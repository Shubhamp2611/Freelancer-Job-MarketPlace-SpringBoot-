import React from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
} from '@mui/material';

const ContractsPage = () => {
  return (
    <Container maxWidth="lg">
      <Paper sx={{ p: 4, mt: 4 }}>
        <Typography variant="h4" gutterBottom>
          Contracts Page
        </Typography>
        <Typography>
          This page will display all contracts. Coming soon!
        </Typography>
      </Paper>
    </Container>
  );
};

export default ContractsPage;