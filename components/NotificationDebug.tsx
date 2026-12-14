"use client";

import { useEffect, useState } from "react";
import { getOwnerNotifications, validateAndRefreshFCMToken, playNotificationSound } from "@/lib/notifications";

export function NotificationDebug() {
  const [show, setShow] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const add = (s: string) => setLog(l => [`${new Date().toLocaleTimeString()} ${s}`, ...l].slice(0, 10));

  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("debug")) return;
    setShow(true);
    const onToast = (e: Event) => add(`toast event: ${(e as CustomEvent).detail?.title}`);
    window.addEventListener("notification_toast", onToast);
    return () => window.removeEventListener("notification_toast", onToast);
  }, []);

  if (!show) return null;

  const check = async () => {
    add(`permission: ${"Notification" in window ? Notification.permission : "unsupported"}`);
    const token = await validateAndRefreshFCMToken();
    add(`token ends: ${token ? token.slice(-8) : "NONE"}`);
    const n = (await getOwnerNotifications()).notifications[0];
    add(n ? `first item: read=${n.read} askCount=${n.askCount} ${n.createdAt}` : "list is EMPTY");
  };

  const soundNow = () =>
    new Audio("/sounds/av_loud_order_bell.mp3").play()
      .then(() => add("sound now: OK"))
      .catch(e => add(`sound now: ${e.name}`));

  const testToast = () =>
    window.dispatchEvent(new CustomEvent("notification_toast", {
      detail: { type: "new_order", title: "Test", body: `Test ${Date.now()}` }
    }));

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[300] bg-black text-white text-xs p-3">
      <div className="flex gap-4 mb-2 font-bold">
        <button onClick={check}>Check</button>
        <button onClick={testToast}>Toast</button>
        <button onClick={soundNow}>Sound now</button>
        <button onClick={() => setTimeout(() => playNotificationSound(true), 5000)}>Sound in 5s</button>
      </div>
      {log.map((line, i) => <div key={i}>{line}</div>)}
    </div>
  );
}