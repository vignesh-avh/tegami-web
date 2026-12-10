import { Metadata } from "next";
import { Suspense } from "react";
import TrendingClient from "./TrendingClient";

async function getTrendingData() {
  try {
    const res = await fetch(`https://api.avapp.in/products/trending?user_lat=17.3850&user_lng=78.4867&limit=50`, {
      next: { revalidate: 3600 }
    });
    if (!res.ok) return { products: [] };
    return res.json();
  } catch (e) {
    return { products: [] };
  }
}

// Fallback to best-price products when trending is empty
async function getBestPriceFallback() {
  try {
    const res = await fetch(`https://api.avapp.in/products/best-price?user_lat=17.3850&user_lng=78.4867&limit=50`, {
      next: { revalidate: 3600 }
    });
    if (!res.ok) return { products: [] };
    return res.json();
  } catch (e) {
    return { products: [] };
  }
}

export const metadata: Metadata = {
  title: "Trending Products Near You | Tegami",
  description: "Discover what's trending in your neighborhood! Browse the most viewed and popular products from nearby shops on Tegami.",
  keywords: ["trending", "popular products", "viral products", "local trending", "Tegami"],
  alternates: {
    canonical: "https://tegami.avapp.in/trending",
  },
  openGraph: {
    title: "Trending Products Near You | Tegami",
    description: "Discover what's trending in your neighborhood! Browse the most viewed and popular products from nearby shops on Tegami.",
    url: "https://tegami.avapp.in/trending",
    siteName: "Tegami",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "https://api.avapp.in/og-image.png",
        width: 1200,
        height: 630,
        alt: "Tegami - Trending Products",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Trending Products Near You | Tegami",
    description: "Discover what's trending in your neighborhood! Browse the most viewed and popular products from nearby shops on Tegami.",
    images: ["https://api.avapp.in/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function TrendingPage() {
  const trendingData = await getTrendingData();
  let products = trendingData?.products || [];
  const usedFallback = products.length === 0;

  // If trending is empty, fall back to best-price products
  if (usedFallback) {
    const fallbackData = await getBestPriceFallback();
    products = fallbackData?.products || [];
  }

  // Structured data for ItemList of trending products - IN-STORE PICKUP ONLY
  const trendingSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": usedFallback ? "Popular Products Near You" : "Trending Products in Your Area",
    "description": usedFallback
      ? "Discover popular products from nearby shops on Tegami. Visit stores to purchase."
      : "Most viewed and popular products from local shops on Tegami right now. Visit stores to purchase.",
    "numberOfItems": products.length,
    "itemListElement": products.slice(0, 50).map((product: any, index: number) => ({
      "@type": "ListItem",
      "position": index + 1,
      "item": {
        "@type": "Product",
        "name": product.product_name,
        "image": product.imageUrl,
        "sku": product._id,
        "category": product.category,
        "brand": {
          "@type": "Brand",
          "name": product.shop_name
        },
        "offers": {
          "@type": "Offer",
          "url": `https://tegami.avapp.in/product/${product._id}`,
          "priceCurrency": "INR",
          "price": product.salePrice || product.price,
          "availability": product.inStock ? "https://schema.org/InStoreOnly" : "https://schema.org/OutOfStock",
          "itemCondition": "https://schema.org/NewCondition",
          "seller": {
            "@type": "LocalBusiness",
            "name": product.shop_name
          },
          // NO shippingDetails - in-store pickup only
          "hasMerchantReturnPolicy": {
            "@type": "MerchantReturnPolicy",
            "applicableCountry": "IN",
            "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow",
            "merchantReturnDays": 7,
            "returnMethod": "https://schema.org/ReturnInStore",
            "returnFees": "https://schema.org/FreeReturn",
            "refundType": "https://schema.org/StoreCredit"
          }
        }
      }
    }))
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(trendingSchema) }}
      />
      <main className="min-h-screen bg-[#F5F5F5]">
        <Suspense fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#F5F5F5]">
            <div className="w-10 h-10 border-4 border-[#6200EE] border-t-transparent rounded-full animate-spin"></div>
          </div>
        }>
          <TrendingClient initialProducts={products} usedFallback={usedFallback} />
        </Suspense>
      </main>
    </>
  );
}