import { useEffect, useRef, useState } from 'react';

interface SyncMessage {
  transcription?: string;
  report?: string;
  step?: string;
  selectedTemplate?: string;
}

interface UseSyncReturn {
  isConnected: boolean;
  sendSync: (data: SyncMessage) => Promise<void>;
  onUpdate: (handler: (data: SyncMessage) => void) => void;
}

export function useWebSocket(sessionId: string): UseSyncReturn {
  const [isConnected, setIsConnected] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);
  const updateHandlerRef = useRef<((data: SyncMessage) => void) | null>(null);

  useEffect(() => {
    if (!sessionId) return;

    const eventSource = new EventSource(`/api/sync/${sessionId}`);
    eventSourceRef.current = eventSource;

    eventSource.onopen = () => {
      setIsConnected(true);
      console.log(`SSE connected to session: ${sessionId}`);
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log('Received SSE data:', data);
        if (updateHandlerRef.current) {
          updateHandlerRef.current(data);
        }
      } catch (error) {
        console.error('SSE message error:', error);
      }
    };

    eventSource.onerror = (error) => {
      setIsConnected(false);
      console.log('SSE disconnected/error:', error);
    };

    return () => {
      eventSource.close();
    };
  }, [sessionId]);

  const sendSync = async (data: SyncMessage) => {
    try {
      await fetch(`/api/sync/${sessionId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
    } catch (error) {
      console.error('Sync error:', error);
    }
  };

  const onUpdate = (handler: (data: SyncMessage) => void) => {
    updateHandlerRef.current = handler;
  };

  return {
    isConnected,
    sendSync,
    onUpdate
  };
}