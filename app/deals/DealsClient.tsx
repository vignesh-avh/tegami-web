"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { HomeProduct } from "../../lib/types";
import BottomNav from "../../components/BottomNav";

const CATEGORY_COLORS: Record<string, string> = {
  "Kirana": "bg-amber-100 text-amber-800",
  "Snacks": "bg-orange-100 text-orange-800",
  "Dairy": "bg-blue-100 text-blue-800",
  "Drinks": "bg-cyan-100 text-cyan-800",
  "Fruits & vegetables": "bg-green-100 text-green-800",
  "TechTools": "bg-purple-100 text-purple-800",
  "Stat.": "bg-pink-100 text-pink-800",
  "Others": "bg-gray-100 text-gray-800",
};

interface DealsClientProps {
  initialProducts: HomeProduct[];
  usedFallback?: boolean;
}

export default function DealsClient({ initialProducts, usedFallback = false }: DealsClientProps) {
  const [products, setProducts] = useState<HomeProduct[]>(initialProducts);
  const [loading, setLoading] = useState(false);
  const [skip, setSkip] = useState(initialProducts.length);
  const [hasMore, setHasMore] = useState(true);
  const ITEMS_LIMIT = 10;

  const fetchMore = async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    try {
      const endpoint = usedFallback
        ? `https://api.avapp.in/products/best-price?user_lat=17.3850&user_lng=78.4867&limit=${ITEMS_LIMIT}&skip=${skip}`
        : `https://api.avapp.in/products/deals?user_lat=17.3850&user_lng=78.4867&limit=${ITEMS_LIMIT}&skip=${skip}`;
      const res = await fetch(endpoint);
      if (res.ok) {
        const data = await res.json();
        const newProducts = data.products || [];
        if (newProducts.length > 0) {
          setProducts(prev => [...prev, ...newProducts]);
          setSkip(prev => prev + newProducts.length);
        } else {
          setHasMore(false);
        }
      } else {
        setHasMore(false);
      }
    } catch (e) {
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loading && hasMore) {
          fetchMore();
        }
      },
      { threshold: 0.1 }
    );

    const sentinel = document.getElementById("load-more-sentinel");
    if (sentinel) observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loading, hasMore, skip]);

  return (
    <div className="min-h-screen bg-[#F5F5F5] pb-24">
      <header className="bg-white sticky top-0 z-40 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold text-gray-900">
            {usedFallback ? "Best Value Products" : "Best Deals & Offers"}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {usedFallback ? "Great value products from nearby shops" : "Limited-time offers from nearby shops"}
          </p>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-4">
        {products.length === 0 ? (
          <div className="space-y-8">
            <div className="text-center py-16">
              <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">No deals available right now</h2>
              <p className="text-gray-500">Check back later for exciting offers from nearby shops!</p>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">How Deals Work on Tegami</h3>
              <div className="space-y-4 text-gray-600 text-sm">
                <div className="flex items-start gap-3">
                  <span className="bg-[#6200EE] text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">1</span>
                  <div>
                    <p className="font-medium">Local shops post offers</p>
                    <p>Shop owners create time-limited discounts on products they want to promote.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="bg-[#6200EE] text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">2</span>
                  <div>
                    <p className="font-medium">You discover them here</p>
                    <p>Browse all active deals from shops near your location, sorted by distance.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <span className="bg-[#6200EE] text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">3</span>
                  <div>
                    <p className="font-medium">Visit store for in-store pickup</p>
                    <p>No delivery fees - go to the shop, show the deal, and pick up your items.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Explore Other Sections</h3>
              <div className="grid grid-cols-2 gap-3">
                <Link href="/trending" className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors text-center">
                  <p className="font-medium text-gray-900">Trending Products</p>
                  <p className="text-sm text-gray-500 mt-1">Most viewed items near you</p>
                </Link>
                <Link href="/shops" className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors text-center">
                  <p className="font-medium text-gray-900">All Shops</p>
                  <p className="text-sm text-gray-500 mt-1">Browse shops by category</p>
                </Link>
                <Link href="/product/6b1991f3e4ecfc61aafed9a7" className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors text-center">
                  <p className="font-medium text-gray-900">Popular Products</p>
                  <p className="text-sm text-gray-500 mt-1">Best-selling items</p>
                </Link>
                <Link href="/" className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors text-center">
                  <p className="font-medium text-gray-900">Home</p>
                  <p className="text-sm text-gray-500 mt-1">Back to main page</p>
                </Link>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Frequently Asked Questions</h3>
              <dl className="space-y-4 text-sm text-gray-600">
                <div>
                  <dt className="font-medium text-gray-900">Are there delivery fees?</dt>
                  <dd className="mt-1">No! All deals are for in-store pickup only. Visit the shop to collect your items.</dd>
                </div>
                <div>
                  <dt className="font-medium text-gray-900">How often are deals updated?</dt>
                  <dd className="mt-1">Shops can post new deals anytime. This page refreshes automatically every hour.</dd>
                </div>
                <div>
                  <dt className="font-medium text-gray-900">Can I reserve a deal?</dt>
                  <dd className="mt-1">Deals are first-come, first-served. Visit the shop during their business hours to claim.</dd>
                </div>
                <div>
                  <dt className="font-medium text-gray-900">What if a deal is expired?</dt>
                  <dd className="mt-1">Expired deals are automatically removed. The sale end date is shown on each deal card.</dd>
                </div>
              </dl>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {products.map((product, index) => (
                <Link
                  key={product._id}
                  href={`/product/${product._id}`}
                  className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow"
                >
                  <div className="relative aspect-square">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.product_name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-100 flex items-center justify-center">
                        <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    )}
                    {product.isOnSale && product.salePrice && (
                      <div className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded">
                        {Math.round(((product.price - product.salePrice) / product.price) * 100)}% OFF
                      </div>
                    )}
                    <div className="absolute top-2 right-2">
                      <span className={CATEGORY_COLORS[product.category as keyof typeof CATEGORY_COLORS] || "bg-gray-100 text-gray-800 text-xs font-medium px-2 py-1 rounded-full"}>
                        {product.category || "General"}
                      </span>
                    </div>
                  </div>
                  <div className="p-3">
                    <h3 className="font-semibold text-gray-900 line-clamp-1 mb-1">{product.product_name}</h3>
                    <div className="flex items-center gap-2">
                      <span className="text-xl font-bold text-[#6200EE]">
                        ₹{product.isOnSale && product.salePrice ? product.salePrice : product.price}
                      </span>
                      {product.isOnSale && product.salePrice && (
                        <span className="text-sm text-gray-400 line-through">₹{product.price}</span>
                      )}
                      <span className="text-sm text-gray-500">/ {product.unit}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{product.shop_name}</p>
                  </div>
                </Link>
              ))}
            </div>

            <div id="load-more-sentinel" className="py-8">
              {hasMore && (
                <div className="text-center">
                  {loading ? (
                    <div className="w-8 h-8 border-4 border-[#6200EE] border-t-transparent rounded-full animate-spin mx-auto"></div>
                  ) : (
                    <button
                      onClick={fetchMore}
                      className="bg-white border border-gray-300 text-gray-700 px-6 py-2 rounded-lg font-medium hover:bg-gray-50"
                    >
                      {usedFallback ? "Load More Products" : "Load More Deals"}
                    </button>
                  )}
                </div>
              )}
              {!hasMore && products.length > 0 && (
                <p className="text-center text-gray-500 text-sm">
                  {usedFallback ? "You've seen all value products!" : "You've seen all available deals!"}
                </p>
              )}
            </div>
          </>
        )}
      </div>

      <BottomNav />
    </div>
  );
}