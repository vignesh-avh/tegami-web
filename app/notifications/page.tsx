"use client";

import { useState, useEffect, useCallback } from "react";
import {
  getOwnerNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  answerAvailability,
  OwnerNotification,
  sortNotifications,
  notificationTimeAgo
} from "@/lib/notifications";
import { OwnerNotificationBell } from "@/components/OwnerNotificationBell";
import Link from "next/link";
import { useRouter } from "next/navigation";

// Helper to calculate unread count including unanswered availability requests
function calculateUnreadCount(notifications: OwnerNotification[]): number {
  return notifications.filter(n =>
    !n.read || (n.type === "availability_request" && !n.answered)
  ).length;
}

export default function NotificationsPage() {
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<OwnerNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [answeringIds, setAnsweringIds] = useState<Set<string>>(new Set());
  const router = useRouter();

  const refreshUnreadCount = useCallback(async () => {
    try {
      const count = await getUnreadNotificationCount();
      setUnreadCount(count);
    } catch (e) {
      console.error("Failed to refresh unread count:", e);
    }
  }, []);

  // Update unread count from local notifications (includes unanswered requests)
  const updateUnreadCountFromNotifications = useCallback(() => {
    const count = calculateUnreadCount(notifications);
    setUnreadCount(count);
  }, [notifications]);

  const loadOwnerNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getOwnerNotifications();
      const sorted = sortNotifications(data.notifications);
      setNotifications(sorted);
      setUnreadCount(calculateUnreadCount(sorted));
    } catch (e) {
      console.error("Failed to load notifications:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleAnswer = useCallback(async (notification: OwnerNotification, status: "yes" | "no") => {
    if (answeringIds.has(notification.id)) return;

    setAnsweringIds(prev => new Set(prev).add(notification.id));
    try {
      const success = await answerAvailability(
        notification.data?.product_id || "",
        status
      );

      if (success) {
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

  const handleMarkAllRead = useCallback(async () => {
    const unreadIds = notifications.filter(n => !n.read).map(n => n.id);
    if (unreadIds.length === 0) return;

    await markAllNotificationsRead();
    setNotifications(prev => prev.map(n => ({ ...n, read: true, answered: true })));
    setUnreadCount(0);
  }, [notifications]);

  // Load on mount
  useEffect(() => {
    loadOwnerNotifications();
  }, [loadOwnerNotifications]);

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

  // Periodic refresh (every 15 seconds)
  useEffect(() => {
    const interval = setInterval(() => {
      loadOwnerNotifications();
    }, 15000);

    return () => clearInterval(interval);
  }, [loadOwnerNotifications]);

  // Render notification item
  const renderNotificationItem = (item: OwnerNotification) => {
    const isNew = !item.read || (item.type === "availability_request" && !item.answered);
    const canAnswer = item.type === "availability_request" && item.data?.product_id;
    const isAnswering = answeringIds.has(item.id);

    return (
      <div
        key={item.id}
        className={`p-4 border-b border-gray-100 last:border-b-0 transition-colors ${isNew ? "bg-blue-50" : "bg-white"}`}
      >
        <div className="flex gap-3">
          {/* Product Image */}
          {item.data?.product_image && (
            <img
              src={item.data.product_image}
              alt={item.data.product_name || "Product"}
              className="w-13 h-13 rounded-lg object-cover bg-gray-100 flex-shrink-0"
            />
          )}

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <p className={`text-base font-medium ${isNew ? "font-bold" : "font-normal"} text-gray-900 line-clamp-2`}>
                {item.title}
              </p>
              {isNew && (
                <div className="flex-shrink-0 w-2 h-2 rounded-full bg-blue-500 mt-1" />
              )}
            </div>

            {/* Build the body text with table context when the notification is for a table order */}
            {(() => {
              const tableNum = item.data?.table_number;
              const hasTable = tableNum != null && tableNum !== "" && tableNum !== "0" && tableNum !== "undefined";
              const tableSuffix = hasTable ? ` — Table ${tableNum}` : "";
              return <p className="text-sm text-gray-600 mt-1 line-clamp-3">{item.body}{tableSuffix}</p>;
            })()}

            {/* Multiple customers asking */}
            {item.type === "availability_request" && item.askCount > 1 && !item.answered && (
              <p className="text-xs font-semibold text-blue-600 mt-2">
                {item.askCount} customers asking
              </p>
            )}

            <div className="flex items-center gap-3 mt-2">
              <p className="text-xs text-gray-400">{notificationTimeAgo(item.createdAt)}</p>

              {/* Type badge */}
              <span className={`text-xs px-2 py-0.5 rounded-full ${
                item.type === "availability_request" ? "bg-blue-100 text-blue-700" :
                item.type === "new_order" ? "bg-green-100 text-green-700" :
                item.type === "fomo_alert" ? "bg-purple-100 text-purple-700" :
                item.type === "stock_alert" ? "bg-orange-100 text-orange-700" :
                "bg-gray-100 text-gray-700"
              }`}>
                {item.type.replace("_", " ")}
              </span>
            </div>

            {/* Answer buttons for availability requests */}
            {canAnswer && !item.answered && (
              <div className="flex gap-2 mt-3">
                <button
                  onClick={() => handleAnswer(item, "yes")}
                  disabled={isAnswering}
                  className="flex-1 py-2 bg-green-600 text-white text-sm font-bold rounded-lg disabled:opacity-50"
                >
                  {isAnswering ? "..." : "Yes, I have it"}
                </button>
                <button
                  onClick={() => handleAnswer(item, "no")}
                  disabled={isAnswering}
                  className="flex-1 py-2 border border-red-600 text-red-600 text-sm font-bold rounded-lg disabled:opacity-50"
                >
                  No, out of stock
                </button>
              </div>
            )}

            {/* Answered status */}
            {canAnswer && item.answered && (
              <p className={`text-sm font-semibold mt-3 ${item.answer === "yes" ? "text-green-600" : "text-red-600"}`}>
                {item.answer === "yes"
                  ? "You answered: In Stock ✓"
                  : "You answered: Out of Stock ✗"}
                {item.answeredAt && (
                  <span className="text-xs font-normal text-gray-500 ml-2">
                    ({notificationTimeAgo(item.answeredAt)})
                  </span>
                )}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white border-b border-gray-200">
        <div className="max-w-2xl mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <h1 className="text-xl font-bold text-gray-900">Notifications</h1>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-sm font-medium text-blue-600 hover:text-blue-700"
              >
                Mark all as read
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-2xl mx-auto px-4 py-4">
        {loading && notifications.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            <h2 className="text-lg font-medium text-gray-900 mb-1">No notifications yet</h2>
            <p className="text-gray-500">You'll see customer requests and alerts here</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            {notifications.map(renderNotificationItem)}
          </div>
        )}
      </main>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200">
        <div className="max-w-2xl mx-auto">
          <div className="flex justify-around">
            <Link href="/" className="flex flex-col items-center py-3 text-gray-500">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
              <span className="text-xs mt-1">Home</span>
            </Link>
            <Link href="/cart" className="flex flex-col items-center py-3 text-gray-500">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
              <span className="text-xs mt-1">Cart</span>
            </Link>
            <Link href="/notifications" className="flex flex-col items-center py-3 text-blue-600">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
              <span className="text-xs mt-1">Notifications</span>
            </Link>
            <Link href="/profile" className="flex flex-col items-center py-3 text-gray-500">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
              <span className="text-xs mt-1">Profile</span>
            </Link>
          </div>
        </div>
      </nav>
    </div>
  );
}