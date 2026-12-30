import React, { useEffect, useState } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
} from '@mui/material';
import { paymentAPI } from '../api/paymentAPI';

const WalletPage = () => {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [amount, setAmount] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);

  let user = {};
  try {
    user = JSON.parse(localStorage.getItem('user') || '{}');
  } catch {
    user = {};
  }

  const loadHistory = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await paymentAPI.getHistory();
      setEntries(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load payment history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const released = entries
    .filter((e) => e.entryType === 'MILESTONE_RELEASE' && e.status === 'COMPLETED')
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const withdrawn = entries
    .filter((e) => e.entryType === 'WITHDRAWAL' && e.status === 'COMPLETED')
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const available = Math.max(0, released - withdrawn);

  const handleWithdraw = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const num = parseFloat(amount);
    if (!num || num <= 0) {
      setError('Enter a valid positive withdrawal amount.');
      return;
    }
    try {
      setWithdrawing(true);
      const idempotencyKey = `ui-withdraw-${user.id || 'u'}-${Date.now()}`;
      await paymentAPI.withdraw(num.toFixed(2), idempotencyKey);
      setSuccess(`Withdrawal of ₹${num.toFixed(2)} recorded.`);
      setAmount('');
      await loadHistory();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Withdrawal failed');
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper sx={{ p: 4 }}>
        <Typography variant="h5" gutterBottom>
          Payments & Ledger Wallet
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

        {user.role === 'FREELANCER' && (
          <Paper variant="outlined" sx={{ p: 2.5, mb: 3 }}>
            <Typography variant="subtitle1" gutterBottom>
              Available Balance: <strong>₹{available.toFixed(2)}</strong>
            </Typography>
            <Box component="form" onSubmit={handleWithdraw} sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
              <TextField
                size="small"
                type="number"
                label="Amount (₹)"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                inputProps={{ min: 0.01, step: 0.01 }}
                required
              />
              <Button type="submit" variant="contained" disabled={withdrawing || available <= 0}>
                {withdrawing ? 'Processing...' : 'Withdraw'}
              </Button>
            </Box>
          </Paper>
        )}

        <Typography variant="h6" gutterBottom>
          Ledger History
        </Typography>
        {loading ? (
          <Box sx={{ textAlign: 'center', py: 3 }}>
            <CircularProgress size={28} />
          </Box>
        ) : entries.length === 0 ? (
          <Alert severity="info">No ledger transactions yet.</Alert>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Type</TableCell>
                  <TableCell>Amount</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Reference</TableCell>
                  <TableCell>Date</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {entries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>{entry.entryType}</TableCell>
                    <TableCell>₹{Number(entry.amount).toFixed(2)}</TableCell>
                    <TableCell>
                      <Chip
                        label={entry.status}
                        size="small"
                        color={entry.status === 'COMPLETED' ? 'success' : 'warning'}
                      />
                    </TableCell>
                    <TableCell>{entry.providerReference || '—'}</TableCell>
                    <TableCell>
                      {entry.createdAt ? new Date(entry.createdAt).toLocaleString() : '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Container>
  );
};

export default WalletPage;
