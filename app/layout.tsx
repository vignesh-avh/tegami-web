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
  description: "Discover nearby shops, browse local products, find best deals, and shop from verified stores in your neighborhood on Tegami. Free delivery available.",
  keywords: [
    "local shops",
    "nearby stores",
    "grocery delivery",
    "shop online",
    "local products",
    "Tegami",
    "hyperlocal delivery",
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
  metadataBase: new URL("https://tegami.avapp.in"),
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
      </head>
      <body className={`${inter.variable} font-inter antialiased bg-[#F5F5F5]`}>
        <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""}>
          {children}
        </GoogleOAuthProvider>
      </body>
    </html>
  );
}