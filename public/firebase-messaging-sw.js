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
    // Silent sound - we'll play custom sound via client
    silent: true,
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

  self.registration.showNotification(notificationTitle, notificationOptions);
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  console.log('[firebase-messaging-sw.js] Notification click:', event);

  event.notification.close();

  const data = event.notification.data || {};
  let url = '/';

  if (data.product_id) {
    url = `/product/${data.product_id}`;
  } else if (data.shop_id) {
    url = `/shop/${data.shop_id}`;
  } else if (data.section) {
    url = `/${data.section}`;
  } else {
    url = '/notifications';
  }

  // Handle action buttons
  if (event.action === 'yes' || event.action === 'no') {
    // Send response to backend
    if (data.product_id) {
      sendAvailabilityResponse(data.product_id, event.action);
    }
    // Still navigate to the product
    url = `/product/${data.product_id}`;
  }

  // Focus or open the window
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Try to focus existing window
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.postMessage({ type: 'notification_click', url, data });
          return client.focus();
        }
      }
      // Open new window if none found
      if (clients.openWindow) {
        return clients.openWindow(url);
      }
    })
  );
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
async function sendAvailabilityResponse(productId, status) {
  try {
    // Get the auth token from IndexedDB or localStorage via client
    const clients_list = await self.clients.matchAll({ includeUncontrolled: true });
    let token = null;

    for (const client of clients_list) {
      if (client.url.includes(self.location.origin)) {
        // Request token from client
        const response = await new Promise((resolve) => {
          const channel = new MessageChannel();
          channel.port1.onmessage = (e) => resolve(e.data.token);
          client.postMessage({ type: 'get_token' }, [channel.port2]);
        });
        if (response) {
          token = response;
          break;
        }
      }
    }

    if (token) {
      const apiUrl = 'https://api.avapp.in/respond-availability';
      await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ product_id: productId, status })
      });
    }
  } catch (e) {
    console.error('[firebase-messaging-sw.js] Failed to send availability response:', e);
  }
}

// Handle messages from clients - respond to token requests
self.addEventListener('message', (event) => {
  if (event.data?.type === 'get_token' && event.ports[0]) {
    // We can't access localStorage in SW, so we ask the client
    // The client will respond via postMessage to the port
    event.ports[0].postMessage({ type: 'token_request' });
  }
});

// Listen for token response from client
self.addEventListener('message', (event) => {
  if (event.data?.type === 'token_response' && event.data.token) {
    // Store token for future use
    self.registration.active?.postMessage({ type: 'store_token', token: event.data.token });
  }
});

// Skip waiting to activate immediately
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});