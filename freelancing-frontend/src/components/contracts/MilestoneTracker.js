// src/components/contracts/MilestoneTracker.js
import React from 'react';
import {
  Box,
  Stepper,
  Step,
  StepLabel,
  StepContent,
  Paper,
  Typography,
  Chip,
  Button,
  TextField,
  Alert,
} from '@mui/material';
import {
  CheckCircle,
  Pending,
  PlayCircle,
  HourglassEmpty,
  Task,
} from '@mui/icons-material';
import { useMutation, useQuery } from '@tanstack/react-query';
import { contractAPI } from '../../api/contractAPI';
import { payMilestoneEscrowWithRazorpay } from '../../utils/razorpayCheckout';
import LoadingSpinner from '../common/LoadingSpinner';

const MilestoneTracker = ({ contractId, userRole, contractEscrowFunded = false, onUpdated, onMilestonesLoaded }) => {
  const [inputs, setInputs] = React.useState({});
  const [fundingId, setFundingId] = React.useState(null);
  const [actionError, setActionError] = React.useState('');
  const [actionSuccess, setActionSuccess] = React.useState('');

  const { data: milestones, isLoading, error, refetch } = useQuery({
    queryKey: ['milestones', contractId],
    queryFn: () => contractAPI.getMilestones(contractId),
    enabled: !!contractId,
  });

  const handleSuccess = (msg) => {
    setActionError('');
    setActionSuccess(msg);
    refetch();
    if (onUpdated) onUpdated();
  };

  const handleError = (err, fallback) => {
    setActionSuccess('');
    setActionError(err.response?.data?.message || err.message || fallback);
  };

  const submitMilestoneMutation = useMutation({
    mutationFn: ({ milestoneId, deliverables }) =>
      contractAPI.submitMilestone(milestoneId, deliverables),
    onSuccess: () => handleSuccess('Milestone submitted for review.'),
    onError: (err) => handleError(err, 'Failed to submit milestone'),
  });

  const approveMilestoneMutation = useMutation({
    mutationFn: ({ milestoneId, feedback }) =>
      contractAPI.approveMilestone(milestoneId, feedback),
    onSuccess: () => handleSuccess('Milestone approved and net earnings released.'),
    onError: (err) => handleError(err, 'Failed to approve milestone'),
  });

  const requestRevisionMutation = useMutation({
    mutationFn: ({ milestoneId, feedback }) =>
      contractAPI.requestRevision(milestoneId, feedback),
    onSuccess: () => handleSuccess('Revision requested.'),
    onError: (err) => handleError(err, 'Failed to request revision'),
  });

  const cancelMilestoneMutation = useMutation({
    mutationFn: ({ milestoneId, reason }) =>
      contractAPI.cancelMilestone(milestoneId, reason),
    onSuccess: () => handleSuccess('Milestone cancelled. Any funded balance was refunded.'),
    onError: (err) => handleError(err, 'Failed to cancel milestone'),
  });

  const handleFundMilestone = async (milestone) => {
    try {
      setFundingId(milestone.id);
      setActionError('');
      setActionSuccess('');
      await payMilestoneEscrowWithRazorpay(milestone.id, milestone.title);
      handleSuccess(`Milestone "${milestone.title}" escrow funded.`);
    } catch (err) {
      handleError(err, 'Failed to fund milestone escrow');
    } finally {
      setFundingId(null);
    }
  };

  const setRowInput = (id, value) =>
    setInputs((prev) => ({ ...prev, [id]: value }));

  const getStepIcon = (status) => {
    switch (status) {
      case 'COMPLETED':
      case 'APPROVED':
      case 'PAID':
        return <CheckCircle color="success" />;
      case 'IN_PROGRESS':
        return <PlayCircle color="primary" />;
      case 'SUBMITTED':
        return <Task color="warning" />;
      case 'REVISION_REQUESTED':
        return <HourglassEmpty color="error" />;
      default:
        return <Pending color="disabled" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'APPROVED':
      case 'PAID':
      case 'COMPLETED':
        return 'success';
      case 'IN_PROGRESS':
        return 'primary';
      case 'SUBMITTED':
        return 'warning';
      case 'REVISION_REQUESTED':
        return 'error';
      default:
        return 'default';
    }
  };

  React.useEffect(() => {
    if (onMilestonesLoaded && Array.isArray(milestones?.data)) {
      onMilestonesLoaded(milestones.data);
    }
  }, [milestones, onMilestonesLoaded]);

  if (isLoading) return <LoadingSpinner message="Loading milestones..." />;
  if (error) return <Alert severity="error" sx={{ mb: 3 }}>Error loading milestones</Alert>;

  const rows = Array.isArray(milestones?.data) ? milestones.data : [];
  const busy =
    fundingId !== null ||
    submitMilestoneMutation.isPending ||
    approveMilestoneMutation.isPending ||
    requestRevisionMutation.isPending ||
    cancelMilestoneMutation.isPending;

  return (
    <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
      <Typography variant="h6" gutterBottom>
        Milestones
      </Typography>

      {actionError && <Alert severity="error" sx={{ mb: 2 }}>{actionError}</Alert>}
      {actionSuccess && <Alert severity="success" sx={{ mb: 2 }}>{actionSuccess}</Alert>}

      {rows.length === 0 ? (
        <Alert severity="info">No milestones found for this contract yet.</Alert>
      ) : (
        <Stepper orientation="vertical">
          {rows.map((milestone) => {
            const value = inputs[milestone.id] || '';
            return (
              <Step key={milestone.id} active={true}>
                <StepLabel StepIconComponent={() => getStepIcon(milestone.status)}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                    <Typography variant="subtitle1">{milestone.title}</Typography>
                    <Chip
                      label={milestone.status}
                      size="small"
                      color={getStatusColor(milestone.status)}
                    />
                    <Chip
                      label={`₹${milestone.amount}`}
                      size="small"
                      variant="outlined"
                    />
                    {(milestone.escrowFunded || contractEscrowFunded) && (
                      <Chip label="Funded" size="small" color="success" variant="outlined" />
                    )}
                  </Box>
                </StepLabel>

                <StepContent>
                  <Typography variant="body2" paragraph>
                    {milestone.description}
                  </Typography>

                  {milestone.deliverables && (
                    <Typography variant="body2" color="text.secondary">
                      <strong>Deliverables:</strong> {milestone.deliverables}
                    </Typography>
                  )}

                  {milestone.clientFeedback && (
                    <Alert severity="info" sx={{ mt: 1 }}>
                      <strong>Client Feedback:</strong> {milestone.clientFeedback}
                    </Alert>
                  )}

                  <Box sx={{ mt: 2, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {userRole === 'FREELANCER' &&
                      (milestone.status === 'IN_PROGRESS' ||
                        milestone.status === 'REVISION_REQUESTED') && (
                        <>
                          <TextField
                            size="small"
                            placeholder="Deliverable link or notes"
                            value={value}
                            onChange={(e) => setRowInput(milestone.id, e.target.value)}
                            sx={{ flexGrow: 1, minWidth: 220 }}
                          />
                          <Button
                            variant={milestone.status === 'IN_PROGRESS' ? 'contained' : 'outlined'}
                            size="small"
                            disabled={busy || !value.trim()}
                            onClick={() =>
                              submitMilestoneMutation.mutate({
                                milestoneId: milestone.id,
                                deliverables: value.trim(),
                              })
                            }
                          >
                            {milestone.status === 'IN_PROGRESS' ? 'Submit for Review' : 'Submit Revision'}
                          </Button>
                        </>
                      )}

                    {userRole === 'CLIENT' &&
                      (milestone.status === 'PENDING' || milestone.status === 'IN_PROGRESS') && (
                        <>
                          {!(milestone.escrowFunded || contractEscrowFunded) && (
                            <Button
                              variant="contained"
                              size="small"
                              disabled={busy}
                              onClick={() => handleFundMilestone(milestone)}
                            >
                              {fundingId === milestone.id ? 'Opening...' : `Fund Milestone (₹${milestone.amount})`}
                            </Button>
                          )}
                          <TextField
                            size="small"
                            placeholder="Cancel reason (optional)"
                            value={value}
                            onChange={(e) => setRowInput(milestone.id, e.target.value)}
                            sx={{ flexGrow: 1, minWidth: 180 }}
                          />
                          <Button
                            variant="outlined"
                            color="error"
                            size="small"
                            disabled={busy}
                            onClick={() =>
                              cancelMilestoneMutation.mutate({
                                milestoneId: milestone.id,
                                reason: value.trim(),
                              })
                            }
                          >
                            Cancel
                          </Button>
                        </>
                      )}

                    {userRole === 'CLIENT' && milestone.status === 'SUBMITTED' && (
                      <>
                        <TextField
                          size="small"
                          placeholder="Feedback (required for revision)"
                          value={value}
                          onChange={(e) => setRowInput(milestone.id, e.target.value)}
                          sx={{ flexGrow: 1, minWidth: 220 }}
                        />
                        <Button
                          variant="contained"
                          color="success"
                          size="small"
                          disabled={busy}
                          onClick={() =>
                            approveMilestoneMutation.mutate({
                              milestoneId: milestone.id,
                              feedback: value.trim(),
                            })
                          }
                        >
                          Approve
                        </Button>
                        <Button
                          variant="outlined"
                          color="error"
                          size="small"
                          disabled={busy || !value.trim()}
                          onClick={() =>
                            requestRevisionMutation.mutate({
                              milestoneId: milestone.id,
                              feedback: value.trim(),
                            })
                          }
                        >
                          Request Revision
                        </Button>
                      </>
                    )}
                  </Box>

                  <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                    Due: {milestone.dueDate ? new Date(milestone.dueDate).toLocaleDateString() : '—'}
                  </Typography>
                </StepContent>
              </Step>
            );
          })}
        </Stepper>
      )}
    </Paper>
  );
};

export default MilestoneTracker;
