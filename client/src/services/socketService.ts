/**
 * Socket Service - Real-time WebSocket communication for Agent
 * Handles task subscriptions, streaming updates, and terminal output
 */
import { getAuthToken } from './authStorage';

// Get base URL without /api path for WebSocket
const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8000';
const WS_BASE = API_BASE.replace('/api', '').replace('http://', 'ws://').replace('https://', 'wss://');

export type SocketEventHandler<T = unknown> = (data: T) => void;

export interface TaskCallbacks {
    onStart?: SocketEventHandler<Record<string, unknown>>;
    onProgress?: SocketEventHandler<Record<string, unknown>>;
    onComplete?: SocketEventHandler<Record<string, unknown>>;
    onFailed?: SocketEventHandler<Record<string, unknown>>;
    onStepStart?: SocketEventHandler<Record<string, unknown>>;
    onStepComplete?: SocketEventHandler<Record<string, unknown>>;
    onStepFailed?: SocketEventHandler<Record<string, unknown>>;
    onOutput?: SocketEventHandler<Record<string, unknown>>;
    onLog?: SocketEventHandler<Record<string, unknown>>;
    onCodeExecuting?: SocketEventHandler<Record<string, unknown>>;
    onCodeResult?: SocketEventHandler<Record<string, unknown>>;
    onFileCreated?: SocketEventHandler<Record<string, unknown>>;
    onFileUpdated?: SocketEventHandler<Record<string, unknown>>;
}

/**
 * Socket Manager class for WebSocket connections
 */
class SocketManager {
    socket: WebSocket | null;
    isConnected: boolean;
    reconnectAttempts: number;
    maxReconnectAttempts: number;
    reconnectDelay: number;
    listeners: Map<string, Set<SocketEventHandler<any>>>;
    taskSubscriptions: Set<string>;
    connectionEnabled: boolean;

    constructor() {
        this.socket = null;
        this.isConnected = false;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
        this.reconnectDelay = 1000;
        this.listeners = new Map();
        this.taskSubscriptions = new Set();
        this.connectionEnabled = true;
    }

    /**
     * Connect to the WebSocket server
     */
    async connect(): Promise<void> {
        if (this.socket && this.isConnected) {
            return Promise.resolve();
        }

        // Disable in development if server isn't running
        if (!this.connectionEnabled) {
            console.log('🔌 WebSocket disabled');
            return Promise.resolve();
        }

        return new Promise((resolve) => {
            try {
                // Use the WebSocket base URL (without /api)
                console.log('🔌 Connecting to WebSocket:', WS_BASE);
                this.socket = new WebSocket(WS_BASE);

                // Set a connection timeout
                const timeout = setTimeout(() => {
                    if (!this.isConnected) {
                        console.warn('🔌 WebSocket connection timeout');
                        this.connectionEnabled = false; // Disable future attempts
                        resolve(); // Don't reject, just resolve silently
                    }
                }, 5000);

                this.socket.onopen = () => {
                    clearTimeout(timeout);
                    console.log('🔌 WebSocket connected');
                    this.isConnected = true;
                    this.reconnectAttempts = 0;
                    this.emit('connection', { status: 'connected' });

                    // Authenticate if token exists
                    const token = getAuthToken();
                    if (token) {
                        this.send('authenticate', { token });
                    }

                    // Resubscribe to tasks
                    for (const taskId of this.taskSubscriptions) {
                        this.send('subscribe:task', taskId);
                    }

                    resolve();
                };

                this.socket.onmessage = (event: MessageEvent) => {
                    try {
                        const data = JSON.parse(event.data as string) as Record<string, unknown>;
                        this.handleMessage(data);
                    } catch (err) {
                        console.error('Failed to parse message:', err);
                    }
                };

                this.socket.onerror = (error: Event) => {
                    // Only log if we haven't already disabled connections
                    if (this.connectionEnabled) {
                        console.warn('WebSocket error - server may not be running');
                    }
                    this.emit('error', error);
                };

                this.socket.onclose = () => {
                    if (this.isConnected) {
                        console.log('🔌 WebSocket disconnected');
                    }
                    this.isConnected = false;
                    this.emit('connection', { status: 'disconnected' });

                    // Only attempt reconnect if connections are enabled
                    if (this.connectionEnabled) {
                        this.attemptReconnect();
                    }
                };

            } catch (error) {
                const message = error instanceof Error ? error.message : String(error);
                console.warn('WebSocket connection failed:', message);
                this.connectionEnabled = false;
                resolve(); // Don't reject, just resolve silently
            }
        });
    }

    /**
     * Handle incoming WebSocket messages
     */
    handleMessage(data: Record<string, unknown>): void {
        const { event, ...payload } = data;

        // Emit to specific event listeners
        if (typeof event === 'string' && event) {
            this.emit(event, payload);
        }

        // Also emit to 'message' listeners
        this.emit('message', data);
    }

    /**
     * Send a message through WebSocket
     */
    send(event: string, data: Record<string, unknown> | string = {}): void {
        if (this.socket && this.isConnected) {
            this.socket.send(JSON.stringify({ event, ...(data as object) }));
        } else {
            console.warn('WebSocket not connected, queuing message');
        }
    }

    /**
     * Subscribe to a task for real-time updates
     */
    subscribeToTask(taskId: string, callbacks: TaskCallbacks = {}): () => void {
        this.taskSubscriptions.add(taskId);

        if (this.isConnected) {
            this.send('subscribe:task', taskId);
        }

        // Register event listeners
        const eventHandlers: Record<string, SocketEventHandler<Record<string, unknown>> | undefined> = {
            'task:started': callbacks.onStart,
            'task:progress': callbacks.onProgress,
            'task:completed': callbacks.onComplete,
            'task:failed': callbacks.onFailed,
            'step:started': callbacks.onStepStart,
            'step:completed': callbacks.onStepComplete,
            'step:failed': callbacks.onStepFailed,
            'stream:output': callbacks.onOutput,
            'stream:log': callbacks.onLog,
            'code:executing': callbacks.onCodeExecuting,
            'code:result': callbacks.onCodeResult,
            'file:created': callbacks.onFileCreated,
            'file:updated': callbacks.onFileUpdated
        };

        // Add listeners for this task
        const listeners: Array<{ event: string; handler: SocketEventHandler<Record<string, unknown>> }> = [];
        for (const [event, handler] of Object.entries(eventHandlers)) {
            if (handler) {
                const wrappedHandler: SocketEventHandler<Record<string, unknown>> = (data) => {
                    if (data.taskId === taskId) {
                        handler(data);
                    }
                };
                this.on(event, wrappedHandler);
                listeners.push({ event, handler: wrappedHandler });
            }
        }

        // Return unsubscribe function
        return () => {
            this.taskSubscriptions.delete(taskId);

            if (this.isConnected) {
                this.send('unsubscribe:task', taskId);
            }

            // Remove all listeners
            for (const { event, handler } of listeners) {
                this.off(event, handler);
            }
        };
    }

    /**
     * Add event listener
     */
    on<T = unknown>(event: string, handler: SocketEventHandler<T>): void {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, new Set());
        }
        this.listeners.get(event)!.add(handler);
    }

    /**
     * Remove event listener
     */
    off<T = unknown>(event: string, handler: SocketEventHandler<T>): void {
        if (this.listeners.has(event)) {
            this.listeners.get(event)!.delete(handler);
        }
    }

    /**
     * Emit event to listeners
     */
    emit(event: string, data?: unknown): void {
        const eventListeners = this.listeners.get(event);
        if (eventListeners) {
            for (const handler of eventListeners) {
                try {
                    handler(data);
                } catch (err) {
                    console.error(`Error in handler for ${event}:`, err);
                }
            }
        }
    }

    /**
     * Attempt to reconnect
     */
    attemptReconnect(): void {
        if (!this.connectionEnabled) {
            return;
        }

        if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            console.warn('Max reconnection attempts reached - disabling WebSocket');
            this.connectionEnabled = false;
            this.emit('reconnect:failed', { attempts: this.reconnectAttempts });
            return;
        }

        this.reconnectAttempts++;
        const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

        console.log(`Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`);

        setTimeout(() => {
            if (this.connectionEnabled) {
                this.connect().catch(() => { });
            }
        }, delay);
    }

    /**
     * Disconnect from WebSocket
     */
    disconnect(): void {
        if (this.socket) {
            this.socket.close();
            this.socket = null;
            this.isConnected = false;
            this.taskSubscriptions.clear();
        }
    }

    /**
     * Get connection status
     */
    getStatus(): { isConnected: boolean; subscriptions: string[] } {
        return {
            isConnected: this.isConnected,
            subscriptions: Array.from(this.taskSubscriptions)
        };
    }
}

// Singleton instance
const socketService = new SocketManager();

// Export convenience functions
export const connect = () => socketService.connect();
export const disconnect = () => socketService.disconnect();
export const subscribeToTask = (taskId: string, callbacks?: TaskCallbacks) => socketService.subscribeToTask(taskId, callbacks);
export const on = <T = unknown>(event: string, handler: SocketEventHandler<T>) => socketService.on(event, handler);
export const off = <T = unknown>(event: string, handler: SocketEventHandler<T>) => socketService.off(event, handler);
export const getStatus = () => socketService.getStatus();

export default socketService;
