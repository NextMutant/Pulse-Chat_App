const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
    participants: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }],
    lastMessage: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Message',
        default: null
    },
    lastActivity: {
        type: Date,
        default: Date.now
    },
    // Track unread count per participant
    unreadCount: {
        type: Map,
        of: Number,
        default: new Map()
    },
    // Conversation type (for future group chat support)
    type: {
        type: String,
        enum: ['direct', 'group'],
        default: 'direct'
    },
    // For group chats (future)
    name: {
        type: String,
        default: null
    },
    groupAvatar: {
        type: String,
        default: null
    },
    admin: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    }
}, {
    timestamps: true
});

// Index for efficient queries
conversationSchema.index({ participants: 1 });
conversationSchema.index({ lastActivity: -1 });

// Static method to find or create a direct conversation
conversationSchema.statics.findOrCreateDirect = async function (userId1, userId2) {
    // Sort participants to ensure consistent ordering
    const participants = [userId1, userId2].sort();

    let conversation = await this.findOne({
        type: 'direct',
        participants: { $all: participants, $size: 2 }
    });

    if (!conversation) {
        conversation = await this.create({
            participants,
            type: 'direct',
            unreadCount: new Map([
                [userId1.toString(), 0],
                [userId2.toString(), 0]
            ])
        });
    }

    return conversation;
};

// Method to increment unread count for a user
conversationSchema.methods.incrementUnread = async function (userId) {
    const currentCount = this.unreadCount.get(userId.toString()) || 0;
    this.unreadCount.set(userId.toString(), currentCount + 1);
    await this.save();
    return this;
};

// Method to reset unread count for a user
conversationSchema.methods.resetUnread = async function (userId) {
    this.unreadCount.set(userId.toString(), 0);
    await this.save();
    return this;
};

// Method to get the other participant in a direct chat
conversationSchema.methods.getOtherParticipant = function (currentUserId) {
    return this.participants.find(
        p => p.toString() !== currentUserId.toString()
    );
};

// Populate participants when querying
conversationSchema.pre(/^find/, function (next) {
    this.populate('participants', 'displayName avatar isOnline lastSeen status');
    this.populate('lastMessage');
    next();
});

module.exports = mongoose.model('Conversation', conversationSchema);
