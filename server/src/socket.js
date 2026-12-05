import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';

let io;

function initializeSocket(server, allowedOrigins = '*') {
    io = new Server(server, {
        cors: {
            origin: allowedOrigins,
            credentials: true,
        }
    });

    io.on('connection', (socket) => {
        socket.on('join', async (data) => {
            try {
                // The user id comes from the verified JWT, never from the client,
                // so nobody can listen to another user's live events
                const token = data?.token;
                if (!token) return;
                let decoded;
                try {
                    decoded = jwt.verify(token, process.env.JWT_SECRET);
                } catch {
                    return socket.emit('auth-error', { message: 'Session expired.' });
                }
                await User.findByIdAndUpdate(decoded.id, { socketId: socket.id });
            } catch (error) {
                console.error('socket join error:', error.message);
            }
        });
    });
}

const sendMessageToSocketId = (socketId, messageObject) => {
    if (io && socketId) {
        io.to(socketId).emit(messageObject.event, messageObject.data);
    }
};

export { initializeSocket, sendMessageToSocketId };
