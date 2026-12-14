"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { NotificationPayload, answerAvailability } from "@/lib/notifications";

interface ToastNotification {
  id: string;
  payload: NotificationPayload;
  timestamp: number;
}

export function NotificationToastContainer() {
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const timeoutRefs = useRef<Map<string, NodeJS.Timeout>>(new Map());
  const recentRef = useRef<Map<string, number>>(new Map());
  // Listen for incoming notifications
  useEffect(() => {
    const handleNotification = (event: CustomEvent<NotificationPayload>) => {
      console.log("🍞 Toast received notification:", event.detail);
      const payload = event.detail;
      if (payload.type !== "system") {
        const key = `${payload.type}|${payload.data?.product_id}|${payload.body}`;
        if (Date.now() - (recentRef.current.get(key) ?? 0) < 10000) return;
        recentRef.current.set(key, Date.now());
      }
      const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      const newToast: ToastNotification = {
        id,
        payload,
        timestamp: Date.now()
      };

      console.log("🍞 Adding toast to state, current toasts:", 0); // Will show actual count in next render
      setToasts(prev => {
        console.log("🍞 Toast state updated, new count:", prev.length + 1);
        return [...prev, newToast];
      });

      // Auto-dismiss after 6 seconds
      const timeout = setTimeout(() => {
        dismissToast(id);
      }, 6000);

      timeoutRefs.current.set(id, timeout);
    };

    window.addEventListener("notification_toast", handleNotification as EventListener);
    console.log("🍞 Toast container listening for notification_toast events");

    return () => {
      window.removeEventListener("notification_toast", handleNotification as EventListener);
      // Clear all timeouts on unmount
      timeoutRefs.current.forEach(timeout => clearTimeout(timeout));
      timeoutRefs.current.clear();
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
    const timeout = timeoutRefs.current.get(id);
    if (timeout) {
      clearTimeout(timeout);
      timeoutRefs.current.delete(id);
    }
  }, []);

  const getIconForType = (type: string) => {
    switch (type) {
      case "availability_request":
        return (
          <svg className="w-6 h-6 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        );
      case "new_order":
        return (
          <svg className="w-6 h-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
        );
      case "customer_arriving":
        return (
          <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 2 18.279.5 18.813 1H22a2 2 0 012 2v2h-2zm1.342-3.648a2.26 2.26 0 00-3.187-.646" />
          </svg>
        );
      case "fomo_alert":
        return (
          <svg className="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        );
      case "stock_alert":
        return (
          <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case "promotion_activated":
      case "promotion_expiring":
        return (
          <svg className="w-6 h-6 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
          </svg>
        );
      default:
        return (
          <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
        );
    }
  };

  const getTitleForType = (type: string) => {
    switch (type) {
      case "availability_request":
        return "Stock Check Request";
      case "new_order":
        return "New Order Received";
      case "customer_arriving":
        return "Customer Arriving";
      case "fomo_alert":
        return "Missed Opportunity";
      case "stock_alert":
        return "Stock Update";
      case "promotion_activated":
        return "Promotion Activated";
      case "promotion_expiring":
        return "Promotion Expiring Soon";
      default:
        return "Notification";
    }
  };

  if (toasts.length === 0) return null;

  // Show max 3 toasts at once
  const visibleToasts = toasts.slice(-3);

  return (
    <div
      className="fixed left-1/2 -translate-x-1/2 z-[200] flex flex-col gap-2 w-full max-w-md px-4 pointer-events-none"
      style={{ top: "max(1rem, env(safe-area-inset-top))" }}
    >      {visibleToasts.map((toast) => (
        <NotificationToast
          key={toast.id}
          toast={toast}
          onDismiss={dismissToast}
          icon={getIconForType(toast.payload.type)}
          title={getTitleForType(toast.payload.type)}
        />
      ))}
    </div>
  );
}

interface NotificationToastProps {
  toast: ToastNotification;
  onDismiss: (id: string) => void;
  icon: React.ReactNode;
  title: string;
}

function NotificationToast({ toast, onDismiss, icon, title }: NotificationToastProps) {
  const { payload } = toast;
  const isHighPriority = payload.priority === "high" || payload.data?.sound === "loud_shop_bell";

  return (
    <div
      className={`pointer-events-auto animate-slide-down relative bg-white rounded-xl shadow-xl border overflow-hidden ${
        isHighPriority ? "border-orange-300 bg-orange-50" : "border-gray-200"
      }`}
      style={{ boxShadow: "0 10px 40px rgba(0,0,0,0.15)" }}
    >
      <div className="flex items-start gap-3 p-4">
        <div className="flex-shrink-0 mt-0.5">{icon}</div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold text-gray-900 text-sm">{title}</p>
            <button
              onClick={() => onDismiss(toast.id)}
              className="flex-shrink-0 p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
              aria-label="Dismiss"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <p className="text-gray-600 text-sm mt-1 line-clamp-2">{payload.body}</p>

          {/* Action buttons for availability requests */}
          {payload.type === "availability_request" && payload.data?.product_id && (
            <div className="flex gap-2 mt-3 pt-3 border-t border-gray-100">
              <button
                className="flex-1 py-2 bg-green-600 text-white text-xs font-bold rounded-lg"
                onClick={() => handleToastAction(payload.data!.product_id, "yes", toast.id, onDismiss)}
              >
                Yes, I have it
              </button>
              <button
                className="flex-1 py-2 border border-red-600 text-red-600 text-xs font-bold rounded-lg"
                onClick={() => handleToastAction(payload.data!.product_id, "no", toast.id, onDismiss)}
              >
                No, out of stock
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Progress bar for auto-dismiss */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-100">
        <div
          className="h-full bg-orange-500 animate-progress"
          style={{ animationDuration: "6s" }}
        />
      </div>
    </div>
  );
}

async function handleToastAction(productId: string, status: "yes" | "no", toastId: string, onDismiss: (id: string) => void) {
  try {
    const ok = await answerAvailability(productId, status);

    if (ok) {
      window.dispatchEvent(new CustomEvent("notification_update"));
      // Show success feedback
      const event = new CustomEvent("notification_toast", {
        detail: {
          type: "system",
          title: status === "yes" ? "Stock Updated" : "Stock Marked Empty",
          body: status === "yes" ? "Product marked as available" : "Product marked as out of stock",
          data: { type: "system_response" }
        }
      });
      window.dispatchEvent(event);
    } else {
      alert("Could not update stock. Please try again.");
    }
  } catch (e) {
    console.error("Error answering availability:", e);
    alert("No internet. Please try again.");
  } finally {
    onDismiss(toastId);
  }
}