const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
const { uploadAvatar, uploadChatImage } = require('../middleware/upload');
const User = require('../models/User');

// All routes require authentication
router.use(auth);

// Upload avatar
router.post('/avatar', uploadAvatar.single('avatar'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No image file provided',
            });
        }

        const avatarUrl = req.file.path;

        // Update user's avatar in database
        const user = await User.findByIdAndUpdate(
            req.user._id,
            { avatar: avatarUrl },
            { new: true }
        ).select('-__v -googleId');

        res.status(200).json({
            success: true,
            message: 'Avatar uploaded successfully',
            url: avatarUrl,
            user,
        });
    } catch (error) {
        console.error('Avatar upload error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Error uploading avatar',
        });
    }
});

// Upload chat image
router.post('/chat-image', uploadChatImage.single('image'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No image file provided',
            });
        }

        res.status(200).json({
            success: true,
            message: 'Image uploaded successfully',
            url: req.file.path,
            filename: req.file.originalname,
            mimetype: req.file.mimetype,
            size: req.file.size,
        });
    } catch (error) {
        console.error('Chat image upload error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Error uploading image',
        });
    }
});

module.exports = router;
