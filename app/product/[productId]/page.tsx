import { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ProductDetailsClient from "./ProductDetailsClient"; // You will need to create this client component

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

  return {
    title: `₹${product.price} – ${product.name} (In Stock at ${product.shop_name}, Boduppal) | Tegami`,
    description: `Check out ${product.name} at ${product.shop_name} on Tegami.`,
    openGraph: {
      title: `${product.name} | ${product.shop_name}`,
      description: `In stock at ${product.shop_name}`,
      images: [product.imageUrl],
      url: `https://tegami.avapp.in/product/${awaitedParams.productId}`,
      type: 'website',
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ productId: string }> }) {
  const awaitedParams = await params;
  const data = await getProductData(awaitedParams.productId);

  if (!data || !data.product) return notFound();

  return (
    <main className="min-h-screen bg-[#F5F5F5] p-4">
      <Suspense fallback={<div>Loading...</div>}>
        <ProductDetailsClient product={data.product} />
      </Suspense>
    </main>
  );
}
