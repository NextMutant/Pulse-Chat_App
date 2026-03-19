const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    googleId: {
        type: String,
        required: true,
        unique: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    displayName: {
        type: String,
        required: true,
        trim: true,
        maxlength: 50
    },
    avatar: {
        type: String,
        default: ''
    },
    bio: {
        type: String,
        default: '',
        maxlength: 200
    },
    status: {
        type: String,
        default: 'Hey there! I am using ChatApp',
        maxlength: 100
    },
    isOnline: {
        type: Boolean,
        default: false
    },
    lastSeen: {
        type: Date,
        default: Date.now
    },
    pushSubscription: {
        endpoint: String,
        keys: {
            p256dh: String,
            auth: String
        }
    },
    // Profile customization
    theme: {
        type: String,
        enum: ['light', 'dark', 'system'],
        default: 'system'
    },
    notificationsEnabled: {
        type: Boolean,
        default: true
    },
    soundEnabled: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true
});

// Index for user search
userSchema.index({ displayName: 'text', email: 'text' });

// Virtual for full profile URL
userSchema.virtual('profileUrl').get(function () {
    return `/users/${this._id}`;
});

// Method to get public profile
userSchema.methods.getPublicProfile = function () {
    return {
        _id: this._id,
        displayName: this.displayName,
        email: this.email,
        avatar: this.avatar,
        bio: this.bio,
        status: this.status,
        isOnline: this.isOnline,
        lastSeen: this.lastSeen
    };
};

module.exports = mongoose.model('User', userSchema);
