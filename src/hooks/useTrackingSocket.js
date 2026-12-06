import { useCallback, useEffect, useRef, useState } from 'react';
import { getTrackingWebSocketUrl } from '../api/apiConfig';

const encodeFrame = (command, headers, body = '') => {
  const headerText = Object.entries(headers)
    .map(([key, value]) => `${key}:${String(value).replace(/\n/g, '')}`)
    .join('\n');
  return `${command}\n${headerText}\n\n${body}\0`;
};

const parseFrame = (raw) => {
  if (!raw || raw === '\n' || raw === '\r\n') return null;
  const frame = raw.replace(/^\n+/, '');
  if (!frame) return null;
  const separator = frame.indexOf('\n\n');
  if (separator < 0) return null;
  const lines = frame.slice(0, separator).split('\n');
  const command = lines.shift();
  const headers = Object.fromEntries(
    lines.map((line) => {
      const index = line.indexOf(':');
      return index < 0 ? [line, ''] : [line.slice(0, index), line.slice(index + 1)];
    })
  );
  return { command, headers, body: frame.slice(separator + 2).replace(/\0$/, '') };
};

export function useTrackingSocket({
  bookingUniqueId,
  token,
  onLocation,
  onReconnect,
  enabled = true,
}) {
  const socketRef = useRef(null);
  const reconnectRef = useRef(null);
  const heartbeatRef = useRef(null);
  const attemptsRef = useRef(0);
  const hadConnectedOnceRef = useRef(false);
  const onLocationRef = useRef(onLocation);
  const onReconnectRef = useRef(onReconnect);

  const [connectionState, setConnectionState] = useState(enabled ? 'connecting' : 'disabled');
  const [connectGeneration, setConnectGeneration] = useState(0);

  useEffect(() => {
    onLocationRef.current = onLocation;
  }, [onLocation]);

  useEffect(() => {
    onReconnectRef.current = onReconnect;
  }, [onReconnect]);

  useEffect(() => {
    if (!enabled || !bookingUniqueId || !token) {
      setConnectionState('disabled');
      return undefined;
    }

    let disposed = false;
    let authenticationRejected = false;

    const clearTimers = () => {
      if (reconnectRef.current) {
        window.clearTimeout(reconnectRef.current);
        reconnectRef.current = null;
      }
      if (heartbeatRef.current) {
        window.clearInterval(heartbeatRef.current);
        heartbeatRef.current = null;
      }
    };

    const connect = () => {
      if (disposed) return;
      clearTimers();
      setConnectionState(attemptsRef.current > 0 ? 'reconnecting' : 'connecting');

      const socket = new WebSocket(getTrackingWebSocketUrl());
      socketRef.current = socket;

      socket.onopen = () => {
        if (disposed) {
          socket.close();
          return;
        }
        attemptsRef.current = 0;
        socket.send(
          encodeFrame('CONNECT', {
            Authorization: `Bearer ${token}`,
            'accept-version': '1.2',
            'heart-beat': '10000,10000',
          })
        );
      };

      socket.onmessage = (event) => {
        const chunks = String(event.data || '').split('\0');
        for (const chunk of chunks) {
          const frame = parseFrame(chunk);
          if (!frame) continue;

          if (frame.command === 'CONNECTED') {
            socket.send(
              encodeFrame('SUBSCRIBE', {
                id: `tracking-${bookingUniqueId}`,
                destination: `/topic/bookings/${bookingUniqueId}/tracking`,
                ack: 'auto',
              })
            );
            setConnectionState('connected');

            // Keepalive STOMP heartbeat LF ping every 10s
            heartbeatRef.current = window.setInterval(() => {
              if (socket.readyState === WebSocket.OPEN) {
                socket.send('\n');
              }
            }, 10000);

            if (hadConnectedOnceRef.current) {
              onReconnectRef.current?.();
            }
            hadConnectedOnceRef.current = true;
          } else if (frame.command === 'MESSAGE' && frame.body) {
            try {
              onLocationRef.current?.(JSON.parse(frame.body));
            } catch {
              // Ignore malformed message payloads; REST recovery remains authoritative.
            }
          } else if (frame.command === 'ERROR') {
            const body = frame.body || '';
            if (/401|403|unauthori[sz]ed|forbidden|token.*(expired|invalid)/i.test(body)) {
              authenticationRejected = true;
              setConnectionState('error');
              window.dispatchEvent(new Event('quickfix:session-expired'));
              socket.close();
            } else {
              setConnectionState('reconnecting');
            }
          }
        }
      };

      socket.onerror = () => {
        if (!disposed) setConnectionState('reconnecting');
      };

      socket.onclose = () => {
        clearTimers();
        if (disposed || authenticationRejected) return;
        attemptsRef.current += 1;
        setConnectionState('reconnecting');
        const delay = Math.min(20000, 1000 * 2 ** Math.min(attemptsRef.current - 1, 4));
        reconnectRef.current = window.setTimeout(connect, delay);
      };
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible' || disposed) return;
      if (socketRef.current?.readyState !== WebSocket.OPEN) {
        connect();
      } else {
        onReconnectRef.current?.();
      }
    };

    const handleOnline = () => {
      if (!disposed && socketRef.current?.readyState !== WebSocket.OPEN) {
        connect();
      }
    };

    connect();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);

    return () => {
      disposed = true;
      clearTimers();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        try {
          socketRef.current.send(encodeFrame('UNSUBSCRIBE', { id: `tracking-${bookingUniqueId}` }));
          socketRef.current.send(encodeFrame('DISCONNECT', { receipt: 'tracking-close' }));
        } catch {
          // ignore
        }
        socketRef.current.close();
      }
      socketRef.current = null;
    };
  }, [bookingUniqueId, enabled, token, connectGeneration]);

  const sendLocation = useCallback(
    (location) => {
      const socket = socketRef.current;
      if (socket?.readyState !== WebSocket.OPEN) return false;
      socket.send(
        encodeFrame(
          'SEND',
          {
            destination: '/app/tracking/location/update',
            'content-type': 'application/json',
          },
          JSON.stringify({ bookingUniqueId, ...location })
        )
      );
      return true;
    },
    [bookingUniqueId]
  );

  const startSession = useCallback(() => {
    const socket = socketRef.current;
    if (socket?.readyState !== WebSocket.OPEN) return false;
    socket.send(
      encodeFrame(
        'SEND',
        {
          destination: '/app/tracking/session/start',
          'content-type': 'application/json',
        },
        JSON.stringify({ bookingUniqueId })
      )
    );
    return true;
  }, [bookingUniqueId]);

  const stopSession = useCallback(
    (reason = 'SESSION_ENDED') => {
      const socket = socketRef.current;
      if (socket?.readyState !== WebSocket.OPEN) return false;
      socket.send(
        encodeFrame(
          'SEND',
          {
            destination: '/app/tracking/session/stop',
            'content-type': 'application/json',
          },
          JSON.stringify({ bookingUniqueId, reason })
        )
      );
      return true;
    },
    [bookingUniqueId]
  );

  const reconnect = useCallback(() => {
    setConnectGeneration((prev) => prev + 1);
  }, []);

  return { connectionState, sendLocation, startSession, stopSession, reconnect };
}
