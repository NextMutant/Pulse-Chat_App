const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
    conversationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Conversation',
        required: true,
        index: true
    },
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    content: {
        type: String,
        required: function () { return this.messageType === 'text' || this.messageType === 'system'; },
        trim: true,
        maxlength: 5000,
        default: ''
    },
    messageType: {
        type: String,
        enum: ['text', 'image', 'file', 'gif', 'system'],
        default: 'text'
    },
    // Reply to another message
    replyTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Message',
        default: null
    },
    // Reactions
    reactions: [{
        emoji: { type: String, required: true },
        users: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }]
    }],
    // Link preview metadata
    linkPreview: {
        url: String,
        title: String,
        description: String,
        image: String,
        domain: String
    },
    // Read receipt
    isRead: {
        type: Boolean,
        default: false
    },
    readAt: {
        type: Date,
        default: null
    },
    // Soft delete
    isDeleted: {
        type: Boolean,
        default: false
    },
    deletedAt: {
        type: Date,
        default: null
    },
    deletedFor: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    // Edited message tracking
    isEdited: {
        type: Boolean,
        default: false
    },
    editedAt: {
        type: Date,
        default: null
    },
    // Optional: for file/image messages
    attachments: [{
        url: String,
        filename: String,
        mimetype: String,
        size: Number
    }]
}, {
    timestamps: true
});

// Index for efficient message queries
messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ sender: 1 });

// Method to mark as read
messageSchema.methods.markAsRead = async function () {
    if (!this.isRead) {
        this.isRead = true;
        this.readAt = new Date();
        await this.save();
    }
    return this;
};

// Method to soft delete
messageSchema.methods.softDelete = async function (userId) {
    this.isDeleted = true;
    this.deletedAt = new Date();
    if (!this.deletedFor.includes(userId)) {
        this.deletedFor.push(userId);
    }
    await this.save();
    return this;
};

// Static method to get messages for a conversation
messageSchema.statics.getMessagesForConversation = async function (conversationId, userId, page = 1, limit = 50) {
    const skip = (page - 1) * limit;

    const messages = await this.find({
        conversationId,
        $or: [
            { isDeleted: false },
            { isDeleted: true, deletedFor: { $ne: userId } }
        ]
    })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('sender', 'displayName avatar')
        .populate({
            path: 'replyTo',
            select: 'content sender messageType attachments',
            populate: { path: 'sender', select: 'displayName avatar' }
        })
        .lean();

    return messages.reverse();
};

module.exports = mongoose.model('Message', messageSchema);
