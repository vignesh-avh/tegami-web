"use client";

import { useState } from "react";

export default function ProductDetailsClient({ product }: { product: any }) {
  const [copied, setCopied] = useState(false);

  const shareProduct = async () => {
    const url = `https://tegami.avapp.in/product/${product._id}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text: `Check out ${product.name} at ${product.shop_name}!`,
          url: url,
        });
      } catch (err) {
        console.error("Share failed", err);
      }
    } else {
      navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm">
      <img src={product.imageUrl} alt={product.name} className="w-full h-64 object-cover rounded-lg" />
      <h1 className="text-2xl font-bold mt-4">{product.name}</h1>
      <p className="text-xl text-[#6200EE] font-bold mt-2">₹{product.price}</p>
      <p className="text-sm text-gray-500 mt-1">Available at {product.shop_name}</p>

      <button
        onClick={shareProduct}
        className="w-full mt-6 bg-[#6200EE] text-white py-3 rounded-lg font-bold"
      >
        {copied ? "Copied!" : "Share Product"}
      </button>
    </div>
  );
}
