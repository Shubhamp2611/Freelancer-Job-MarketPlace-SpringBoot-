import React, { useEffect, useState, useRef } from 'react';
import {
  Paper,
  Typography,
  Box,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Divider,
} from '@mui/material';
import { Send } from '@mui/icons-material';
import { contractAPI } from '../../api/contractAPI';
import { subscribeToContractMessages } from '../../api/stompClient';

const ContractChat = ({ contractId, currentUserId }) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    contractAPI
      .getMessages(contractId)
      .then((res) => {
        if (active) setMessages(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Failed to load messages');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const unsubscribe = subscribeToContractMessages(contractId, (incoming) => {
      setMessages((prev) =>
        incoming?.id && prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
      );
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [contractId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    try {
      setSending(true);
      setError('');
      await contractAPI.sendMessage(contractId, trimmed);
      setText('');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
      <Typography variant="h6" gutterBottom>
        Contract Chat (Live)
      </Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Box
        sx={{
          maxHeight: 280,
          overflowY: 'auto',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 1,
          p: 2,
          mb: 2,
          bgcolor: 'background.default',
        }}
      >
        {loading ? (
          <Box sx={{ textAlign: 'center', py: 2 }}>
            <CircularProgress size={24} />
          </Box>
        ) : messages.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No messages yet. Start the conversation below.
          </Typography>
        ) : (
          messages.map((msg, idx) => {
            const isSystem = msg.type === 'SYSTEM';
            const senderId = msg.sender?.id ?? msg.senderId;
            const isMine = !isSystem && senderId === currentUserId;
            return (
              <Box
                key={msg.id ?? idx}
                sx={{
                  mb: 1.5,
                  textAlign: isSystem ? 'center' : isMine ? 'right' : 'left',
                }}
              >
                <Typography
                  variant="caption"
                  color="text.secondary"
                  display="block"
                >
                  {isSystem ? 'System' : isMine ? 'You' : msg.sender?.name || 'Participant'}
                  {msg.sendAt ? ` • ${new Date(msg.sendAt).toLocaleString()}` : ''}
                </Typography>
                <Box
                  component="span"
                  sx={{
                    display: 'inline-block',
                    px: 1.5,
                    py: 0.75,
                    borderRadius: 2,
                    bgcolor: isSystem ? 'var(--km-surface-hover)' : isMine ? 'primary.main' : 'var(--km-surface)',
                    color: isMine ? 'var(--km-accent-contrast)' : 'var(--km-text)',
                    border: isMine ? 'none' : '1px solid var(--km-border)',
                    fontSize: '0.875rem',
                    fontStyle: isSystem ? 'italic' : 'normal',
                  }}
                >
                  {msg.message}
                </Box>
              </Box>
            );
          })
        )}
        <div ref={endRef} />
      </Box>

      <Divider sx={{ mb: 2 }} />
      <Box component="form" onSubmit={handleSend} sx={{ display: 'flex', gap: 1 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Write a message..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={sending}
        />
        <Button
          type="submit"
          variant="contained"
          endIcon={<Send />}
          disabled={sending || !text.trim()}
        >
          Send
        </Button>
      </Box>
    </Paper>
  );
};

export default ContractChat;
