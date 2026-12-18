import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ChatMessage, Profile, ServerEvent } from '@saath-home/shared';
import { listMessages, sendMessage } from '@/lib/api';

/**
 * The trip conversation.
 *
 * One hook for the whole feature, so the screen never knows where a message
 * came from. Today it reads through the API adapter; when the WebSocket API is
 * deployed, `applyServerEvent` below is already the handler for it and the
 * screen does not change.
 */
export function useTripChat(tripId: string, me: Profile | null, enabled: boolean) {
  const qc = useQueryClient();
  // Memoised: this is a dependency of applyServerEvent, which is a dependency
  // of the socket effect. A fresh array each render reopened the WebSocket on
  // every keystroke in the message box.
  const key = useMemo(() => ['trips', tripId, 'messages'] as const, [tripId]);

  const query = useQuery({
    queryKey: key,
    queryFn: () => listMessages(tripId, me?.userId ?? null),
    enabled: enabled && Boolean(me),
  });

  /** The WebSocket's inbound handler, wired here so the screen stays dumb. */
  const applyServerEvent = useCallback(
    (event: ServerEvent) => {
      if (event.type !== 'message' || event.message.tripId !== tripId) return;
      qc.setQueryData<ChatMessage[]>(key, (prev) => {
        const list = prev ?? [];
        if (list.some((m) => m.messageId === event.message.messageId)) return list;
        return [...list, event.message];
      });
    },
    [qc, tripId, key],
  );

  const send = useMutation({
    mutationFn: (text: string) => {
      if (!me) throw new Error('Sign in to send a message');
      return sendMessage(tripId, text, me);
    },
    onSuccess: (message) => applyServerEvent({ type: 'message', message }),
  });

  const wsRef = useRef<WebSocket | null>(null);
  useEffect(() => {
    const url = import.meta.env['VITE_WS_URL'] as string | undefined;
    if (!url || !enabled || !me) return;
    const ws = new WebSocket(url);
    wsRef.current = ws;
    ws.addEventListener('open', () => ws.send(JSON.stringify({ action: 'joinTrip', tripId })));
    ws.addEventListener('message', (e) => {
      try {
        applyServerEvent(JSON.parse(String(e.data)) as ServerEvent);
      } catch {
        // A frame we do not understand is not worth breaking the chat over.
      }
    });
    return () => {
      wsRef.current = null;
      ws.close();
    };
  }, [tripId, enabled, me, applyServerEvent]);

  return {
    messages: query.data ?? [],
    isPending: query.isPending,
    isError: query.isError,
    error: query.error,
    send: (text: string, onSent?: () => void) =>
      send.mutate(text, { onSuccess: () => onSent?.() }),
    isSending: send.isPending,
    sendError: send.error,
  };
}
