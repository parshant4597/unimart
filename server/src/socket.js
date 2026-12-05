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

// Send a live event to a user. Accepts a user id or any user object (populated or not);
// the socket id is looked up here, so it never has to be sent to the browser.
const sendMessageToUser = async (userRef, messageObject) => {
    try {
        const id = userRef?._id ?? userRef;
        if (!io || !id) return;
        const target = await User.findById(id).select('socketId').lean();
        if (target?.socketId) io.to(target.socketId).emit(messageObject.event, messageObject.data);
    } catch (error) {
        console.error('socket send error:', error.message);
    }
};

export { initializeSocket, sendMessageToSocketId, sendMessageToUser };
