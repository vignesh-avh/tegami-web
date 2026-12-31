"use client";

import { useState } from "react";

interface Product {
  _id: string;
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  shop_name: string;
  shop_id?: string;
  description?: string;
  inStock?: boolean;
  category?: string;
  unit?: string;
  rating?: number;
  review_count?: number;
}

export default function ProductDetailsClient({ product }: { product: Product }) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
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
    <div className="bg-white p-4 sm:p-6 rounded-xl shadow-sm max-w-2xl mx-auto">
      <div className="flex flex-col sm:flex-row gap-4">
        <img
          src={product.imageUrl || '/placeholder-image.png'}
          alt={product.name}
          className="w-full sm:w-48 h-48 object-cover rounded-lg"
          onError={(e) => {
            (e.target as HTMLImageElement).src = '/placeholder-image.png';
          }}
        />
        <div className="flex-1 flex flex-col">
          <h1 className="text-2xl font-bold text-gray-900">{product.name}</h1>
          <p className="text-xl text-[#6200EE] font-bold mt-1">₹{product.price}</p>
          <p className="text-sm text-gray-600 mt-1">Available at {product.shop_name}</p>

          {product.category && (
            <p className="text-sm text-gray-500 mt-1">Category: {product.category}</p>
          )}

          {product.inStock === false && (
            <p className="text-sm text-red-500 font-medium mt-1">Out of Stock</p>
          )}

          {product.rating && product.rating > 0 && (
            <p className="text-sm text-yellow-500 mt-2">
              ⭐ {product.rating.toFixed(1)} ★ ({product.review_count || 0} reviews)
            </p>
          )}

          {product.description && (
            <p className="text-sm text-gray-600 mt-2 line-clamp-2">
              {product.description}
            </p>
          )}

          <div className="mt-4">
            <a
              href={`/shop/${product.shop_id}`}
              className="inline-block w-full text-center bg-[#6200EE] text-white py-2.5 px-4 rounded-lg font-medium hover:bg-[#5a00e0] transition-colors"
            >
              Visit Shop
            </a>
          </div>
        </div>
      </div>

      <div className="mt-6">
        <button
          onClick={handleShare}
          className="w-full sm:w-auto flex-1 bg-gray-100 text-gray-700 py-2.5 px-4 rounded-lg font-medium hover:bg-gray-200 transition-colors"
        >
          {copied ? "Copied!" : "Share Product"}
        </button>
      </div>
    </div>
  );
}