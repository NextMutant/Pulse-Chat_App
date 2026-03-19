const passport = require('passport');
const { generateToken } = require('../middleware/auth');
const User = require('../models/User');
require('dotenv').config();

// Initiate Google OAuth
const googleAuth = passport.authenticate('google', {
    scope: ['profile', 'email']
});

// Google OAuth callback
const googleCallback = (req, res, next) => {
    passport.authenticate('google', { session: false }, async (err, user, info) => {
        try {
            if (err) {
                console.error('Google OAuth error:', err);
                return res.redirect(`${process.env.CLIENT_URL}/login?error=oauth_error`);
            }

            if (!user) {
                return res.redirect(`${process.env.CLIENT_URL}/login?error=no_user`);
            }

            // Update user online status
            await User.findByIdAndUpdate(user._id, {
                isOnline: true,
                lastSeen: new Date()
            });

            // Generate JWT token
            const token = generateToken(user._id);

            // Set token as HTTP-only cookie
            res.cookie('token', token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
                maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
            });

            // Redirect to frontend with token in URL (for client-side storage)
            res.redirect(`${process.env.CLIENT_URL}/auth/callback?token=${token}`);
        } catch (error) {
            console.error('Callback error:', error);
            res.redirect(`${process.env.CLIENT_URL}/login?error=server_error`);
        }
    })(req, res, next);
};

// Get current user
const getCurrentUser = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('-__v');

        res.status(200).json({
            success: true,
            user: user.getPublicProfile()
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching user data'
        });
    }
};

// Logout user
const logout = async (req, res) => {
    try {
        // Update user offline status
        await User.findByIdAndUpdate(req.user._id, {
            isOnline: false,
            lastSeen: new Date()
        });

        // Clear cookie
        res.clearCookie('token');

        res.status(200).json({
            success: true,
            message: 'Logged out successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error logging out'
        });
    }
};

// Refresh token
const refreshToken = async (req, res) => {
    try {
        const token = generateToken(req.user._id);

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        res.status(200).json({
            success: true,
            token
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error refreshing token'
        });
    }
};

module.exports = {
    googleAuth,
    googleCallback,
    getCurrentUser,
    logout,
    refreshToken
};
