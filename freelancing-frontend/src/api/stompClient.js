import { Client } from '@stomp/stompjs';
import { API_BASE_URL } from '../utils/constants';

export function subscribeToContractMessages(contractId, onMessage) {
  const brokerURL = API_BASE_URL.replace(/^http/, 'ws').replace(/\/api$/, '') + '/ws';
  const token = localStorage.getItem('token');

  const client = new Client({
    brokerURL,
    connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
    reconnectDelay: 5000,
    onConnect: () => {
      client.subscribe(`/topic/contracts/${contractId}/messages`, (msg) => {
        if (msg.body) {
          onMessage(JSON.parse(msg.body));
        }
      });
    },
  });

  client.activate();
  return () => client.deactivate();
}
