const webpush = require('web-push');
const User = require('../models/User');

// Configure web-push with VAPID keys
if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    webpush.setVapidDetails(
        process.env.VAPID_SUBJECT || 'mailto:admin@chatapp.com',
        process.env.VAPID_PUBLIC_KEY,
        process.env.VAPID_PRIVATE_KEY
    );
}

/**
 * Send push notification to a specific user
 */
const sendPushNotification = async (userId, payload) => {
    try {
        const user = await User.findById(userId).select('pushSubscription notificationsEnabled');
        if (!user || !user.notificationsEnabled || !user.pushSubscription?.endpoint) {
            return;
        }

        const subscription = {
            endpoint: user.pushSubscription.endpoint,
            keys: {
                p256dh: user.pushSubscription.keys.p256dh,
                auth: user.pushSubscription.keys.auth,
            },
        };

        const notificationPayload = JSON.stringify({
            title: payload.title || 'New Message',
            body: payload.body || '',
            icon: payload.icon || '/icon-192.png',
            badge: '/icon-192.png',
            data: {
                url: payload.url || '/',
                conversationId: payload.conversationId,
            },
        });

        await webpush.sendNotification(subscription, notificationPayload);
    } catch (error) {
        // If subscription expired or invalid, remove it
        if (error.statusCode === 410 || error.statusCode === 404) {
            await User.findByIdAndUpdate(userId, { $unset: { pushSubscription: 1 } });
            console.log(`Removed expired push subscription for user ${userId}`);
        } else {
            console.error(`Push notification error for user ${userId}:`, error.message);
        }
    }
};

/**
 * Send push to all conversation participants except sender
 */
const notifyConversationParticipants = async (conversation, senderName, messageContent, senderId) => {
    const participants = conversation.participants.filter(
        p => p.toString() !== senderId.toString()
    );

    const pushPromises = participants.map(participantId =>
        sendPushNotification(participantId, {
            title: conversation.type === 'group'
                ? `${senderName} in ${conversation.name}`
                : senderName,
            body: messageContent.substring(0, 100),
            conversationId: conversation._id,
            url: '/',
        })
    );

    await Promise.allSettled(pushPromises);
};

/**
 * Subscribe user to push notifications
 */
const subscribePush = async (req, res) => {
    try {
        const { subscription } = req.body;
        if (!subscription || !subscription.endpoint) {
            return res.status(400).json({ success: false, message: 'Invalid subscription' });
        }

        await User.findByIdAndUpdate(req.user._id, {
            pushSubscription: {
                endpoint: subscription.endpoint,
                keys: {
                    p256dh: subscription.keys.p256dh,
                    auth: subscription.keys.auth,
                },
            },
        });

        res.status(200).json({ success: true, message: 'Push subscription saved' });
    } catch (error) {
        console.error('Push subscribe error:', error);
        res.status(500).json({ success: false, message: 'Error subscribing to push' });
    }
};

/**
 * Unsubscribe user from push notifications
 */
const unsubscribePush = async (req, res) => {
    try {
        await User.findByIdAndUpdate(req.user._id, {
            $unset: { pushSubscription: 1 },
        });
        res.status(200).json({ success: true, message: 'Push subscription removed' });
    } catch (error) {
        console.error('Push unsubscribe error:', error);
        res.status(500).json({ success: false, message: 'Error unsubscribing from push' });
    }
};

module.exports = {
    sendPushNotification,
    notifyConversationParticipants,
    subscribePush,
    unsubscribePush,
};
