"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { HomeProduct } from "../lib/types";
import FullProductCard from "./FullProductCard";

const CATEGORIES = ["All", "Fashion", "Kirana", "Dairy", "Fruits & vegetables", "TechTools", "Stat.", "Others"];

// End of list messages matching Android
const END_MESSAGES: Record<string, string> = {
  DEALS: "You've seen all the deals available near you right now.",
  TRENDING: "You're fully caught up — these are all the trending products in your area.",
  BEST_PRICE: "That's everything with the best prices nearby. Check back as shops update their stock.",
  EXTENDED: "You've explored all the worth-the-distance shops within range.",
};

interface FullProductSectionClientProps {
  title: string;
  initialProducts: HomeProduct[];
  sectionType: "DEALS" | "TRENDING" | "BEST_PRICE" | "EXTENDED";
  apiEndpoint: string;
  usedFallback?: boolean;
  fallbackEndpoint?: string;
  viewsResetDate?: string | null;
  // User location - passed from parent page
  userLat?: number;
  userLng?: number;
}

export default function FullProductSectionClient({
  title,
  initialProducts,
  sectionType,
  apiEndpoint,
  usedFallback = false,
  fallbackEndpoint,
  viewsResetDate,
  userLat = 17.3850,  // Default to Hyderabad if not provided
  userLng = 78.4867
}: FullProductSectionClientProps) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [categoryProducts, setCategoryProducts] = useState<Record<string, HomeProduct[]>>({});
  const [categorySkip, setCategorySkip] = useState<Record<string, number>>({});
  const [categoryHasMore, setCategoryHasMore] = useState<Record<string, boolean>>({});
  const [categoryLoading, setCategoryLoading] = useState<Record<string, boolean>>({});
  const [isInitialized, setIsInitialized] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const ITEMS_LIMIT = 20;

  // Initialize with initialProducts for "All" category on mount
  useEffect(() => {
    if (!isInitialized) {
      // Deduplicate initial products by _id
      const uniqueInitialProducts = initialProducts.filter((product, index, self) =>
        index === self.findIndex(p => p._id === product._id)
      );
      setCategoryProducts(prev => ({ ...prev, All: uniqueInitialProducts }));
      setCategorySkip(prev => ({ ...prev, All: uniqueInitialProducts.length }));
      setCategoryHasMore(prev => ({ ...prev, All: uniqueInitialProducts.length >= ITEMS_LIMIT }));
      setIsInitialized(true);
    }
  }, [initialProducts, isInitialized]);

  const getCurrentProducts = () => categoryProducts[selectedCategory] || [];
  const getCurrentSkip = () => categorySkip[selectedCategory] || 0;
  const getCurrentHasMore = () => categoryHasMore[selectedCategory] !== false;
  const getCurrentLoading = () => categoryLoading[selectedCategory] === true;

  // Build API URL with user location
  const buildEndpoint = useCallback((skip: number, category: string) => {
    const categoryParam = category === "All" ? "" : `&category=${encodeURIComponent(category)}`;
    const baseEndpoint = usedFallback && fallbackEndpoint ? fallbackEndpoint : apiEndpoint;
    return `${baseEndpoint}?user_lat=${userLat}&user_lng=${userLng}&limit=${ITEMS_LIMIT}&skip=${skip}${categoryParam}`;
  }, [usedFallback, fallbackEndpoint, apiEndpoint, userLat, userLng, ITEMS_LIMIT]);

  const fetchMore = useCallback(async () => {
    const currentSkip = getCurrentSkip();
    const currentHasMore = getCurrentHasMore();
    const currentLoading = getCurrentLoading();

    if (currentLoading || !currentHasMore) return;

    setCategoryLoading(prev => ({ ...prev, [selectedCategory]: true }));

    try {
      const endpoint = buildEndpoint(currentSkip, selectedCategory);
      const res = await fetch(endpoint);
      if (res.ok) {
        const data = await res.json();
        const newProducts = data.products || [];

        if (newProducts.length > 0) {
          setCategoryProducts(prev => {
            const existingProducts = prev[selectedCategory] || [];
            // Deduplicate by _id
            const existingIds = new Set(existingProducts.map((p: HomeProduct) => p._id));
            const uniqueNewProducts = newProducts.filter((p: HomeProduct) => !existingIds.has(p._id));
            return {
              ...prev,
              [selectedCategory]: [...existingProducts, ...uniqueNewProducts]
            };
          });
          setCategorySkip(prev => ({ ...prev, [selectedCategory]: currentSkip + newProducts.length }));
        } else {
          setCategoryHasMore(prev => ({ ...prev, [selectedCategory]: false }));
        }
      } else {
        setCategoryHasMore(prev => ({ ...prev, [selectedCategory]: false }));
      }
    } catch (e) {
      setCategoryHasMore(prev => ({ ...prev, [selectedCategory]: false }));
    } finally {
      setCategoryLoading(prev => ({ ...prev, [selectedCategory]: false }));
    }
  }, [selectedCategory, buildEndpoint, getCurrentSkip, getCurrentHasMore, getCurrentLoading]);

  // IntersectionObserver for infinite scroll
  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !getCurrentLoading() && getCurrentHasMore()) {
          fetchMore();
        }
      },
      { threshold: 0.1 }
    );

    if (sentinelRef.current) {
      observerRef.current.observe(sentinelRef.current);
    }
    return () => {
      if (observerRef.current) observerRef.current.disconnect();
    };
  }, [fetchMore, getCurrentLoading, getCurrentHasMore]);

  // Reset when category changes - FIXED: removed categoryProducts from deps to prevent infinite loop
  useEffect(() => {
    // If we already have data for this category, don't refetch
    if (categoryProducts[selectedCategory] && categoryProducts[selectedCategory].length > 0) {
      return;
    }

    // Initialize empty state for new category
    setCategoryProducts(prev => ({ ...prev, [selectedCategory]: [] }));
    setCategorySkip(prev => ({ ...prev, [selectedCategory]: 0 }));
    setCategoryHasMore(prev => ({ ...prev, [selectedCategory]: true }));
    setCategoryLoading(prev => ({ ...prev, [selectedCategory]: false }));

    // Trigger initial fetch for new category
    const endpoint = buildEndpoint(0, selectedCategory);

    setCategoryLoading(prev => ({ ...prev, [selectedCategory]: true }));
    fetch(endpoint)
      .then(res => res.ok ? res.json() : { products: [] })
      .then(data => {
        const newProducts = data.products || [];
        // Deduplicate initial products by _id
        const uniqueProducts = newProducts.filter((product: HomeProduct, index: number, self: HomeProduct[]) =>
          index === self.findIndex((p: HomeProduct) => p._id === product._id)
        );
        setCategoryProducts(prev => ({ ...prev, [selectedCategory]: uniqueProducts }));
        setCategorySkip(prev => ({ ...prev, [selectedCategory]: uniqueProducts.length }));
        setCategoryHasMore(prev => ({ ...prev, [selectedCategory]: uniqueProducts.length >= ITEMS_LIMIT }));
      })
      .catch(() => {
        setCategoryHasMore(prev => ({ ...prev, [selectedCategory]: false }));
      })
      .finally(() => {
        setCategoryLoading(prev => ({ ...prev, [selectedCategory]: false }));
      });
  }, [selectedCategory, buildEndpoint, ITEMS_LIMIT]);

  const currentProducts = getCurrentProducts();
  const currentHasMore = getCurrentHasMore();
  const currentLoading = getCurrentLoading();

  // Map sectionType to FullProductCard sectionType
  const productCardSectionType = sectionType === "EXTENDED" ? "DISTANCE" : sectionType;

  return (
    <div className="min-h-screen bg-[#F6F6F6]">
      {/* Top Bar - Match Android FullProductListScreen */}
      <header className="bg-[#F6F6F6] sticky top-0 z-40 border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center gap-3">
            {/* Back button */}
            <button
              onClick={() => window.history.back()}
              className="p-2 rounded-full hover:bg-gray-200 transition-colors"
              aria-label="Back"
            >
              <svg className="w-5 h-5 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h1 className="text-xl font-bold text-black">{title}</h1>

            {/* Views info for Trending */}
            {sectionType === "TRENDING" && (
              <button
                className="ml-auto p-2 rounded-full hover:bg-gray-200 transition-colors"
                aria-label="Views info"
              >
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Category Tabs - Match Android FullProductListScreen */}
      <div className="bg-[#F6F6F6] sticky top-14 z-30 border-b border-gray-200 px-4 py-2">
        <div className="max-w-7xl mx-auto">
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2"
            style={{
              scrollSnapType: 'x mandatory',
              scrollPadding: '0 16px',
              WebkitOverflowScrolling: 'touch',
            }}
          >
            {CATEGORIES.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`flex-shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                  selectedCategory === category
                    ? "bg-[#6200EE] text-white shadow-sm"
                    : "bg-white text-gray-700 border border-gray-200 hover:border-[#6200EE] hover:text-[#6200EE]"
                }`}>
                {category}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Products Grid - Responsive: 1 col mobile, 2 col tablet, 3 col desktop, 4 col large */}
      <div className="max-w-7xl mx-auto px-4 py-4 pb-20">
        {currentLoading && currentProducts.length === 0 ? (
          <div className="flex justify-center py-16">
            <div className="w-10 h-10 border-4 border-[#6200EE] border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : currentProducts.length === 0 ? (
          <div className="text-center py-16">
            <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">No products in this category</h2>
            <p className="text-gray-500">Try selecting a different category or check back later.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {currentProducts.map((product, index) => (
                <FullProductCard
                  key={`${product._id}_${index}`}
                  product={product}
                  sectionType={productCardSectionType}
                  // Fashion gets 4:5 ONLY when viewing Fashion category
                  variant={product.category === "Fashion" && selectedCategory === "Fashion" ? "fashion" : "default"}
                />
              ))}
            </div>

            {/* Load More Sentinel for Infinite Scroll */}
            <div ref={sentinelRef} className="py-8">
              {currentHasMore && (
                <div className="text-center">
                  {currentLoading ? (
                    <div className="w-8 h-8 border-4 border-[#6200EE] border-t-transparent rounded-full animate-spin mx-auto"></div>
                  ) : (
                    <button
                      onClick={fetchMore}
                      className="bg-white border border-gray-300 text-gray-700 px-6 py-2 rounded-lg font-medium hover:bg-gray-50"
                    >
                      Load More
                    </button>
                  )}
                </div>
              )}
              {!currentHasMore && currentProducts.length > 0 && (
                <div className="py-8">
                  <hr className="w-2/5 mx-auto border-gray-200" />
                  <div className="mt-4 flex flex-col items-center gap-2">
                    <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-sm text-gray-500 text-center px-4">
                      {END_MESSAGES[sectionType] || "You've reached the end of the list."}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* NO BottomNav - this is a separate full-screen page */}
    </div>
  );
}