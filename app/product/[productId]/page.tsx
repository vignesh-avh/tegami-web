import { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ProductDetailsClient from "./ProductDetailsClient";

async function getProductData(productId: string) {
  try {
    const res = await fetch(`https://api.avapp.in/public/product/${productId}`, {
      next: { revalidate: 3600 }
    });
    if (!res.ok) return null;
    return res.json();
  } catch (e) {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ productId: string }> }): Promise<Metadata> {
  const awaitedParams = await params;
  const data = await getProductData(awaitedParams.productId);
  const product = data?.product;

  if (!product) return { title: "Product Not Found" };

  const productUrl = `https://tegami.avapp.in/product/${awaitedParams.productId}`;

  return {
    title: `₹${product.price} – ${product.name} (Available at ${product.shop_name}) | Tegami`,
    description: product.description || `Buy ${product.name} for ₹${product.price} at ${product.shop_name} on Tegami. Visit store for in-store pickup.`,
    alternates: {
      canonical: productUrl,
    },
    openGraph: {
      title: `${product.name} | ${product.shop_name}`,
      description: product.description || `Available at ${product.shop_name} for ₹${product.price} - In-store pickup`,
      images: product.imageUrl ? [{ url: product.imageUrl, width: 800, height: 800 }] : [],
      url: productUrl,
      type: 'website',
      siteName: 'Tegami',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${product.name} | ${product.shop_name}`,
      description: `₹${product.price} at ${product.shop_name} - Visit store to purchase`,
      images: product.imageUrl ? [product.imageUrl] : [],
    },
    other: {
      'product:retailer': 'Tegami',
      'product:price:amount': product.price.toString(),
      'product:price:currency': 'INR',
      'product:availability': product.inStock ? 'in_stock' : 'out_of_stock',
    },
  };
}

function buildProductSchema(product: any, productUrl: string, shopName: string) {
  const inStock = product.inStock !== false;
  const price = product.salePrice && product.isOnSale ? product.salePrice : product.price;

  // IN-STORE PICKUP ONLY - No shipping/delivery
  // Use InStoreOnly availability (correct for your business model)
  const availability = inStock
    ? "https://schema.org/InStoreOnly"
    : "https://schema.org/OutOfStock";

  // Return policy for in-store purchases only
  const merchantReturnPolicy = {
    "@type": "MerchantReturnPolicy",
    "applicableCountry": "IN",
    "returnPolicyCategory": "https://schema.org/MerchantReturnFiniteReturnWindow",
    "merchantReturnDays": 7,
    "returnMethod": "https://schema.org/ReturnInStore",
    "returnFees": "https://schema.org/FreeReturn",
    "refundType": "https://schema.org/StoreCredit"
  };

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": product.name,
    "description": product.description || `Fresh ${product.name} available at ${shopName} on Tegami. ${product.unit ? `Sold by ${product.unit}.` : ''} Visit store to purchase.`,
    "image": product.imageUrl ? [product.imageUrl] : [],
    "category": product.category || "Grocery & Household",
    "brand": {
      "@type": "Brand",
      "name": shopName
    },
    "sku": product.id || product._id,
    "mpn": product.id || product._id,
    "gtin": product.gtin || undefined,
    "weight": product.weight ? {
      "@type": "QuantitativeValue",
      "value": product.weight.value || 1,
      "unitCode": product.weight.unit || "KGM"
    } : undefined,
    "offers": {
      "@type": "Offer",
      "url": productUrl,
      "priceCurrency": "INR",
      "price": price,
      "priceValidUntil": new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      "availability": availability,
      "itemCondition": "https://schema.org/NewCondition",
      "seller": {
        "@type": "LocalBusiness",
        "name": shopName,
        "url": `https://tegami.avapp.in/shop/${product.shop_id || ''}`
      },
      // NO shippingDetails - we don't ship/deliver
      "hasMerchantReturnPolicy": merchantReturnPolicy
    },
    "aggregateRating": product.rating && product.rating > 0 && product.review_count && product.review_count > 0 ? {
      "@type": "AggregateRating",
      "ratingValue": Number(product.rating).toFixed(1),
      "reviewCount": product.review_count,
      "bestRating": "5",
      "worstRating": "1"
    } : undefined,
    "review": product.reviews?.slice(0, 3).map((r: any) => ({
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

export default async function ProductPage({ params }: { params: Promise<{ productId: string }> }) {
  const awaitedParams = await params;
  const data = await getProductData(awaitedParams.productId);

  if (!data || !data.product) return notFound();

  const product = data.product;
  const productUrl = `https://tegami.avapp.in/product/${awaitedParams.productId}`;
  const shopName = product.shop_name || "Tegami Shop";

  // Build complete Product schema
  const productSchema = buildProductSchema(product, productUrl, shopName);

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": "https://tegami.avapp.in"
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": product.category || "Products",
        "item": `https://tegami.avapp.in/shops?category=${encodeURIComponent(product.category || "")}`
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": shopName,
        "item": `https://tegami.avapp.in/shop/${product.shop_id}`
      },
      {
        "@type": "ListItem",
        "position": 4,
        "name": product.name,
        "item": productUrl
      }
    ]
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <main className="min-h-screen bg-[#F5F5F5] p-4">
        <Suspense fallback={<div>Loading...</div>}>
          <ProductDetailsClient product={data.product} />
        </Suspense>
      </main>
    </>
  );
}
