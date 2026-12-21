"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  getOwnerNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  answerAvailability,
  OwnerNotification,
  sortNotifications,
  notificationTimeAgo,
  playNotificationSound,
  handleNotificationClick
} from "@/lib/notifications";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface OwnerNotificationBellProps {
  ownerId: string;
  iconTint?: string;
}

// Helper to calculate unread count including unanswered availability requests
function calculateUnreadCount(notifications: OwnerNotification[]): number {
  return notifications.filter(n =>
    !n.read || (n.type === "availability_request" && !n.answered)
  ).length;
}

export function OwnerNotificationBell({ ownerId, iconTint = "#6B7280" }: OwnerNotificationBellProps) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [showList, setShowList] = useState(false);
  const [notifications, setNotifications] = useState<OwnerNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [answeringIds, setAnsweringIds] = useState<Set<string>>(new Set());

  const router = useRouter();
  const notificationEventsRef = useRef<EventSource | null>(null);
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch unread count from API
  const refreshUnreadCount = useCallback(async () => {
    try {
      const count = await getUnreadNotificationCount();
      console.log("[OwnerNotificationBell] Unread count from API:", count);
      setUnreadCount(count);

      // Also fire a custom event to sync with other components
      if (count > 0) {
        window.dispatchEvent(new CustomEvent("notification_update"));
      }
    } catch (e) {
      console.error("Failed to refresh unread count:", e);
    }
  }, []);

  // Update unread count from local notifications (includes unanswered requests)
  const updateUnreadCountFromNotifications = useCallback(() => {
    const count = calculateUnreadCount(notifications);
    console.log("[OwnerNotificationBell] Calculated unread from list:", count);
    setUnreadCount(count);
  }, [notifications]);

  // Calculate unread from list whenever notifications change
  useEffect(() => {
    updateUnreadCountFromNotifications();
  }, [updateUnreadCountFromNotifications]);

  // Load full notification list
  const loadOwnerNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getOwnerNotifications();
      const sorted = sortNotifications(data.notifications);
      console.log("[OwnerNotificationBell] Loaded notifications:", sorted.length, "API unread:", data.unreadCount, "Calculated unread:", calculateUnreadCount(sorted));
      setNotifications(sorted);
      setUnreadCount(calculateUnreadCount(sorted));

      // Log each notification for debugging
      data.notifications.forEach(n => {
        console.log("[OwnerNotificationBell] Notification:", {
          id: n.id,
          type: n.type,
          title: n.title,
          read: n.read,
          answered: n.answered,
          product_id: n.data?.product_id
        });
      });
    } catch (e) {
      console.error("Failed to load notifications:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  // Handle answering availability request
  const handleAnswer = useCallback(async (notification: OwnerNotification, status: "yes" | "no") => {
    if (answeringIds.has(notification.id)) return;

    setAnsweringIds(prev => new Set(prev).add(notification.id));
    try {
      const success = await answerAvailability(
        notification.data?.product_id || "",
        status
      );

      if (success) {
        // Optimistically update the notification
        setNotifications(prev =>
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

  // Mark all as read when list is closed
  useEffect(() => {
    if (!showList) {
      const unreadIds = notifications.filter(n => !n.read).map(n => n.id);
      if (unreadIds.length > 0) {
        markAllNotificationsRead();
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        setUnreadCount(0);
      }
    }
  }, [showList]);

  // Initialize: fetch full notification list on mount and when page becomes visible
  useEffect(() => {
    loadOwnerNotifications();

    // Refresh when tab becomes visible
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        loadOwnerNotifications();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Safety net: refresh full list every 15 seconds while owner is looking at it
    refreshIntervalRef.current = setInterval(() => {
      loadOwnerNotifications();
    }, 15000);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (refreshIntervalRef.current) clearInterval(refreshIntervalRef.current);
    };
  }, [loadOwnerNotifications]);

  // Set up Server-Sent Events for real-time updates (if backend supports it)
  // Or use a simpler polling approach
  useEffect(() => {
    // Listen for push notification events from other tabs
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "notification_update" && e.newValue) {
        // Load full list to get correct unread count including unanswered requests
        loadOwnerNotifications();
      }
    };

    window.addEventListener("storage", handleStorageChange);

    // Listen for custom events from the same tab
    const handleCustomEvent = () => {
      // Load full list to get correct unread count including unanswered requests
      loadOwnerNotifications();
    };

    window.addEventListener("notification_update", handleCustomEvent);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("notification_update", handleCustomEvent);
    };
  }, [loadOwnerNotifications]);

  // Open the list
  const openList = useCallback(() => {
    loadOwnerNotifications();
    setShowList(true);
  }, [loadOwnerNotifications]);

  // Render notification item
  const renderNotificationItem = (item: OwnerNotification) => {
    const isNew = !item.read || (item.type === "availability_request" && !item.answered);
    const canAnswer = item.type === "availability_request" && item.data?.product_id;
    const isAnswering = answeringIds.has(item.id);

    return (
      <div
        key={item.id}
        className={`flex items-start gap-3 p-4 ${isNew ? "bg-blue-50" : "bg-white"} border-b border-gray-100 last:border-b-0`}
      >
        {/* Product Image */}
        {item.data?.product_image && (
          <img
            src={item.data.product_image}
            alt={item.data.product_name || "Product"}
            className="w-13 h-13 rounded-lg object-cover bg-gray-100 flex-shrink-0"
          />
        )}

        <div className="flex-1 min-w-0">
          {/* Build the body text with table context when the notification is for a table order */}
          {(() => {
            const tableNum = item.data?.table_number;
            const hasTable = tableNum != null && tableNum !== "" && tableNum !== "0" && tableNum !== "undefined";
            const tableSuffix = hasTable ? ` — Table ${tableNum}` : "";
            return (
              <>
                <p className={`text-sm font-medium ${isNew ? "font-bold" : "font-normal"} text-gray-900 line-clamp-2`}>
                  {item.title}
                </p>
                <p className="text-sm text-gray-600 mt-1 line-clamp-3">{item.body}{tableSuffix}</p>
              </>
            );
          })()}

          {/* Multiple customers asking */}
          {item.type === "availability_request" && item.askCount > 1 && !item.answered && (
            <p className="text-xs font-semibold text-blue-600 mt-2">
              {item.askCount} customers asking
            </p>
          )}

          <p className="text-xs text-gray-400 mt-2">{notificationTimeAgo(item.createdAt)}</p>

          {/* Answer buttons for availability requests */}
          {canAnswer && !item.answered && (
            <div className="flex gap-2 mt-3">
              <button
                onClick={() => handleAnswer(item, "yes")}
                disabled={isAnswering}
                className="flex-1 py-2 bg-green-600 text-white text-xs font-bold rounded-lg disabled:opacity-50"
              >
                {isAnswering ? "..." : "Yes, I have it"}
              </button>
              <button
                onClick={() => handleAnswer(item, "no")}
                disabled={isAnswering}
                className="flex-1 py-2 border border-red-600 text-red-600 text-xs font-bold rounded-lg disabled:opacity-50"
              >
                No, out of stock
              </button>
            </div>
          )}

          {/* Answered status */}
          {canAnswer && item.answered && (
            <p className={`text-xs font-semibold mt-2 ${item.answer === "yes" ? "text-green-600" : "text-red-600"}`}>
              {item.answer === "yes"
                ? "You answered: In Stock ✓"
                : "You answered: Out of Stock ✗"}
            </p>
          )}
        </div>

        {/* Unread indicator */}
        {isNew && (
          <div className="flex-shrink-0 mt-1">
            <div className="w-2 h-2 rounded-full bg-blue-500" />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="relative">
      {/* Bell Button */}
      <button
        onClick={openList}
        className="relative p-2 rounded-full hover:bg-gray-100 transition-colors"
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
      >
        <svg
          className="w-6 h-6"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          style={{ color: iconTint }}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>

        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center px-1">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Debug test buttons - only in development */}
      {process.env.NODE_ENV === 'development' && (
        <div className="fixed bottom-20 right-4 z-50 flex flex-col gap-2">
          <button
            onClick={() => {
              if ((window as any).testNotification) (window as any).testNotification();
              else console.log("testNotification not available");
            }}
            className="bg-blue-600 text-white px-3 py-1 rounded text-xs shadow"
          >
            Test Toast
          </button>
          <button
            onClick={() => {
              if ((window as any).testNotificationSound) (window as any).testNotificationSound();
              else console.log("testNotificationSound not available");
            }}
            className="bg-green-600 text-white px-3 py-1 rounded text-xs shadow"
          >
            Test Sound
          </button>
        </div>
      )}

      {/* Notification Dropdown */}
      {showList && (
        <div className="fixed inset-0 z-50" onClick={() => setShowList(false)}>
          <div
            className="fixed top-12 right-4 w-96 max-h-[70vh] bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200 sticky top-0 bg-white z-10">
              <h3 className="text-lg font-bold text-gray-900">Notifications</h3>
              <button
                onClick={() => setShowList(false)}
                className="p-1 rounded-full hover:bg-gray-100 text-gray-500"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="overflow-y-auto max-h-[60vh]">
              {loading && notifications.length === 0 ? (
                <div className="flex items-center justify-center p-8">
                  <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-8 text-center">
                  <svg className="w-12 h-12 text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                  <p className="text-gray-500">No notifications yet</p>
                </div>
              ) : (
                <>
                  {notifications.map(renderNotificationItem)}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Export a hook for using notifications in other components
export function useOwnerNotifications(ownerId: string) {
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<OwnerNotification[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    // Load full list to get correct unread count including unanswered requests
    await load();
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getOwnerNotifications();
      const sorted = sortNotifications(data.notifications);
      setNotifications(sorted);
      setUnreadCount(calculateUnreadCount(sorted));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(load, 60000);
    return () => clearInterval(interval);
  }, [load]);

  return { unreadCount, notifications, loading, refresh, load };
}