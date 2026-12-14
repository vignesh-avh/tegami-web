import type { Metadata } from "next";
import Script from "next/script";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://tegami.avapp.in"),
  title: {
    default: "Tegami - Find Local Shops & Products Near You",
    template: "%s | Tegami",
  },
  description: "Discover nearby shops, browse local products, find best deals, and shop from verified stores in your neighborhood on Tegami. In-store pickup only.",
  keywords: [
    "local shops",
    "nearby stores",
    "grocery stores",
    "shop local",
    "local products",
    "Tegami",
    "in-store pickup",
    "near me"
  ],
  authors: [{ name: "Tegami" }],
  creator: "Tegami",
  publisher: "Tegami",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: "https://tegami.avapp.in",
  },
  openGraph: {
    title: "Tegami - Find Local Shops & Products Near You",
    description: "Discover nearby shops, browse local products, find best deals on Tegami",
    url: "https://tegami.avapp.in",
    siteName: "Tegami",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Tegami - Local Shops & Products",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tegami - Find Local Shops & Products Near You",
    description: "Discover nearby shops, browse local products, find best deals on Tegami",
    images: ["/og-image.png"],
    creator: "@tegamiapp",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: "your-google-site-verification-code", // Replace with actual code
  },
};

import { GoogleOAuthProvider } from "@react-oauth/google";
import { NotificationProvider } from "@/lib/NotificationContext";
import { NotificationToastContainer } from "@/components/NotificationToast";
import { NotificationDebug } from "@/components/NotificationDebug";
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN">
      <head>
        <link rel="preconnect" href="https://api.avapp.in" />
        <link rel="dns-prefetch" href="https://api.avapp.in" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* PWA Manifest */}
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#6200EE" />
        {/* Icons for PWA and notifications */}
        <link rel="icon" href="/icon-192.svg" sizes="192x192" type="image/svg+xml" />
        <link rel="icon" href="/icon-512.svg" sizes="512x512" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icon-192.svg" />
        <link rel="mask-icon" href="/icon-192.svg" color="#6200EE" />
        {/* Preload notification sounds */}
        <link rel="preload" href="/sounds/av_loud_order_bell.mp3" as="audio" type="audio/mpeg" />
      </head>
      <body className={`${inter.variable} font-inter antialiased bg-[#F5F5F5]`}>
        <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""}>
          <NotificationProvider>
            {children}
            <NotificationToastContainer />
              <NotificationDebug />
          </NotificationProvider>
        </GoogleOAuthProvider>
      </body>
    </html>
  );
}