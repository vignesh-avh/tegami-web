"use client";

import { useState, useEffect, useRef, memo } from "react";
import { HomeProduct } from "../lib/types";
import { getSaleTimeDetails, getDaysSinceUpdate } from "../lib/utils";
import { useRouter } from "next/navigation";

interface FullProductCardProps {
  product: HomeProduct;
  sectionType: "DEALS" | "TRENDING" | "BEST_PRICE" | "DISTANCE";
  onClick?: () => void;
  variant?: "default" | "fashion";  // NEW: for Fashion category card sizing
}

const FullProductCard = memo(function FullProductCard({ product, sectionType, onClick, variant = "default" }: FullProductCardProps) {
  const router = useRouter();

  const handleClick = () => {
    // Navigate to the shop that has this product
    if (product.shop_id) {
      router.push(`/shop/${product.shop_id}`);
    }
    // Also call any custom onClick if provided
    if (onClick) onClick();
  };

  // Format product data
  const priceText = product.isOnSale && product.salePrice
    ? `₹${product.salePrice.toFixed(0)}`
    : `₹${product.price.toFixed(0)}`;
  const originalPriceText = `₹${product.price.toFixed(0)}`;

  const distanceTextRaw = product.distance !== undefined
    ? (product.distance < 1 ? `${(product.distance * 1000).toFixed(0)} mts` : `${product.distance.toFixed(1)} km`)
    : "";

  const viewsCount = 5 + (product.sold_count || 0);
  const displayName = product.product_name;

  // NEW: Fashion variant gets portrait (4:5) card, others get square (1:1)
  const isFashion = variant === "fashion";
  const cardWidth = isFashion ? "w-[160px]" : "w-[180px]";
  const imageHeight = isFashion ? "h-[220px]" : "h-[150px]";

  const currentlyOnSale = product.isOnSale && product.saleEndDate && new Date(product.saleEndDate) > new Date();
  const daysSinceUpdate = product.last_updated ? getDaysSinceUpdate(product.last_updated) : -1;

  // HomeProduct doesn't have inStock field - default to true (in stock)
  // Only show SOLD OUT if explicitly marked (check sale status instead)
  const isOutOfStock = false; // HomeProduct from "See All" APIs doesn't include stock status
  const isStale = daysSinceUpdate >= 3;

  // Multiple images support - for swipe navigation on card
  const allImages = [
    product.imageUrl,
    ...(product.images || []).filter(img => img !== product.imageUrl && img)
  ].filter(Boolean) as string[];

  const hasMultipleImages = allImages.length > 1;
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  // Touch handlers for swipe navigation on image
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || !hasMultipleImages) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX.current - touchEndX;
    if (diff > 40 && currentImageIndex < allImages.length - 1) setCurrentImageIndex(prev => prev + 1);
    if (diff < -40 && currentImageIndex > 0) setCurrentImageIndex(prev => prev - 1);
    touchStartX.current = null;
  };

  return (
    <>
      <div
        className={`bg-white rounded-[16px] shadow-sm border border-[#E0E0E0]/50 overflow-hidden flex flex-col h-full transition-transform active:scale-[0.98] cursor-pointer touch-action-manipulation ${cardWidth}`}
        onClick={handleClick}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* IMAGE AREA */}
        <div
          className={`${imageHeight} relative p-1 bg-white flex justify-center items-center overflow-hidden`}
        >
          <img
            src={allImages[currentImageIndex] || ""}
            alt={displayName}
            className="object-contain w-full h-full transition-opacity"
            loading="lazy"
            decoding="async"
          />

          {/* Badges */}
          <div className="absolute top-2 right-2 bg-[#06B6D4] rounded-full px-2 py-0.5 text-[9px] font-bold text-black shadow-sm pointer-events-none">
            +3 coins
          </div>

          {currentlyOnSale ? (
            <div className="absolute top-0 left-0 bg-[#D32F2F] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-br-lg pointer-events-none">SALE</div>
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
                <span className="text-[13px] font-bold text-[#121212]">{priceText}</span>
                <span className="text-[11px] text-[#757575] line-through">{originalPriceText}</span>
              </>
            ) : (
              <span className="text-[13px] font-bold text-[#121212]">{priceText}</span>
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

          {/* Section-specific info */}
          {sectionType === "TRENDING" && (
            <div className="flex items-center text-[#6200EE] mt-1.5">
              <svg className="w-[13px] h-[13px] mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              <span className="text-[12px] font-bold">{viewsCount} views</span>
            </div>
          )}

          {sectionType === "BEST_PRICE" && product.discountPercentage && product.discountPercentage > 0 && (
            <p className="text-[12px] font-bold text-[#6200EE] mt-0.5">{product.discountPercentage}% off</p>
          )}

          {sectionType === "DEALS" && <SaleTimerText endDateStr={product.saleEndDate} />}

          <div className="mt-auto pt-2">
            <div className={`flex items-center w-full min-w-0 ${sectionType === "DISTANCE" ? 'text-black font-semibold' : 'text-gray-500 font-normal'}`}>
              <span className="truncate flex-1 min-w-0 mr-1" style={{ fontSize: sectionType === "DISTANCE" ? "13px" : "11px" }}>
                {product.shop_name}
              </span>
              {distanceTextRaw && (
                <div className="flex items-center shrink-0">
                  <svg className="mr-0.5 opacity-70" style={{ width: sectionType === "DISTANCE" ? "13px" : "11px", height: sectionType === "DISTANCE" ? "13px" : "11px" }} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                  </svg>
                  <span className="whitespace-nowrap" style={{ fontSize: sectionType === "DISTANCE" ? "13px" : "11px" }}>{distanceTextRaw}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
});

// SaleTimerText - compute on render, no interval needed since getSaleTimeDetails is pure
function SaleTimerText({ endDateStr }: { endDateStr?: string }) {
  const timeRes = getSaleTimeDetails(endDateStr);
  if (!timeRes.text || timeRes.text === "Expired") return null;

  const timeColorClass = timeRes.isLessThanOneHour ? "text-red-500" : timeRes.isLessThan24Hours ? "text-orange-500" : "text-gray-500";

  return (
    <span className={`text-[11px] font-semibold whitespace-nowrap ${timeColorClass}`}>
      ⏱️ {timeRes.text}
    </span>
  );
}

export default FullProductCard;