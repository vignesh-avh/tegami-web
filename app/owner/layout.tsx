"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { getUserIdFromToken, getToken } from "../../lib/api";

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  // Skip auth check for auth pages
  const isAuthPage = pathname === "/owner/login" || pathname === "/owner/signup" || pathname === "/owner/onboarding";

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || isAuthPage) return;

    const ownerId = getUserIdFromToken();
    const token = getToken();

    if (!ownerId && !token) {
      // Replace BEFORE owner page is added to history
      router.replace("/owner/login");
    }
  }, [router, isAuthPage, mounted]);

  // Don't render children until auth check passes (for protected pages)
  if (!isAuthPage && mounted) {
    const ownerId = getUserIdFromToken();
    const token = getToken();

    if (!ownerId && !token) {
      return null; // Wait for redirect
    }
  }

  return <>{children}</>;
}