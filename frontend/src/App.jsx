import React, { useEffect, useState } from 'react';
import {
  Alert,
  AppBar,
  Box,
  CircularProgress,
  Container,
  Toolbar,
  Typography,
} from '@mui/material';
import { fetchPatients } from './api/client';
import PatientList from './components/PatientList';
import OrderDialog from './components/OrderDialog';

function App() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);

  useEffect(() => {
    let isCancelled = false;

    async function loadPatients() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchPatients();
        if (!isCancelled) {
          setPatients(data || []);
        }
      } catch (err) {
        if (!isCancelled) {
          setError(err.message || '無法取得住民列表，請確認後端服務已啟動');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    loadPatients();

    return () => {
      isCancelled = true;
    };
  }, []);

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'grey.50' }}>
      <AppBar position="static" elevation={1}>
        <Toolbar>
          <Typography variant="h6" component="h1">
            住民與醫囑管理系統（MVP）
          </Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="sm" sx={{ py: 4 }}>
        <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 2 }}>
          點擊住民以檢視、新增或編輯醫囑
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
            <CircularProgress />
          </Box>
        ) : (
          <PatientList
            patients={patients}
            onSelectPatient={(patient) => setSelectedPatient(patient)}
          />
        )}
      </Container>

      {selectedPatient && (
        <OrderDialog
          key={selectedPatient.id}
          patient={selectedPatient}
          open
          onClose={() => setSelectedPatient(null)}
        />
      )}
    </Box>
  );
}

export default App;
