import { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ShopDetailsClient from "./ShopDetailsClient";
import { Product } from "../../../lib/types";

// 1. Dynamic Metadata for WhatsApp/Google/Social Previews
export async function generateMetadata({ params, searchParams }: {
  params: Promise<{ shopId: string }>;
  searchParams: Promise<{ [key: string]: string | undefined }>;
}): Promise<Metadata> {
  const awaitedParams = await params;
  const awaitedSearchParams = await searchParams;
  const shopData = await getShopData(awaitedParams.shopId);
  const shop = shopData?.shop;

  if (!shop) return { title: "Shop Not Found" };

  // Find the product if it's being highlighted via ?highlight=
  const productId = awaitedSearchParams.highlight;
  const product = productId ? shop.products.find((p: Product) => (p as any).id === productId || (p as any)._id === productId) : null;

  // Canonical URL should be WITHOUT the highlight parameter to avoid duplicate content issues
  // Google will see /shop/{id} with or without ?highlight as the same canonical URL
  const canonicalUrl = `https://tegami.avapp.in/shop/${awaitedParams.shopId}`;

  return {
    title: product ? `${product.name} | ${shop.name} | Tegami` : `${shop.name} | Local Store on Tegami`,
    description: product ? `Buy ${product.name} for ₹${product.price} at ${shop.name} on Tegami. Visit store for in-store pickup.` : (shop.description || `Explore local products, deals, and offers at ${shop.name} in your neighborhood on Tegami. In-store pickup only.`),
    alternates: {
      canonical: canonicalUrl,
    },
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      title: product ? `${product.name} | ${shop.name}` : shop.name,
      description: product ? `Available at ${shop.name}: ₹${product.price} - In-store pickup` : (shop.description || `Discover products at ${shop.name} on Tegami`),
      url: canonicalUrl,
      siteName: 'Tegami',
      images: product ? [{ url: product.imageUrl, width: 800, height: 800 }] : [
        {
          url: `https://api.avapp.in/shop/generate-qr/${awaitedParams.shopId}`,
          width: 800,
          height: 800,
        },
      ],
      type: 'website',
      locale: 'en_IN',
    },
    twitter: {
      card: 'summary_large_image',
      title: product ? `${product.name} | ${shop.name}` : shop.name,
      description: product ? `₹${product.price} at ${shop.name} - Visit store to purchase` : shop.description,
      images: product ? [product.imageUrl] : [`https://api.avapp.in/shop/generate-qr/${awaitedParams.shopId}`],
    },
  };
}

// Fetch shop data for server-side rendering (SEO)
async function getShopData(shopId: string) {
  try {
    const res = await fetch(`https://api.avapp.in/public/shops/${shopId}`, {
      next: { revalidate: 3600 } // Revalidate every hour
    });
    if (!res.ok) return null;
    return res.json();
  } catch (e) {
    return null;
  }
}

function buildBreadcrumbSchema(shopName: string, shopId: string) {
  const baseUrl = "https://tegami.avapp.in";
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": baseUrl
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Shops",
        "item": `${baseUrl}/shops`
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": shopName,
        "item": `${baseUrl}/shop/${shopId}`
      }
    ]
  };
}

function buildLocalBusinessSchema(shop: any, shopUrl: string) {
  const addressLocality = shop.address?.city || shop.address?.locality || "Boduppal";
  const addressRegion = shop.address?.state || shop.address?.region || "Telangana";
  const postalCode = shop.address?.postal_code || shop.address?.pincode || "";
  const streetAddress = shop.address?.street || shop.address?.line1 || "";

  return {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", "Store", "GroceryStore"],
    "name": shop.name,
    "description": shop.description || `Local store on Tegami - ${shop.name}. Fresh groceries, daily essentials, and more.`,
    "telephone": shop.mobile_number || "",
    "email": shop.email || "support@tegami.avapp.in",
    "url": shopUrl,
    "address": {
      "@type": "PostalAddress",
      "streetAddress": streetAddress,
      "addressLocality": addressLocality,
      "addressRegion": addressRegion,
      "postalCode": postalCode,
      "addressCountry": "IN"
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": shop.latitude,
      "longitude": shop.longitude
    },
    "openingHoursSpecification": [
      {
        "@type": "OpeningHoursSpecification",
        "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        "opens": "09:00",
        "closes": "21:00"
      }
    ],
    "priceRange": "₹₹",
    "paymentAccepted": "Cash, UPI, Credit Card, Debit Card, Net Banking",
    "currenciesAccepted": "INR",
    "areaServed": {
      "@type": "GeoCircle",
      "geoMidpoint": {
        "@type": "GeoCoordinates",
        "latitude": shop.latitude,
        "longitude": shop.longitude
      },
      "geoRadius": "5000"
    },
    "hasOfferCatalog": {
      "@type": "OfferCatalog",
      "name": "Products Available In-Store",
      "itemListElement": (shop.products || []).slice(0, 50).map((p: any, index: number) => {
        const price = p.isOnSale ? (p.salePrice || p.price) : p.price;
        const availability = p.inStock
          ? "https://schema.org/InStoreOnly"
          : "https://schema.org/OutOfStock";
        return {
          "@type": "Product",
          "position": index + 1,
          "name": (p as any).product_name || p.name,
          "image": p.imageUrl,
          "sku": p.id || p._id,
          "category": p.category || "Grocery",
          "brand": {
            "@type": "Brand",
            "name": shop.name
          },
          "offers": {
            "@type": "Offer",
            "url": `https://tegami.avapp.in/product/${p.id || p._id}`,
            "priceCurrency": "INR",
            "price": price,
            "availability": availability,
            "itemCondition": "https://schema.org/NewCondition",
            "seller": {
              "@type": "LocalBusiness",
              "name": shop.name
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
        };
      })
    },
    "aggregateRating": shop.rating && shop.rating > 0 && shop.review_count && shop.review_count > 0 ? {
      "@type": "AggregateRating",
      "ratingValue": Number(shop.rating).toFixed(1),
      "reviewCount": shop.review_count,
      "bestRating": "5",
      "worstRating": "1"
    } : undefined,
    "review": shop.reviews?.slice(0, 5).map((r: any) => ({
      "@type": "Review",
      "author": {
        "@type": "Person",
        "name": r.user_name || "Customer"
      },
      "datePublished": r.created_at,
      "reviewBody": r.comment,
      "reviewRating": {
        "@type": "Rating",
        "ratingValue": r.rating,
        "bestRating": "5",
        "worstRating": "1"
      }
    })) || undefined
  };
}

export default async function ShopDetailsPage({ params }: { params: Promise<{ shopId: string }> }) {
  const awaitedParams = await params;
  const shopData = await getShopData(awaitedParams.shopId);
  const shop = shopData?.shop;

  if (!shop) return notFound();

  const shopUrl = `https://tegami.avapp.in/shop/${awaitedParams.shopId}`;

  // Build complete LocalBusiness schema
  const localBusinessSchema = buildLocalBusinessSchema(shop, shopUrl);
  const breadcrumbSchema = buildBreadcrumbSchema(shop.name, awaitedParams.shopId);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <main>
        <Suspense fallback={
          <div className="min-h-screen flex items-center justify-center bg-[#F5F5F5]">
            <div className="w-10 h-10 border-4 border-[#6200EE] border-t-transparent rounded-full animate-spin"></div>
          </div>
        }>
          {shop ? (
            <ShopDetailsClient initialShop={shop} shopId={awaitedParams.shopId} />
          ) : (
            <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F5F5]">
              <p className="text-gray-500 mb-4">Couldn't load this shop.</p>
              <a href="." className="text-[#6200EE] font-bold hover:underline">Try again</a>
            </div>
          )}
        </Suspense>
      </main>
    </>
  );
}
