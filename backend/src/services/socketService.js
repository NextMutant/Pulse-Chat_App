const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const notificationService = require('./notificationService');

// Store typing status
const typingUsers = new Map();

const handleConnection = (io, socket) => {
    const userId = socket.userId;

    // Join a conversation room
    socket.on('join:conversation', (conversationId) => {
        socket.join(`conversation:${conversationId}`);
        console.log(`User ${userId} joined conversation ${conversationId}`);
    });

    // Leave a conversation room
    socket.on('leave:conversation', (conversationId) => {
        socket.leave(`conversation:${conversationId}`);
        console.log(`User ${userId} left conversation ${conversationId}`);
    });

    // Handle sending a message via socket
    socket.on('send:message', async (data) => {
        try {
            const { conversationId, content, messageType = 'text' } = data;

            // Verify user is part of conversation
            const conversation = await Conversation.findOne({
                _id: conversationId,
                participants: userId
            });

            if (!conversation) {
                socket.emit('error', { message: 'Conversation not found' });
                return;
            }

            // Create message
            const message = await Message.create({
                conversationId,
                sender: userId,
                content: content.trim(),
                messageType
            });

            await message.populate('sender', 'displayName avatar');

            // Update conversation
            conversation.lastMessage = message._id;
            conversation.lastActivity = new Date();

            // Increment unread for other participants
            conversation.participants.forEach(participant => {
                if (participant._id.toString() !== userId) {
                    const currentCount = conversation.unreadCount.get(participant._id.toString()) || 0;
                    conversation.unreadCount.set(participant._id.toString(), currentCount + 1);
                }
            });

            await conversation.save();

            // Emit to all participants in the conversation
            io.to(`conversation:${conversationId}`).emit('message:new', {
                message,
                conversationId
            });

            // Also emit to individual user rooms for those not in conversation room
            conversation.participants.forEach(async participant => {
                if (participant._id.toString() !== userId) {
                    io.to(participant._id.toString()).emit('message:new', {
                        message,
                        conversationId
                    });

                    // Send push notification if user is offline
                    const user = await User.findById(participant._id);
                    if (user && !user.isOnline && user.pushSubscription?.endpoint) {
                        const sender = await User.findById(userId);
                        notificationService.sendNotification(user.pushSubscription, {
                            title: sender?.displayName || 'New Message',
                            body: content.substring(0, 100),
                            icon: sender?.avatar,
                            data: { conversationId }
                        });
                    }
                }
            });

            // Confirm message sent to sender
            socket.emit('message:sent', { message });
        } catch (error) {
            console.error('Socket send message error:', error);
            socket.emit('error', { message: 'Failed to send message' });
        }
    });

    // Handle typing start
    socket.on('typing:start', async (data) => {
        const { conversationId } = data;

        // Store typing status
        typingUsers.set(`${conversationId}:${userId}`, Date.now());

        // Get user info
        const user = await User.findById(userId).select('displayName avatar');

        // Broadcast to conversation room
        socket.to(`conversation:${conversationId}`).emit('user:typing', {
            conversationId,
            user: {
                _id: userId,
                displayName: user?.displayName,
                avatar: user?.avatar
            }
        });
    });

    // Handle typing stop
    socket.on('typing:stop', (data) => {
        const { conversationId } = data;

        // Remove typing status
        typingUsers.delete(`${conversationId}:${userId}`);

        // Broadcast to conversation room
        socket.to(`conversation:${conversationId}`).emit('user:stopTyping', {
            conversationId,
            userId
        });
    });

    // Handle marking messages as read
    socket.on('message:markRead', async (data) => {
        const { conversationId } = data;

        try {
            // Update messages
            await Message.updateMany(
                {
                    conversationId,
                    sender: { $ne: userId },
                    isRead: false
                },
                {
                    isRead: true,
                    readAt: new Date()
                }
            );

            // Reset unread count
            const conversation = await Conversation.findById(conversationId);
            if (conversation) {
                await conversation.resetUnread(userId);

                // Notify the other participant about read receipt
                const otherParticipant = conversation.getOtherParticipant(userId);
                if (otherParticipant) {
                    io.to(otherParticipant.toString()).emit('message:read', {
                        conversationId,
                        readBy: userId,
                        readAt: new Date()
                    });
                }
            }
        } catch (error) {
            console.error('Mark read error:', error);
        }
    });

    // Handle getting online status
    socket.on('user:getOnlineStatus', async (userIds) => {
        try {
            const users = await User.find({ _id: { $in: userIds } })
                .select('_id isOnline lastSeen');

            const statuses = users.map(user => ({
                userId: user._id,
                isOnline: user.isOnline,
                lastSeen: user.lastSeen
            }));

            socket.emit('user:onlineStatuses', statuses);
        } catch (error) {
            console.error('Get online status error:', error);
        }
    });
};

// Clean up stale typing indicators (call periodically)
const cleanTypingIndicators = () => {
    const now = Date.now();
    const staleThreshold = 5000; // 5 seconds

    typingUsers.forEach((timestamp, key) => {
        if (now - timestamp > staleThreshold) {
            typingUsers.delete(key);
        }
    });
};

// Run cleanup every 10 seconds
setInterval(cleanTypingIndicators, 10000);

module.exports = { handleConnection };
