import { Metadata } from "next";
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

  // Find the product if it's being highlighted
  const productId = awaitedSearchParams.highlight;
  const product = productId ? shop.products.find((p: Product) => (p as any).id === productId || (p as any)._id === productId) : null;

  const shopUrl = `https://tegami.avapp.in/shop/${awaitedParams.shopId}${productId ? `?highlight=${productId}` : ''}`;

  return {
    title: product ? `${product.name} | ${shop.name} | Tegami` : `${shop.name} | Local Store on Tegami`,
    description: product ? `Buy ${product.name} for ₹${product.price} at ${shop.name} on Tegami.` : (shop.description || `Explore local products, deals, and offers at ${shop.name} in your neighborhood on Tegami.`),
    alternates: {
      canonical: shopUrl,
    },
    openGraph: {
      title: product ? `${product.name} | ${shop.name}` : shop.name,
      description: product ? `In stock at ${shop.name}: ₹${product.price}` : (shop.description || `Discover products at ${shop.name} on Tegami`),
      url: shopUrl,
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
      description: product ? `₹${product.price} at ${shop.name}` : shop.description,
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

export default async function ShopDetailsPage({ params }: { params: Promise<{ shopId: string }> }) {
  const awaitedParams = await params;
  const shopData = await getShopData(awaitedParams.shopId);
  const shop = shopData?.shop;

  if (!shop) return null;

  const shopUrl = `https://tegami.avapp.in/shop/${awaitedParams.shopId}`;

  // Structured data for LocalBusiness schema
  const localBusinessSchema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "name": shop.name,
    "description": shop.description || `Local store on Tegami - ${shop.name}`,
    "telephone": shop.mobile_number || "",
    "url": shopUrl,
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "Boduppal",
      "addressRegion": "Telangana",
      "addressCountry": "IN"
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": shop.latitude,
      "longitude": shop.longitude
    },
    "hasOfferCatalog": {
      "@type": "OfferCatalog",
      "name": "Products",
      "itemListElement": (shop.products || []).slice(0, 50).map((p: any, index: number) => ({
        "@type": "Product",
        "position": index + 1,
        "name": (p as any).product_name || p.name,
        "image": p.imageUrl,
        "sku": p.id || p._id,
        "offers": {
          "@type": "Offer",
          "url": `https://tegami.avapp.in/product/${p.id || p._id}`,
          "priceCurrency": "INR",
          "price": p.isOnSale ? (p.salePrice || p.price) : p.price,
          "availability": p.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          "seller": {
            "@type": "LocalBusiness",
            "name": shop.name
          }
        }
      }))
    },
    "aggregateRating": shop.rating && shop.rating > 0 && shop.review_count && shop.review_count > 0 ? {
  "@type": "AggregateRating",
  "ratingValue": Number(shop.rating).toFixed(1),
  "reviewCount": shop.review_count
} : undefined
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema) }}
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
