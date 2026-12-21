// Firebase Messaging Service Worker for Background Notifications
// This handles push notifications when the web app is closed or in background

importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

// Initialize Firebase
// Values from Firebase Console Web App config
firebase.initializeApp({
  apiKey: "AIzaSyC0LzO9e6ABjkx20pZvMhOXpc7q3F9OKWg",
  authDomain: "av-notifications.firebaseapp.com",
  projectId: "av-notifications",
  storageBucket: "av-notifications.firebasestorage.app",
  messagingSenderId: "1089188851533",
  appId: "1:1089188851533:web:0d029221456947e335d104",
});

const messaging = firebase.messaging();

// Handle background messages
messaging.onBackgroundMessage((payload) => {
  console.log('[firebase-messaging-sw.js] Received background message:', payload);
  if (payload.notification) return; // Firebase already displays these itself
  const notificationTitle = payload.notification?.title || payload.data?.title || 'New Notification';
  const isHighPriority = payload.data?.priority === 'high' || payload.data?.sound === 'loud_shop_bell';
  const notificationOptions = {
    body: payload.notification?.body || payload.data?.body || '',
    icon: '/icon-192.svg',
    badge: '/badge-72.svg',
    data: payload.data,
    tag: payload.data?.product_id || payload.data?.shop_id || 'default',
    requireInteraction: isHighPriority,
    actions: [],
    vibrate: isHighPriority ? [0, 500, 200, 500, 200, 500] : [200, 100, 200],
    // Not silent: the phone's own sound is the only sound possible in background
  };

  // Add action buttons for availability requests
  if (payload.data?.type === 'availability_request' && payload.data?.product_id) {
    notificationOptions.actions = [
      { action: 'yes', title: 'Yes, I have it' },
      { action: 'no', title: 'No, out of stock' }
    ];
    notificationOptions.requireInteraction = true;
  }

  // For high priority, we still need requireInteraction
  if (isHighPriority) {
    notificationOptions.requireInteraction = true;
  }

  return self.registration.showNotification(notificationTitle, notificationOptions);});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  console.log('[firebase-messaging-sw.js] Notification click:', event);

  event.notification.close();

  const data = event.notification.data || {};
  let url = '/';

  if (data.product_id) {
    url = `/product/${data.product_id}`;
  } else if (data.shop_id) {
    const table = data.table_number && data.table_number !== "0" ? `?table=${data.table_number}` : "";
    url = `/shop/${data.shop_id}${table}`;
  } else if (data.section) {
    url = `/${data.section}`;
  } else {
    url = '/notifications';
  }

  const isAnswer = (event.action === 'yes' || event.action === 'no') && data.product_id;
  if (isAnswer) url = `/product/${data.product_id}`;

  event.waitUntil((async () => {
    const list = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    const client = list.find(c => c.url.startsWith(self.location.origin));

    // App closed: we have no login token, so let the owner answer in the app
    if (!client) return clients.openWindow(isAnswer ? '/notifications' : url);

    await client.focus().catch(() => {});
    if (isAnswer) {
      const sent = await sendAvailabilityResponse(client, data.product_id, event.action);
      if (!sent) url = '/notifications';
    }
    client.postMessage({ type: 'notification_click', url, data });
  })());
});

// Handle push event (for data-only messages)
self.addEventListener('push', (event) => {
  console.log('[firebase-messaging-sw.js] Push event received:', event);

  if (event.data) {
    const payload = event.data.json();
    console.log('[firebase-messaging-sw.js] Push payload:', payload);

    // Let the Firebase messaging handler process it
    // This is handled by messaging.onBackgroundMessage above
  }
});

// Handle push subscription change
self.addEventListener('pushsubscriptionchange', (event) => {
  console.log('[firebase-messaging-sw.js] Push subscription change:', event);
  // Re-subscribe logic would go here if needed
});

// Handle notification close
self.addEventListener('notificationclose', (event) => {
  console.log('[firebase-messaging-sw.js] Notification closed:', event);
});

// Send availability response to backend
async function sendAvailabilityResponse(client, productId, status) {
  try {
    const token = await new Promise((resolve) => {
      const channel = new MessageChannel();
      const timer = setTimeout(() => resolve(null), 3000);
      channel.port1.onmessage = (e) => { clearTimeout(timer); resolve(e.data.token); };
      client.postMessage({ type: 'token_request' }, [channel.port2]);
    });
    if (!token) return false;

    const res = await fetch('https://api.avapp.in/respond-availability', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ product_id: productId, status })
    });
    return res.ok;
  } catch (e) {
    console.error('[firebase-messaging-sw.js] Failed to send availability response:', e);
    return false;
  }
}



// Skip waiting to activate immediately
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});