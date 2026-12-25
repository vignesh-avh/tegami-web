"use client";

import { useEffect, useState, useRef, useCallback, memo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  recordShopView,
  askAvailability,
  getUserIdFromToken,
  getUserNameFromToken,
  getShopPopularProducts,
  getShopRecommendedProducts,
  getShopReviews,
  createReview,
  CreateReviewResponse
} from "../../../lib/api";
import { ShopDetails, Product, PopularProduct, RecommendedProduct, OwnerReview, ReviewsResponse } from "../../../lib/types";
import { addItem } from "../../../lib/cart";
import { calculateDistance, getDaysSinceUpdate } from "../../../lib/utils";

type ShopReviewsResponse = ReviewsResponse;

export default function ShopDetailsClient({ initialShop, shopId }: { initialShop: ShopDetails, shopId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const userId = getUserIdFromToken();

  // Capture table number from URL query parameter
  const [tableNumber, setTableNumber] = useState<number | null>(null);

  // Inline "Added to cart" confirmation shown right where the user tapped,
  // instead of a blocking alert — keeps the shop page as the source of truth.
  const [addedToast, setAddedToast] = useState<{ productName: string; timestamp: number } | null>(null);
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);

  const showAddedToast = useCallback((productName: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setAddedToast({ productName, timestamp: Date.now() });
    toastTimerRef.current = setTimeout(() => setAddedToast(null), 3500);
  }, []);

  const [shop, setShop] = useState<ShopDetails>(initialShop);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [reviews, setReviews] = useState<OwnerReview[]>([]);
  const [ratingSummary, setRatingSummary] = useState<ShopReviewsResponse['rating_summary'] | null>(null);
  const [popularProducts, setPopularProducts] = useState<PopularProduct[]>([]);
  const [recommendedProducts, setRecommendedProducts] = useState<RecommendedProduct[]>([]);

  // Product clicked from home screen - highlight top-to-bottom (popular -> recommended -> vertical list)
  const [productIdToHighlight, setProductIdToHighlight] = useState<string | null>(null);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(false);
  const [showWriteReview, setShowWriteReview] = useState(false);
  const [writeReviewRating, setWriteReviewRating] = useState(0);
  const [writeReviewComment, setWriteReviewComment] = useState("");
  const [writeReviewSubmitting, setWriteReviewSubmitting] = useState(false);

  // Banner zoom modal state
  const [showBannerZoom, setShowBannerZoom] = useState(false);
  const [zoomScale, setZoomScale] = useState(1);
  const [zoomPos, setZoomPos] = useState({ x: 0, y: 0 });
  const panStart = useRef<{ x: number, y: number } | null>(null);
  const panStartPos = useRef<{ x: number, y: number }>({ x: 0, y: 0 });
  const zoomStateRef = useRef({ scale: 1, pos: { x: 0, y: 0 } });
  const containerRef = useRef<HTMLDivElement>(null);
  const clampScale = (s: number) => Math.max(1, Math.min(4, s));
  const pinchStartDist = useRef<number | null>(null);
  const pinchStartScale = useRef(1);

  const setBannerZoom = (value: number) => {
    const next = clampScale(value);
    const ratio = next / zoomScale;
    setZoomPos(next === 1 ? { x: 0, y: 0 } : { x: zoomPos.x * ratio, y: zoomPos.y * ratio });
    setZoomScale(next);
  };

  useEffect(() => {
    zoomStateRef.current = { scale: zoomScale, pos: zoomPos };
  }, [zoomScale, zoomPos]);

  // Clean up toast timer on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Native wheel handler for zoom modal - optimized to prevent layout thrashing
  useEffect(() => {
    if (!showBannerZoom) return;
    const el = containerRef.current;
    if (!el) return;
    let frameId: number;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      // Use requestAnimationFrame to batch DOM reads/writes
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        const cx = e.clientX - rect.left - rect.width / 2;
        const cy = e.clientY - rect.top - rect.height / 2;
        const { scale, pos } = zoomStateRef.current;
        const delta = e.deltaY > 0 ? -0.25 : 0.25;
        const newScale = Math.max(1, Math.min(4, scale + delta));
        if (newScale === scale) return;
        if (newScale === 1) {
          setZoomScale(1); setZoomPos({ x: 0, y: 0 });
        } else {
          const r = newScale / scale;
          setZoomPos({ x: cx * (1 - r) + pos.x * r, y: cy * (1 - r) + pos.y * r });
          setZoomScale(newScale);
        }
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      cancelAnimationFrame(frameId);
    };
  }, [showBannerZoom]);

  const syncIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const reviewsPageRef = useRef(1);
  const hasMoreReviewsRef = useRef(true);

  // Fade the shop name into the top bar once the banner has scrolled out of view
  const bannerRef = useRef<HTMLDivElement | null>(null);
  const [showBarTitle, setShowBarTitle] = useState(false);

  useEffect(() => {
    const el = bannerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setShowBarTitle(!entry.isIntersecting),
        { rootMargin: "-48px 0px 0px 0px", threshold: 0 } // 48px = height of the sticky top bar
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  

  // Ensure back button always goes to home screen (/) regardless of how user arrived
  // This runs once on mount to set up proper history AND intercept back navigation
useEffect(() => {
  // 1. Set up history stack: [Home, Shop] so back button goes to Home
  // We do this by replacing current entry with home, then pushing shop
  const hasHomeMarker = window.history.state?.tegamiHome === true;
  const hasShopMarker = window.history.state?.tegamiShop === true;

  // CRITICAL: capture the current (shop) URL BEFORE we call replaceState.
  // replaceState(..., "/") mutates window.location immediately, so reading
  // window.location.href afterwards returns "/" instead of the shop URL.
  const shopUrl = window.location.href;

  if (!hasHomeMarker && !hasShopMarker) {
    // First visit to shop page - push home as the previous entry
    window.history.replaceState({ tegamiHome: true }, "", "/");
    window.history.pushState({ tegamiShop: true }, "", shopUrl);
  } else if (hasShopMarker && !hasHomeMarker) {
    // We're on shop page but no home marker - this can happen on direct navigation
    window.history.replaceState({ tegamiHome: true }, "", "/");
    window.history.pushState({ tegamiShop: true }, "", shopUrl);
  }
  // If both markers exist, history is already set up correctly

  // 2. CRITICAL: Handle browser back button / mobile back gesture via popstate
  // When user presses back (browser button, swipe gesture, etc.), popstate fires
  // We intercept it by checking if we're still on shop page after the navigation
  // If so, we force a redirect to home
  let isHandlingPopState = false;

  const handlePopState = () => {
    // Prevent re-entrant calls
    if (isHandlingPopState) return;

    // Check if we're on a shop page
    if (window.location.pathname.startsWith("/shop/")) {
      isHandlingPopState = true;
      // Use replaceState to update the history entry to home, then push
      // This ensures subsequent back buttons also work correctly
      window.history.replaceState({ tegamiHome: true }, "", "/");
      router.push("/");

      // Reset flag after navigation
      setTimeout(() => { isHandlingPopState = false; }, 100);
    }
  };

  // Add listener AFTER a short delay to avoid catching our own pushState
  const timer = setTimeout(() => {
    window.addEventListener("popstate", handlePopState);
  }, 100);

  return () => {
    clearTimeout(timer);
    window.removeEventListener("popstate", handlePopState);
  };
}, [router]);

  useEffect(() => {
    if (!shopId) return;

    recordShopView(shopId).catch(e => console.log("View not recorded", e));

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => console.log("Location denied")
      );
    }

    // Check for productId in URL to highlight
    const urlParams = new URLSearchParams(window.location.search);
    const productIdFromUrl = urlParams.get("highlight");
    if (productIdFromUrl) {
      setProductIdToHighlight(productIdFromUrl);
    }

    // Fetch reviews, popular, and recommended products
    fetchReviews();
    fetchPopularProducts();
    fetchRecommendedProducts();
  }, [shopId]);

  // Capture table number from URL query parameter
  useEffect(() => {
    if (!searchParams) return;
    const tableParam = searchParams.get("table");
    if (tableParam) {
      const tableNum = parseInt(tableParam, 10);
      if (!isNaN(tableNum) && tableNum >= 1) {
        setTableNumber(tableNum);
        // Persist in localStorage so it survives page refreshes during QR session
        if (typeof window !== "undefined") {
          localStorage.setItem(`table_number_${shopId}`, tableParam);
        }
      }
    } else {
      // No table param in URL = direct visit (not from QR scan)
      // Clear any stale table number from previous QR scans
      if (typeof window !== "undefined") {
        localStorage.removeItem(`table_number_${shopId}`);
      }
      setTableNumber(null);
    }
  }, [searchParams, shopId]);

  const fetchReviews = async (page = 1) => {
    try {
      console.log("[ShopDetailsClient] Fetching reviews for shop:", shopId, "page:", page);
      const data = await getShopReviews(shopId, page, 10);
      console.log("[ShopDetailsClient] Reviews response:", data);
      if (data) {
        if (page === 1) {
          setReviews(data.reviews);
          setRatingSummary(data.rating_summary);
          console.log("[ShopDetailsClient] Updated reviews:", data.reviews.length, "rating summary:", data.rating_summary);
        } else {
          setReviews(prev => [...prev, ...data.reviews]);
        }
        hasMoreReviewsRef.current = data.pagination.has_more;
        reviewsPageRef.current = page;
      }
    } catch (e) {
      console.error("Error fetching reviews:", e);
    } finally {
      setReviewsLoading(false);
    }
  };

  const fetchPopularProducts = async () => {
    try {
      const data = await getShopPopularProducts(shopId, 10);
      if (data) setPopularProducts(data);
    } catch (e) {
      console.error("Error fetching popular products:", e);
    }
  };

  const fetchRecommendedProducts = async () => {
    try {
      const data = await getShopRecommendedProducts(shopId, userId || undefined, 10);
      if (data) setRecommendedProducts(data);
    } catch (e) {
      console.error("Error fetching recommended products:", e);
    }
  };

  const loadMoreReviews = () => {
    if (!hasMoreReviewsRef.current || reviewsLoading) return;
    setReviewsLoading(true);
    fetchReviews(reviewsPageRef.current + 1);
  };


  useEffect(() => {
    if (!shopId) return;

    const syncShop = async () => {
      try {
        const { getShopDetails } = await import("../../../lib/api");
        const res = await getShopDetails(shopId);
        setShop((prevShop) => {
          if (JSON.stringify(prevShop) !== JSON.stringify(res.shop)) {
            return res.shop;
          }
          return prevShop;
        });
      } catch (e) {}
    };

    syncShop(); // refresh right away instead of waiting for interval
    // Reduced from 4s to 30s to save CPU/battery - server pushes updates via WebSocket/push notifications instead
    syncIntervalRef.current = setInterval(syncShop, 30000);

    return () => {
      if (syncIntervalRef.current) clearInterval(syncIntervalRef.current);
    };
  }, [shopId]);

  const productsList = shop.products || [];
  const categoryCounts = productsList.reduce((acc, p) => {
    if (p.category) acc[p.category] = (acc[p.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const categoryList = Object.keys(categoryCounts).sort((a, b) => categoryCounts[b] - categoryCounts[a]);
  const categories = ["All", ...categoryList];

  const filteredProducts = (() => {
    const sorted = productsList
      .filter(p => selectedCategory === "All" || p.category === selectedCategory)
      .filter(p => {
        const pName = p.name || (p as any).product_name || "";
        return pName.toLowerCase().includes(searchQuery.toLowerCase());
      });

    // If the clicked product is found in popular or recommended sections (higher up on screen),
    // do NOT reorder the vertical list — top-to-bottom priority means we scroll to the section where
    // it appears first. Only bring it to top of vertical list when it's NOT in popular/recommended.
    const isInPopular = productIdToHighlight && popularProducts.some(p => p._id === productIdToHighlight);
    const isInRecommended = productIdToHighlight && recommendedProducts.some(p => p._id === productIdToHighlight);
    const needsVerticalReorder = productIdToHighlight && !isInPopular && !isInRecommended;

    const reordered = needsVerticalReorder
      ? sorted.sort((a, b) => {
          const aIsHighlighted = (a.id || (a as any)._id || (a as any).product_id) === productIdToHighlight;
          const bIsHighlighted = (b.id || (b as any)._id || (b as any).product_id) === productIdToHighlight;
          if (aIsHighlighted && !bIsHighlighted) return -1;
          if (!aIsHighlighted && bIsHighlighted) return 1;
          return 0;
        })
      : sorted;

    const seen = new Set<any>();
    return reordered.filter((p) => {
      const key = p.id || (p as any)._id || (p as any).product_id;
      if (!key) return true;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  })();

  // Auto-scroll to highlighted product top-to-bottom: popular -> recommended -> vertical list
  const highlightedProductScrolledRef = useRef(false);
  useEffect(() => {
    // Reset ref when a new highlight target arrives
    highlightedProductScrolledRef.current = false;
    if (!productIdToHighlight) return;

    const highlightProduct = (selector: string) => {
      const el = document.querySelector(selector);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        highlightedProductScrolledRef.current = true;
        return true;
      }
      return false;
    };

    // 1. Popular section (topmost)
    if (!highlightProduct(`[data-highlight-carousel="${productIdToHighlight}"]`)) {
      // 2. Recommended section (also rendered as carousel with same attribute)
      if (!highlightProduct(`[data-highlight-carousel="${productIdToHighlight}"]`)) {
        // 3. Vertical scroll list (brought to top by reorder above)
        const el = document.getElementById(`product-${productIdToHighlight}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          highlightedProductScrolledRef.current = true;
        }
      }
    }
  }, [productIdToHighlight, popularProducts, recommendedProducts]);

const distanceText = userLocation ? (
  (() => {
    const dist = calculateDistance(userLocation.lat, userLocation.lng, shop.latitude, shop.longitude);
    return dist < 1 ? `${(dist * 1000).toFixed(0)} m` : `${dist.toFixed(1)} km`;
  })()
) : "-- km";

// Discovery rows only show while browsing (hidden when searching/filtering)
const isBrowsing = searchQuery.trim() === "" && selectedCategory === "All";
// Don't show the same product twice
const recommendedFiltered = recommendedProducts.filter(r => !popularProducts.some(p => p._id === r._id));

  return (
    <div className="min-h-screen bg-[#F6F6F6] pb-20 font-sans">      {/* TOP BAR */}
      <div className="sticky top-0 z-50 bg-white shadow-sm px-2 py-1 flex items-center justify-between">        <button
          onClick={() => {
            // Always go to home screen when back button is pressed
            // This matches the mobile back button behavior
            router.push("/");
          }}
          className="p-2 text-black"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
        </button>

        <div className="flex-1 flex justify-center items-center space-x-1.5 min-w-0">
          <h1
            aria-hidden={!showBarTitle}
            className={`text-[16px] font-bold text-black truncate max-w-[200px] transition-opacity duration-200 ${showBarTitle ? "opacity-100" : "opacity-0"}`}
          >
            {shop.name}
          </h1>        </div>

        <div className="relative">
          <button onClick={() => setShowMenu(!showMenu)} className="p-2 text-black">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"></path></svg>
          </button>
          {showMenu && (
            <div className="absolute right-0 top-10 w-36 bg-white rounded-lg shadow-xl border border-gray-100 z-50 py-1">
              <button onClick={() => { setShowMenu(false); alert("Shop reported."); }} className="w-full text-left px-4 py-2 text-[14px] text-[#B00020] font-semibold hover:bg-red-50">Report Shop</button>
            </div>
          )}
        </div>
      </div>

      {/* INLINE "ADDED TO CART" TOAST — appears right where the user tapped,
           confirms the action without forcing them back to the home screen. */}
      {addedToast && (
        <div
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2 bg-[#6200EE] text-white px-4 py-2.5 rounded-full shadow-xl border border-white/20"
          role="status"
          aria-live="polite"
          style={{
            animation: "avToastSlide 0.35s ease-out forwards",
          }}
        >
          <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
          </svg>
          <p className="text-[13px] font-medium text-black/80 whitespace-nowrap">
            {addedToast.productName} added to cart
          </p>
        </div>
      )}

      {/* MAIN CONTENT */}
      <div className="max-w-7xl mx-auto px-3 pt-3 pb-6 md:px-8 md:pt-4 space-y-2.5 md:space-y-4">
        {/* HERO BANNER */}
        <div
          ref={bannerRef}
          className="relative w-full h-[170px] md:h-[240px] rounded-[20px] overflow-hidden shadow-md cursor-pointer"
          onClick={() => shop.cover_image_original_url && setShowBannerZoom(true)}
        >    {shop.cover_image_url ? (
      <img
        src={shop.cover_image_url}
        alt={`${shop.name} cover`}
        className="absolute inset-0 w-full h-full object-cover"
      />
    ) : (
      <div className="absolute inset-0 bg-gradient-to-br from-[#6200EE] to-[#3700B3]">
        <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full bg-white/10" />
      </div>
    )}

    {/* Scrim for text readability */}
    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/15 to-black/75" />

    {/* Content pinned to the bottom */}
    <div className="absolute bottom-0 left-0 right-0 p-4 md:p-6 flex flex-col gap-2.5">
      <div className="flex items-center gap-2 min-w-0">
        <h2 className="text-[22px] md:text-3xl font-bold text-white truncate">{shop.name}</h2>
        {shop.pickups && shop.pickups >= 3 && (
          <span className="inline-flex items-center gap-1 bg-[#10B981] text-white text-[10px] font-bold px-2 py-[3px] rounded-full whitespace-nowrap shrink-0">
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
            Verified
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <BannerChip icon={<svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>}>
          {distanceText}
        </BannerChip>

        {shop.rating && shop.rating > 0 && (
          <BannerChip icon={<svg className="w-3.5 h-3.5 text-[#FFB300]" fill="currentColor" viewBox="0 0 20 20"><path d={STAR_PATH} /></svg>}>
            {shop.rating.toFixed(1)} ({shop.review_count ?? 0})
          </BannerChip>
        )}

        {shop.pickups && shop.pickups > 0 && (
          <BannerChip icon={<svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" /></svg>}>
            {shop.pickups} pickups
          </BannerChip>
        )}
      </div>
    </div>
  </div>

  {/* BANNER ZOOM MODAL */}
  {showBannerZoom && shop.cover_image_original_url && (
    <div
      className="fixed inset-0 z-[200] bg-black/95 flex flex-col items-center justify-center touch-none select-none"
      onTouchStart={(e) => {
        if (e.touches.length === 2) {
          pinchStartDist.current = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          pinchStartScale.current = zoomScale;
          panStart.current = null;
        } else if (e.touches.length === 1 && zoomScale > 1) {
          panStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
          panStartPos.current = { ...zoomPos };
        }
      }}
      onTouchMove={(e) => {
        if (e.touches.length === 2 && pinchStartDist.current) {
          const dist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          setBannerZoom(pinchStartScale.current * (dist / pinchStartDist.current));
        } else if (e.touches.length === 1 && panStart.current && zoomScale > 1) {
          const dx = e.touches[0].clientX - panStart.current.x;
          const dy = e.touches[0].clientY - panStart.current.y;
          setZoomPos({ x: panStartPos.current.x + dx, y: panStartPos.current.y + dy });
        }
      }}
      onTouchEnd={() => {
        pinchStartDist.current = null;
        panStart.current = null;
      }}
    >
      {/* Header / Close */}
      <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-50 bg-gradient-to-b from-black/80 to-transparent">
        <span className="text-white text-sm font-bold">
          {shop.name} - Cover Banner
        </span>
        <button
          onClick={() => { setShowBannerZoom(false); setZoomScale(1); setZoomPos({ x: 0, y: 0 }); }}
          className="w-10 h-10 bg-black/50 text-white rounded-full flex items-center justify-center"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
        </button>
      </div>

      {/* Image Container (pan / wheel / drag) */}
      <div
        ref={containerRef}
        className={`relative w-full h-full max-w-4xl flex items-center justify-center overflow-hidden ${zoomScale > 1 ? 'cursor-grab' : ''}`}
        onMouseDown={(e) => {
          if (zoomScale > 1) {
            panStart.current = { x: e.clientX, y: e.clientY };
            panStartPos.current = { ...zoomPos };
          }
        }}
        onMouseMove={(e) => {
          if (panStart.current && zoomScale > 1) {
            const dx = e.clientX - panStart.current.x;
            const dy = e.clientY - panStart.current.y;
            setZoomPos({ x: panStartPos.current.x + dx, y: panStartPos.current.y + dy });
          }
        }}
        onMouseUp={() => { panStart.current = null; }}
        onMouseLeave={() => { panStart.current = null; }}
      >
        <img
          src={shop.cover_image_original_url}
          alt={`${shop.name} cover full`}
          onDoubleClick={() => setBannerZoom(zoomScale > 1 ? 1 : 2.5)}
          className="max-w-full max-h-full object-contain transition-transform duration-100 ease-out"
          style={{ transform: `translate(${zoomPos.x}px, ${zoomPos.y}px) scale(${zoomScale})` }}
          draggable={false}
          onClick={(e) => e.stopPropagation()}
        />
      </div>

      {/* Zoom controls */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-black/60 text-white rounded-full px-3 py-2">
        <button onClick={() => setBannerZoom(zoomScale - 0.5)} disabled={zoomScale <= 1} className="w-10 h-10 text-2xl disabled:opacity-40" aria-label="Zoom out">−</button>
        <span className="text-xs w-12 text-center">{Math.round(zoomScale * 100)}%</span>
        <button onClick={() => setBannerZoom(zoomScale + 0.5)} disabled={zoomScale >= 4} className="w-10 h-10 text-2xl disabled:opacity-40" aria-label="Zoom in">+</button>
      </div>
    </div>
  )}

  {/* ABOUT CARD */}
  {shop.description && (
    <AboutCard description={shop.description} phone={shop.mobile_number} />
  )}

  {/* RATINGS & REVIEWS (compact row -> opens sheet) */}
  <ReviewsSection
    ratingSummary={ratingSummary}
    reviews={reviews}
    reviewsLoading={reviewsLoading}
    hasMore={hasMoreReviewsRef.current}
    onLoadMore={loadMoreReviews}
    userId={userId}
    setShowWriteReview={setShowWriteReview}
  />

  {/* SEARCH BAR */}
  <div className="bg-white border border-[#E5E7EB] rounded-full px-4 h-[44px] flex items-center">
    <svg className="w-5 h-5 text-black mr-2 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
    <input
      type="text"
      placeholder="Search in shop..."
      aria-label="Search in shop"
      className="bg-transparent w-full outline-none text-[14px] text-black placeholder-gray-500"
      value={searchQuery}
      onChange={(e) => setSearchQuery(e.target.value)}
    />
    {searchQuery && (
      <button onClick={() => setSearchQuery("")} className="p-1" aria-label="Clear search">
        <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
      </button>
    )}
  </div>

  {/* CATEGORIES */}
  <div className="flex overflow-x-auto no-scrollbar gap-2 pb-1">
    {categories.map((cat) => (
      <button
        key={cat}
        onClick={() => setSelectedCategory(cat)}
        className={`px-3.5 py-2 rounded-full text-[13px] font-medium whitespace-nowrap border transition-colors ${
          selectedCategory === cat
            ? 'bg-[#6200EE] text-white border-transparent'
            : 'bg-white text-[#121212] border-[#E0E0E0]'
        }`}
      >
        {cat}
      </button>
    ))}
  </div>

  {/* DISCOVERY ROWS - only while browsing */}
  {isBrowsing && popularProducts.length > 0 && (
    <ProductCarousel
      title="Popular This Week"
      subtitle="Most viewed & purchased by customers"
      products={popularProducts}
      shop={shop}
      userId={userId}
      shopId={shopId}
      tableNumber={tableNumber || undefined}
      highlightId={productIdToHighlight || undefined}
      onAdded={showAddedToast}
    />
  )}
  {isBrowsing && recommendedFiltered.length > 0 && (
    <ProductCarousel
      title="Recommended for You"
      subtitle="Based on your browsing & trends"
      products={recommendedFiltered}
      shop={shop}
      userId={userId}
      shopId={shopId}
      tableNumber={tableNumber || undefined}
      highlightId={productIdToHighlight || undefined}
      onAdded={showAddedToast}
    />
  )}

  {/* WRITE REVIEW MODAL */}
  <WriteReviewModal
    isOpen={showWriteReview}
    onClose={() => setShowWriteReview(false)}
    shopId={shopId}
    userId={userId}
    onSubmit={async () => {
      console.log("[ShopDetailsClient] Review submitted, refreshing reviews...");
      // Backend needs time to propagate the new review - retry with increasing delays
      const maxRetries = 5;
      let attempts = 0;
      const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

      while (attempts < maxRetries) {
        await delay(500 + attempts * 500); // 500ms, 1000ms, 1500ms, 2000ms, 2500ms
        const data = await getShopReviews(shopId, 1, 10);
        console.log(`[ShopDetailsClient] Retry ${attempts + 1}: Reviews response:`, data);
        if (data && data.reviews && data.reviews.some(r => r.user_id === userId)) {          // Reviews are now visible, update state
          setReviews(data.reviews);
          setRatingSummary(data.rating_summary);
          hasMoreReviewsRef.current = data.pagination.has_more;
          reviewsPageRef.current = 1;
          console.log("[ShopDetailsClient] Reviews updated after retry:", data.reviews.length);
          break;
        }
        attempts++;
      }
      // Final fallback - just fetch normally
      if (attempts >= maxRetries) {
        fetchReviews(1);
      }
    }}
  />

  {/* PRODUCT GRID - Staggered height with natural vertical flow */}
  {filteredProducts.length === 0 ? (
    <div className="text-center py-16 text-[#757575]">
      {searchQuery ? `No items match '${searchQuery}'` : "No items found."}
    </div>
  ) : (
    <>
      {/* BROWSE ALL PRODUCTS HEADING */}
      <div className="px-4 mb-3">
        <h3 className="text-[16px] font-medium text-[#121212]">Browse All Products</h3>
      </div>

      {/* Mobile Staggered Grid (2 columns, interleaved for natural vertical flow) */}
      <div className="flex sm:hidden gap-3 items-start">
        <div className="flex-1 flex flex-col gap-3">
          {filteredProducts.filter((_, i) => i % 2 === 0).map((product) => (
            <div key={product.id} id={`product-${product.id}`}>
              <ShopProductCard
                product={product}
                shop={shop}
                userId={userId}
                shopId={shopId}
                tableNumber={tableNumber || undefined}
                variant={product.category === "Fashion" ? "fashion" : "default"}
                isHighlighted={!!productIdToHighlight && (product.id || (product as any)._id || (product as any).product_id) === productIdToHighlight}
                onAdded={showAddedToast}
              />
            </div>
          ))}
        </div>
        <div className="flex-1 flex flex-col gap-3">
          {filteredProducts.filter((_, i) => i % 2 !== 0).map((product) => (
            <div key={product.id} id={`product-${product.id}`}>
              <ShopProductCard
                product={product}
                shop={shop}
                userId={userId}
                shopId={shopId}
                tableNumber={tableNumber || undefined}
                variant={product.category === "Fashion" ? "fashion" : "default"}
                isHighlighted={!!productIdToHighlight && (product.id || (product as any)._id || (product as any).product_id) === productIdToHighlight}
                onAdded={showAddedToast}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Tablet/Desktop Grid (Flexible columns, natural flow) */}
      <div className="hidden sm:grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4 md:gap-5 items-start">
        {filteredProducts.map((product) => (
          <div key={product.id} id={`product-${product.id}`}>
            <ShopProductCard
              product={product}
              shop={shop}
              userId={userId}
              shopId={shopId}
              tableNumber={tableNumber || undefined}
              variant={product.category === "Fashion" ? "fashion" : "default"}
              isHighlighted={!!productIdToHighlight && (product.id || (product as any)._id || (product as any).product_id) === productIdToHighlight}
              onAdded={showAddedToast}
            />
          </div>
        ))}
      </div>
    </>
  )}
</div>
      </div>
  );
}

const STAR_PATH = "M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z";

function StarIcon({ filled, empty = "#E5E7EB", className = "w-4 h-4" }: { filled: boolean; empty?: string; className?: string }) {
  return (
    <svg className={className} fill={filled ? "#FFB300" : empty} viewBox="0 0 20 20">
      <path d={STAR_PATH} />
    </svg>
  );
}

// Single-line translucent chip used inside the banner
function BannerChip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 bg-black/45 text-white text-xs md:text-sm font-semibold px-2.5 py-1.5 rounded-full whitespace-nowrap">
      {icon}
      {children}
    </span>
  );
}

// --- ABOUT CARD COMPONENT ---
function AboutCard({ description, phone }: { description: string, phone?: string }) {
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);
  const textRef = useRef<HTMLParagraphElement>(null);

  // Only show "More" when the one-line text is actually cut off
  useEffect(() => {
    const el = textRef.current;
    if (!el || expanded) return;
    const check = () => setOverflowing(el.scrollWidth > el.clientWidth);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [description, expanded]);

  return (
    <div className="bg-white rounded-[16px] border border-[#E5E7EB] shadow-sm px-4 py-3">
      <div className="flex justify-between items-center mb-1.5 gap-3">
        <h3 className="text-[10px] font-semibold text-[#757575] tracking-[0.8px] uppercase">About This Shop</h3>
        {phone && (
          <a href={`tel:${phone}`} className="text-[#6200EE] text-[13px] font-semibold flex items-center hover:underline shrink-0">
            <svg className="w-3.5 h-3.5 mr-1" fill="currentColor" viewBox="0 0 20 20"><path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" /></svg>
            {phone}
          </a>
        )}
      </div>

      {expanded ? (
        <p className="text-[13px] leading-[18px] text-[#121212] break-words">
          {description}{" "}
          <button onClick={() => setExpanded(false)} className="text-[#6200EE] font-semibold hover:underline">Less</button>
        </p>
      ) : (
        <div className="flex items-baseline gap-1">
          <p ref={textRef} className="text-[13px] leading-[18px] text-[#121212] truncate min-w-0 flex-1">
            {description}
          </p>
          {overflowing && (
            <button onClick={() => setExpanded(true)} className="text-[#6200EE] text-[13px] font-semibold hover:underline shrink-0">
              More
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// --- REVIEWS SECTION ---
function ReviewsSection({
  ratingSummary,
  reviews,
  reviewsLoading,
  hasMore,
  onLoadMore,
  userId,
  setShowWriteReview
}: {
  ratingSummary: ShopReviewsResponse['rating_summary'] | null;
  reviews: OwnerReview[];
  reviewsLoading: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
  userId: string | null;
  setShowWriteReview: (value: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const total = ratingSummary?.total_reviews ?? 0;
  const hasReviews = total > 0;
  const hasReviewed = !!userId && reviews.some(r => r.user_id === userId);

  // Lock page scroll while the sheet is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  return (
    <>
      {/* Compact entry row */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full bg-white rounded-[16px] border border-[#E5E7EB] shadow-sm px-4 py-2.5 flex items-center gap-2.5 text-left hover:bg-[#FAFAFA] transition-colors"
      >
        <StarIcon filled className="w-[22px] h-[22px] shrink-0" />
        <div className="flex-1 min-w-0">
          {reviewsLoading && !ratingSummary ? (
            <>
              <p className="text-sm font-bold text-[#121212]">Ratings & Reviews</p>
              <p className="text-xs text-[#757575]">Loading…</p>
            </>
          ) : hasReviews && ratingSummary ? (
            <>
              <p className="text-sm font-bold text-[#121212] truncate">
                {ratingSummary.average_rating.toFixed(1)} · {total} {total === 1 ? "review" : "reviews"}
              </p>
              <p className="text-xs text-[#757575] truncate">Read or write a review</p>
            </>
          ) : (
            <>
              <p className="text-sm font-bold text-[#121212]">No reviews yet</p>
              <p className="text-xs text-[#757575] truncate">Be the first to share your experience</p>
            </>
          )}
        </div>
        <svg className="w-5 h-5 text-[#757575] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
      </button>

      {/* Reviews sheet */}
      {open && (
        <div className="fixed inset-0 z-[55] flex items-end md:items-center justify-center bg-black/50" onClick={() => setOpen(false)}>
          <div
            className="bg-white w-full md:max-w-2xl max-h-[88vh] rounded-t-[24px] md:rounded-[20px] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 md:px-6 pt-4 pb-2 shrink-0">
              <h3 className="text-lg font-bold text-[#121212]">Customer Reviews</h3>
              <button onClick={() => setOpen(false)} className="p-1 text-[#757575] hover:text-[#121212]" aria-label="Close">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
              </button>
            </div>

            <div className="overflow-y-auto overscroll-contain px-4 md:px-6 pb-4 space-y-2">
              {/* Write review - always at the top */}
              {userId ? (
                !hasReviewed && (
                  <button
                    onClick={() => setShowWriteReview(true)}
                    className="w-full bg-[#6200EE] text-white py-2.5 rounded-full text-sm font-bold hover:bg-[#5200D0] transition-colors"
                  >
                    Write a Review
                  </button>
                )
              ) : (
                <button
                  onClick={() => {
                    const currentUrl = window.location.pathname + window.location.search;
                    window.location.href = `/login?callbackUrl=${encodeURIComponent(currentUrl)}`;
                  }}
                  className="w-full bg-[#6200EE] text-white py-2.5 rounded-full text-sm font-bold hover:bg-[#5200D0] transition-colors"
                >
                  Login to Write a Review
                </button>
              )}

              {/* Rating summary */}
              {hasReviews && ratingSummary && (
                <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 p-4 bg-[#F5F5F0] rounded-[16px]">
                  <div className="flex flex-col items-center sm:items-start shrink-0">
                    <p className="text-4xl font-bold text-[#121212] leading-none">{ratingSummary.average_rating.toFixed(1)}</p>
                    <div className="flex items-center gap-1 mt-1">
                      {[...Array(5)].map((_, i) => (
                        <StarIcon key={i} filled={i < Math.round(ratingSummary.average_rating)} className="w-4 h-4" />
                      ))}
                    </div>
                    <p className="text-xs text-[#757575] mt-1">{total} {total === 1 ? "review" : "reviews"}</p>
                  </div>
                  <div className="flex-1 flex flex-col gap-1.5 justify-center">
                    {([5, 4, 3, 2, 1] as const).map((star) => {
                      const pct = ratingSummary.distribution[star] ? (ratingSummary.distribution[star] / total) * 100 : 0;
                      return (
                        <div key={star} className="flex items-center gap-2">
                          <span className="w-4 text-right text-xs text-[#757575]">{star}</span>
                          <StarIcon filled className="w-3.5 h-3.5 shrink-0" />
                          <div className="flex-1 h-2 bg-[#E5E7EB] rounded-full overflow-hidden">
                            <div className="h-full bg-[#FFB300] rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="w-10 text-right text-xs text-[#757575]">{Math.round(pct)}%</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Reviews list */}
              {reviews.length > 0 ? (
                reviews.map((review) => <ReviewCard key={review._id} review={review} />)
              ) : reviewsLoading ? (
                <div className="flex justify-center py-6">
                  <div className="w-6 h-6 border-2 border-[#6200EE] border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : (
                <p className="text-sm text-[#757575] py-4">No reviews yet. Be the first to share your experience!</p>
              )}

              {hasMore && reviews.length > 0 && (
                <button
                  onClick={onLoadMore}
                  disabled={reviewsLoading}
                  className="w-full py-2 text-sm font-bold text-[#6200EE] hover:underline disabled:opacity-50"
                >
                  {reviewsLoading ? "Loading..." : "Load more reviews"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ReviewCard({ review }: { review: OwnerReview }) {
  const formatDate = (dateStr: string) => {
  try {
    // Server sends UTC without a zone marker; add one so the browser converts to local time
    const iso = /[zZ]|[+-]\d{2}:?\d{2}$/.test(dateStr) ? dateStr : dateStr.replace(" ", "T") + "Z";
    const date = new Date(iso);
    if (isNaN(date.getTime())) return dateStr;
    return date.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
  } catch {
    return dateStr;
  }
};

  return (
    <div className="border border-[#E5E7EB] rounded-[12px] p-3 mb-2">
      <div className="flex items-start justify-between gap-2 mb-1">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-semibold text-[#121212] truncate">{review.user_name}</span>
            <div className="flex items-center gap-0.5">
              {[...Array(5)].map((_, i) => (
                <svg key={i} className="w-4 h-4" fill={i < review.rating ? "#FFB300" : "#E5E7EB"} viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
              ))}
            </div>
          </div>
          <p className="text-xs text-[#757575]">{formatDate(review.created_at)}</p>
        </div>
        {review.owner_responded && (
          <span className="bg-[#059669]/10 text-[#059669] text-xs font-semibold px-2 py-0.5 rounded-full shrink-0">Owner Replied</span>
        )}
      </div>

      {review.comment && (
        <p className="text-[13px] text-[#121212] leading-relaxed mb-2">{review.comment}</p>
      )}

      {review.photos.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1 mb-2">
          {review.photos.map((photo, idx) => (
            <img
              key={idx}
              src={photo}
              alt={`Review photo ${idx + 1}`}
              className="w-20 h-20 object-cover rounded-[8px] flex-shrink-0"
              loading="lazy"
            />
          ))}
        </div>
      )}

      {review.owner_response && (
        <div className="bg-[#F3E8FF] rounded-[10px] p-2 mt-2 border border-[#E9D5FF]">
          <div className="flex items-center gap-1.5 mb-1">
            <svg className="w-4 h-4 text-[#7C3AED]" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10.894 2.553a4.998 4.998 0 00-1.788 0 4.998 4.998 0 000 7.071l5.147 5.146a1 1 0 001.414-1.414l-4.83-4.83a2.997 2.997 0 010-4.243l4.83-4.83a1 1 0 10-1.414-1.414l-5.146 5.146z" clipRule="evenodd" /></svg>
            <span className="text-xs font-semibold text-[#7C3AED] uppercase tracking-wide">Owner Response</span>
          </div>
          <p className="text-[13px] text-[#4C1D95] leading-relaxed">{review.owner_response.text}</p>
          <p className="text-xs text-[#7C3AED]/70 mt-1">{formatDate(review.owner_response.created_at)}</p>
        </div>
      )}
    </div>
  );
}

// Write Review Modal
function WriteReviewModal({ isOpen, onClose, shopId, userId, onSubmit }: {
  isOpen: boolean;
  onClose: () => void;
  shopId: string;
  userId: string | null;
  onSubmit: () => Promise<void> | void;
}) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (!userId) {
      setError("Please log in to write a review");
      return;
    }
    if (rating === 0) {
      setError("Please select a rating");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const review = {
        user_id: userId,
        user_name: getUserNameFromToken() || "Customer",
        rating,
        comment,
        photos: []
      };
      console.log("[WriteReviewModal] Submitting review:", review);
      const result = await createReview(shopId, review);
      console.log("[WriteReviewModal] Create review response:", result);
      // Type guard: result can be OwnerReview | CreateReviewResponse | null
      if (!result) {
        setError("Failed to submit review. Please try again.");
        return;
      }

      // Check for success object with success: true
      if ('success' in result && result.success === true) {
        onSubmit();
        onClose();
        return;
      }

      // Check for review object (has _id)
      if ('_id' in result) {
        onSubmit();
        onClose();
        return;
      }

      // Check for error object with detail
      if ('success' in result && result.success === false && result.detail) {
        const errorMsg = typeof result.detail === 'string' ? result.detail : JSON.stringify(result.detail);
        console.log("[WriteReviewModal] Error detail:", errorMsg);
        // If user already reviewed, we should still refresh to show their review
        if (errorMsg.toLowerCase().includes("already") || errorMsg.toLowerCase().includes("duplicate")) {
          onSubmit(); // Refresh reviews to show the existing one
          onClose();
        } else {
          setError(errorMsg);
        }
        return;
      }

      // If we got here, it's an unexpected response
      setError("Failed to submit review. Please try again.");
    } catch (e) {
      console.error("createReview failed:", e);
      const msg = e instanceof Error && e.message ? e.message : "";
      if (msg.toLowerCase().includes("already")) {
        // Review already exists on the server: refresh the list so it shows up
        onSubmit();
        onClose();
      } else {
        setError(msg || "Failed to submit review. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50">
  <div className="bg-white rounded-[20px] max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-[#121212]">Write a Review</h3>
          <button onClick={onClose} className="text-[#757575] hover:text-[#121212]">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-[8px] mb-4 text-sm">
            {error}
          </div>
        )}

        <div className="mb-4">
          <label className="block text-sm font-medium text-[#121212] mb-2">Your Rating</label>
          <div className="flex items-center gap-1.5">
  {[1, 2, 3, 4, 5].map((star) => (
    <button
      key={star}
      type="button"
      onClick={() => { setRating(star); setError(""); }}
      className="p-0.5"
      aria-label={`${star} stars`}
    >
      <StarIcon filled={star <= rating} empty="#BDBDBD" className="w-9 h-9" />
    </button>
  ))}
</div>
<p className="text-xs text-[#757575] mt-1">
  {rating === 0 ? "Tap a star to rate" : ["", "Poor", "Fair", "Good", "Very good", "Excellent"][rating]}
</p>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-[#121212] mb-2">Your Comment (optional)</label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={4}
            className="w-full px-4 py-2 border border-[#E5E7EB] rounded-[12px] text-[#121212] placeholder-[#757575] focus:outline-none focus:border-[#6200EE] focus:ring-1 focus:ring-[#6200EE]"
            placeholder="Share your experience..."
          />
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={submitting}
            className="flex-1 py-2.5 px-4 border border-[#E5E7EB] rounded-full text-sm font-semibold text-[#757575] hover:bg-[#F5F5F0] transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting || rating === 0}
            className="flex-1 py-2.5 px-4 bg-[#6200EE] text-white rounded-full text-sm font-semibold hover:bg-[#5200D0] transition-colors disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit Review"}
          </button>
        </div>
      </div>
    </div>
  );
}

// --- PRODUCT CAROUSEL ---
function ProductCarousel({
  title,
  subtitle,
  products,
  shop,
  userId,
  shopId,
  tableNumber,
  highlightId,
  onAdded
}: {
  title: string;
  subtitle: string;
  products: (PopularProduct | RecommendedProduct)[];
  shop: ShopDetails;
  userId: string | null;
  shopId: string;
  tableNumber?: number;
  highlightId?: string;
  onAdded?: (productName: string) => void;
}) {
  const [scrollPos, setScrollPos] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const carouselItemRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const scrollLeft = () => {
    containerRef.current?.scrollBy({ left: -280, behavior: 'smooth' });
  };

  const scrollRight = () => {
    containerRef.current?.scrollBy({ left: 280, behavior: 'smooth' });
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    setScrollPos(e.currentTarget.scrollLeft);
  };

  const canScrollLeft = scrollPos > 10;
  const canScrollRight = containerRef.current
    ? scrollPos < containerRef.current.scrollWidth - containerRef.current.clientWidth - 10
    : false;

  return (
    <div>
  <div className="flex items-center justify-between mb-2.5">
        <div>
          <h3 className="text-base md:text-xl font-bold text-[#121212]">{title}</h3>
          <p className="text-sm text-[#757575]">{subtitle}</p>
        </div>
      </div>

      <div className="relative">
        <div
          ref={containerRef}
          className="flex gap-3 overflow-x-auto no-scrollbar pb-1"
          onScroll={handleScroll}
        >
          {products.map((product) => (
            <div
              key={product._id}
              className="flex-shrink-0 w-[180px]"
              ref={el => {
                if (el) carouselItemRefs.current.set(product._id, el);
                else carouselItemRefs.current.delete(product._id);
              }}
              data-highlight-carousel={product._id === highlightId ? product._id : undefined}
            >
              <ProductCarouselCard
                product={product}
                shop={shop}
                userId={userId}
                shopId={shopId}
                tableNumber={tableNumber}
                isHighlighted={product._id === highlightId}
                onAdded={onAdded}
              />
            </div>
          ))}
        </div>

        {/* Scroll indicators */}
        {canScrollLeft && (
          <button
            onClick={scrollLeft}
            className="absolute left-0 top-1/2 -translate-y-1/2 -ml-3 md:-ml-4 w-8 h-8 md:w-10 md:h-10 bg-white/95 backdrop-blur rounded-full shadow-lg hidden md:flex items-center justify-center z-10 hover:bg-white transition-colors"
            aria-label="Scroll left"
          >
            <svg className="w-5 h-5 md:w-6 md:h-6 text-[#6200EE]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
          </button>
        )}
        {canScrollRight && (
          <button
            onClick={scrollRight}
            className="absolute right-0 top-1/2 -translate-y-1/2 -mr-3 md:-mr-4 w-8 h-8 md:w-10 md:h-10 bg-white/95 backdrop-blur rounded-full shadow-lg hidden md:flex items-center justify-center z-10 hover:bg-white transition-colors"
            aria-label="Scroll right"
          >
            <svg className="w-5 h-5 md:w-6 md:h-6 text-[#6200EE]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
          </button>
        )}
      </div>
    </div>
  );
}

function ProductCarouselCardComponent({
  product,
  shop,
  userId,
  shopId,
  tableNumber,
  isHighlighted = false,
  onAdded
}: {
  product: PopularProduct | RecommendedProduct;
  shop: ShopDetails;
  userId: string | null;
  shopId: string;
  tableNumber?: number;
  isHighlighted?: boolean;
  onAdded?: (productName: string) => void;
}) {
  const carouselRingRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [showZoomedImage, setShowZoomedImage] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [zoomScale, setZoomScale] = useState(1);
  const [zoomPos, setZoomPos] = useState({ x: 0, y: 0 });

  const allImages = [
    product.imageUrl,
    ...(product.images || []).filter(img => img !== product.imageUrl && img)
  ].filter(Boolean) as string[];

  const hasMultipleImages = allImages.length > 1;
  const currentlyOnSale = product.isOnSale && product.saleEndDate && new Date(product.saleEndDate) > new Date();

  // Live product from the shop list, so state matches the main grid
  const fullProduct =
    (shop.products || []).find(p => p.id === product._id || (p as any)._id === product._id) ??
    (shop.products || []).find(p =>
      (p.name || (p as any).product_name || "").trim().toLowerCase() === (product.product_name || "").trim().toLowerCase()
    );
  const pId = fullProduct?.id || product._id;

  // Fashion gets 4:5 portrait in horizontal carousel, others square
  const isFashion = fullProduct?.category === "Fashion";
  const imageHeight = isFashion ? "h-[200px]" : "h-[150px]";

  const daysSinceUpdate = fullProduct ? getDaysSinceUpdate(fullProduct.last_updated) : -1;
  const isOutOfStock = fullProduct ? !fullProduct.inStock : false;
  const isStale = !!fullProduct && !isOutOfStock && daysSinceUpdate >= 3;
  const showNotifyButton = isOutOfStock || isStale;

  const [lastAsked, setLastAsked] = useState<number>(0);
  useEffect(() => {
    const prefs = localStorage.getItem(`ask_cooldown_${pId}`);
    if (prefs) setLastAsked(parseInt(prefs));
  }, [pId]);

  const millisSinceAsked = fullProduct?.last_asked_at ? new Date().getTime() - new Date(fullProduct.last_asked_at).getTime() : -1;
  const askedByAnyone = millisSinceAsked >= 0 && millisSinceAsked < 5 * 60 * 60 * 1000;
  const canAsk = (new Date().getTime() - lastAsked > 5 * 60 * 60 * 1000) && !askedByAnyone;

  const handleAddToCart = () => {
    if (!userId) {
      // Preserve current URL with shopId and table parameter for redirect after login
      const currentUrl = window.location.pathname + window.location.search;
      router.replace(`/login?callbackUrl=${encodeURIComponent(currentUrl)}`);
      return;
    }
    const pName = fullProduct?.name || product.product_name;
    addItem(userId, (fullProduct ?? product) as unknown as Product, shop._id || shopId, shop.name, shop.latitude, shop.longitude, shop.pickups, shop.reports, tableNumber || undefined);

    // Notify the home page cart dock to refresh, so the count stays in sync
    // even before the customer navigates back to the home screen.
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('av:cart-updated'));
    }

    // Inline confirmation right here on the shop page — no blocking alert.
    onAdded?.(pName);
  };

  const handleAskAvailability = async () => {
    if (!userId) {
      // Preserve current URL with shopId and table parameter for redirect after login
      const currentUrl = window.location.pathname + window.location.search;
      router.replace(`/login?callbackUrl=${encodeURIComponent(currentUrl)}`);
      return;
    }
    if (!canAsk) return;
    try {
      const success = await askAvailability(pId, userId);
      if (success) {
        const now = new Date().getTime();
        setLastAsked(now);
        localStorage.setItem(`ask_cooldown_${pId}`, now.toString());
        alert("Request sent! Owner notified.");
      } else {
        alert("Failed to send request. The server rejected it.");
      }
    } catch {
      alert("Failed to send request.");
    }
  };

  return (
    <>
      <div className={`bg-white rounded-[16px] shadow-sm overflow-hidden flex flex-col h-full relative ${isHighlighted ? 'ring-2 ring-[#6200EE]/60 animate-highlight-pulse outline-none' : 'border border-[#E0E0E0]/50'}`} ref={carouselRingRef}>
  {/* IMAGE AREA */}
  <div
    className={`${imageHeight} relative p-1 bg-white flex justify-center items-center cursor-pointer overflow-hidden`}
          onClick={() => setShowZoomedImage(true)}
        >
          <img
            src={allImages[currentImageIndex]}
            alt={product.product_name}
            className={`object-contain w-full h-full transition-opacity ${isOutOfStock ? 'opacity-60' : 'opacity-100'}`}          />

          {/* Badges */}
          <div className="absolute top-2 right-2 bg-[#03DAC5] rounded-full px-2 py-0.5 text-[9px] font-bold text-black shadow-sm pointer-events-none">
            +3 coins
          </div>

          {currentlyOnSale ? (
            <div className="absolute top-0 left-0 bg-[#D32F2F] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-br-lg pointer-events-none">SALE</div>
          ) : isOutOfStock ? (
            <div className="absolute top-2 left-2 bg-[#B00020] text-white text-[9px] font-bold px-1.5 py-0.5 rounded pointer-events-none">SOLD OUT</div>
          ) : null}

          {/* Dots for multiple images */}
          {hasMultipleImages && (
            <div className="absolute bottom-1.5 bg-black/35 rounded-lg px-1.5 py-0.5 flex gap-1 pointer-events-none">
              {allImages.map((_, idx) => (
                <div key={idx} className={`w-1.5 h-1.5 rounded-full ${idx === currentImageIndex ? 'bg-white' : 'bg-white/50'}`} />
              ))}
            </div>
          )}
        </div>

        <div className="w-full h-[1px] bg-[#EEEEEE]"></div>

        {/* DETAILS AREA */}
        <div className="p-3 flex flex-col flex-grow">
          <p className="text-[13px] font-semibold text-[#121212] line-clamp-2 leading-tight min-h-[33px]">{product.product_name}</p>
<p className="text-[11px] text-[#757575] mt-0.5">{product.unit?.replace("_", " ") || ""}</p>

<div className="flex items-center mt-1 space-x-1.5">
  {currentlyOnSale && product.salePrice ? (
    <>
      <span className="text-[13px] font-bold text-[#121212]">₹{product.salePrice}</span>
      <span className="text-[11px] text-[#757575] line-through">₹{product.price}</span>
    </>
  ) : (
    <span className="text-[13px] font-bold text-[#121212]">₹{product.price}</span>
  )}
</div>

{currentlyOnSale && product.saleDescription && (
  <p className="text-[11px] font-medium text-[#6200EE] line-clamp-1 mt-0.5">{product.saleDescription}</p>
)}

          {!isOutOfStock && daysSinceUpdate >= 0 && (
            <p className="text-[10px] text-[#4CAF50] mt-1">
              Updated {daysSinceUpdate === 0 ? "today" : `${daysSinceUpdate} days ago`}
            </p>
          )}

          <div className="mt-auto pt-2">
            {showNotifyButton ? (
              <button
                onClick={handleAskAvailability}
                disabled={!canAsk}
                className={`w-full h-[32px] rounded-[4px] text-[11px] font-bold border transition-colors ${
                  canAsk
                    ? 'border-[#6200EE] text-[#6200EE] bg-[#F5F5F5] hover:bg-purple-50'
                    : 'border-gray-400 text-gray-400 bg-[#F0F0F0]'
                }`}
              >
                {canAsk ? "Notify Me" : "Sent"}
              </button>
            ) : (
              <button
                onClick={handleAddToCart}
                className="w-full h-[32px] rounded-[4px] text-[12px] font-bold border border-[#6200EE] text-[#6200EE] bg-transparent hover:bg-purple-50 transition-colors"
              >
                ADD
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ZOOM MODAL */}
      {showZoomedImage && (
        <div
          className="fixed inset-0 z-[200] bg-black/95 flex flex-col items-center justify-center touch-none select-none"
          onTouchStart={(e) => {
            if (e.touches.length === 2) {
              // Pinch handling would go here
            }
          }}
        >
          <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-50 bg-gradient-to-b from-black/80 to-transparent">
            <span className="text-white text-sm font-bold">
              {hasMultipleImages ? `${currentImageIndex + 1} / ${allImages.length}` : ''}
            </span>
            <button
              onClick={() => { setShowZoomedImage(false); setZoomScale(1); setZoomPos({ x: 0, y: 0 }); }}
              className="w-10 h-10 bg-black/50 text-white rounded-full flex items-center justify-center"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
          </div>

          <div className="relative w-full h-full max-w-4xl flex items-center justify-center overflow-hidden">
            <img
              src={allImages[currentImageIndex]}
              alt={product.product_name}
              className="max-w-full max-h-full object-contain"
              style={{ transform: `translate(${zoomPos.x}px, ${zoomPos.y}px) scale(${zoomScale})` }}
              draggable={false}
            />
          </div>

          {hasMultipleImages && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-black/50 rounded-full px-3 py-2 flex gap-2 z-50">
              {allImages.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => { setCurrentImageIndex(idx); setZoomScale(1); setZoomPos({ x: 0, y: 0 }); }}
                  className={`rounded-full transition-all ${idx === currentImageIndex ? 'w-2.5 h-2.5 bg-white' : 'w-2 h-2 bg-white/50'}`}
                  aria-label={`Show image ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
const ProductCarouselCard = memo(ProductCarouselCardComponent);

// --- PRODUCT CARD COMPONENT (for main grid) ---
function ShopProductCardComponent({ product, shop, userId, shopId, tableNumber, variant = "default", isHighlighted = false, onAdded }: { product: Product, shop: ShopDetails, userId: string | null, shopId: string, tableNumber?: number, variant?: "default" | "fashion", isHighlighted?: boolean, onAdded?: (productName: string) => void }) {
  const router = useRouter();
  const daysSinceUpdate = getDaysSinceUpdate(product.last_updated);
  const isOutOfStock = !product.inStock;
  const isStale = !isOutOfStock && daysSinceUpdate >= 3;
  const showNotifyButton = isOutOfStock || isStale;

  const [lastAsked, setLastAsked] = useState<number>(0);
  const [showZoomedImage, setShowZoomedImage] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [zoomScale, setZoomScale] = useState(1);
  const [zoomPos, setZoomPos] = useState({ x: 0, y: 0 });
  const touchStartX = useRef<number | null>(null);
  const pinchStartDist = useRef<number | null>(null);
  const pinchStartScale = useRef<number>(1);
  const panStart = useRef<{ x: number, y: number } | null>(null);
  const panStartPos = useRef<{ x: number, y: number }>({ x: 0, y: 0 });
  const lastTap = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const clampScale = (s: number) => Math.max(1, Math.min(4, s));
  const zoomStateRef = useRef({ scale: 1, pos: { x: 0, y: 0 } });

  useEffect(() => {
    zoomStateRef.current = { scale: zoomScale, pos: zoomPos };
  }, [zoomScale, zoomPos]);

  useEffect(() => {
    if (!showZoomedImage) return;
    const el = containerRef.current;
    if (!el) return;
    let frameId: number;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      // Use requestAnimationFrame to batch DOM reads/writes
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        const cx = e.clientX - rect.left - rect.width / 2;
        const cy = e.clientY - rect.top - rect.height / 2;
        const { scale, pos } = zoomStateRef.current;
        const delta = e.deltaY > 0 ? -0.25 : 0.25;
        const newScale = Math.max(1, Math.min(4, scale + delta));
        if (newScale === scale) return;
        if (newScale === 1) {
          setZoomScale(1); setZoomPos({ x: 0, y: 0 });
        } else {
          const r = newScale / scale;
          setZoomPos({ x: cx * (1 - r) + pos.x * r, y: cy * (1 - r) + pos.y * r });
          setZoomScale(newScale);
        }
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      cancelAnimationFrame(frameId);
    };
  }, [showZoomedImage]);

  useEffect(() => {
    const prefs = localStorage.getItem(`ask_cooldown_${product.id}`);
    if (prefs) setLastAsked(parseInt(prefs));
  }, [product.id]);

  const millisSinceAsked = product.last_asked_at ? new Date().getTime() - new Date(product.last_asked_at).getTime() : -1;
  const askedByAnyone = millisSinceAsked >= 0 && millisSinceAsked < 5 * 60 * 60 * 1000;
  const canAsk = (new Date().getTime() - lastAsked > 5 * 60 * 60 * 1000) && !askedByAnyone;

  const currentlyOnSale = product.isOnSale && product.saleEndDate && new Date(product.saleEndDate) > new Date();
  const displayName = product.name || (product as any).product_name || "Unknown Product";

  const handleTouchStart = (e: React.TouchEvent) => { touchStartX.current = e.touches[0].clientX; };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || !hasMultipleImages) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX.current - touchEndX;
    if (diff > 40 && currentImageIndex < allImages.length - 1) setCurrentImageIndex(prev => prev + 1);
    if (diff < -40 && currentImageIndex > 0) setCurrentImageIndex(prev => prev - 1);
    touchStartX.current = null;
  };

  const allImages = [
    product.imageUrl,
    ...(product.images || []).filter(img => img !== product.imageUrl && img)
  ].filter(Boolean) as string[];
  const hasMultipleImages = allImages.length > 1;

  const handleAddToCart = () => {
    if (!userId) {
      // Preserve current URL with shopId and table parameter for redirect after login
      const currentUrl = window.location.pathname + window.location.search;
      router.replace(`/login?callbackUrl=${encodeURIComponent(currentUrl)}`);
      return;
    }
    const pName = product.name || (product as any).product_name || "Item";
    addItem(userId, product, shop._id || shopId, shop.name, shop.latitude, shop.longitude, shop.pickups, shop.reports, tableNumber || undefined);

    // Notify the home page cart dock to refresh, so the count stays in sync
    // even before the customer navigates back to the home screen.
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('av:cart-updated'));
    }

    // Inline confirmation right here on the shop page — no blocking alert,
    // no need to leave to verify the cart.
    onAdded?.(pName);
  };

  const handleAskAvailability = async () => {
    if (!userId) {
      // Preserve current URL with shopId and table parameter for redirect after login
      const currentUrl = window.location.pathname + window.location.search;
      router.replace(`/login?callbackUrl=${encodeURIComponent(currentUrl)}`);
      return;
    }
    if (!canAsk) return;

    const pId = product.id || (product as any)._id || (product as any).product_id;
    if (!pId) {
      alert("Error: Product ID is missing.");
      return;
    }

    try {
      const success = await askAvailability(pId, userId);
      if (success) {
        const now = new Date().getTime();
        setLastAsked(now);
        localStorage.setItem(`ask_cooldown_${pId}`, now.toString());
        alert("Request sent! Owner notified.");
      } else {
        alert("Failed to send request. The server rejected it.");
      }
    } catch (e) {
      console.error("Notify Me Error:", e);
      alert("Failed to send request.");
    }
  };

  // Fashion gets 4:5 portrait; others match the Popular/Recommended cards (150px image on mobile, same 6:5 proportion on larger screens)
  const isFashion = variant === "fashion";
  const imageAspect = isFashion ? "aspect-[4/5]" : "h-[150px] sm:h-auto sm:aspect-[6/5]";

  return (
    <>
      <div className={`bg-white rounded-[16px] shadow-sm overflow-hidden flex flex-col relative ${isHighlighted ? 'ring-2 ring-[#6200EE]/60 animate-highlight-pulse outline-none' : 'border border-[#E0E0E0]/50'}`}>
        {/* IMAGE AREA */}
        <div
          className={`${imageAspect} relative p-1 bg-white flex justify-center items-center cursor-pointer overflow-hidden`}
          onClick={() => setShowZoomedImage(true)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={allImages[currentImageIndex]}
            alt={displayName}
            className={`object-contain w-full h-full transition-opacity ${isOutOfStock ? 'opacity-60' : 'opacity-100'}`}
          />

          {/* Badges */}
          <div className="absolute top-2 right-2 bg-[#03DAC5] rounded-full px-2 py-0.5 text-[9px] font-bold text-black shadow-sm pointer-events-none">
            +3 coins
          </div>

          {currentlyOnSale ? (
            <div className="absolute top-0 left-0 bg-[#D32F2F] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-br-lg pointer-events-none">SALE</div>
          ) : isOutOfStock ? (
            <div className="absolute top-2 left-2 bg-[#B00020] text-white text-[9px] font-bold px-1.5 py-0.5 rounded pointer-events-none">SOLD OUT</div>
          ) : null}

          {/* Dots for multiple images */}
          {hasMultipleImages && (
            <div className="absolute bottom-1.5 bg-black/35 rounded-lg px-1.5 py-0.5 flex gap-1 pointer-events-none">
              {allImages.map((_, idx) => (
                <div key={idx} className={`w-1.5 h-1.5 rounded-full ${idx === currentImageIndex ? 'bg-white' : 'bg-white/50'}`} />
              ))}
            </div>
          )}
        </div>

        <div className="w-full h-[1px] bg-[#EEEEEE]"></div>

        {/* DETAILS AREA */}
        <div className="p-3 flex flex-col flex-grow">
          <p className="text-[13px] font-semibold text-[#121212] line-clamp-2 leading-tight">{displayName}</p>
          <p className="text-[11px] text-[#757575] mt-0.5">{product.unit?.replace("_", " ") || ""}</p>

          <div className="flex items-center mt-1 space-x-1.5">
            {currentlyOnSale && product.salePrice ? (
              <>
                <span className="text-[13px] font-bold text-[#121212]">₹{product.salePrice}</span>
                <span className="text-[11px] text-[#757575] line-through">₹{product.price}</span>
              </>
            ) : (
              <span className="text-[13px] font-bold text-[#121212]">₹{product.price}</span>
            )}
          </div>

          {currentlyOnSale && product.saleDescription && (
            <p className="text-[11px] font-medium text-[#6200EE] line-clamp-1 mt-0.5">{product.saleDescription}</p>
          )}

          {!isOutOfStock && daysSinceUpdate >= 0 && (
            <p className="text-[10px] text-[#4CAF50] mt-1">
              Updated {daysSinceUpdate === 0 ? "today" : `${daysSinceUpdate} days ago`}
            </p>
          )}

          <div className="mt-auto pt-2">
            {showNotifyButton ? (
              <button
                onClick={handleAskAvailability}
                disabled={!canAsk}
                className={`w-full h-[32px] rounded-[4px] text-[11px] font-bold border transition-colors ${
                  canAsk
                    ? 'border-[#6200EE] text-[#6200EE] bg-[#F5F5F5] hover:bg-purple-50'
                    : 'border-gray-400 text-gray-400 bg-[#F0F0F0]'
                }`}
              >
                {canAsk ? "Notify Me" : "Sent"}
              </button>
            ) : (
              <button
                onClick={handleAddToCart}
                className="w-full h-[32px] rounded-[4px] text-[12px] font-bold border border-[#6200EE] text-[#6200EE] bg-transparent hover:bg-purple-50 transition-colors"
              >
                ADD
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ZOOM MODAL — fullscreen gallery with pinch/pan/double-tap/wheel/swipe */}
      {showZoomedImage && (
        <div
          className="fixed inset-0 z-[200] bg-black/95 flex flex-col items-center justify-center touch-none select-none"
          onTouchStart={(e) => {
            if (e.touches.length === 2) {
              const dx = e.touches[0].clientX - e.touches[1].clientX;
              const dy = e.touches[0].clientY - e.touches[1].clientY;
              pinchStartDist.current = Math.hypot(dx, dy);
              pinchStartScale.current = zoomScale;
              touchStartX.current = null;
            } else if (e.touches.length === 1) {
              const x = e.touches[0].clientX;
              const y = e.touches[0].clientY;
              if (zoomScale > 1) {
                panStart.current = { x, y };
                panStartPos.current = { ...zoomPos };
              } else {
                touchStartX.current = x;
              }
              const now = Date.now();
              if (now - lastTap.current < 300) {
                if (zoomScale > 1) { setZoomScale(1); setZoomPos({ x: 0, y: 0 }); }
                else { setZoomScale(2.5); }
                touchStartX.current = null;
                lastTap.current = 0;
              } else {
                lastTap.current = now;
              }
            }
          }}
          onTouchMove={(e) => {
            if (e.touches.length === 2 && pinchStartDist.current) {
              const dx = e.touches[0].clientX - e.touches[1].clientX;
              const dy = e.touches[0].clientY - e.touches[1].clientY;
              const dist = Math.hypot(dx, dy);
              const newScale = clampScale(pinchStartScale.current * (dist / pinchStartDist.current));
              setZoomScale(newScale);
              if (newScale === 1) setZoomPos({ x: 0, y: 0 });
            } else if (e.touches.length === 1 && panStart.current && zoomScale > 1) {
              const dx = e.touches[0].clientX - panStart.current.x;
              const dy = e.touches[0].clientY - panStart.current.y;
              setZoomPos({ x: panStartPos.current.x + dx, y: panStartPos.current.y + dy });
            }
          }}
          onTouchEnd={(e) => {
            if (e.touches.length < 2) pinchStartDist.current = null;
            if (touchStartX.current !== null && zoomScale === 1 && hasMultipleImages) {
              const touchEndX = e.changedTouches[0].clientX;
              const distance = touchStartX.current - touchEndX;
              if (distance > 50 && currentImageIndex < allImages.length - 1) {
                setCurrentImageIndex(prev => prev + 1);
                setZoomScale(1); setZoomPos({ x: 0, y: 0 });
              } else if (distance < -50 && currentImageIndex > 0) {
                setCurrentImageIndex(prev => prev - 1);
                setZoomScale(1); setZoomPos({ x: 0, y: 0 });
              }
            }
            panStart.current = null;
            touchStartX.current = null;
          }}
        >
          {/* Header / Counter / Close */}
          <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-50 bg-gradient-to-b from-black/80 to-transparent">
            <span className="text-white text-sm font-bold">
              {hasMultipleImages ? `${currentImageIndex + 1} / ${allImages.length}` : ''}
            </span>
            <button
              onClick={() => { setShowZoomedImage(false); setZoomScale(1); setZoomPos({ x: 0, y: 0 }); }}
              className="w-10 h-10 bg-black/50 text-white rounded-full flex items-center justify-center"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
          </div>

          {/* Image Container (pinch / pan / wheel / drag) */}
          <div
            ref={containerRef}
            className={`relative w-full h-full max-w-4xl flex items-center justify-center overflow-hidden ${zoomScale > 1 ? 'cursor-grab' : ''}`}
            onMouseDown={(e) => {
              if (zoomScale > 1) {
                panStart.current = { x: e.clientX, y: e.clientY };
                panStartPos.current = { ...zoomPos };
              }
            }}
            onMouseMove={(e) => {
              if (panStart.current && zoomScale > 1) {
                const dx = e.clientX - panStart.current.x;
                const dy = e.clientY - panStart.current.y;
                setZoomPos({ x: panStartPos.current.x + dx, y: panStartPos.current.y + dy });
              }
            }}
            onMouseUp={() => { panStart.current = null; }}
            onMouseLeave={() => { panStart.current = null; }}
          >
            <img
              src={allImages[currentImageIndex]}
              alt={displayName}
              className="max-w-full max-h-full object-contain transition-transform duration-100 ease-out"
              style={{ transform: `translate(${zoomPos.x}px, ${zoomPos.y}px) scale(${zoomScale})` }}
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          {/* Navigation Arrows (Desktop only; hidden while zoomed) */}
          {hasMultipleImages && zoomScale === 1 && (
            <>
              {currentImageIndex > 0 && (
                <button
                  onClick={() => { setCurrentImageIndex(prev => prev - 1); setZoomScale(1); setZoomPos({ x: 0, y: 0 }); }}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-black/50 text-white rounded-full flex items-center justify-center z-50 hover:bg-black/80"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"></path></svg>
                </button>
              )}
              {currentImageIndex < allImages.length - 1 && (
                <button
                  onClick={() => { setCurrentImageIndex(prev => prev + 1); setZoomScale(1); setZoomPos({ x: 0, y: 0 }); }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-black/50 text-white rounded-full flex items-center justify-center z-50 hover:bg-black/80"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path></svg>
                </button>
              )}
            </>
          )}

          {/* Dot indicators inside the gallery (tappable) */}
          {hasMultipleImages && (
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-black/50 rounded-full px-3 py-2 flex gap-2 z-50">
              {allImages.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => { setCurrentImageIndex(idx); setZoomScale(1); setZoomPos({ x: 0, y: 0 }); }}
                  className={`rounded-full transition-all ${idx === currentImageIndex ? 'w-2.5 h-2.5 bg-white' : 'w-2 h-2 bg-white/50'}`}
                  aria-label={`Show image ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
const ShopProductCard = memo(ShopProductCardComponent);