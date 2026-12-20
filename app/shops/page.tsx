import ShopsScreen from "./ShopsScreen";

export const metadata = {
  title: "Tegami Shops | Explore Local Stores & Products Near You",
  description: "Discover nearby shops, browse local products, find best deals, and shop from verified stores in your neighborhood on Tegami. In-store pickup only.",
  keywords: ["local shops", "nearby stores", "grocery stores", "shop local", "local products", "Tegami"],
  openGraph: {
    title: "Tegami Shops | Explore Local Stores & Products Near You",
    description: "Discover nearby shops, browse local products, find best deals on Tegami",
    url: "https://tegami.avapp.in/shops",
    siteName: "Tegami",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "https://tegami.avapp.in/og-image.png",
        width: 1200,
        height: 630,
        alt: "Tegami - Local Shops & Products",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Tegami Shops | Explore Local Stores & Products Near You",
    description: "Discover nearby shops, browse local products, find best deals on Tegami",
    images: ["https://tegami.avapp.in/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebPage",
            "name": "Tegami Shops",
            "description": "Browse and discover local shops, products, and deals in your neighborhood on Tegami.",
            "url": "https://tegami.avapp.in/shops",
            "publisher": {
              "@type": "Organization",
              "name": "Tegami",
              "url": "https://tegami.avapp.in"
            },
            "mainEntity": {
              "@type": "ItemList",
              "name": "Local Shops",
              "description": "List of local shops and stores available on Tegami"
            }
          })
        }}
      />
      <ShopsScreen />
    </>
  );
}
