const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const { getIO } = require('../config/socket');
const notificationService = require('../services/notificationService');
const { extractUrl, getLinkPreview } = require('../services/linkPreview');

// Get all conversations for current user
const getConversations = async (req, res) => {
    try {
        const conversations = await Conversation.find({
            participants: req.user._id
        })
            .sort({ lastActivity: -1 })
            .lean();

        // Add unread count for current user
        const conversationsWithUnread = conversations.map(conv => ({
            ...conv,
            unreadCount: conv.unreadCount?.get?.(req.user._id.toString()) ||
                conv.unreadCount?.[req.user._id.toString()] || 0
        }));

        res.status(200).json({
            success: true,
            conversations: conversationsWithUnread
        });
    } catch (error) {
        console.error('Get conversations error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching conversations'
        });
    }
};

// Get or create a conversation with a user
const getOrCreateConversation = async (req, res) => {
    try {
        const { userId } = req.params;

        if (userId === req.user._id.toString()) {
            return res.status(400).json({
                success: false,
                message: 'Cannot create conversation with yourself'
            });
        }

        // Check if other user exists
        const otherUser = await User.findById(userId);
        if (!otherUser) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const conversation = await Conversation.findOrCreateDirect(req.user._id, userId);

        // Populate after creation
        await conversation.populate('participants', 'displayName avatar isOnline lastSeen status');
        await conversation.populate('lastMessage');

        res.status(200).json({
            success: true,
            conversation
        });
    } catch (error) {
        console.error('Get/create conversation error:', error);
        res.status(500).json({
            success: false,
            message: 'Error with conversation'
        });
    }
};

// Get messages for a conversation
const getMessages = async (req, res) => {
    try {
        const { conversationId } = req.params;
        const { page = 1, limit = 50 } = req.query;

        // Verify user is part of conversation
        const conversation = await Conversation.findOne({
            _id: conversationId,
            participants: req.user._id
        });

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: 'Conversation not found'
            });
        }

        const messages = await Message.getMessagesForConversation(
            conversationId,
            req.user._id,
            parseInt(page),
            parseInt(limit)
        );

        res.status(200).json({
            success: true,
            messages,
            page: parseInt(page),
            hasMore: messages.length === parseInt(limit)
        });
    } catch (error) {
        console.error('Get messages error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching messages'
        });
    }
};

// Send a new message
const sendMessage = async (req, res) => {
    try {
        const { conversationId, content, messageType = 'text', attachments, replyTo } = req.body;

        // Content is required for text messages, optional for image
        if (messageType === 'text' && (!content || !content.trim())) {
            return res.status(400).json({
                success: false,
                message: 'Message content is required'
            });
        }

        if (messageType === 'image' && (!attachments || attachments.length === 0)) {
            return res.status(400).json({
                success: false,
                message: 'Image attachment is required for image messages'
            });
        }

        // Verify user is part of conversation
        const conversation = await Conversation.findOne({
            _id: conversationId,
            participants: req.user._id
        });

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: 'Conversation not found'
            });
        }

        // Create message
        const messageData = {
            conversationId,
            sender: req.user._id,
            content: content ? content.trim() : (messageType === 'image' ? '📷 Image' : ''),
            messageType,
        };

        if (replyTo) {
            messageData.replyTo = replyTo;
        }

        if (attachments && attachments.length > 0) {
            messageData.attachments = attachments;
        }

        const message = await Message.create(messageData);

        // Populate sender info
        await message.populate('sender', 'displayName avatar');

        // Populate reply if present
        if (message.replyTo) {
            await message.populate({
                path: 'replyTo',
                select: 'content sender messageType attachments',
                populate: { path: 'sender', select: 'displayName avatar' }
            });
        }

        // Async link preview — don't block the response
        if (messageType === 'text' && content) {
            const url = extractUrl(content);
            if (url) {
                getLinkPreview(url).then(async (preview) => {
                    if (preview) {
                        await Message.findByIdAndUpdate(message._id, { linkPreview: preview });
                        // Notify clients about the link preview update
                        try {
                            const io = getIO();
                            conversation.participants.forEach(participant => {
                                io.to(participant._id.toString()).emit('message:linkPreview', {
                                    messageId: message._id,
                                    conversationId,
                                    linkPreview: preview
                                });
                            });
                        } catch (e) {
                            console.error('Link preview socket error:', e);
                        }
                    }
                }).catch(err => console.error('Link preview error:', err));
            }
        }

        // Update conversation
        conversation.lastMessage = message._id;
        conversation.lastActivity = new Date();

        // Increment unread for other participants
        const otherParticipants = conversation.participants.filter(
            p => p._id.toString() !== req.user._id.toString()
        );

        for (const participant of otherParticipants) {
            const currentCount = conversation.unreadCount.get(participant._id.toString()) || 0;
            conversation.unreadCount.set(participant._id.toString(), currentCount + 1);
        }

        await conversation.save();

        // Emit socket event for real-time update
        try {
            const io = getIO();

            // Send to all participants except sender
            otherParticipants.forEach(participant => {
                io.to(participant._id.toString()).emit('message:new', {
                    message,
                    conversationId
                });
            });
        } catch (socketError) {
            console.error('Socket emit error:', socketError);
        }

        // Send push notification to offline users
        for (const participant of otherParticipants) {
            const user = await User.findById(participant._id);
            if (user && !user.isOnline && user.pushSubscription?.endpoint) {
                const notifBody = content ? content.substring(0, 100) : (messageType === 'image' ? '📷 Image' : 'New message');
                notificationService.sendNotification(user.pushSubscription, {
                    title: req.user.displayName,
                    body: notifBody,
                    icon: req.user.avatar,
                    data: { conversationId }
                });
            }
        }

        res.status(201).json({
            success: true,
            message
        });
    } catch (error) {
        console.error('Send message error:', error);
        res.status(500).json({
            success: false,
            message: 'Error sending message'
        });
    }
};

// Toggle reaction on a message
const toggleReaction = async (req, res) => {
    try {
        const { messageId } = req.params;
        const { emoji } = req.body;

        if (!emoji) {
            return res.status(400).json({ success: false, message: 'Emoji is required' });
        }

        const message = await Message.findById(messageId);
        if (!message) {
            return res.status(404).json({ success: false, message: 'Message not found' });
        }

        // Verify user is part of the conversation
        const conversation = await Conversation.findOne({
            _id: message.conversationId,
            participants: req.user._id
        });
        if (!conversation) {
            return res.status(403).json({ success: false, message: 'Not authorized' });
        }

        // Find existing reaction for this emoji
        const existingReaction = message.reactions.find(r => r.emoji === emoji);

        if (existingReaction) {
            const userIndex = existingReaction.users.findIndex(
                u => u.toString() === req.user._id.toString()
            );

            if (userIndex > -1) {
                // Remove user from this reaction
                existingReaction.users.splice(userIndex, 1);
                // If no users left, remove the reaction entirely
                if (existingReaction.users.length === 0) {
                    message.reactions = message.reactions.filter(r => r.emoji !== emoji);
                }
            } else {
                // Add user to existing reaction
                existingReaction.users.push(req.user._id);
            }
        } else {
            // Create new reaction
            message.reactions.push({ emoji, users: [req.user._id] });
        }

        await message.save();

        // Broadcast reaction update
        try {
            const io = getIO();
            conversation.participants.forEach(participant => {
                io.to(participant._id.toString()).emit('message:reaction', {
                    messageId: message._id,
                    conversationId: message.conversationId,
                    reactions: message.reactions
                });
            });
        } catch (e) {
            console.error('Reaction socket error:', e);
        }

        res.status(200).json({
            success: true,
            reactions: message.reactions
        });
    } catch (error) {
        console.error('Toggle reaction error:', error);
        res.status(500).json({ success: false, message: 'Error toggling reaction' });
    }
};

// Create a group chat
const createGroupChat = async (req, res) => {
    try {
        const { name, participantIds } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({ success: false, message: 'Group name is required' });
        }

        if (!participantIds || participantIds.length < 1) {
            return res.status(400).json({ success: false, message: 'At least 1 other participant is required' });
        }

        // Include creator in participants
        const allParticipantIds = [...new Set([req.user._id.toString(), ...participantIds])];

        // Verify all participants exist
        const users = await User.find({ _id: { $in: allParticipantIds } });
        if (users.length !== allParticipantIds.length) {
            return res.status(400).json({ success: false, message: 'One or more participants not found' });
        }

        // Build unread map
        const unreadMap = new Map();
        allParticipantIds.forEach(id => unreadMap.set(id.toString(), 0));

        const conversation = await Conversation.create({
            participants: allParticipantIds,
            type: 'group',
            name: name.trim(),
            admin: req.user._id,
            unreadCount: unreadMap
        });

        // Create system message
        const systemMsg = await Message.create({
            conversationId: conversation._id,
            sender: req.user._id,
            content: `${req.user.displayName} created the group "${name.trim()}"`,
            messageType: 'system'
        });

        conversation.lastMessage = systemMsg._id;
        await conversation.save();

        // Populate
        await conversation.populate('participants', 'displayName avatar isOnline lastSeen status');
        await conversation.populate('lastMessage');

        // Notify all participants
        try {
            const io = getIO();
            allParticipantIds.forEach(id => {
                io.to(id.toString()).emit('conversation:new', { conversation });
            });
        } catch (e) {
            console.error('Group create socket error:', e);
        }

        res.status(201).json({ success: true, conversation });
    } catch (error) {
        console.error('Create group error:', error);
        res.status(500).json({ success: false, message: 'Error creating group' });
    }
};

// Update a group chat (name, add/remove members)
const updateGroup = async (req, res) => {
    try {
        const { conversationId } = req.params;
        const { name, addMembers, removeMembers } = req.body;

        const conversation = await Conversation.findOne({
            _id: conversationId,
            type: 'group',
            participants: req.user._id
        });

        if (!conversation) {
            return res.status(404).json({ success: false, message: 'Group not found' });
        }

        // Only admin can update
        if (conversation.admin.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Only the admin can update this group' });
        }

        const changes = [];

        if (name && name.trim()) {
            conversation.name = name.trim();
            changes.push(`renamed the group to "${name.trim()}"`);
        }

        if (addMembers && addMembers.length > 0) {
            for (const memberId of addMembers) {
                if (!conversation.participants.some(p => p._id.toString() === memberId)) {
                    conversation.participants.push(memberId);
                    conversation.unreadCount.set(memberId, 0);
                    const addedUser = await User.findById(memberId);
                    if (addedUser) changes.push(`added ${addedUser.displayName}`);
                }
            }
        }

        if (removeMembers && removeMembers.length > 0) {
            for (const memberId of removeMembers) {
                if (memberId === conversation.admin.toString()) continue; // Can't remove admin
                conversation.participants = conversation.participants.filter(
                    p => p._id.toString() !== memberId
                );
                conversation.unreadCount.delete(memberId);
                const removedUser = await User.findById(memberId);
                if (removedUser) changes.push(`removed ${removedUser.displayName}`);
            }
        }

        await conversation.save();

        // Create system message for changes
        if (changes.length > 0) {
            const sysMsg = await Message.create({
                conversationId: conversation._id,
                sender: req.user._id,
                content: `${req.user.displayName} ${changes.join(', ')}`,
                messageType: 'system'
            });
            conversation.lastMessage = sysMsg._id;
            conversation.lastActivity = new Date();
            await conversation.save();
        }

        await conversation.populate('participants', 'displayName avatar isOnline lastSeen status');
        await conversation.populate('lastMessage');

        // Notify all participants
        try {
            const io = getIO();
            conversation.participants.forEach(p => {
                io.to(p._id.toString()).emit('conversation:updated', { conversation });
            });
        } catch (e) {
            console.error('Group update socket error:', e);
        }

        res.status(200).json({ success: true, conversation });
    } catch (error) {
        console.error('Update group error:', error);
        res.status(500).json({ success: false, message: 'Error updating group' });
    }
};

// Leave a group chat
const leaveGroup = async (req, res) => {
    try {
        const { conversationId } = req.params;

        const conversation = await Conversation.findOne({
            _id: conversationId,
            type: 'group',
            participants: req.user._id
        });

        if (!conversation) {
            return res.status(404).json({ success: false, message: 'Group not found' });
        }

        // Remove user from participants
        conversation.participants = conversation.participants.filter(
            p => p._id.toString() !== req.user._id.toString()
        );
        conversation.unreadCount.delete(req.user._id.toString());

        // If admin leaves, transfer to next participant
        if (conversation.admin.toString() === req.user._id.toString() && conversation.participants.length > 0) {
            conversation.admin = conversation.participants[0]._id;
        }

        // Create system message
        const sysMsg = await Message.create({
            conversationId: conversation._id,
            sender: req.user._id,
            content: `${req.user.displayName} left the group`,
            messageType: 'system'
        });
        conversation.lastMessage = sysMsg._id;
        conversation.lastActivity = new Date();
        await conversation.save();

        // If empty, we keep the conversation for history
        await conversation.populate('participants', 'displayName avatar isOnline lastSeen status');

        // Notify remaining
        try {
            const io = getIO();
            conversation.participants.forEach(p => {
                io.to(p._id.toString()).emit('conversation:updated', { conversation });
            });
            // Notify the user who left
            io.to(req.user._id.toString()).emit('conversation:left', { conversationId });
        } catch (e) {
            console.error('Leave group socket error:', e);
        }

        res.status(200).json({ success: true, message: 'Left the group' });
    } catch (error) {
        console.error('Leave group error:', error);
        res.status(500).json({ success: false, message: 'Error leaving group' });
    }
};

// Mark messages as read
const markMessagesAsRead = async (req, res) => {
    try {
        const { conversationId } = req.params;

        // Verify user is part of conversation
        const conversation = await Conversation.findOne({
            _id: conversationId,
            participants: req.user._id
        });

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: 'Conversation not found'
            });
        }

        // Mark all unread messages from other users as read
        const result = await Message.updateMany(
            {
                conversationId,
                sender: { $ne: req.user._id },
                isRead: false
            },
            {
                isRead: true,
                readAt: new Date()
            }
        );

        // Reset unread count for current user
        await conversation.resetUnread(req.user._id);

        // Emit socket event for read receipt
        try {
            const io = getIO();
            const otherParticipants = conversation.participants.filter(
                p => p._id.toString() !== req.user._id.toString()
            );

            otherParticipants.forEach(participant => {
                io.to(participant._id.toString()).emit('message:read', {
                    conversationId,
                    readBy: req.user._id,
                    readAt: new Date()
                });
            });
        } catch (socketError) {
            console.error('Socket emit error:', socketError);
        }

        res.status(200).json({
            success: true,
            message: 'Messages marked as read',
            count: result.modifiedCount
        });
    } catch (error) {
        console.error('Mark read error:', error);
        res.status(500).json({
            success: false,
            message: 'Error marking messages as read'
        });
    }
};

// Delete a message (soft delete)
const deleteMessage = async (req, res) => {
    try {
        const { messageId } = req.params;

        const message = await Message.findById(messageId);

        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Message not found'
            });
        }

        // Only sender can delete
        if (message.sender.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'You can only delete your own messages'
            });
        }

        // Soft delete
        await message.softDelete(req.user._id);

        // Emit socket event
        try {
            const io = getIO();
            const conversation = await Conversation.findById(message.conversationId);

            if (conversation) {
                conversation.participants.forEach(participant => {
                    io.to(participant._id.toString()).emit('message:deleted', {
                        messageId,
                        conversationId: message.conversationId
                    });
                });
            }
        } catch (socketError) {
            console.error('Socket emit error:', socketError);
        }

        res.status(200).json({
            success: true,
            message: 'Message deleted'
        });
    } catch (error) {
        console.error('Delete message error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting message'
        });
    }
};

// Get shared media and links for a conversation
const getSharedMedia = async (req, res) => {
    try {
        const { conversationId } = req.params;

        // Verify user is part of conversation
        const conversation = await Conversation.findOne({
            _id: conversationId,
            participants: req.user._id
        });

        if (!conversation) {
            return res.status(404).json({ success: false, message: 'Conversation not found' });
        }

        // Get images
        const images = await Message.find({
            conversationId,
            messageType: 'image',
            isDeleted: false,
            'attachments.0': { $exists: true }
        })
            .sort({ createdAt: -1 })
            .limit(50)
            .select('attachments createdAt sender')
            .populate('sender', 'displayName avatar')
            .lean();

        // Get links
        const links = await Message.find({
            conversationId,
            isDeleted: false,
            'linkPreview.url': { $exists: true, $ne: null }
        })
            .sort({ createdAt: -1 })
            .limit(30)
            .select('linkPreview createdAt sender content')
            .populate('sender', 'displayName avatar')
            .lean();

        res.status(200).json({
            success: true,
            images,
            links,
        });
    } catch (error) {
        console.error('Get shared media error:', error);
        res.status(500).json({ success: false, message: 'Error fetching shared media' });
    }
};

// Edit a message (text only, within 15-minute window)
const editMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const { content } = req.body;

        if (!content || !content.trim()) {
            return res.status(400).json({ success: false, message: 'Content is required' });
        }

        const message = await Message.findById(messageId);
        if (!message) {
            return res.status(404).json({ success: false, message: 'Message not found' });
        }

        // Check ownership
        if (message.sender.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'You can only edit your own messages' });
        }

        // Check message type
        if (message.messageType !== 'text') {
            return res.status(400).json({ success: false, message: 'Only text messages can be edited' });
        }

        // Check if deleted
        if (message.isDeleted) {
            return res.status(400).json({ success: false, message: 'Cannot edit a deleted message' });
        }

        // Check 15-minute window
        const fifteenMinutes = 15 * 60 * 1000;
        if (Date.now() - message.createdAt.getTime() > fifteenMinutes) {
            return res.status(400).json({ success: false, message: 'Edit window has expired (15 minutes)' });
        }

        // Update message
        message.content = content.trim();
        message.isEdited = true;
        message.editedAt = new Date();
        await message.save();

        // Re-scrape link preview if content changed
        const { extractUrl, getLinkPreview } = require('../services/linkPreview');
        const url = extractUrl(message.content);
        if (url) {
            getLinkPreview(url).then(async (preview) => {
                if (preview) {
                    message.linkPreview = preview;
                    await message.save();
                    const io = getIO();
                    io.to(`conversation:${message.conversationId}`).emit('message:linkPreview', {
                        messageId: message._id,
                        conversationId: message.conversationId,
                        linkPreview: preview
                    });
                }
            }).catch(() => { });
        } else {
            // Remove old link preview if URL was removed
            if (message.linkPreview && message.linkPreview.url) {
                message.linkPreview = undefined;
                await message.save();
            }
        }

        // Broadcast edit
        const io = getIO();
        io.to(`conversation:${message.conversationId}`).emit('message:edited', {
            messageId: message._id,
            conversationId: message.conversationId,
            content: message.content,
            isEdited: true,
            editedAt: message.editedAt
        });

        res.status(200).json({ success: true, message: 'Message edited', data: message });
    } catch (error) {
        console.error('Edit message error:', error);
        res.status(500).json({ success: false, message: 'Error editing message' });
    }
};

module.exports = {
    getConversations,
    getOrCreateConversation,
    getMessages,
    sendMessage,
    toggleReaction,
    createGroupChat,
    updateGroup,
    leaveGroup,
    markMessagesAsRead,
    deleteMessage,
    getSharedMedia,
    editMessage
};
