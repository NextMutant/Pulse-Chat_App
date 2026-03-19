const User = require('../models/User');

// Search users by name or email
const searchUsers = async (req, res) => {
    try {
        const { q } = req.query;

        if (!q || q.trim().length < 2) {
            return res.status(400).json({
                success: false,
                message: 'Search query must be at least 2 characters'
            });
        }

        const users = await User.find({
            _id: { $ne: req.user._id }, // Exclude current user
            $or: [
                { displayName: { $regex: q, $options: 'i' } },
                { email: { $regex: q, $options: 'i' } }
            ]
        })
            .select('displayName email avatar bio status isOnline lastSeen')
            .limit(20)
            .lean();

        res.status(200).json({
            success: true,
            count: users.length,
            users
        });
    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({
            success: false,
            message: 'Error searching users'
        });
    }
};

// Get user profile by ID
const getUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.params.id)
            .select('displayName email avatar bio status isOnline lastSeen createdAt');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            user
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching user profile'
        });
    }
};

// Update own profile
const updateProfile = async (req, res) => {
    try {
        const allowedUpdates = ['displayName', 'bio', 'status', 'avatar', 'theme', 'notificationsEnabled', 'soundEnabled'];
        const updates = {};

        // Filter only allowed fields
        Object.keys(req.body).forEach(key => {
            if (allowedUpdates.includes(key)) {
                updates[key] = req.body[key];
            }
        });

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No valid fields to update'
            });
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            updates,
            { new: true, runValidators: true }
        ).select('-__v -googleId');

        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            user
        });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating profile'
        });
    }
};

// Save push notification subscription
const savePushSubscription = async (req, res) => {
    try {
        const { subscription } = req.body;

        if (!subscription || !subscription.endpoint) {
            return res.status(400).json({
                success: false,
                message: 'Invalid subscription data'
            });
        }

        await User.findByIdAndUpdate(req.user._id, {
            pushSubscription: {
                endpoint: subscription.endpoint,
                keys: {
                    p256dh: subscription.keys.p256dh,
                    auth: subscription.keys.auth
                }
            }
        });

        res.status(200).json({
            success: true,
            message: 'Push subscription saved'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error saving push subscription'
        });
    }
};

// Get all users (for testing/admin)
const getAllUsers = async (req, res) => {
    try {
        const users = await User.find({ _id: { $ne: req.user._id } })
            .select('displayName email avatar bio status isOnline lastSeen')
            .sort({ displayName: 1 })
            .lean();

        res.status(200).json({
            success: true,
            count: users.length,
            users
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching users'
        });
    }
};

module.exports = {
    searchUsers,
    getUserProfile,
    updateProfile,
    savePushSubscription,
    getAllUsers
};
