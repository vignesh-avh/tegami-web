import { Metadata } from "next";
import { Suspense } from "react";
import FullProductSectionClient from "../../components/FullProductSectionClient";
import { cookies } from "next/headers";

// Default fallback location (Hyderabad)
const FALLBACK_LAT = 17.3850;
const FALLBACK_LNG = 78.4867;

async function getUserLocation() {
  try {
    const cookieStore = await cookies();
    const locCookie = cookieStore.get("av_user_location");
    if (locCookie?.value) {
      const loc = JSON.parse(locCookie.value);
      return { lat: loc.lat, lng: loc.lng };
    }
  } catch (e) {}
  return { lat: FALLBACK_LAT, lng: FALLBACK_LNG };
}

async function getDealsData(lat: number, lng: number) {
  try {
    const res = await fetch(`https://api.avapp.in/products/deals?user_lat=${lat}&user_lng=${lng}&limit=50`, {
      next: { revalidate: 3600 }
    });
    if (!res.ok) return { products: [] };
    return res.json();
  } catch (e) {
    return { products: [] };
  }
}

// Fallback to best-price products when deals are empty
async function getBestPriceFallback(lat: number, lng: number) {
  try {
    const res = await fetch(`https://api.avapp.in/products/best-price?user_lat=${lat}&user_lng=${lng}&limit=50`, {
      next: { revalidate: 3600 }
    });
    if (!res.ok) return { products: [] };
    return res.json();
  } catch (e) {
    return { products: [] };
  }
}

export const metadata: Metadata = {
  title: "Best Deals & Offers Near You | Tegami",
  description: "Discover the best local deals, discounts, and promotional offers from nearby shops on Tegami. Save money on groceries, snacks, and daily essentials.",
  keywords: ["deals", "offers", "discounts", "local deals", "grocery offers", "Tegami"],
  alternates: {
    canonical: "https://tegami.avapp.in/deals",
  },
  openGraph: {
    title: "Best Deals & Offers Near You | Tegami",
    description: "Discover the best local deals, discounts, and promotional offers from nearby shops on Tegami.",
    url: "https://tegami.avapp.in/deals",
    siteName: "Tegami",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "https://tegami.avapp.in/og-image.png",
        width: 1200,
        height: 630,
        alt: "Tegami - Best Local Deals",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Best Deals & Offers Near You | Tegami",
    description: "Discover the best local deals, discounts, and promotional offers from nearby shops on Tegami.",
    images: ["https://tegami.avapp.in/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function DealsPage() {
  const { lat, lng } = await getUserLocation();
  const dealsData = await getDealsData(lat, lng);
  let products = dealsData?.products || [];
  const usedFallback = products.length === 0;

  // If no active deals, fall back to best-price products
  if (usedFallback) {
    const fallbackData = await getBestPriceFallback(lat, lng);
    products = fallbackData?.products || [];
  }

  // Structured data for ItemList of Product offers - IN-STORE PICKUP ONLY
  const dealsSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": usedFallback ? "Best Value Products Near You" : "Best Local Deals & Offers",
    "description": usedFallback
      ? "Discover great value products from nearby shops on Tegami. Visit stores to purchase."
      : "Curated list of the best promotional deals and discounts from local shops on Tegami. Visit stores to purchase.",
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
          "priceValidUntil": product.saleEndDate ? new Date(product.saleEndDate).toISOString().split('T')[0] : undefined,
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(dealsSchema) }}
      />
      <main className="min-h-screen bg-[#F5F5F5]">
        <Suspense fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#F5F5F5]">
            <div className="w-10 h-10 border-4 border-[#6200EE] border-t-transparent rounded-full animate-spin"></div>
          </div>
        }>
          <FullProductSectionClient
            title="Best Deals & Offers"
            initialProducts={products}
            sectionType="DEALS"
            apiEndpoint="https://api.avapp.in/products/deals"
            usedFallback={usedFallback}
            fallbackEndpoint="https://api.avapp.in/products/best-price"
            userLat={lat}
            userLng={lng}
          />
        </Suspense>
      </main>
    </>
  );
}