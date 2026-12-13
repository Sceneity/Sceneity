import { Server } from 'socket.io';

let io: any;

export const initSocket = (server: any) => {
    io = new Server(server, {
        cors: {
            origin: process.env.CLIENT_URL
                ? process.env.CLIENT_URL.split(',').map(u => u.trim())
                : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175'],
            methods: ['GET', 'POST'],
            credentials: true
        }
    });

    io.on('connection', (socket: any) => {
        console.log(`[Socket] User connected: ${socket.id}`);

        // Ideally, authenticate the socket via token, then join a room
        socket.on('join-room', (userId: any) => {
            socket.join(userId);
            console.log(`[Socket] Socket ${socket.id} joined room ${userId}`);
        });

        socket.on('disconnect', () => {
            console.log(`[Socket] User disconnected: ${socket.id}`);
        });
    });

    return io;
};

export const getIo = () => {
    if (!io) {
        console.warn('Socket.io has not been initialized yet.');
    }
    return io;
};

export const emitGenerationEvent = (eventName: any, data: Record<string, any> = {}) => {
    const ioInstance = getIo();
    if (!ioInstance) return;
    if (data.userId) ioInstance.to(data.userId).emit(eventName, data);
    if (data.projectId) ioInstance.to(data.projectId).emit(eventName, data);
    ioInstance.emit(eventName, data);
};

export const emitProjectEvent = (eventName: any, data: Record<string, any> = {}) => {
    const ioInstance = getIo();
    if (!ioInstance) return;
    if (data.projectId) ioInstance.to(data.projectId).emit(eventName, data);
    ioInstance.emit(eventName, data);
};

