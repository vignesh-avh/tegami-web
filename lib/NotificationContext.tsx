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
  handleNotificationClick,
  NotificationPayload
} from "@/lib/notifications";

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

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [ownerUnreadCount, setOwnerUnreadCount] = useState(0);
  const [ownerNotifications, setOwnerNotifications] = useState<OwnerNotification[]>([]);
  const [ownerLoading, setOwnerLoading] = useState(false);
  const [answeringIds, setAnsweringIds] = useState<Set<string>>(new Set());
  const [customerUnreadCount, setCustomerUnreadCount] = useState(0);
  const [initialized, setInitialized] = useState(false);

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

  // Initialize push notifications
  const initializePushNotifications = useCallback(async () => {
    if (initialized) return;

    try {
      // Preload notification sound on first user interaction
      preloadNotificationSound();

      // Request permission and get FCM token
      await requestNotificationPermission();

      // Register service worker
      const registration = await registerServiceWorker();
      if (!registration) {
        console.warn("Service worker registration failed, notifications may not work in background");
      }

      // Set up foreground message handler
      await setupForegroundMessageHandler((payload) => {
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

      setInitialized(true);
    } catch (e) {
      console.error("Failed to initialize push notifications:", e);
    }
  }, [initialized, loadOwnerNotifications]);

  // Auto-refresh when tab becomes visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        loadOwnerNotifications();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [loadOwnerNotifications]);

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

  // Periodic refresh (every minute)
  useEffect(() => {
    const interval = setInterval(() => {
      loadOwnerNotifications();
    }, 60000);

    return () => clearInterval(interval);
  }, [loadOwnerNotifications]);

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
    triggerNotificationUpdate,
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