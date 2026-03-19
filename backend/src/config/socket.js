const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const socketService = require('../services/socketService');
require('dotenv').config();

let io;

const initializeSocket = (server) => {
    io = new Server(server, {
        cors: {
            origin: process.env.CLIENT_URL || 'http://localhost:5173',
            methods: ['GET', 'POST'],
            credentials: true
        },
        pingTimeout: 60000,
        pingInterval: 25000
    });

    // Authentication middleware for Socket.io
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token || socket.handshake.query.token;

            if (!token) {
                return next(new Error('Authentication required'));
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(decoded.userId);

            if (!user) {
                return next(new Error('User not found'));
            }

            socket.userId = user._id.toString();
            socket.user = user;
            next();
        } catch (error) {
            next(new Error('Invalid token'));
        }
    });

    // Handle socket connections
    io.on('connection', async (socket) => {
        console.log(`🔌 User connected: ${socket.user.displayName} (${socket.userId})`);

        // Update user online status
        await User.findByIdAndUpdate(socket.userId, {
            isOnline: true,
            lastSeen: new Date()
        });

        // Join user's personal room for direct notifications
        socket.join(socket.userId);

        // Broadcast user online status
        socket.broadcast.emit('user:online', {
            userId: socket.userId,
            isOnline: true
        });

        // Initialize socket event handlers
        socketService.handleConnection(io, socket);

        // Handle disconnect
        socket.on('disconnect', async () => {
            console.log(`🔌 User disconnected: ${socket.user.displayName}`);

            // Update user offline status
            await User.findByIdAndUpdate(socket.userId, {
                isOnline: false,
                lastSeen: new Date()
            });

            // Broadcast user offline status
            socket.broadcast.emit('user:offline', {
                userId: socket.userId,
                isOnline: false,
                lastSeen: new Date()
            });
        });
    });

    return io;
};

const getIO = () => {
    if (!io) {
        throw new Error('Socket.io not initialized');
    }
    return io;
};

module.exports = { initializeSocket, getIO };
