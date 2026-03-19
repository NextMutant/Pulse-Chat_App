import { useState, useEffect, useCallback } from 'react';
import { userService } from '../services';

const VAPID_PUBLIC_KEY = 'BOeMpyfue06ekMCbzZaPVNpZuX7lLuL6RIjlKQkI2-tFwieqTv1ZVKlXwsoByhzo5YB9lkqFJ2-Kwxp8swOvYsE';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; i++) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

export function useNotifications() {
    const [isSupported, setIsSupported] = useState(false);
    const [permission, setPermission] = useState<NotificationPermission>('default');
    const [isSubscribed, setIsSubscribed] = useState(false);

    useEffect(() => {
        const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
        setIsSupported(supported);

        if (supported) {
            setPermission(Notification.permission);
            checkSubscription();
        }
    }, []);

    const checkSubscription = async () => {
        try {
            const registration = await navigator.serviceWorker.ready;
            const subscription = await registration.pushManager.getSubscription();
            setIsSubscribed(!!subscription);
        } catch (err) {
            console.error('Error checking subscription:', err);
        }
    };

    const registerServiceWorker = async () => {
        try {
            const registration = await navigator.serviceWorker.register('/sw.js');
            console.log('Service Worker registered:', registration.scope);
            return registration;
        } catch (err) {
            console.error('Service Worker registration failed:', err);
            return null;
        }
    };

    const subscribe = useCallback(async () => {
        if (!isSupported) return false;

        try {
            // Request permission
            const perm = await Notification.requestPermission();
            setPermission(perm);

            if (perm !== 'granted') {
                console.log('Notification permission denied');
                return false;
            }

            // Register service worker
            let registration = await navigator.serviceWorker.getRegistration();
            if (!registration) {
                registration = (await registerServiceWorker()) || undefined;
            }
            if (!registration) return false;

            // Wait for SW to be ready
            await navigator.serviceWorker.ready;

            // Subscribe to push
            const subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource,
            });

            // Send subscription to server
            await userService.savePushSubscription(subscription as any);

            setIsSubscribed(true);
            return true;
        } catch (err) {
            console.error('Push subscription failed:', err);
            return false;
        }
    }, [isSupported]);

    const unsubscribe = useCallback(async () => {
        try {
            const registration = await navigator.serviceWorker.ready;
            const subscription = await registration.pushManager.getSubscription();
            if (subscription) {
                await subscription.unsubscribe();
            }
            setIsSubscribed(false);
            return true;
        } catch (err) {
            console.error('Push unsubscribe failed:', err);
            return false;
        }
    }, []);

    return {
        isSupported,
        permission,
        isSubscribed,
        subscribe,
        unsubscribe,
    };
}
