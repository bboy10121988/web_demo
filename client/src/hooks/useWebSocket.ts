import { useEffect, useRef, useState } from 'react';

interface WebSocketMessage {
  type: 'update';
  transcription?: string;
  report?: string;
  step?: string;
}

interface UseWebSocketReturn {
  isConnected: boolean;
  sendSync: (data: { transcription?: string; report?: string; step?: string }) => void;
  onUpdate: (handler: (data: WebSocketMessage) => void) => void;
}

export function useWebSocket(sessionId: string): UseWebSocketReturn {
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const updateHandlerRef = useRef<((data: WebSocketMessage) => void) | null>(null);

  useEffect(() => {
    if (!sessionId) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.hostname}:8080`;
    
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);
      ws.send(JSON.stringify({ type: 'join', sessionId }));
      console.log('WebSocket connected');
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'update' && updateHandlerRef.current) {
          updateHandlerRef.current(data);
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    };

    ws.onclose = () => {
      setIsConnected(false);
      console.log('WebSocket disconnected');
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      setIsConnected(false);
    };

    return () => {
      ws.close();
    };
  }, [sessionId]);

  const sendSync = (data: { transcription?: string; report?: string; step?: string }) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'sync',
        ...data
      }));
    }
  };

  const onUpdate = (handler: (data: WebSocketMessage) => void) => {
    updateHandlerRef.current = handler;
  };

  return {
    isConnected,
    sendSync,
    onUpdate
  };
}