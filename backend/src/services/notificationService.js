let webpush = null;

try {
    webpush = require('web-push');
    require('dotenv').config();

    // Configure web-push with VAPID keys
    if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && webpush) {
        webpush.setVapidDetails(
            process.env.VAPID_SUBJECT || 'mailto:example@yourdomain.org',
            process.env.VAPID_PUBLIC_KEY,
            process.env.VAPID_PRIVATE_KEY
        );
    }
} catch (error) {
    console.log('Web-push not available, push notifications disabled');
}

/**
 * Send a push notification
 * @param {Object} subscription - Push subscription object
 * @param {Object} payload - Notification payload
 */
const sendNotification = async (subscription, payload) => {
    if (!subscription?.endpoint) {
        console.log('No valid subscription provided');
        return false;
    }

    if (!webpush || !process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
        console.log('VAPID keys not configured or web-push unavailable, skipping push notification');
        return false;
    }

    try {
        const notificationPayload = JSON.stringify({
            title: payload.title || 'New Message',
            body: payload.body || 'You have a new message',
            icon: payload.icon || '/icon-192x192.png',
            badge: '/badge-72x72.png',
            vibrate: [100, 50, 100],
            data: {
                dateOfArrival: Date.now(),
                primaryKey: Math.random().toString(36).substring(7),
                ...payload.data
            },
            actions: [
                {
                    action: 'explore',
                    title: 'View Message'
                },
                {
                    action: 'close',
                    title: 'Close'
                }
            ]
        });

        await webpush.sendNotification(subscription, notificationPayload);
        console.log('Push notification sent successfully');
        return true;
    } catch (error) {
        console.error('Error sending push notification:', error);

        // If subscription is no longer valid, we should remove it
        if (error.statusCode === 404 || error.statusCode === 410) {
            console.log('Subscription is no longer valid');
            // The calling code should handle removing the invalid subscription
        }

        return false;
    }
};

/**
 * Generate VAPID keys (utility function)
 * Run this once and save the keys to .env
 */
const generateVapidKeys = () => {
    if (!webpush) {
        console.log('Web-push not available');
        return null;
    }
    const vapidKeys = webpush.generateVAPIDKeys();
    console.log('VAPID Keys Generated:');
    console.log('Public Key:', vapidKeys.publicKey);
    console.log('Private Key:', vapidKeys.privateKey);
    return vapidKeys;
};

/**
 * Get the public VAPID key for client subscription
 */
const getPublicVapidKey = () => {
    return process.env.VAPID_PUBLIC_KEY || null;
};

module.exports = {
    sendNotification,
    generateVapidKeys,
    getPublicVapidKey
};
