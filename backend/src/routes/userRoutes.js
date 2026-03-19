const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { auth } = require('../middleware/auth');

// All routes require authentication
router.use(auth);

// User routes
router.get('/search', userController.searchUsers);
router.get('/all', userController.getAllUsers);
router.get('/:id', userController.getUserProfile);
router.put('/profile', userController.updateProfile);
router.post('/push-subscription', userController.savePushSubscription);

module.exports = router;
