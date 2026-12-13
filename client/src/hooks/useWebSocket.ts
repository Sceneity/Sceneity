/**
 * useWebSocket Hook - React hook for WebSocket connection management
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import socketService, { type SocketEventHandler, type TaskCallbacks } from '../services/socketService';

/**
 * Connection status
 */
export const ConnectionStatus = {
    CONNECTING: 'connecting',
    CONNECTED: 'connected',
    DISCONNECTED: 'disconnected',
    RECONNECTING: 'reconnecting',
    FAILED: 'failed'
} as const;

export type ConnectionStatusValue = typeof ConnectionStatus[keyof typeof ConnectionStatus];

export interface UseWebSocketOptions {
    autoConnect?: boolean;
    autoReconnect?: boolean;
    onConnect?: () => void;
    onDisconnect?: () => void;
    onMessage?: (data: unknown) => void;
    onError?: (err: unknown) => void;
}

/**
 * useWebSocket Hook
 */
export function useWebSocket(options: UseWebSocketOptions = {}) {
    const {
        autoConnect = true,
        autoReconnect = true,
        onConnect,
        onDisconnect,
        onMessage,
        onError
    } = options;

    const [status, setStatus] = useState<ConnectionStatusValue>(ConnectionStatus.DISCONNECTED);
    const [error, setError] = useState<string | null>(null);
    const listenersRef = useRef<Map<string, Set<SocketEventHandler<any>>>>(new Map());

    /**
     * Connect to WebSocket
     */
    const connect = useCallback(async () => {
        setStatus(ConnectionStatus.CONNECTING);
        setError(null);

        try {
            await socketService.connect();
            setStatus(ConnectionStatus.CONNECTED);
            onConnect?.();
        } catch (err) {
            setStatus(ConnectionStatus.FAILED);
            setError(err instanceof Error ? err.message : 'Connection failed');
            onError?.(err);
        }
    }, [onConnect, onError]);

    /**
     * Disconnect from WebSocket
     */
    const disconnect = useCallback(() => {
        socketService.disconnect();
        setStatus(ConnectionStatus.DISCONNECTED);
        onDisconnect?.();
    }, [onDisconnect]);

    /**
     * Send a message
     */
    const send = useCallback((event: string, data?: Record<string, unknown> | string) => {
        if (socketService.isConnected) {
            socketService.send(event, data);
            return true;
        }
        return false;
    }, []);

    /**
     * Subscribe to an event
     */
    const on = useCallback(<T = unknown>(event: string, handler: SocketEventHandler<T>) => {
        socketService.on(event, handler);

        // Track for cleanup
        if (!listenersRef.current.has(event)) {
            listenersRef.current.set(event, new Set());
        }
        listenersRef.current.get(event)!.add(handler);

        // Return unsubscribe function
        return () => {
            socketService.off(event, handler);
            listenersRef.current.get(event)?.delete(handler);
        };
    }, []);

    /**
     * Unsubscribe from an event
     */
    const off = useCallback(<T = unknown>(event: string, handler: SocketEventHandler<T>) => {
        socketService.off(event, handler);
        listenersRef.current.get(event)?.delete(handler);
    }, []);

    /**
     * Subscribe to task updates
     */
    const subscribeToTask = useCallback((taskId: string, callbacks?: TaskCallbacks) => {
        return socketService.subscribeToTask(taskId, callbacks);
    }, []);

    // Setup connection status listeners
    useEffect(() => {
        const handleConnection = ({ status: connStatus }: { status: string }) => {
            if (connStatus === 'connected') {
                setStatus(ConnectionStatus.CONNECTED);
            } else if (connStatus === 'disconnected') {
                setStatus(autoReconnect ? ConnectionStatus.RECONNECTING : ConnectionStatus.DISCONNECTED);
            }
        };

        socketService.on('connection', handleConnection);

        const handleError = (err: unknown) => {
            const message = err instanceof Error ? err.message : (err as { message?: string })?.message || 'Connection error';
            setError(message);
            onError?.(err);
        };

        socketService.on('error', handleError);

        const handleMessage = (data: unknown) => {
            onMessage?.(data);
        };

        socketService.on('message', handleMessage);

        return () => {
            socketService.off('connection', handleConnection);
            socketService.off('error', handleError);
            socketService.off('message', handleMessage);
        };
    }, [autoReconnect, onError, onMessage]);

    // Auto-connect
    useEffect(() => {
        if (!autoConnect) return undefined;

        const listeners = listenersRef.current;
        const connectId = window.setTimeout(() => {
            connect();
        }, 0);

        return () => {
            window.clearTimeout(connectId);
            // Cleanup all listeners
            for (const [event, handlers] of listeners) {
                for (const handler of handlers) {
                    socketService.off(event, handler);
                }
            }
            listeners.clear();
        };
    }, [autoConnect, connect]);

    return {
        // State
        status,
        error,
        isConnected: status === ConnectionStatus.CONNECTED,
        isConnecting: status === ConnectionStatus.CONNECTING,

        // Actions
        connect,
        disconnect,
        send,
        on,
        off,
        subscribeToTask
    };
}

export default useWebSocket;
