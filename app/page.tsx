import CustomerHomePage from "./CustomerHomePage";

export const metadata = {
  title: "Tegami - Find Local Shops & Products Near You | Instant Pickup",
  description: "Shop local. Save time. Support your neighborhood. Find the best prices for groceries, essentials, electronics & more at verified stores near you on Tegami. Order for instant in-store pickup.",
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
  alternates: {
    canonical: "https://tegami.avapp.in",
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
};

const homepageSchema = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "name": "Tegami - Local Shops & Products Near You",
  "description": "Discover nearby shops, browse local products, find best deals, and shop from verified stores in your neighborhood on Tegami. In-store pickup only.",
  "url": "https://tegami.avapp.in",
  "potentialAction": {
    "@type": "SearchAction",
    "target": {
      "@type": "EntryPoint",
      "urlTemplate": "https://tegami.avapp.in/shops?q={search_term_string}"
    },
    "query-input": "required name=search_term_string"
  },
  "mainEntity": {
    "@type": "ItemList",
    "name": "Top Categories",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Grocery & Supermarket", "url": "https://tegami.avapp.in/shops?category=grocery-supermarket" },
      { "@type": "ListItem", "position": 2, "name": "Fresh Produce & Fruits", "url": "https://tegami.avapp.in/shops?category=fresh-produce-fruits" },
      { "@type": "ListItem", "position": 3, "name": "Pharmacy & Wellness", "url": "https://tegami.avapp.in/shops?category=pharmacy-wellness" },
      { "@type": "ListItem", "position": 4, "name": "Electronics & Mobile", "url": "https://tegami.avapp.in/shops?category=electronics-mobile" },
      { "@type": "ListItem", "position": 5, "name": "Dairy & Bakery", "url": "https://tegami.avapp.in/shops?category=dairy-bakery" }
    ]
  }
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homepageSchema) }}
      />
      <CustomerHomePage />
    </>
  );
}
