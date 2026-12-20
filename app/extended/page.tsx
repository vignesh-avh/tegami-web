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

async function getExtendedData(lat: number, lng: number) {
  try {
    const res = await fetch(`https://api.avapp.in/products/deals-extended?user_lat=${lat}&user_lng=${lng}&limit=50`, {
      next: { revalidate: 3600 }
    });
    if (!res.ok) return { products: [] };
    return res.json();
  } catch (e) {
    return { products: [] };
  }
}

export const metadata: Metadata = {
  title: "Worth the Distance - Deals | Tegami",
  description: "Discover deals worth traveling for! Find promotional offers from shops a bit further away that are worth the trip.",
  keywords: ["extended deals", "worth the distance", "far deals", "grocery offers", "Tegami"],
  alternates: {
    canonical: "https://tegami.avapp.in/extended",
  },
  openGraph: {
    title: "Worth the Distance - Deals | Tegami",
    description: "Discover deals worth traveling for from nearby shops on Tegami.",
    url: "https://tegami.avapp.in/extended",
    siteName: "Tegami",
    type: "website",
    locale: "en_IN",
    images: [
      {
        url: "https://tegami.avapp.in/og-image.png",
        width: 1200,
        height: 630,
        alt: "Tegami - Worth the Distance Deals",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Worth the Distance - Deals | Tegami",
    description: "Discover deals worth traveling for from nearby shops on Tegami.",
    images: ["https://tegami.avapp.in/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function ExtendedPage() {
  const { lat, lng } = await getUserLocation();
  const data = await getExtendedData(lat, lng);
  const products = data?.products || [];

  // Structured data for ItemList of Product offers - IN-STORE PICKUP ONLY
  const extendedSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": "Worth the Distance Deals",
    "description": "Promotional deals from shops further away that are worth the trip. Visit stores to purchase.",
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(extendedSchema) }}
      />
      <main className="min-h-screen bg-[#F5F5F5]">
        <Suspense fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#F5F5F5]">
            <div className="w-10 h-10 border-4 border-[#6200EE] border-t-transparent rounded-full animate-spin"></div>
          </div>
        }>
          <FullProductSectionClient
            title="Worth the Distance"
            initialProducts={products}
            sectionType="EXTENDED"
            apiEndpoint="https://api.avapp.in/products/deals-extended"
            userLat={lat}
            userLng={lng}
          />
        </Suspense>
      </main>
    </>
  );
}