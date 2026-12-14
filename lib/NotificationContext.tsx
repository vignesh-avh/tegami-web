"use client";

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import {
  getOwnerNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  answerAvailability,
  OwnerNotification,
  sortNotifications,
  requestNotificationPermission,
  registerServiceWorker,
  setupForegroundMessageHandler,
  playNotificationSound,
  preloadNotificationSound,
  ensureAudioUnlocked,
  handleNotificationClick,
  NotificationPayload,
  isServiceWorkerControlling,
  validateAndRefreshFCMToken
} from "@/lib/notifications";
import { getToken } from "@/lib/api";

interface NotificationContextType {
  // Owner notifications
  ownerUnreadCount: number;
  ownerNotifications: OwnerNotification[];
  ownerLoading: boolean;
  refreshOwnerNotifications: () => Promise<void>;
  loadOwnerNotifications: () => Promise<void>;
  answerOwnerNotification: (notification: OwnerNotification, status: "yes" | "no") => Promise<void>;
  markAllOwnerNotificationsRead: () => Promise<void>;

  // Customer notifications (if needed)
  customerUnreadCount: number;

  // Push notification setup
  initializePushNotifications: () => Promise<void>;
  requestPermissionsIfNeeded: () => Promise<void>;
  validateFCMToken: () => Promise<string | null>;

  // Real-time update triggers
  triggerNotificationUpdate: () => void;
}

// Helper to calculate unread count including unanswered availability requests
function calculateUnreadCount(notifications: OwnerNotification[]): number {
  return notifications.filter(n =>
    !n.read || (n.type === "availability_request" && !n.answered)
  ).length;
}

const NotificationContext = createContext<NotificationContextType | null>(null);

// Expose test functions globally for debugging
if (typeof window !== "undefined") {
  (window as any).testNotification = () => {
    console.log("🧪 MANUAL TEST: Dispatching test notification_toast event");
    window.dispatchEvent(new CustomEvent("notification_toast", {
      detail: {
        type: "new_order",
        title: "Test Notification",
        body: "This is a test notification from manual trigger",
        data: { type: "test", product_id: "test" },
        priority: "high",
        sound: "loud_shop_bell"
      }
    }));
  };

  (window as any).testNotificationSound = () => {
    console.log("🧪 MANUAL TEST: Playing notification sound");
    const audio = new Audio("/sounds/av_loud_order_bell.mp3");
    audio.volume = 1.0;
    audio.play().catch(e => console.error("Sound play failed:", e));
  };

  (window as any).testFCMToken = async () => {
    console.log("🧪 MANUAL TEST: Getting FCM token");
    try {
      const { getMessaging, getToken: getFcmToken, isSupported } = await import("firebase/messaging");
      const supported = await isSupported();
      if (!supported) {
        console.error("FCM not supported");
        return;
      }

      const { getOrInitializeFirebaseApp } = await import("@/lib/notifications");
      const app = await getOrInitializeFirebaseApp();
      const messaging = getMessaging(app);

      const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
      const token = await getFcmToken(messaging, { vapidKey });
      console.log("🎫 FCM Token:", token);

      if (token) {
        // Send to backend
        const res = await fetch("https://api.avapp.in/register-fcm-token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ user_id: localStorage.getItem("av_user_id") || "test", token })
        });
        console.log("📤 Token registration:", res.status, await res.text());
      }
    } catch (e) {
      console.error("FCM token test failed:", e);
    }
  };

  (window as any).checkSWMessages = () => {
    console.log("🔍 Checking for service worker messages...");
    navigator.serviceWorker.addEventListener('message', (event) => {
      console.log("📨 SW Message received:", event.data);
    });
  };

  console.log("🔧 Debug functions available:");
  console.log("  - window.testNotification() - triggers toast");
  console.log("  - window.testNotificationSound() - plays sound");
  console.log("  - window.testFCMToken() - gets & registers FCM token");
  console.log("  - window.checkSWMessages() - listens for SW messages");
}

// Track permission state globally
let permissionRequested = false;
let permissionPromise: Promise<NotificationPermission | null> | null = null;

export function NotificationProvider({ children }: { children: ReactNode }) {
  console.log("🏁 NOTIFICATION PROVIDER COMPONENT RENDERING");

  const [ownerUnreadCount, setOwnerUnreadCount] = useState(0);
  const [ownerNotifications, setOwnerNotifications] = useState<OwnerNotification[]>([]);
  const [ownerLoading, setOwnerLoading] = useState(false);
  const [answeringIds, setAnsweringIds] = useState<Set<string>>(new Set());
  const [customerUnreadCount, setCustomerUnreadCount] = useState(0);
  const [initialized, setInitialized] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>("default");

  // Refresh unread count from API
  const refreshOwnerUnreadCount = useCallback(async () => {
    try {
      const count = await getUnreadNotificationCount();
      setOwnerUnreadCount(count);
    } catch (e) {
      console.error("Failed to refresh owner unread count:", e);
    }
  }, []);

  // Update unread count from local state (including unanswered requests)
  const updateUnreadCountFromNotifications = useCallback(() => {
    setOwnerUnreadCount(calculateUnreadCount(ownerNotifications));
  }, [ownerNotifications]);

  // Load full notification list
  const loadOwnerNotifications = useCallback(async () => {
    setOwnerLoading(true);
    try {
      const data = await getOwnerNotifications();
      const sorted = sortNotifications(data.notifications);
      setOwnerNotifications(sorted);
      setOwnerUnreadCount(calculateUnreadCount(sorted));
    } catch (e) {
      console.error("Failed to load owner notifications:", e);
    } finally {
      setOwnerLoading(false);
    }
  }, []);

  // Request permissions if needed - can be called anytime
  const requestPermissionsIfNeeded = useCallback(async () => {
    if (typeof window === "undefined") return;

    const currentPermission = Notification.permission;
    setNotificationPermission(currentPermission);

    if (currentPermission === "granted") {
      // Already granted, ensure SW is registered and FCM token is fresh
      await registerServiceWorker();
      return;
    }

    if (currentPermission === "denied") {
      // Can't request again programmatically, user must enable in browser settings
      console.warn("Notification permission denied - user must enable in browser settings");
      return;
    }

    // Permission is "default" - request it
    if (!permissionRequested && !permissionPromise) {
      permissionRequested = true;
      permissionPromise = requestNotificationPermission().then(token => {
        permissionPromise = null;
        const newPermission = Notification.permission;
        setNotificationPermission(newPermission);
        if (newPermission === "granted" && token) {
          console.log("✅ Notification permission granted, FCM token obtained");
        }
        return newPermission;
      });
    }

    if (permissionPromise) {
      await permissionPromise;
    }
  }, []);

  // Answer availability request
  const answerOwnerNotification = useCallback(async (notification: OwnerNotification, status: "yes" | "no") => {
    if (answeringIds.has(notification.id)) return;

    setAnsweringIds(prev => new Set(prev).add(notification.id));
    try {
      const success = await answerAvailability(
        notification.data?.product_id || "",
        status
      );

      if (success) {
        // Optimistically update the notification
        setOwnerNotifications(prev =>
          prev.map(n =>
            n.id === notification.id
              ? {
                  ...n,
                  answered: true,
                  answer: status,
                  answeredAt: new Date().toISOString(),
                  read: true
                }
              : n
          )
        );
        // Update unread count from local state (includes unanswered requests)
        updateUnreadCountFromNotifications();

        // Play confirmation sound
        playNotificationSound(false);
      } else {
        alert("Could not update stock. Please try again.");
      }
    } catch (e) {
      console.error("Error answering availability:", e);
      alert("No internet. Please try again.");
    } finally {
      setAnsweringIds(prev => {
        const next = new Set(prev);
        next.delete(notification.id);
        return next;
      });
    }
  }, [answeringIds, updateUnreadCountFromNotifications]);

  // Mark all as read
  const markAllOwnerNotificationsRead = useCallback(async () => {
    const unreadIds = ownerNotifications.filter(n => !n.read).map(n => n.id);
    if (unreadIds.length === 0) return;

    await markAllNotificationsRead();
    setOwnerNotifications(prev => prev.map(n => ({ ...n, read: true, answered: true })));
    setOwnerUnreadCount(0);
  }, [ownerNotifications]);

  // Trigger real-time update (called from other tabs or components)
  const triggerNotificationUpdate = useCallback(() => {
    refreshOwnerUnreadCount();
    // Also fire a custom event for other components
    window.dispatchEvent(new CustomEvent("notification_update"));
  }, [refreshOwnerUnreadCount]);

  // Initialize push notifications - AUTO runs on provider mount
  const initializePushNotifications = useCallback(async () => {
    if (initialized) return;

    try {
      console.log("🚀 ===== INITIALIZING PUSH NOTIFICATIONS =====");
      console.log("📱 User Agent:", navigator.userAgent);
      console.log("📱 Notification.permission:", Notification.permission);
      console.log("📱 navigator.serviceWorker:", !!navigator.serviceWorker);
      console.log("📱 navigator.onLine:", navigator.onLine);

      // Preload notification sound on first user interaction
      preloadNotificationSound();

      // IMMEDIATELY register service worker (even before permission)
      console.log("📦 Registering service worker...");
      const registration = await registerServiceWorker();
      if (!registration) {
        console.warn("❌ Service worker registration failed");
      } else {
        console.log("✅ Service worker registered:", registration.scope);
      }

      // Request permission and get FCM token
      console.log("🔐 Requesting notification permission...");
      await requestPermissionsIfNeeded();

      // Check permission again after request
      if (Notification.permission !== "granted") {
        console.warn("❌ Notification permission not granted");
        console.warn("👉 User must allow notifications in browser settings");
        setInitialized(true);
        return;
      }

      console.log("✅ Notification permission granted");

      // Validate and refresh FCM token on initialization
      console.log("🔍 Validating FCM token...");
      await validateAndRefreshFCMToken();

      // Unlock audio for mobile (will activate on first user interaction)
      ensureAudioUnlocked();

      // Also unlock audio on first user interaction anywhere on page
      const unlockOnInteraction = () => {
        ensureAudioUnlocked();
        document.removeEventListener('click', unlockOnInteraction);
        document.removeEventListener('touchstart', unlockOnInteraction);
        document.removeEventListener('touchend', unlockOnInteraction);
        document.removeEventListener('pointerdown', unlockOnInteraction);
      };
      document.addEventListener('click', unlockOnInteraction, { once: true, passive: true });
      document.addEventListener('touchstart', unlockOnInteraction, { once: true, passive: true });
      document.addEventListener('touchend', unlockOnInteraction, { once: true, passive: true });
      document.addEventListener('pointerdown', unlockOnInteraction, { once: true, passive: true });

      // Set up foreground message handler
      console.log("📡 Setting up foreground message handler...");
      const unsubscribe = await setupForegroundMessageHandler((payload) => {
        console.log("🎯 ===== FOREGROUND NOTIFICATION RECEIVED =====");
        console.log("📦 Payload:", JSON.stringify(payload, null, 2));
        console.log("🔔 Foreground notification received:", JSON.stringify(payload, null, 2));

        // Play sound for ALL owner notifications (not just high priority)
        console.log("🔊 Playing notification sound for:", payload.type);
        playNotificationSound(true);

        // Update unread count - load full list to get correct count
        loadOwnerNotifications();

        // Show browser notification if tab is not visible
        if (document.hidden && "Notification" in window && Notification.permission === "granted") {
          const isHighPriority = payload.priority === "high" || payload.data?.sound === "loud_shop_bell";
          const notification = new Notification(payload.title, {
            body: payload.body,
            icon: "/icon-192.svg",
            badge: "/badge-72.svg",
            data: payload.data,
            tag: payload.data?.product_id || payload.data?.shop_id || "default",
            requireInteraction: isHighPriority,
            silent: true, // We play our own sound
          });

          notification.onclick = () => {
            window.focus();
            handleNotificationClick(payload);
            notification.close();
          };
        }

        // Dispatch event for UI updates
        window.dispatchEvent(new CustomEvent("notification_update", { detail: payload }));

        // Dispatch toast event for floating notification
        console.log("📢 Dispatching notification_toast event for type:", payload.type);
        window.dispatchEvent(new CustomEvent("notification_toast", { detail: payload }));
      });

      // Set up debug functions AFTER initialization
      if (typeof window !== "undefined") {
        (window as any).testNotification = () => {
          console.log("🧪 MANUAL TEST: Dispatching test notification_toast event");
          const testEvent = new CustomEvent("notification_toast", {
            detail: {
              type: "new_order",
              title: "Test Notification",
              body: "This is a test notification from manual trigger",
              data: { type: "test", product_id: "test" },
              priority: "high",
              sound: "loud_shop_bell"
            }
          });
          console.log("🧪 Test event created:", testEvent);
          console.log("🧪 Test event detail:", testEvent.detail);
          window.dispatchEvent(testEvent);
          console.log("🧪 Test event dispatched");
        };

        (window as any).testNotificationSound = () => {
          console.log("🧪 MANUAL TEST: Playing notification sound");
          import("@/lib/notifications").then(({ playNotificationSound }) => {
            playNotificationSound(true);
          });
        };

      // Also set up testFCMToken and checkSWMessages synchronously
      (window as any).testFCMToken = async () => {
        console.log("🧪 MANUAL TEST: Getting FCM token");
        try {
          const { getMessaging, getToken: getFcmToken, isSupported } = await import("firebase/messaging");
          const supported = await isSupported();
          if (!supported) {
            console.error("FCM not supported");
            return;
          }

          const { getOrInitializeFirebaseApp } = await import("@/lib/notifications");
          const app = await getOrInitializeFirebaseApp();
          const messaging = getMessaging(app);

          const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
          const token = await getFcmToken(messaging, { vapidKey });
          console.log("🎫 FCM Token:", token);

          if (token) {
            const { getUserIdFromToken } = await import("@/lib/api");
            const userId = getUserIdFromToken();
            const authToken = localStorage.getItem("av_access_token");

            const res = await fetch("https://api.avapp.in/register-fcm-token", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${authToken}`
              },
              body: JSON.stringify({ user_id: userId, token })
            });
            console.log("📤 Token registration:", res.status, await res.text());
          }
        } catch (e) {
          console.error("FCM token test failed:", e);
        }
      };

      (window as any).checkSWMessages = () => {
        console.log("🔍 Checking for service worker messages...");
        navigator.serviceWorker.addEventListener('message', (event) => {
          console.log("📨 SW Message received:", event.data);
        });
      };

      console.log("🔧 Debug functions available:");
      console.log("  - window.testNotification() - triggers toast");
      console.log("  - window.testNotificationSound() - plays sound");
      console.log("  - window.testFCMToken() - gets & registers FCM token");
      console.log("  - window.checkSWMessages() - listens for SW messages");
    }

      // Store unsubscribe function for cleanup
      if (unsubscribe) {
        (window as any).__fcmUnsubscribe = unsubscribe;
      }

      setInitialized(true);
      console.log("✅ Push notifications initialized successfully");
    } catch (e) {
      console.error("Failed to initialize push notifications:", e);
      setInitialized(true); // Don't retry indefinitely
    }
  }, [initialized, loadOwnerNotifications, requestPermissionsIfNeeded]);

  // Auto-initialize on provider mount - runs IMMEDIATELY
  useEffect(() => {
    console.log("🔄 NotificationProvider mounted - starting push notification initialization");
    initializePushNotifications();
  }, []); // Empty deps = run once on mount

  // Also re-initialize if dependencies change
  useEffect(() => {
    initializePushNotifications();
  }, [initializePushNotifications]);

  // Listen for token requests from service worker
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.type === 'token_request') {
        const token = getToken();
        if (token && event.ports[0]) {
          event.ports[0].postMessage({ type: 'token_response', token });
        }
      }
    };

    navigator.serviceWorker.addEventListener('message', handleMessage);
    return () => navigator.serviceWorker.removeEventListener('message', handleMessage);
  }, []);

  // CRITICAL: Synchronous check - runs on EVERY render
  console.log("🎪 PROVIDER RENDER CHECK: initialized =", initialized, "window =", typeof window !== "undefined");

  // Set up debug functions immediately (synchronously) so they're available for testing
  if (typeof window !== "undefined" && !(window as any).testNotification) {
    (window as any).testNotification = () => {
      console.log("🧪 MANUAL TEST: Dispatching test notification_toast event");
      const testEvent = new CustomEvent("notification_toast", {
        detail: {
          type: "new_order",
          title: "Test Notification",
          body: "This is a test notification from manual trigger",
          data: { type: "test", product_id: "test" },
          priority: "high",
          sound: "loud_shop_bell"
        }
      });
      console.log("🧪 Test event created:", testEvent);
      console.log("🧪 Test event detail:", testEvent.detail);
      window.dispatchEvent(testEvent);
      console.log("🧪 Test event dispatched");
    };

    (window as any).testNotificationSound = () => {
      console.log("🧪 MANUAL TEST: Playing notification sound");
      const audio = new Audio("/sounds/av_loud_order_bell.mp3");
      audio.volume = 1.0;
      audio.play().catch(e => console.error("Sound play failed:", e));
    };

    (window as any).testFCMToken = async () => {
      console.log("🧪 MANUAL TEST: Getting FCM token");
      try {
        const { getMessaging, getToken: getFcmToken, isSupported } = await import("firebase/messaging");
        const supported = await isSupported();
        if (!supported) {
          console.error("FCM not supported");
          return;
        }

        const { getOrInitializeFirebaseApp } = await import("@/lib/notifications");
        const app = await getOrInitializeFirebaseApp();
        const messaging = getMessaging(app);

        const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
        const token = await getFcmToken(messaging, { vapidKey });
        console.log("🎫 FCM Token:", token);

        if (token) {
          const authToken = localStorage.getItem("av_access_token");
          const res = await fetch("https://api.avapp.in/register-fcm-token", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${authToken}`
            },
            body: JSON.stringify({ token })
          });
          console.log("📤 Token registration:", res.status, await res.text());
        }
      } catch (e) {
        console.error("FCM token test failed:", e);
      }
    };

    (window as any).checkSWMessages = () => {
      console.log("🔍 Checking for service worker messages...");
      navigator.serviceWorker.addEventListener('message', (event) => {
        console.log("📨 SW Message received:", event.data);
      });
    };

    console.log("🔧 Debug functions available:");
    console.log("  - window.testNotification() - triggers toast");
    console.log("  - window.testNotificationSound() - plays sound");
    console.log("  - window.testFCMToken() - gets & registers FCM token");
    console.log("  - window.checkSWMessages() - listens for SW messages");
  }

  // Auto-refresh when tab becomes visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        loadOwnerNotifications();
        // Also validate FCM token when tab becomes visible
        validateAndRefreshFCMToken();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [loadOwnerNotifications, validateAndRefreshFCMToken]);

  // Listen for storage changes (other tabs)
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "notification_update" && e.newValue) {
        loadOwnerNotifications();
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [loadOwnerNotifications]);

  // Listen for custom events
  useEffect(() => {
    const handleCustomEvent = () => {
      loadOwnerNotifications();
    };

    window.addEventListener("notification_update", handleCustomEvent);
    return () => window.removeEventListener("notification_update", handleCustomEvent);
  }, [loadOwnerNotifications]);

  // Periodic refresh (every 15 seconds for faster updates)
  useEffect(() => {
    const interval = setInterval(() => {
      loadOwnerNotifications();
    }, 15000);

    return () => clearInterval(interval);
  }, [loadOwnerNotifications]);

  // Periodic FCM token validation (every 30 minutes)
  useEffect(() => {
    const interval = setInterval(() => {
      console.log("🔍 Periodic FCM token validation...");
      validateAndRefreshFCMToken();
    }, 30 * 60 * 1000); // 30 minutes

    return () => clearInterval(interval);
  }, [validateAndRefreshFCMToken]);

  const value: NotificationContextType = {
    ownerUnreadCount,
    ownerNotifications,
    ownerLoading,
    refreshOwnerNotifications: refreshOwnerUnreadCount,
    loadOwnerNotifications,
    answerOwnerNotification,
    markAllOwnerNotificationsRead,
    customerUnreadCount,
    initializePushNotifications,
    requestPermissionsIfNeeded,
    triggerNotificationUpdate,
    validateFCMToken: validateAndRefreshFCMToken,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotifications must be used within a NotificationProvider");
  }
  return context;
}