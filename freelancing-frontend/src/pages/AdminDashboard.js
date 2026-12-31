import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Typography,
  Box,
  Chip,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Alert,
  CircularProgress,
  TextField,
  Button,
  MenuItem,
} from '@mui/material';
import {
  People,
  Work,
  AccountBalanceWallet,
  AssignmentTurnedIn,
  Gavel,
} from '@mui/icons-material';
import { adminAPI } from '../api/adminAPI';
import { jobAPI } from '../api/jobAPI';

const DARK = {
  bg: 'var(--km-bg)',
  paper: 'var(--km-paper)',
  border: 'var(--km-border)',
  text: 'var(--km-text)',
  subtle: 'var(--km-subtle)',
};

const StatCard = ({ icon, value, label, color }) => (
  <Paper
    elevation={0}
    sx={{
      p: 3,
      borderRadius: '16px',
      background: DARK.paper,
      border: `1px solid ${DARK.border}`,
      height: '100%',
    }}
  >
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5, color }}>
      {icon}
      <Typography sx={{ color: DARK.subtle, fontSize: '0.85rem', fontWeight: 600 }}>
        {label}
      </Typography>
    </Box>
    <Typography sx={{ fontWeight: 800, fontSize: '1.85rem', color: DARK.text }}>
      {value}
    </Typography>
  </Paper>
);

const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);
  const [financials, setFinancials] = useState(null);
  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);

  const [contractId, setContractId] = useState('');
  const [resolution, setResolution] = useState('CANCELLED');
  const [notes, setNotes] = useState('');
  const [resolving, setResolving] = useState(false);
  const [disputeMsg, setDisputeMsg] = useState('');
  const [disputeErr, setDisputeErr] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const [statsRes, finRes, usersRes, jobsRes] = await Promise.all([
        adminAPI.getDashboardStats(),
        adminAPI.getFinancialReport(),
        adminAPI.getUsers(),
        jobAPI.getAllJobs(),
      ]);
      setStats(statsRes.data);
      setFinancials(finRes.data);
      setUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
      setJobs(Array.isArray(jobsRes.data) ? jobsRes.data : []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load admin dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleResolveDispute = async (e) => {
    e.preventDefault();
    setDisputeMsg('');
    setDisputeErr('');
    if (!contractId) {
      setDisputeErr('Contract ID is required.');
      return;
    }
    try {
      setResolving(true);
      const res = await adminAPI.resolveDispute(contractId, resolution, notes);
      setDisputeMsg(`Contract #${res.data?.id ?? contractId} resolved as ${res.data?.status ?? resolution}.`);
      setContractId('');
      setNotes('');
      await loadData();
    } catch (err) {
      setDisputeErr(err.response?.data?.message || err.message || 'Failed to resolve dispute');
    } finally {
      setResolving(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ background: DARK.bg, minHeight: '100vh', display: 'flex', justifyContent: 'center', pt: 10 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ background: DARK.bg, minHeight: '100vh', py: 4, color: DARK.text }}>
      <Container maxWidth="lg">
        <Typography variant="h4" fontWeight={800} gutterBottom>
          Admin Dashboard
        </Typography>
        <Typography sx={{ color: DARK.subtle, mb: 3 }}>
          Live platform metrics, users, jobs, and dispute resolution.
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard icon={<People />} value={stats?.totalUsers ?? 0} label="Total Users" color="#818CF8" />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard icon={<Work />} value={`${stats?.openJobs ?? 0} / ${stats?.totalJobs ?? 0}`} label="Open / Total Jobs" color="#6EE7B7" />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard icon={<AssignmentTurnedIn />} value={`${stats?.activeContracts ?? 0} / ${stats?.totalContracts ?? 0}`} label="Active / Total Contracts" color="#FBBF24" />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard icon={<AccountBalanceWallet />} value={`₹${financials?.totalContractValue ?? 0}`} label="Total Contract Value" color="#34D399" />
          </Grid>
        </Grid>

        <Paper elevation={0} sx={{ p: 3, mb: 4, background: DARK.paper, border: `1px solid ${DARK.border}`, borderRadius: '16px' }}>
          <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2, color: DARK.text }}>
            <Gavel fontSize="small" /> Resolve Disputed Contract
          </Typography>
          {disputeErr && <Alert severity="error" sx={{ mb: 2 }}>{disputeErr}</Alert>}
          {disputeMsg && <Alert severity="success" sx={{ mb: 2 }}>{disputeMsg}</Alert>}
          <Box component="form" onSubmit={handleResolveDispute} sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
            <TextField
              size="small"
              type="number"
              label="Contract ID"
              value={contractId}
              onChange={(e) => setContractId(e.target.value)}
              required
              sx={{ width: 150, input: { color: DARK.text }, label: { color: DARK.subtle } }}
            />
            <TextField
              size="small"
              select
              label="Resolution"
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
              sx={{ width: 170, '& .MuiSelect-select': { color: DARK.text }, label: { color: DARK.subtle } }}
            >
              <MenuItem value="ACTIVE">ACTIVE</MenuItem>
              <MenuItem value="COMPLETED">COMPLETED</MenuItem>
              <MenuItem value="CANCELLED">CANCELLED (Refund unpaid escrow)</MenuItem>
            </TextField>
            <TextField
              size="small"
              label="Resolution Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              sx={{ flexGrow: 1, minWidth: 220, input: { color: DARK.text }, label: { color: DARK.subtle } }}
            />
            <Button type="submit" variant="contained" disabled={resolving}>
              {resolving ? 'Resolving...' : 'Resolve'}
            </Button>
          </Box>
        </Paper>

        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Paper elevation={0} sx={{ p: 3, background: DARK.paper, border: `1px solid ${DARK.border}`, borderRadius: '16px' }}>
              <Typography variant="h6" sx={{ mb: 2, color: DARK.text }}>
                Users ({users.length})
              </Typography>
              {users.length === 0 ? (
                <Typography sx={{ color: DARK.subtle }}>No users found.</Typography>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ color: DARK.subtle }}>Name</TableCell>
                        <TableCell sx={{ color: DARK.subtle }}>Email</TableCell>
                        <TableCell sx={{ color: DARK.subtle }}>Role</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {users.map((u) => (
                        <TableRow key={u.id}>
                          <TableCell sx={{ color: DARK.text }}>{u.name}</TableCell>
                          <TableCell sx={{ color: DARK.subtle }}>{u.email}</TableCell>
                          <TableCell>
                            <Chip label={u.role} size="small" color={u.role === 'ADMIN' ? 'error' : u.role === 'CLIENT' ? 'success' : 'primary'} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Paper>
          </Grid>

          <Grid item xs={12} md={6}>
            <Paper elevation={0} sx={{ p: 3, background: DARK.paper, border: `1px solid ${DARK.border}`, borderRadius: '16px' }}>
              <Typography variant="h6" sx={{ mb: 2, color: DARK.text }}>
                Jobs ({jobs.length})
              </Typography>
              {jobs.length === 0 ? (
                <Typography sx={{ color: DARK.subtle }}>No jobs posted yet.</Typography>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ color: DARK.subtle }}>Title</TableCell>
                        <TableCell sx={{ color: DARK.subtle }}>Budget</TableCell>
                        <TableCell sx={{ color: DARK.subtle }}>Status</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {jobs.map((j) => (
                        <TableRow key={j.id}>
                          <TableCell sx={{ color: DARK.text }}>{j.title}</TableCell>
                          <TableCell sx={{ color: DARK.subtle }}>₹{j.budget}</TableCell>
                          <TableCell>
                            <Chip label={j.status} size="small" />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Paper>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

export default AdminDashboard;
