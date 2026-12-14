import { apiFetch, getToken, getUserIdFromToken, BASE_URL } from "./api";
import { useState, useEffect, useCallback } from "react";

// ============================================
// NOTIFICATION TYPES (matching Android app)
// ============================================

export interface OwnerNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  read: boolean;
  createdAt: string;
  askCount: number;
  answered: boolean;
  answer?: string;
  answeredAt?: string;
}

export interface NotificationsResponse {
  notifications: OwnerNotification[];
  unreadCount: number;
}

export interface UnreadCountResponse {
  unreadCount: number;
}

export interface MarkReadRequest {
  ids?: string[];
  mark_all?: boolean;
}

export interface AvailabilityResponse {
  product_id: string;
  status: string; // "yes" or "no"
}

export interface NotificationPayload {
  type: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  priority?: string;
  sound?: string;
  product_id?: string;
  shop_id?: string;
  section?: string;
  is_available?: string;
  table_number?: string;
  product_name?: string;
  product_image?: string;
}

// ============================================
// FCM TOKEN MANAGEMENT
// ============================================

export async function registerFcmToken(token: string): Promise<boolean> {
  const userId = getUserIdFromToken();
  if (!userId) {
    console.warn("No user ID found for FCM token registration");
    return false;
  }

  try {
    const res = await apiFetch("register-fcm-token", {
      method: "POST",
      body: JSON.stringify({ user_id: userId, token }),
    });
    if (!res.ok) {
      const errorText = await res.text().catch(() => "unknown error");
      console.error("FCM token registration failed:", res.status, errorText);
    }
    return res.ok;
  } catch (e) {
    console.error("Failed to register FCM token:", e);
    return false;
  }
}

export async function requestNotificationPermission(): Promise<string | null> {
  if (typeof window === "undefined") return null;

  if (!("Notification" in window)) {
    console.warn("This browser does not support notifications");
    return null;
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    console.warn("Notification permission denied");
    return null;
  }

  // Get FCM token using Firebase Messaging
  // Only run in browser, with proper config
  try {
    // Check if Firebase config exists - LOG ACTUAL VALUES for debugging
    const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
    const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
    const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
    const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
    const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
    const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;

    console.log("🔥 FCM token request - Firebase config check:", {
      apiKey: apiKey ? "SET" : "MISSING",
      vapidKey: vapidKey ? "SET" : "MISSING",
      authDomain: authDomain ? "SET" : "MISSING",
      projectId: projectId ? "SET" : "MISSING",
      messagingSenderId: messagingSenderId ? "SET" : "MISSING",
      appId: appId ? "SET" : "MISSING",
    });

    const missing: string[] = [];
    if (!apiKey || apiKey === "your_firebase_api_key") missing.push("NEXT_PUBLIC_FIREBASE_API_KEY");
    if (!vapidKey || vapidKey === "YOUR_VAPID_KEY_FROM_FIREBASE_CONSOLE") missing.push("NEXT_PUBLIC_FIREBASE_VAPID_KEY");
    if (!authDomain) missing.push("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN");
    if (!projectId) missing.push("NEXT_PUBLIC_FIREBASE_PROJECT_ID");
    if (!messagingSenderId) missing.push("NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID");
    if (!appId) missing.push("NEXT_PUBLIC_FIREBASE_APP_ID");

    if (missing.length > 0) {
      console.error("❌ FIREBASE CONFIG INCOMPLETE for FCM token - Missing env vars:", missing.join(", "));
      console.error("👉 SET THESE IN YOUR DEPLOYMENT PLATFORM (Vercel/Netlify/AWS) ENVIRONMENT VARIABLES");
      return null;
    }

    // Dynamic import to avoid SSR issues
    const { getMessaging, getToken: getFcmToken, isSupported } = await import("firebase/messaging");
    const { initializeApp, getApps } = await import("firebase/app");

    // Check if Firebase is already initialized
    let app = getApps()[0];
    if (!app) {
      app = initializeApp({
        apiKey: apiKey,
        authDomain: authDomain,
        projectId: projectId,
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
        messagingSenderId: messagingSenderId,
        appId: appId,
      });
    }

    const supported = await isSupported();
    if (!supported) {
      console.warn("Firebase Messaging not supported in this browser");
      return null;
    }

    const messaging = getMessaging(app);
    const token = await getFcmToken(messaging, { vapidKey });

    if (token) {
      await registerFcmToken(token);
      console.log("✅ FCM token obtained and registered");

      // Note: onTokenRefresh is deprecated in newer Firebase SDKs
      // We rely on periodic validation via validateAndRefreshFCMToken instead

      return token;
    }
    return null;
  } catch (e) {
    console.error("Error getting FCM token:", e);
    return null;
  }
}

// Note: onTokenRefresh is deprecated in Firebase JS SDK v9+
// We rely on periodic validation via validateAndRefreshFCMToken instead
function setupTokenRefreshListener(messaging: any, vapidKey: string) {
  try {
    // onTokenRefresh is deprecated in Firebase JS SDK v9+
    // Instead, we rely on periodic validation via validateAndRefreshFCMToken
    console.log("ℹ️ FCM token refresh listener: Using periodic validation instead of onTokenRefresh (deprecated)");
  } catch (e) {
    console.warn("Could not set up token refresh listener:", e);
  }
}

// Validate and refresh FCM token if needed
export async function validateAndRefreshFCMToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;

  try {
    const { getMessaging, getToken: getFcmToken, isSupported } = await import("firebase/messaging");
    const supported = await isSupported();
    if (!supported) return null;

    const { getOrInitializeFirebaseApp } = await import("@/lib/notifications");
    const app = await getOrInitializeFirebaseApp();
    const messaging = getMessaging(app);
    const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;

    const token = await getFcmToken(messaging, { vapidKey });
    if (token) {
      await registerFcmToken(token);
      console.log("✅ FCM token validated/refreshed");
      return token;
    }
    return null;
  } catch (e) {
    console.error("Failed to validate FCM token:", e);
    return null;
  }
}

// ============================================
// NOTIFICATION API FUNCTIONS
// ============================================

export async function getOwnerNotifications(): Promise<NotificationsResponse> {
  const res = await apiFetch("notifications/list");
  if (res.ok) {
    const data = await res.json();
    // Ensure unreadCount is always a number
    return {
      notifications: data.notifications || [],
      unreadCount: data.unreadCount ?? data.unread ?? 0
    };
  }
  return { notifications: [], unreadCount: 0 };
}

export async function getUnreadNotificationCount(): Promise<number> {
  const res = await apiFetch("notifications/unread-count");
  if (res.ok) {
    const data = await res.json();
    // Handle both unreadCount and unread fields, and ensure it's a number
    const count = data.unreadCount ?? data.unread ?? 0;
    return typeof count === 'number' ? count : parseInt(count) || 0;
  }
  return 0;
}

export async function markAllNotificationsRead(): Promise<boolean> {
  const res = await apiFetch("notifications/mark-read", {
    method: "POST",
    body: JSON.stringify({ mark_all: true }),
  });
  return res.ok;
}

export async function markNotificationsRead(ids: string[]): Promise<boolean> {
  const res = await apiFetch("notifications/mark-read", {
    method: "POST",
    body: JSON.stringify({ ids }),
  });
  return res.ok;
}

export async function answerAvailability(productId: string, status: "yes" | "no"): Promise<boolean> {
  const res = await apiFetch("respond-availability", {
    method: "POST",
    body: JSON.stringify({ product_id: productId, status }),
  });
  return res.ok;
}

// ============================================
// CUSTOMER NOTIFICATIONS (if needed)
// ============================================

export interface CustomerNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  data?: Record<string, string>;
  read: boolean;
  createdAt: string;
}

export async function getCustomerNotifications(): Promise<{ notifications: CustomerNotification[]; unreadCount: number }> {
  const res = await apiFetch("customer/notifications");
  if (res.ok) return res.json();
  return { notifications: [], unreadCount: 0 };
}

// ============================================
// NOTIFICATION HELPERS
// ============================================

export function notificationTimeAgo(isoDate: string): string {
  if (!isoDate) return "";
  try {
    const date = new Date(isoDate);
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    if (seconds < 60) return "Just now";
    if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} h ago`;
    return `${Math.floor(seconds / 86400)} d ago`;
  } catch { return ""; }
}

export function getNotificationGroup(item: OwnerNotification): number {
  // 0 = needs attention (unanswered stock request, or a new alert not yet seen)
  // 1 = seen customer-arriving / other updates
  // 2 = answered stock requests
  if (item.type === "availability_request" && item.answered) return 2;
  if (item.type === "availability_request") return 0;
  if (!item.read) return 0;
  return 1;
}

export function sortNotifications(notifications: OwnerNotification[]): OwnerNotification[] {
  return [...notifications].sort((a, b) => {
    const groupA = getNotificationGroup(a);
    const groupB = getNotificationGroup(b);
    if (groupA !== groupB) return groupA - groupB;
    // answered stock requests: the one answered most recently comes first
    if (groupA === 2) {
      const dateA = a.answeredAt ? new Date(a.answeredAt).getTime() : 0;
      const dateB = b.answeredAt ? new Date(b.answeredAt).getTime() : 0;
      return dateB - dateA;
    }
    // keep server's order: newest first
    const createdA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const createdB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return createdB - createdA;
  });
}

// ============================================
// PUSH NOTIFICATION SERVICE WORKER REGISTRATION
// ============================================

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    console.warn("❌ Service Worker not supported in this browser");
    return null;
  }

  try {
    console.log("📦 Registering service worker...");

    // Check if already registered
    const existingRegistration = await navigator.serviceWorker.getRegistration("/firebase-messaging-sw.js");
    if (existingRegistration) {
      console.log("✅ Service Worker already registered:", existingRegistration.scope);
      // Update to latest version
      await existingRegistration.update();
      return existingRegistration;
    }

    const registration = await navigator.serviceWorker.register("/firebase-messaging-sw.js", {
      scope: "/"
    });
    console.log("✅ Service Worker registered:", registration.scope);

    // Wait for service worker to be ready
    await navigator.serviceWorker.ready;
    console.log("✅ Service Worker is ready and controlling:", !!navigator.serviceWorker.controller);

    // Listen for service worker messages
    navigator.serviceWorker.addEventListener('message', (event) => {
      console.log("📨 SW Message:", event.data);
    });

    return registration;
  } catch (e) {
    console.error("❌ Service Worker registration failed:", e);
    return null;
  }
}

// Check if service worker is controlling the page
export function isServiceWorkerControlling(): boolean {
  if (typeof window === "undefined") return false;
  return navigator.serviceWorker.controller !== null;
}

// Request notification permission with fallback for denied state
export async function requestNotificationPermissionIfDenied(): Promise<NotificationPermission> {
  if (typeof window === "undefined") return "default";

  const currentPermission = Notification.permission;
  if (currentPermission === "granted") return "granted";
  if (currentPermission === "denied") {
    // Can't programmatically request if denied - user must change in browser settings
    console.warn("Notification permission permanently denied. User must enable in browser settings.");
    // Show a helpful toast/message to user
    return "denied";
  }

  // Default - request permission
  const result = await requestNotificationPermission();
  return result === "granted" ? "granted" : "default";
}

// ============================================
// FOREGROUND MESSAGE HANDLING
// ============================================

// Shared Firebase app instance
let firebaseApp: any = null;

export async function getOrInitializeFirebaseApp() {
  if (firebaseApp) return firebaseApp;

  const { initializeApp, getApps } = await import("firebase/app");

  // Check if already initialized
  const existingApps = getApps();
  if (existingApps.length > 0) {
    firebaseApp = existingApps[0];
    return firebaseApp;
  }

  // Initialize new app
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;

  if (!apiKey || apiKey === "your_firebase_api_key") {
    throw new Error("Firebase config not complete");
  }

  firebaseApp = initializeApp({
    apiKey,
    authDomain,
    projectId,
    storageBucket,
    messagingSenderId,
    appId,
  });

  return firebaseApp;
}

export async function setupForegroundMessageHandler(onMessage: (payload: NotificationPayload) => void) {
  if (typeof window === "undefined") return;

  console.log("🔥 Setting up foreground message handler...");
  console.log("📱 Window exists:", !!window);
  console.log("📱 Document hidden:", document.hidden);

  // Check if Firebase config exists - LOG ACTUAL VALUES for debugging
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const messagingSenderId = process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID;
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID;

  console.log("🔥 Firebase config check:", {
    apiKey: apiKey ? "SET" : "MISSING",
    vapidKey: vapidKey ? "SET" : "MISSING",
    authDomain: authDomain ? "SET" : "MISSING",
    projectId: projectId ? "SET" : "MISSING",
    messagingSenderId: messagingSenderId ? "SET" : "MISSING",
    appId: appId ? "SET" : "MISSING",
  });

  const missing: string[] = [];
  if (!apiKey || apiKey === "your_firebase_api_key") missing.push("NEXT_PUBLIC_FIREBASE_API_KEY");
  if (!vapidKey || vapidKey === "YOUR_VAPID_KEY_FROM_FIREBASE_CONSOLE") missing.push("NEXT_PUBLIC_FIREBASE_VAPID_KEY");
  if (!authDomain) missing.push("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN");
  if (!projectId) missing.push("NEXT_PUBLIC_FIREBASE_PROJECT_ID");
  if (!messagingSenderId) missing.push("NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID");
  if (!appId) missing.push("NEXT_PUBLIC_FIREBASE_APP_ID");

  if (missing.length > 0) {
    console.error("❌ FIREBASE CONFIG INCOMPLETE - Missing env vars:", missing.join(", "));
    console.error("👉 SET THESE IN YOUR DEPLOYMENT PLATFORM (Vercel/Netlify/AWS) ENVIRONMENT VARIABLES");
    return;
  }

  try {
    const { getMessaging, onMessage: fcmOnMessage, isSupported } = await import("firebase/messaging");
    const supported = await isSupported();
    if (!supported) {
      console.warn("⚠️ Firebase Messaging not supported in this browser");
      return;
    }

    // Get or initialize Firebase app
    const app = await getOrInitializeFirebaseApp();
    const messaging = getMessaging(app);
    console.log("✅ Firebase messaging initialized successfully");
    console.log("📱 FCM onMessage handler attached");

    return fcmOnMessage(messaging, (payload: any) => {
      console.log("🎯 ===== FOREGROUND MESSAGE RECEIVED =====");
      console.log("📦 Raw FCM payload:", JSON.stringify(payload, null, 2));
      console.log("📦 Payload keys:", Object.keys(payload));
      console.log("📦 Has notification:", !!payload.notification);
      console.log("📦 Has data:", !!payload.data);
      // Convert Firebase MessagePayload to our NotificationPayload
      const notificationPayload: NotificationPayload = {
        type: payload.data?.type || "",
        title: payload.notification?.title || payload.data?.title || "",
        body: payload.notification?.body || payload.data?.body || "",
        data: payload.data,
        priority: payload.data?.priority,
        sound: payload.data?.sound,
        product_id: payload.data?.product_id,
        shop_id: payload.data?.shop_id,
        section: payload.data?.section,
        is_available: payload.data?.is_available,
        table_number: payload.data?.table_number,
        product_name: payload.data?.product_name,
        product_image: payload.data?.product_image,
      };
      onMessage(notificationPayload);
    });
  } catch (e) {
    console.error("Error setting up foreground message handler:", e);
  }
}

// ============================================
// PLAY NOTIFICATION SOUND
// ============================================

// Cache audio element to avoid creating new ones each time
let notificationAudio: HTMLAudioElement | null = null;
let audioInitialized = false;
let audioLoadPromise: Promise<void> | null = null;

function getNotificationAudio(): HTMLAudioElement {
  if (!notificationAudio) {
    notificationAudio = new Audio("/sounds/av_loud_order_bell.mp3");
    notificationAudio.volume = 1.0;
    notificationAudio.preload = "auto";
    // Preload the audio
    audioLoadPromise = new Promise((resolve, reject) => {
      notificationAudio!.addEventListener('canplaythrough', () => resolve(), { once: true });
      notificationAudio!.addEventListener('error', (e) => reject(e), { once: true });
      notificationAudio!.load();
    });
    audioInitialized = true;
  }
  return notificationAudio;
}

export function playNotificationSound(isHighPriority: boolean = false) {
  if (typeof window === "undefined") return;

  try {
    const audio = getNotificationAudio();

    // Ensure audio is loaded
    const playAudio = async () => {
      if (audioLoadPromise) {
        try {
          await audioLoadPromise;
        } catch (e) {
          console.warn("Audio load failed, trying anyway:", e);
        }
      }

      // Reset to start in case it was played before
      audio.currentTime = 0;

      // Mobile: Try to play with user gesture if needed
      const attemptPlay = async () => {
        const playPromise = audio.play();
        if (playPromise !== undefined) {
          await playPromise;
          console.log("🔊 Notification sound played successfully", isHighPriority ? "(high priority)" : "");
          return true;
        }
        return false;
      };

      const played = await attemptPlay();

      if (!played) {
        console.warn("Could not play notification sound (autoplay blocked)");
        // Try to play on next user interaction
        const playOnInteraction = async () => {
          audio.currentTime = 0;
          try {
            await audio.play();
            console.log("🔊 Notification sound played on interaction");
          } catch (e2) {
            console.warn("Still couldn't play sound on interaction:", e2);
          }
          document.removeEventListener("click", playOnInteraction);
          document.removeEventListener("keydown", playOnInteraction);
          document.removeEventListener("touchstart", playOnInteraction);
          document.removeEventListener("touchend", playOnInteraction);
        };
        document.addEventListener("click", playOnInteraction, { once: true, passive: true });
        document.addEventListener("keydown", playOnInteraction, { once: true, passive: true });
        document.addEventListener("touchstart", playOnInteraction, { once: true, passive: true });
        document.addEventListener("touchend", playOnInteraction, { once: true, passive: true });
      }
    };

    playAudio().catch(e => {
      console.warn("Notification sound error:", e);
    });
  } catch (e) {
    console.warn("Notification sound error:", e);
  }
}

// Force play sound with unlock (call after user interaction)
export function unlockAudioPlayback() {
  if (typeof window === "undefined") return;
  const audio = getNotificationAudio();
  audio.currentTime = 0;
  return audio.play().catch(e => console.warn("Unlock failed:", e));
}

// Preload the audio on first user interaction (helps with autoplay policy)
export function preloadNotificationSound() {
  if (typeof window === "undefined" || audioInitialized) return;

  const initAudio = () => {
    getNotificationAudio();
    document.removeEventListener("click", initAudio);
    document.removeEventListener("keydown", initAudio);
    document.removeEventListener("touchstart", initAudio);
    document.removeEventListener("touchend", initAudio);
  };

  // Add multiple event types for better mobile coverage
  document.addEventListener("click", initAudio, { once: true, passive: true });
  document.addEventListener("keydown", initAudio, { once: true, passive: true });
  document.addEventListener("touchstart", initAudio, { once: true, passive: true });
  document.addEventListener("touchend", initAudio, { once: true, passive: true });
  document.addEventListener("pointerdown", initAudio, { once: true, passive: true });
}

// Force unlock audio on any user interaction (call from components)
export function ensureAudioUnlocked() {
  if (typeof window === "undefined") return;
  const audio = getNotificationAudio();
  audio.currentTime = 0;
  audio.play().then(() => {
    console.log("🔓 Audio unlocked via user interaction");
  }).catch(() => {
    // Ignore - will retry on next interaction
  });
}

// Add a test function to manually trigger sound
export function testNotificationSound() {
  if (typeof window === "undefined") return;
  console.log("🧪 Testing notification sound...");
  playNotificationSound(true);
}

// Hook for components to easily request notification permissions
export function useNotificationPermissions() {
  const [permission, setPermission] = useState<NotificationPermission>("default");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setPermission(Notification.permission);
    }
  }, []);

  const requestPermission = useCallback(async () => {
    if (typeof window === "undefined") return "default";

    if (Notification.permission === "granted") return "granted";
    if (Notification.permission === "denied") {
      // Show guidance to user
      alert("Notifications are blocked. Please enable them in your browser settings to receive alerts.");
      return "denied";
    }

    const result = await Notification.requestPermission();
    setPermission(result);
    return result;
  }, []);

  return { permission, requestPermission };
}

// ============================================
// DEEP LINK NAVIGATION
// ============================================

export function handleNotificationClick(payload: NotificationPayload) {
  const { data } = payload;

  if (data?.product_id) {
    window.location.href = `/product/${data.product_id}`;
  } else if (data?.shop_id) {
    window.location.href = `/shop/${data.shop_id}`;
  } else if (data?.section) {
    window.location.href = `/${data.section}`;
  } else {
    window.location.href = "/notifications"; // fallback to notifications page
  }
}