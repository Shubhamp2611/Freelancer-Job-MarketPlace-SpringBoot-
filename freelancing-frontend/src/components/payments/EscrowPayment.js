import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Paper,
  Typography,
  Button,
  CircularProgress,
  Alert,
  Card,
  CardContent,
  Divider,
  Stepper,
  Step,
  StepLabel
} from '@mui/material';
import { Payment as PaymentIcon, Security as SecurityIcon, Verified as VerifiedIcon } from '@mui/icons-material';
import { contractAPI } from '../../api/contractAPI';
import { payEscrowWithRazorpay } from '../../utils/razorpayCheckout';

const steps = ['Review Contract', 'Fund Escrow', 'Work Begins'];

const EscrowPayment = () => {
  const { contractId } = useParams();
  const navigate = useNavigate();
  const [contract, setContract] = useState(null);
  const [fetching, setFetching] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [activeStep, setActiveStep] = useState(1);

  useEffect(() => {
    contractAPI.getContractById(contractId)
      .then((res) => {
        setContract(res.data);
        if (res.data?.escrowFunded) setActiveStep(2);
      })
      .catch(() => setError('Failed to load contract details'))
      .finally(() => setFetching(false));
  }, [contractId]);

  const handlePayment = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await payEscrowWithRazorpay(contractId, contract?.title);
      const { data: refreshed } = await contractAPI.getContractById(contractId);
      setContract(refreshed);
      if (!refreshed?.escrowFunded) {
        setError('Payment received but escrow confirmation is pending. Refresh shortly.');
        return;
      }
      setActiveStep(2);
      setSuccess('Escrow funded and verified by server.');
      setTimeout(() => navigate(`/contracts/${contractId}`), 1200);
    } catch (err) {
      console.error('Error funding escrow:', err);
      setError(err.response?.data?.message || err.message || 'Failed to process payment');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <Box sx={{ textAlign: 'center', mt: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', mt: 4 }}>
      <Paper sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <SecurityIcon color="primary" sx={{ fontSize: 40, mr: 2 }} />
          <Box>
            <Typography variant="h5" gutterBottom>
              Secure Escrow Payment
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Your funds are protected until work is completed
            </Typography>
          </Box>
        </Box>
        
        <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>
        
        {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 3 }}>{success}</Alert>}
        
        <Card variant="outlined" sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Payment Summary{contract?.title ? ` — ${contract.title}` : ''}
            </Typography>
            
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography>Total Contract Escrow:</Typography>
              <Typography fontWeight="bold">₹{contract?.totalAmount ?? '—'}</Typography>
            </Box>
            
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography>Platform Fee (10%, deducted on release):</Typography>
              <Typography color="text.secondary">₹{contract?.platformFee ?? '—'}</Typography>
            </Box>
            
            <Divider sx={{ my: 2 }} />
            
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="h6">Total to Pay:</Typography>
              <Typography variant="h6" color="primary">₹{contract?.totalAmount ?? '—'}</Typography>
            </Box>
          </CardContent>
        </Card>
        
        <Card variant="outlined" sx={{ mb: 3, bgcolor: '#f8f9fa' }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <VerifiedIcon color="success" sx={{ mr: 1 }} />
              <Typography variant="subtitle1" fontWeight="bold">
                How Escrow Protects You
              </Typography>
            </Box>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              <li>
                <Typography variant="body2" color="text.secondary">
                  Funds held securely by platform
                </Typography>
              </li>
              <li>
                <Typography variant="body2" color="text.secondary">
                  Release only when you approve work
                </Typography>
              </li>
              <li>
                <Typography variant="body2" color="text.secondary">
                  14-day dispute period after delivery
                </Typography>
              </li>
              <li>
                <Typography variant="body2" color="text.secondary">
                  Full refund if work not delivered
                </Typography>
              </li>
            </ul>
          </CardContent>
        </Card>
        
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          By proceeding, you agree to our Terms of Service and authorize payment.
          Funds will be released to the freelancer upon your approval of completed work.
        </Typography>
        
        <Button
          fullWidth
          size="large"
          variant="contained"
          startIcon={loading ? <CircularProgress size={20} /> : <PaymentIcon />}
          onClick={handlePayment}
          disabled={loading || !contract || contract.escrowFunded}
          sx={{
            background: 'linear-gradient(45deg, #1976d2, #2196f3)',
            py: 1.5,
            fontSize: '1.1rem',
            borderRadius: 2
          }}
        >
          {contract?.escrowFunded
            ? 'Escrow Already Funded'
            : loading
              ? 'Processing...'
              : `Pay Securely ₹${contract?.totalAmount ?? ''}`}
        </Button>
        
        <Button
          fullWidth
          variant="outlined"
          sx={{ mt: 2, borderRadius: 2 }}
          onClick={() => navigate(`/contracts/${contractId}`)}
        >
          Cancel
        </Button>
      </Paper>
    </Box>
  );
};

export default EscrowPayment;