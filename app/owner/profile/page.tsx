"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  getUserIdFromToken,
  getToken,
  getUserRoleFromToken,
  getShopDetails,
  getOwnerReviews,
  respondToReview,
  getCoverUploadUrl,
  updateShopCover,
    getStoreDescription,
  saveStoreDescription,
  uploadCoverDirect
} from "../../../lib/api";
import {
  ShopDetails,
  OwnerReviewsResponse,
  OwnerReview
} from "../../../lib/types";
import ProfileSidebar from "../../../components/ProfileSidebar";
import BottomNav from "../../../components/BottomNav";
import Cropper from "react-easy-crop";

type PixelCrop = { x: number; y: number; width: number; height: number };

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

// Returns exactly the area inside the crop box (handles zoom + rotation)
async function getCroppedBlob(src: string, pixelCrop: PixelCrop, rotation = 0): Promise<Blob> {
  const image = await loadImage(src);
  const rad = (rotation * Math.PI) / 180;
  const bboxW = Math.abs(Math.cos(rad) * image.width) + Math.abs(Math.sin(rad) * image.height);
  const bboxH = Math.abs(Math.sin(rad) * image.width) + Math.abs(Math.cos(rad) * image.height);

  const canvas = document.createElement("canvas");
  canvas.width = bboxW;
  canvas.height = bboxH;
  const ctx = canvas.getContext("2d")!;
  ctx.translate(bboxW / 2, bboxH / 2);
  ctx.rotate(rad);
  ctx.translate(-image.width / 2, -image.height / 2);
  ctx.drawImage(image, 0, 0);

  const scale = Math.min(1, 1200 / pixelCrop.width);
  const out = document.createElement("canvas");
  out.width = Math.round(pixelCrop.width * scale);
  out.height = Math.round(pixelCrop.height * scale);
  out.getContext("2d")!.drawImage(
    canvas,
    pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height,
    0, 0, out.width, out.height
  );

  return new Promise<Blob>((resolve, reject) =>
    out.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/jpeg", 0.9)
  );
}

export default function OwnerProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"reviews" | "info">("reviews");

  const [shop, setShop] = useState<ShopDetails | null>(null);
  const [reviewsData, setReviewsData] = useState<OwnerReviewsResponse | null>(null);
  const [ratingSummary, setRatingSummary] = useState<{ average_rating: number; total_reviews: number } | null>(null);

  // Shop Info Edit State
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState("");
  const [isSavingInfo, setIsSavingInfo] = useState(false);
  const [infoSavedSuccess, setInfoSavedSuccess] = useState(false);

  // Cover image upload state
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [showBannerMenu, setShowBannerMenu] = useState(false);
  const [showCropper, setShowCropper] = useState(false);
  const [cropImageSrc, setCropImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [cropRotation, setCropRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<PixelCrop | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  // Store original full image for zoom modal on public page
  const [originalCoverUrl, setOriginalCoverUrl] = useState<string | null>(null);

  // Review Response state
  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});
  const [replyingReviewId, setReplyingReviewId] = useState<string | null>(null);

  const ownerId = getUserIdFromToken();
  const token = getToken();

useEffect(() => {
  // Role-based guard: only owners may view this page.
  // Uses the base64url-safe helper, so it works with the backend's JWT format.
  const role = getUserRoleFromToken();
  if (role !== "owner") {
    router.replace("/owner/login");
    return;
  }

  const loadAll = async () => {
      try {
        const [shopRes, descRes] = await Promise.all([
          getShopDetails(ownerId || ""),
          getStoreDescription()
        ]);

        console.log("[OwnerProfile] Full shopRes:", shopRes);

        if (shopRes?.shop) {
          setShop(shopRes.shop);
          // Also set the original cover URL for the zoom feature
          if (shopRes.shop.cover_image_original_url) {
            setOriginalCoverUrl(shopRes.shop.cover_image_original_url);
          }
          // The API returns 'id' field, not '_id'
          const actualShopId = (shopRes.shop as any).id || shopRes.shop._id || ownerId || "";
          console.log("[OwnerProfile] Shop loaded:", shopRes.shop.name, "Shop ID (id):", (shopRes.shop as any).id, "_id:", shopRes.shop._id, "using:", actualShopId, "ownerId:", ownerId);

          // Fetch reviews
          try {
            console.log("[OwnerProfile] Fetching reviews for shop:", actualShopId);
            const revRes = await getOwnerReviews(actualShopId, 1, 20);
            console.log("[OwnerProfile] Reviews response:", revRes);
            if (revRes) {
              setReviewsData(revRes);
              console.log("[OwnerProfile] Reviews set:", revRes.reviews?.length || 0, "reviews");
              console.log("[OwnerProfile] First review:", revRes.reviews?.[0]);
            } else {
              console.log("[OwnerProfile] No reviews data returned (null/undefined)");
            }
          } catch (reviewErr) {
            console.error("[OwnerProfile] Error fetching reviews:", reviewErr);
          }
        }

        if (descRes) {
          setDescription(descRes.description || "");
          setPhone(descRes.phone || "");
        }
      } catch (err) {
        console.error("Failed to load owner profile data", err);
      } finally {
        setLoading(false);
      }
    };

    loadAll();
  }, [ownerId, token, router]);

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !shop) return;

    // Create object URL for the cropper
    const objectUrl = URL.createObjectURL(file);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCropRotation(0);
    setCroppedAreaPixels(null);
    setCropImageSrc(objectUrl);
    setShowCropper(true);

    // Store the file for later upload
    (window as any).pendingCoverFile = file;
    (window as any).pendingCoverObjectUrl = objectUrl;
  };

  const handleCropComplete = async () => {
    if (!cropImageSrc || !shop) return;

    const originalFile = (window as any).pendingCoverFile;
    const objectUrl = (window as any).pendingCoverObjectUrl;
    if (!originalFile) {
      setShowCropper(false);
      return;
    }

    try {
      setIsUploadingCover(true);

      // Crop exactly the area selected inside the crop box
      if (!croppedAreaPixels) {
        alert("Please adjust the crop area first.");
        return;
      }
      const croppedBlob = await getCroppedBlob(cropImageSrc, croppedAreaPixels, cropRotation);

      // Clean up object URL
      URL.revokeObjectURL(objectUrl);
      setShowCropper(false);
      setCropImageSrc(null);

      // Upload both original and cropped
      // Use shop.id (API returns 'id' field) not _id
      const actualShopId = shop.id || shop._id || ownerId || "";

      // Method 1: Try direct upload (same as product upload - avoids CORS issues)
      // Convert cropped blob to file for FormData
      const croppedFile = new File([croppedBlob], `cover_${Date.now()}.jpg`, { type: 'image/jpeg' });

      console.log("[CoverUpload] Using direct upload method (like product upload)");

      // Upload cropped banner
      const directUploadResult = await uploadCoverDirect(actualShopId, croppedFile);

      // Upload original full image for zoom modal on public page
      const originalUploadResult = await uploadCoverDirect(actualShopId, originalFile);

      if (directUploadResult?.success && directUploadResult.cover_url) {
        console.log("[CoverUpload] Direct upload successful:", directUploadResult.cover_url);

        const originalUrl = originalUploadResult?.success && originalUploadResult.cover_url
          ? originalUploadResult.cover_url
          : directUploadResult.cover_url;

        // Update shop document with both cover URLs
        const saveRes = await updateShopCover(actualShopId, directUploadResult.cover_url, originalUrl);
        if (saveRes) {
          setShop(prev => prev ? {
            ...prev,
            cover_image_url: directUploadResult.cover_url,
            cover_image_original_url: originalUrl
          } : prev);
          setOriginalCoverUrl(originalUrl);
          alert("Cover photo updated!");
        }
        return;
      }

      // Fallback: Method 2 - Presigned URL upload
      console.log("[CoverUpload] Direct upload failed, trying presigned URL method...");
      const uploadData = await getCoverUploadUrl(actualShopId);

      if (!uploadData?.upload_url) {
        alert("Failed to get upload authorization. Try again.");
        return;
      }

      // Upload directly to S3 via presigned PUT
      console.log("[CoverUpload] Uploading to S3 via presigned URL:", uploadData.upload_url);
      console.log("[CoverUpload] Blob size:", croppedBlob.size, "type:", croppedBlob.type);

      let s3Res;
      try {
        s3Res = await fetch(uploadData.upload_url, {
          method: "PUT",
          headers: { "Content-Type": "image/jpeg" },
          body: croppedBlob
        });
      } catch (fetchErr) {
        console.error("[CoverUpload] FETCH EXCEPTION:", fetchErr);
        console.error("[CoverUpload] This is likely a CORS error - S3 bucket CORS not configured");
        alert("Upload failed: CORS error. The S3 bucket needs CORS configuration. Please contact support or try again later.");
        return;
      }

      if (!s3Res.ok) {
        const errorText = await s3Res.text();
        console.error("[CoverUpload] S3 Upload failed:", s3Res.status, errorText);
        console.error("[CoverUpload] Upload URL:", uploadData.upload_url);
        console.error("[CoverUpload] Cover URL:", uploadData.cover_url);

        // Provide more helpful error message
        let errorMsg = "";
        if (s3Res.status === 403) {
          errorMsg = "Upload failed: Access denied (403). This may be a CORS or S3 permission issue. Please try again.";
        } else if (s3Res.status === 0 || s3Res.type === "opaque") {
          errorMsg = "Upload failed: Network error or CORS blocked. Please check your connection and try again.";
        } else if (s3Res.status === 400) {
          errorMsg = "Upload failed: Bad request (400). The upload URL may be expired or invalid.";
        } else {
          errorMsg = `Image upload failed: ${s3Res.status} - ${errorText}`;
        }
        alert(errorMsg);
        return;
      }

      console.log("[CoverUpload] S3 Upload successful");

      // Also upload original file via same presigned approach if possible
      // For now use the same URL as fallback
      const originalUrl = uploadData.cover_url;

      // Update shop document with new cover URL
      const saveRes = await updateShopCover(actualShopId, uploadData.cover_url, originalUrl);
      if (saveRes) {
        setShop(prev => prev ? {
          ...prev,
          cover_image_url: uploadData.cover_url,
          cover_image_original_url: originalUrl
        } : prev);
        setOriginalCoverUrl(originalUrl);
        alert("Cover photo updated!");
      }
    } catch (err) {
      console.error("Cover upload error:", err);
      alert("Error uploading cover.");
    } finally {
      setIsUploadingCover(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      (window as any).pendingCoverFile = null;
      (window as any).pendingCoverObjectUrl = null;
    }
  };

  const handleCropCancel = () => {
    const objectUrl = (window as any).pendingCoverObjectUrl;
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    setShowCropper(false);
    setCropImageSrc(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    (window as any).pendingCoverFile = null;
    (window as any).pendingCoverObjectUrl = null;
  };

  const handleRemoveBanner = async () => {
    if (!shop) return;
    setShowBannerMenu(false);

    if (!confirm("Remove the cover banner? This action cannot be undone.")) return;

    try {
      setIsUploadingCover(true);
      const actualShopId = shop.id || shop._id || ownerId || "";
      const saveRes = await updateShopCover(actualShopId, "", "");
      if (saveRes) {
        setShop(prev => prev ? { ...prev, cover_image_url: "", cover_image_original_url: "" } : prev);
        setOriginalCoverUrl(null);
        alert("Cover banner removed!");
      } else {
        alert("Failed to remove banner.");
      }
    } catch (err) {
      console.error("Remove banner error:", err);
      alert("Error removing banner.");
    } finally {
      setIsUploadingCover(false);
    }
  };

  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingInfo(true);
    setInfoSavedSuccess(false);

    try {
      const ok = await saveStoreDescription({ description, phone });
      if (ok) {
        setInfoSavedSuccess(true);
        if (shop) setShop({ ...shop, description, mobile_number: phone });
        setTimeout(() => setInfoSavedSuccess(false), 3000);
      } else {
        alert("Failed to save description.");
      }
    } catch {
      alert("Error saving details.");
    } finally {
      setIsSavingInfo(false);
    }
  };

  const handleSendReply = async (reviewId: string) => {
    const text = replyTextMap[reviewId]?.trim();
    if (!text || !shop) return;

    try {
      setReplyingReviewId(reviewId);
      // Use shop.id (API returns 'id' field) not _id
      const actualShopId = shop.id || shop._id || ownerId || "";
      const res = await respondToReview(actualShopId, reviewId, text);

      if (res) {
        // Update local state
        setReviewsData(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            reviews: prev.reviews.map(r =>
              r._id === reviewId
                ? {
                    ...r,
                    owner_responded: true,
                    owner_response: { text, created_at: new Date().toISOString() }
                  }
                : r
            ),
            unresponded_count: Math.max(0, (prev.unresponded_count || 1) - 1)
          };
        });
        setReplyTextMap(prev => ({ ...prev, [reviewId]: "" }));
      } else {
        alert("Failed to send reply. Please try again.");
      }
    } catch (e) {
      alert("Error sending reply.");
    } finally {
      setReplyingReviewId(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F6F6]">
        <div className="w-10 h-10 border-4 border-[#6200EE] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F6F6] pb-28">
      <ProfileSidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="w-full max-w-4xl mx-auto flex flex-col">
        {/* TOP HEADER - Consistent with other owner screens */}
        <div className="px-4 pt-4 pb-3 flex justify-between items-center bg-[#F6F6F6] sticky top-0 z-40">
          <div>
            <h1 className="text-[22px] font-black text-black tracking-tight">Shop Profile</h1>
            <p className="text-[13px] font-medium text-gray-500">Manage your store presence, reviews & contact info</p>
          </div>
        </div>

        {/* HERO BANNER SECTION - Properly handles any image aspect ratio */}
        <div className="px-4">
          <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-gradient-to-r from-purple-900 to-indigo-900 shadow-md">            {shop?.cover_image_url ? (
              <img
                src={shop.cover_image_url}
                alt={shop.name}
                className="w-full h-full object-cover transition-opacity duration-300"
                style={{ objectPosition: 'center' }}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-white/80 p-4 text-center">
                <svg className="w-12 h-12 mb-2 text-white/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span className="text-sm font-semibold">No cover banner set</span>
                <span className="text-xs text-white/60">Upload a banner to look more trustworthy & professional</span>
              </div>
            )}

            {/* Gradient Overlay for text readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent pointer-events-none" />
            {/* Change Cover Button - Direct file picker when no banner, dropdown when banner exists */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleCoverUpload}
              accept="image/*"
              className="hidden"
            />
            <div className="absolute top-3 right-3">
              <div className="relative">
                {shop?.cover_image_url ? (
                  // Has banner: show dropdown menu
                  <>
                    <button
                      onClick={() => setShowBannerMenu(!showBannerMenu)}
                      disabled={isUploadingCover}
                      className="bg-white/90 hover:bg-white text-black font-semibold text-xs px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 transition-all backdrop-blur-sm disabled:opacity-50"
                    >
                      {isUploadingCover ? (
                        <div className="w-3.5 h-3.5 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <svg className="w-3.5 h-3.5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                        </svg>
                      )}
                      Change Banner
                    </button>
                    {showBannerMenu && (
                      <div className="absolute right-0 top-full mt-1 bg-white rounded-lg shadow-lg border border-gray-200 min-w-[140px] z-50">
                         <button
                          onClick={() => { setShowBannerMenu(false); fileInputRef.current?.click(); }}
                          className="w-full text-left px-3 py-2 text-xs text-gray-700 hover:bg-gray-100 rounded-t-lg flex items-center gap-2"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                          </svg>
                          Change Banner
                        </button>
                        <div className="border-t border-gray-100" />
                        <button
                          onClick={handleRemoveBanner}
                          disabled={isUploadingCover}
                          className="w-full text-left px-3 py-2 text-xs text-red-600 hover:bg-red-50 rounded-b-lg flex items-center gap-2"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          Remove Banner
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  // No banner: direct click opens file picker
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploadingCover}
                    className="bg-white/90 hover:bg-white text-black font-semibold text-xs px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1.5 transition-all backdrop-blur-sm disabled:opacity-50"
                  >
                    {isUploadingCover ? (
                      <div className="w-3.5 h-3.5 border-2 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <svg className="w-3.5 h-3.5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      </svg>
                    )}
                    Upload Banner
                  </button>
                )}
              </div>
            </div>

            {/* Shop Details overlaid on bottom of banner */}
            <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
              <div>
                <h2 className="text-xl md:text-2xl font-black text-white drop-shadow-md">{shop?.name || "My Store"}</h2>
                <div className="flex items-center gap-3 text-xs text-white/90 font-medium mt-1">
                  <span className="flex items-center gap-1">
                    ⭐ <strong className="text-white">{ratingSummary ? ratingSummary.average_rating.toFixed(1) : (shop?.rating && shop.rating > 0 ? shop.rating.toFixed(1) : "New")}</strong> ({ratingSummary?.total_reviews ?? shop?.review_count ?? 0} reviews)
                  </span>
                  <span>•</span>
                  <span>📦 {shop?.pickups || 0} pickups</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* TABS NAVIGATION - Only Reviews and Store Info */}
        <div className="px-4 mt-4">
          <div className="flex rounded-xl bg-gray-200/80 p-1">
            <button
              onClick={() => setActiveTab("reviews")}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1 ${
                activeTab === "reviews" ? "bg-white text-purple-700 shadow-sm" : "text-gray-600 hover:text-black"
              }`}
            >
              Reviews
              {reviewsData && reviewsData.unresponded_count > 0 && (
                <span className="w-4 h-4 rounded-full bg-red-500 text-white text-[9px] flex items-center justify-center font-black">
                  {reviewsData.unresponded_count}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("info")}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                activeTab === "info" ? "bg-white text-purple-700 shadow-sm" : "text-gray-600 hover:text-black"
              }`}
            >
              Store Info
            </button>
          </div>
        </div>

        {/* TAB 1: REVIEWS */}
        {activeTab === "reviews" && (
          <div className="p-4 space-y-4">
            {/* RATINGS SUMMARY */}
            <div className="bg-white rounded-2xl p-5 border border-gray-200/80 shadow-sm flex flex-col sm:flex-row gap-6 items-center sm:items-start">
              <div className="text-center shrink-0 pr-4 border-r border-gray-100 sm:border-r sm:border-gray-100 sm:pb-4 sm:mb-4">
                <span className="text-3xl font-black text-gray-900 leading-none">
                  {shop?.rating ? shop.rating.toFixed(1) : "0.0"}
                </span>
                <div className="text-amber-400 text-sm mt-1">★★★★★</div>
                <span className="text-[11px] text-gray-500 font-medium">
                  {reviewsData?.pagination?.total || 0} total reviews
                </span>
              </div>
              <div className="flex-1 text-xs text-gray-500 w-full">
                <p className="font-semibold text-gray-700">Responding to customer reviews builds trust.</p>
                <p className="text-[11px] mt-1 text-gray-500">
                  Stores with a response rate above 80% convert 2x more search visitors into pickup orders.
                </p>
              </div>
            </div>

            {/* REVIEWS LIST */}
            {(!reviewsData?.reviews || reviewsData.reviews.length === 0) ? (
              <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-300">
                <span className="text-4xl">💬</span>
                <h4 className="text-sm font-bold text-gray-700 mt-2">No reviews yet</h4>
                <p className="text-xs text-gray-500 max-w-xs mx-auto mt-1">
                  When customers purchase and rate your store, their feedback and photos will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {reviewsData.reviews.map((rev: OwnerReview) => (
                  <div key={rev._id} className="bg-white rounded-2xl p-4 border border-gray-200/80 shadow-sm space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-gray-900">{rev.user_name}</span>
                          <span className="text-xs text-amber-500 font-black">
                            {"★".repeat(rev.rating)}{"☆".repeat(5 - rev.rating)}
                          </span>
                        </div>
                        <span className="text-[10px] text-gray-400">
                          {new Date(rev.created_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric"
                          })}
                        </span>
                      </div>
                      {rev.owner_responded ? (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          Responded
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                          Needs Reply
                        </span>
                      )}
                    </div>

                    {rev.comment && (
                      <p className="text-xs text-gray-700 leading-relaxed bg-gray-50 p-2.5 rounded-xl">
                        "{rev.comment}"
                      </p>
                    )}

                    {rev.photos && rev.photos.length > 0 && (
                      <div className="flex gap-2 overflow-x-auto py-1">
                        {rev.photos.map((p: string, idx: number) => (
                          <img key={idx} src={p} alt="Review photo" className="w-16 h-16 rounded-lg object-cover border" />
                        ))}
                      </div>
                    )}

                    {/* OWNER RESPONSE SECTION */}
                    {rev.owner_response ? (
                      <div className="bg-purple-50/60 border border-purple-100 rounded-xl p-3 text-xs">
                        <span className="font-bold text-purple-900">Your Response:</span>
                        <p className="text-gray-700 mt-1">{rev.owner_response.text}</p>
                      </div>
                    ) : (
                      <div className="pt-2 border-t border-gray-100 flex gap-2">
                        <input
                          type="text"
                          placeholder="Reply to this review..."
                          value={replyTextMap[rev._id] || ""}
                          onChange={e => setReplyTextMap({ ...replyTextMap, [rev._id]: e.target.value })}
                          className="flex-1 text-xs border border-gray-200 rounded-xl px-3 py-2 outline-none focus:border-purple-600 bg-gray-50"
                        />
                        <button
                          onClick={() => handleSendReply(rev._id)}
                          disabled={replyingReviewId === rev._id || !replyTextMap[rev._id]?.trim()}
                          className="bg-[#6200EE] hover:bg-purple-700 disabled:bg-gray-300 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition-all"
                        >
                          {replyingReviewId === rev._id ? "Sending..." : "Reply"}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: STORE INFO EDITOR - Includes View Public Page button */}
        {activeTab === "info" && (
          <div className="p-4 space-y-4">
            {/* Public Page Preview Card - moved from Overview */}
            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-2xl p-4 border border-purple-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-bold text-gray-900">Preview Public Shop Page</h4>
                <p className="text-xs text-gray-500 mt-0.5">See how customers view your store on web & search</p>
              </div>
              <a
                href={`/shop/${(shop as any)?.id || shop?._id || ownerId}`}                target="_blank"
                rel="noreferrer"
                className="bg-[#6200EE] hover:bg-purple-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-sm transition-all w-full sm:w-auto text-center"
              >
                View Public Page ↗
              </a>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-gray-200/80 shadow-sm">
              <h3 className="text-sm font-bold text-gray-900 mb-1">Store Information & Contact</h3>
              <p className="text-xs text-gray-500 mb-4">
                This description is visible to customers on your public website and app shop details screen.
              </p>

              {infoSavedSuccess && (
                <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-3.5 py-2.5 rounded-xl font-bold flex items-center gap-2">
                  <svg className="w-4 h-4 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Store info saved successfully!
                </div>
              )}

              <form onSubmit={handleSaveInfo} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Contact Phone Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full text-xs border border-gray-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-purple-600 bg-gray-50"
                  />
                  <span className="text-[10px] text-gray-400 mt-1 block">Customers can tap to call this number from your page.</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">About Store / Description</label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    placeholder="Describe your shop, specialities, timings, landmark..."
                    maxLength={300}
                    className="w-full text-xs border border-gray-200 rounded-xl p-3 outline-none focus:border-purple-600 bg-gray-50 resize-none"
                  />
                  <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                    <span>Keep it concise and helpful for local shoppers.</span>
                    <span>{description.length}/300</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSavingInfo}
                  className="w-full bg-[#6200EE] hover:bg-purple-700 text-white font-bold text-xs py-3 rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                >
                  {isSavingInfo ? "Saving..." : "Save Store Details"}
                </button>
              </form>
            </div>
          </div>
        )}

      </div>

      <BottomNav />

      {/* Image Cropper Modal */}
      {showCropper && cropImageSrc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90">
          <div className="bg-white rounded-2xl p-4 max-w-4xl w-full mx-4 max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold">Adjust Banner</h2>
              <div className="flex gap-2">
                <button
                  onClick={handleCropCancel}
                  className="text-gray-600 hover:text-black font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCropComplete}
                  disabled={isUploadingCover}
                  className="bg-[#6200EE] text-white px-4 py-2 rounded-lg font-bold disabled:opacity-50"
                >
                  {isUploadingCover ? "Uploading..." : "Save & Upload"}
                </button>
              </div>
            </div>
            <div className="flex-1 flex items-center justify-center overflow-hidden bg-gray-100 rounded-xl relative">
              {/* Crop area preview (16:9) */}
              <div className="relative w-full aspect-video bg-black" style={{ maxWidth: '800px' }}>
                <Cropper
                  image={cropImageSrc}
                  crop={crop}
                  zoom={zoom}
                  rotation={cropRotation}
                  aspect={16/9}
                  onCropChange={setCrop}
                  onZoomChange={setZoom}
                  onRotationChange={setCropRotation}
                  onCropComplete={(_area, areaPixels) => setCroppedAreaPixels(areaPixels)}
                  cropShape="rect"
                  showGrid
                  minZoom={1}
                  maxZoom={5}
                  zoomSpeed={0.1}
                />
              </div>
            </div>
            <div className="flex gap-4 mt-4 p-4 bg-gray-50 rounded-xl justify-center">
              <button
                onClick={() => setZoom(Math.min(zoom + 0.1, 5))}
                className="bg-white border border-gray-300 px-4 py-2 rounded-lg font-medium"
              >
                Zoom In (+)
              </button>
              <button
                onClick={() => setZoom(Math.max(zoom - 0.1, 1))}
                className="bg-white border border-gray-300 px-4 py-2 rounded-lg font-medium"
              >
                Zoom Out (-)
              </button>
              <button
                onClick={() => setCropRotation(cropRotation + 90)}
                className="bg-white border border-gray-300 px-4 py-2 rounded-lg font-medium"
              >
                Rotate ↻
              </button>
              <button
                onClick={() => { setCrop({ x: 0, y: 0 }); setZoom(1); setCropRotation(0); }}                className="bg-white border border-gray-300 px-4 py-2 rounded-lg font-medium"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}