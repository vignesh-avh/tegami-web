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
  description: "Discover nearby shops, browse local products, find best deals, and shop from verified stores in your neighborhood on Tegami. Order groceries, essentials, and electronics for in-store pickup. Save time and support local businesses.",
  keywords: [
    "local shops near me",
    "buy groceries online local",
    "nearby grocery stores",
    "shop local products",
    "best local deals",
    "Tegami app",
    "in-store pickup groceries",
    "find shops in my area",
    "local marketplace India",
    "neighborhood shopping",
    "verified local stores",
    "daily essentials nearby",
    "fresh produce local shop",
    "electronics local store",
    "stationery shops near me"
  ],
  authors: [{ name: "Tegami" }],
  creator: "Tegami",
  publisher: "Tegami",
  category: "Shopping",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: "https://tegami.avapp.in",
  },
  openGraph: {
    title: "Tegami - Local Shops & Products Near You | Instant Pickup",
    description: "Shop local. Save time. Support your neighborhood. Find the best prices for groceries and essentials at stores near you on Tegami.",
    url: "https://tegami.avapp.in",
    siteName: "Tegami",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Tegami - Local Shopping Marketplace",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tegami - Local Shops & Products Near You",
    description: "Discover nearby shops, browse local products, and find the best deals on Tegami. Order for instant in-store pickup.",
    images: ["/og-image.png"],
    creator: "@tegamiapp",
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: "4U9LIlviQevTqQM4alpXdX_T4PRrt2yJ4ten0XYf9Ko", // Replace with actual code from Search Console
  },
};

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Tegami",
  "url": "https://tegami.avapp.in",
  "logo": "https://tegami.avapp.in/icon-512.png",
  "image": "https://tegami.avapp.in/og-image.png",
  "contactPoint": {
    "@type": "ContactPoint",
    "telephone": "+91-XXXXXXXXXX",
    "contactType": "customer service",
    "areaServed": "IN",
    "availableLanguage": ["en", "hi", "te"]
  },
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "Tegami Technologies Pvt Ltd",
    "addressLocality": "Boduppal",
    "addressRegion": "Telangana",
    "postalCode": "500092",
    "addressCountry": "IN"
  },
  "sameAs": [
    "https://www.facebook.com/tegamiapp",
    "https://www.instagram.com/tegamiapp",
    "https://twitter.com/tegamiapp"
  ]
};

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "Tegami",
  "url": "https://tegami.avapp.in",
  "potentialAction": {
    "@type": "SearchAction",
    "target": {
      "@type": "EntryPoint",
      "urlTemplate": "https://tegami.avapp.in/shops?q={search_term_string}"
    },
    "query-input": "required name=search_term_string"
  }
};

import { GoogleOAuthProvider } from "@react-oauth/google";
import { NotificationProvider } from "@/lib/NotificationContext";
import { NotificationToastContainer } from "@/components/NotificationToast";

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
        {/* Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
      </head>
      <body className={`${inter.variable} font-inter antialiased bg-[#F5F5F5]`}>
        <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""}>
          <NotificationProvider>
            {children}
            <NotificationToastContainer />
             
          </NotificationProvider>
        </GoogleOAuthProvider>
      </body>
    </html>
  );
}