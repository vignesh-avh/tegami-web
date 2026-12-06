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
    title: `₹${product.price} – ${product.name} (In Stock at ${product.shop_name}) | Tegami`,
    description: `Buy ${product.name} for ₹${product.price} at ${product.shop_name} on Tegami. Check availability, offers, and nearby stores.`,
    alternates: {
      canonical: productUrl,
    },
    openGraph: {
      title: `${product.name} | ${product.shop_name}`,
      description: `In stock at ${product.shop_name} for ₹${product.price}`,
      images: product.imageUrl ? [{ url: product.imageUrl, width: 800, height: 800 }] : [],
      url: productUrl,
      type: 'website',
      siteName: 'Tegami',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${product.name} | ${product.shop_name}`,
      description: `₹${product.price} at ${product.shop_name}`,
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

export default async function ProductPage({ params }: { params: Promise<{ productId: string }> }) {
  const awaitedParams = await params;
  const data = await getProductData(awaitedParams.productId);

  if (!data || !data.product) return notFound();

  const product = data.product;
  const productUrl = `https://tegami.avapp.in/product/${awaitedParams.productId}`;

  // Structured data for Product schema
  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": product.name,
    "description": `Available at ${product.shop_name} on Tegami`,
    "image": product.imageUrl,
    "sku": product.id || awaitedParams.productId,
    "brand": {
      "@type": "Brand",
      "name": "Tegami"
    },
    "offers": {
      "@type": "Offer",
      "url": productUrl,
      "priceCurrency": "INR",
      "price": product.price,
      "availability": product.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      "seller": {
        "@type": "LocalBusiness",
        "name": product.shop_name
      }
    },
    "aggregateRating": product.sold_count && product.sold_count > 0 ? {
      "@type": "AggregateRating",
      "ratingValue": "4.5",
      "reviewCount": product.sold_count
    } : undefined
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <main className="min-h-screen bg-[#F5F5F5] p-4">
        <Suspense fallback={<div>Loading...</div>}>
          <ProductDetailsClient product={data.product} />
        </Suspense>
      </main>
    </>
  );
}
