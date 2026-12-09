"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getUserIdFromToken, uploadAndPredict, bulkAddProducts, checkImageQuality } from "../../../lib/api";
import { ScannedProduct, GalleryScannedProduct, BulkProductItem } from "../../../lib/types";

// Quality Gate Thresholds (must match backend)
const SHARPNESS_THRESHOLD = 1000;
const MIN_BRIGHTNESS = 30;
const MAX_BRIGHTNESS = 220;
const MIN_CONTRAST = 15;
const REQUIRED_GOOD_FRAMES = 6;
const AUTO_CAPTURE_DELAY_MS = 800;

export default function AddProductScreen() {
  const router = useRouter();
  const userId = getUserIdFromToken();

  // Helper: Format the backend ID into a full URL
  const getImageUrl = (idOrUrl?: string) => {
    if (!idOrUrl) return '';
    if (idOrUrl.startsWith('http')) return idOrUrl;
    return `https://api.avapp.in/temp/${idOrUrl}`;
  };

  // --- STATES ---
  const [view, setView] = useState<'CAMERA' | 'PROCESSING' | 'GRID' | 'GALLERY_GRID'>('CAMERA');

  // Capture Flow States
  type CaptureState =
    | { type: 'IDLE' }
    | { type: 'CAPTURING_PRODUCT'; primaryFile: File | null; extraFiles: File[]; currentStep: number }
    | { type: 'PRODUCT_CAPTURED'; primaryFile: File; extraFiles: File[] }
    | { type: 'REVIEW_QUEUE'; products: { primary: File; extras: File[] }[] };

  const [captureState, setCaptureState] = useState<CaptureState>({ type: 'IDLE' });
  const [isCapturing, setIsCapturing] = useState(false);
  const [showShutterAnimation, setShowShutterAnimation] = useState(false);
  const [showGalleryWarning, setShowGalleryWarning] = useState(false);
  const [showQualityTip, setShowQualityTip] = useState(false);
  const [qualityTipMessage, setQualityTipMessage] = useState('');
  const [overrideTapCount, setOverrideTapCount] = useState(0);
  const tapAnywayUntil = useRef(0);
  const lastAutoCaptureTime = useRef(0);

  // Quality Gate States
  const [sharpness, setSharpness] = useState(0);
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [hasText, setHasText] = useState(false);
  const [qualityPass, setQualityPass] = useState(false);
  const [qualityReason, setQualityReason] = useState('');
  const [consecutiveGoodFrames, setConsecutiveGoodFrames] = useState(0);

  // Camera Refs & State
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  // Edit Modal State
  const [editingProduct, setEditingProduct] = useState<ScannedProduct | null>(null);

  // Gallery Products
  const [galleryProducts, setGalleryProducts] = useState<GalleryScannedProduct[]>([]);

  // Camera batch states (for grid view compatibility)
  const [scannedProducts, setScannedProducts] = useState<ScannedProduct[]>([]);
  const [batchedFiles, setBatchedFiles] = useState<{ primary: File; extras: File[] }[]>([]);
  const [currentPrimary, setCurrentPrimary] = useState<File | null>(null);
  const [currentExtras, setCurrentExtras] = useState<File[]>([]);

  // Saving State
  const [isSaving, setIsSaving] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const [showValidationErrors, setShowValidationErrors] = useState(false);

  // NEW: Force reset state when screen mounts to prevent stale state from Next.js cache
  useEffect(() => {
    setView('CAMERA');
    setCaptureState({ type: 'IDLE' });
    setGalleryProducts([]);
    setSavedCount(0);
    setShowValidationErrors(false);
    setIsSaving(false);
    setOverrideTapCount(0);
    setConsecutiveGoodFrames(0);
    lastAutoCaptureTime.current = 0;
  }, []);

  // 1. Initialize Camera
  useEffect(() => {
    if (view === 'CAMERA') {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [view]);

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" }
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Camera access denied or unavailable", err);
      alert("Camera access is required to take photos.");
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    if (analysisFrameId.current) {
      cancelAnimationFrame(analysisFrameId.current);
    }
  };

  // Quality Analysis - runs every ~250ms when camera is active
  const analysisFrameId = useRef<number | null>(null);

  const analyzeFrame = useCallback(() => {
    if (view !== 'CAMERA' || !videoRef.current || !canvasRef.current) {
      analysisFrameId.current = requestAnimationFrame(analyzeFrame);
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      analysisFrameId.current = requestAnimationFrame(analyzeFrame);
      return;
    }

    // Wait for video to have valid dimensions
    if (video.videoWidth === 0 || video.videoHeight === 0) {
      analysisFrameId.current = requestAnimationFrame(analyzeFrame);
      return;
    }

    // Downsample for performance
    const scale = 0.25;
    canvas.width = video.videoWidth * scale;
    canvas.height = video.videoHeight * scale;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;

    // Calculate grayscale values
    const grayValues: number[] = [];
    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      grayValues.push(gray);
    }

    // Brightness (mean)
    const meanBrightness = grayValues.reduce((a, b) => a + b, 0) / grayValues.length;
    setBrightness(meanBrightness);

    // Contrast (std dev)
    const variance = grayValues.reduce((sum, val) => sum + Math.pow(val - meanBrightness, 2), 0) / grayValues.length;
    const stdDev = Math.sqrt(variance);
    setContrast(stdDev);

    // Sharpness (Laplacian variance on center region)
    const w = canvas.width;
    const h = canvas.height;
    const centerX = Math.floor(w / 2);
    const centerY = Math.floor(h / 2);
    const regionSize = Math.min(w, h) * 0.4;
    const startX = Math.max(1, Math.floor(centerX - regionSize / 2));
    const endX = Math.min(w - 1, Math.floor(centerX + regionSize / 2));
    const startY = Math.max(1, Math.floor(centerY - regionSize / 2));
    const endY = Math.min(h - 1, Math.floor(centerY + regionSize / 2));

    let laplacianSum = 0;
    let laplacianCount = 0;
    for (let y = startY; y < endY; y++) {
      for (let x = startX; x < endX; x++) {
        const idx = y * w + x;
        const laplacian = 5 * grayValues[idx]
          - grayValues[(y - 1) * w + x]
          - grayValues[(y + 1) * w + x]
          - grayValues[y * w + (x - 1)]
          - grayValues[y * w + (x + 1)];
        laplacianSum += laplacian;
        laplacianCount++;
      }
    }
    const laplacianMean = laplacianSum / laplacianCount;
    const laplacianVariance = grayValues
      .slice(startY * w + startX, endY * w + endX)
      .reduce((sum, val) => sum + Math.pow(val - laplacianMean, 2), 0) / laplacianCount;

    // Scale up variance to match full-resolution expectations
    const sharpnessScore = laplacianVariance * (1 / scale) * (1 / scale);
    setSharpness(sharpnessScore);

    // Text detection heuristic: high contrast edges in center region
    let edgeCount = 0;
    for (let y = startY; y < endY; y += 2) {
      for (let x = startX; x < endX; x += 2) {
        const idx = y * w + x;
        if (grayValues[idx] > 200 || grayValues[idx] < 50) edgeCount++;
      }
    }
    const textDetected = edgeCount > 50;
    setHasText(textDetected);

    // Overall quality pass
    const pass = sharpnessScore > SHARPNESS_THRESHOLD
      && meanBrightness > MIN_BRIGHTNESS
      && meanBrightness < MAX_BRIGHTNESS
      && stdDev > MIN_CONTRAST
      && textDetected;

    setQualityPass(pass);

    if (!pass) {
      let reason = '';
      if (sharpnessScore <= SHARPNESS_THRESHOLD) reason = 'Blurry';
      else if (meanBrightness <= MIN_BRIGHTNESS) reason = 'Too dark';
      else if (meanBrightness >= MAX_BRIGHTNESS) reason = 'Overexposed';
      else if (stdDev <= MIN_CONTRAST) reason = 'Low contrast';
      else reason = 'No text detected';
      setQualityReason(reason);
    } else {
      setQualityReason('Ready');
    }

    // Auto-capture logic
    const now = Date.now();
    const isIdle = captureState.type === 'IDLE';

    if (pass && isIdle && !isCapturing) {
      setConsecutiveGoodFrames(c => c + 1);
      // Auto-capture after enough good frames and delay
      if (consecutiveGoodFrames >= REQUIRED_GOOD_FRAMES && now - lastAutoCaptureTime.current > AUTO_CAPTURE_DELAY_MS) {
        lastAutoCaptureTime.current = now;
        triggerAutoCapture();
      }
    } else {
      setConsecutiveGoodFrames(0);
    }

    analysisFrameId.current = requestAnimationFrame(analyzeFrame);
  }, [view, captureState, isCapturing, consecutiveGoodFrames]);

  // Start/stop analysis with camera view
  useEffect(() => {
    if (view === 'CAMERA') {
      analysisFrameId.current = requestAnimationFrame(analyzeFrame);
    } else {
      if (analysisFrameId.current) cancelAnimationFrame(analysisFrameId.current);
    }
    return () => {
      if (analysisFrameId.current) cancelAnimationFrame(analysisFrameId.current);
    };
  }, [view, analyzeFrame]);

  const triggerAutoCapture = () => {
    if (!videoRef.current || !canvasRef.current || isCapturing) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsCapturing(true);
    setShowShutterAnimation(true);

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const cropW = vw * 0.80;
    const cropH = vh * 0.55;
    const startX = (vw - cropW) / 2;
    const startY = (vh - cropH) / 2;

    canvas.width = cropW;
    canvas.height = cropH;
    ctx.drawImage(video, startX, startY, cropW, cropH, 0, 0, cropW, cropH);

    canvas.toBlob((blob) => {
      setShowShutterAnimation(false);
      if (blob) {
        const file = new File([blob], `capture_${Date.now()}.jpg`, { type: "image/jpeg" });
        handleAutoCapture(file);
      }
      setIsCapturing(false);
    }, 'image/jpeg', 0.92);
  };

  const handleAutoCapture = (file: File) => {
    setCaptureState(prev => {
      if (prev.type === 'IDLE') {
        // First capture = primary photo
        return { type: 'CAPTURING_PRODUCT', primaryFile: file, extraFiles: [], currentStep: 0 };
      } else if (prev.type === 'CAPTURING_PRODUCT') {
        if (prev.currentStep === 0) {
          // Primary captured, now at step 1 (first extra)
          return {
            type: 'CAPTURING_PRODUCT',
            primaryFile: prev.primaryFile,
            extraFiles: [file],
            currentStep: 1
          };
        } else if (prev.currentStep < 3) {
          // Add extra angle
          return {
            type: 'CAPTURING_PRODUCT',
            primaryFile: prev.primaryFile,
            extraFiles: [...prev.extraFiles, file],
            currentStep: prev.currentStep + 1
          };
        }
      }
      return prev;
    });
    setOverrideTapCount(0);
  };

  const handleManualCapture = () => {
    if (!videoRef.current || !canvasRef.current) return;

    // Quality gate check (allow override after 2 taps)
    const now = Date.now();
    const canOverride = now < tapAnywayUntil.current;

    if (!qualityPass && !canOverride) {
      tapAnywayUntil.current = now + 4000;
      setOverrideTapCount(c => c + 1);
      if (overrideTapCount >= 1) {
        setQualityTipMessage(getQualityTip(qualityReason));
        setShowQualityTip(true);
      }
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsCapturing(true);
    setShowShutterAnimation(true);

    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const cropW = vw * 0.80;
    const cropH = vh * 0.55;
    const startX = (vw - cropW) / 2;
    const startY = (vh - cropH) / 2;

    canvas.width = cropW;
    canvas.height = cropH;
    ctx.drawImage(video, startX, startY, cropW, cropH, 0, 0, cropW, cropH);

    canvas.toBlob((blob) => {
      setShowShutterAnimation(false);
      if (blob) {
        const file = new File([blob], `capture_${Date.now()}.jpg`, { type: "image/jpeg" });
        handleAutoCapture(file);
      }
      setIsCapturing(false);
    }, 'image/jpeg', 0.92);
  };

  const handleCaptureStateAction = (action: 'DONE' | 'RETAKE' | 'CONTINUE' | 'PROCESS_ALL') => {
    setCaptureState(prev => {
      switch (action) {
        case 'DONE':
          if (prev.type === 'CAPTURING_PRODUCT' && prev.primaryFile) {
            return {
              type: 'REVIEW_QUEUE',
              products: [{ primary: prev.primaryFile, extras: prev.extraFiles }]
            };
          }
          return prev;
        case 'RETAKE':
          return { type: 'IDLE' };
        case 'CONTINUE':
          return { type: 'IDLE' };
        case 'PROCESS_ALL':
          if (prev.type === 'REVIEW_QUEUE' && prev.products.length > 0) {
            setTimeout(() => processImages(prev.products), 0);
          }
          return prev;
        default:
          return prev;
      }
    });
  };

  const processImages = async (products: { primary: File; extras: File[] }[]) => {
    if (products.length === 0) return;
    setView('PROCESSING');
    setCaptureState({ type: 'IDLE' });

    const results: ScannedProduct[] = [];
    let failedCount = 0;

    for (let i = 0; i < products.length; i += 3) {
      const chunk = products.slice(i, i + 3);
      const promises = chunk.map(async (bundle) => {
        try {
          const res = await uploadAndPredict(bundle.primary);
          if (res) {
            const extraIds: string[] = [];
            for (const extraFile of bundle.extras) {
              const extraRes = await uploadAndPredict(extraFile, true);
              if (extraRes) extraIds.push(extraRes.temp_image_id);
            }

            return {
              id: crypto.randomUUID(),
              file: bundle.primary,
              previewUrl: getImageUrl(res.temp_image_id),
              predictedName: res.predicted_name || "",
              predictedCategory: res.predicted_category || "Kirana",
              predictedUnit: res.predicted_unit || "per_piece",
              predictedPrice: res.predicted_price || "0",
              tempImageId: res.temp_image_id,
              originalTempId: res.original_temp_id,
              wasCatalogUsed: res.was_catalog_used_by_default,
              priceFromAi: (res.predicted_price ? parseFloat(res.predicted_price) : 0) > 0,
              aiConfidence: res.predicted_confidence,
              alternatives: res.alternative_names || [],
              catalogImageUrl: res.catalog_image_url,
              isProcessing: false,
              extraFiles: bundle.extras,
              extraTempIds: extraIds
            } as ScannedProduct;
          } else {
            failedCount++;
            return null;
          }
        } catch (err) {
          console.error("Failed to process image:", err);
          failedCount++;
          return null;
        }
      });
      const chunkResults = await Promise.all(promises);
      chunkResults.forEach(r => { if (r) results.push(r); });
    }

    if (failedCount > 0) {
      alert(`Failed to process ${failedCount} image(s). Please try again.`);
    }

    setScannedProducts(results);
    setView('GRID');
  };

  // 3. Handle Gallery Selection
  const handleGallerySelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      setView('PROCESSING');

      const results: GalleryScannedProduct[] = [];

      for (const file of files) {
        const res = await uploadAndPredict(file);
        if (res) {
          const bgUrl = res.was_catalog_used_by_default ? res.original_temp_id : res.temp_image_id;
          results.push({
            id: crypto.randomUUID(),
            localFile: file,
            localUrl: URL.createObjectURL(file),
            predictedName: res.predicted_name || "",
            predictedCategory: res.predicted_category || "Kirana",
            predictedUnit: res.predicted_unit || "per_piece",
            predictedPrice: res.predicted_price || "0",
            bgRemovedUrl: bgUrl,
            originalS3Url: undefined,
            catalogImageUrl: res.catalog_image_url,
            wasCatalogUsed: res.was_catalog_used_by_default || false,
            aiConfidence: res.predicted_confidence,
            alternatives: res.alternative_names || [],
            priceFromAi: (res.predicted_price ? parseFloat(res.predicted_price) : 0) > 0,
            selectedSide: bgUrl ? 'BackgroundRemoved' : 'Original',
            isProcessing: false,
            needsCrop: false,
            extraFiles: [],
            extraS3Urls: []
          });
        }
      }

      setGalleryProducts(results);
      setView('GALLERY_GRID');
      e.target.value = '';
    }
  };

  // 5. Save All
  const saveAllProducts = async () => {
    if (!userId || isSaving) return;
    setIsSaving(true);

    const isGallery = view === 'GALLERY_GRID';
    const productsToSave = isGallery ? galleryProducts : scannedProducts;

    if (productsToSave.length === 0) {
      setIsSaving(false);
      return;
    }

    const hasInvalid = productsToSave.some(p => p.predictedName.trim() === "" || parseFloat(p.predictedPrice) <= 0);
    if (hasInvalid) {
      setShowValidationErrors(true);
      alert("Please ensure all products have a name and a valid price.");
      setIsSaving(false);
      return;
    }
    setShowValidationErrors(false);

    const payloadProducts: BulkProductItem[] = [];

    for (const p of productsToSave) {
      let primaryTempId = '';
      let extraIds: string[] = [];
      let skipExtraBgRemoval = false;

      if (isGallery) {
        const gp = p as GalleryScannedProduct;
        skipExtraBgRemoval = gp.selectedSide === 'Original';

        if (skipExtraBgRemoval) {
           primaryTempId = gp.originalS3Url || '';
           if (!primaryTempId) {
             const res = await uploadAndPredict(gp.localFile, true);
             if (res) primaryTempId = res.temp_image_id;
           }
        } else {
           primaryTempId = gp.bgRemovedUrl || '';
        }

        for (const f of gp.extraFiles) {
           const res = await uploadAndPredict(f, true);
           if (res) extraIds.push(res.temp_image_id);
        }
      } else {
        const sp = p as ScannedProduct;
        primaryTempId = sp.tempImageId;
        extraIds = sp.extraTempIds;
      }

      payloadProducts.push({
        product_name: p.predictedName,
        price: parseFloat(p.predictedPrice),
        unit: p.predictedUnit,
        category: p.predictedCategory,
        temp_image_id: primaryTempId,
        extra_image_ids: extraIds,
        skip_extra_bg_removal: skipExtraBgRemoval
      });
    }

    const success = await bulkAddProducts({
      owner_id: userId,
      products: payloadProducts
    });

    setIsSaving(false);
    if (success) {
      alert("All products added successfully!");
      router.push("/myshop");
    } else {
      alert("Failed to save products. Please try again.");
    }
  };

  // 6. Voice Input for Edit Modal
  const startVoiceInput = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice typing is not supported in this browser.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.onresult = (event: any) => {
      const text = event.results[0][0].transcript;
      if (editingProduct) {
        setEditingProduct({ ...editingProduct, predictedName: text });
      }
    };
    recognition.start();
  };

  // Helper for quality tips
  const getQualityTip = (reason: string) => {
    switch (reason) {
      case 'Blurry': return 'Hold phone steady with two hands, elbows tucked. Tap screen to focus on label. Clean camera lens.';
      case 'Too dark': return 'Turn on flash or move to better lighting. Avoid shadows on the product.';
      case 'Overexposed': return 'Reduce flash intensity or move back from bright lights. Avoid direct glare on shiny packs.';
      case 'Low contrast': return 'Ensure product label faces camera directly. Avoid busy or reflective backgrounds.';
      case 'No text detected': return 'Move closer so label fills the frame. Ensure good lighting on text.';
      default: return 'Retake photo with better lighting, stability, and framing.';
    }
  };

  // Derived values
  const isFramedWell = qualityPass;
  const isIdle = captureState.type === 'IDLE';
  const isCapturingProduct = captureState.type === 'CAPTURING_PRODUCT';
  const isProductCaptured = captureState.type === 'PRODUCT_CAPTURED';
  const isReviewQueue = captureState.type === 'REVIEW_QUEUE';
  const queueProducts = isReviewQueue ? captureState.products : [];

  return (
    <div className="min-h-screen bg-black flex flex-col">

      {/* CAMERA VIEW */}
      {view === 'CAMERA' && (
        <div className="flex-1 relative flex flex-col">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="absolute inset-0 w-full h-full object-cover"
          />
          <canvas ref={canvasRef} className="hidden" />

          {/* 1. RETICLE WITH ANIMATION */}
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className={`relative w-[80%] h-[55%] border-4 rounded-lg transition-all duration-200 ${
              isCapturingProduct ? 'border-blue-500' :
              qualityPass ? 'border-green-500' : 'border-red-500'
            }`}>
              {/* Corner brackets */}
              <div className="absolute -top-3 -left-3 w-6 h-6 border-t-6 border-l-6 rounded-tl-lg"
                style={{ borderColor: isCapturingProduct ? '#3b82f6' : qualityPass ? '#22c55e' : '#ef4444' }} />
              <div className="absolute -top-3 -right-3 w-6 h-6 border-t-6 border-r-6 rounded-tr-lg"
                style={{ borderColor: isCapturingProduct ? '#3b82f6' : qualityPass ? '#22c55e' : '#ef4444' }} />
              <div className="absolute -bottom-3 -left-3 w-6 h-6 border-b-6 border-l-6 rounded-bl-lg"
                style={{ borderColor: isCapturingProduct ? '#3b82f6' : qualityPass ? '#22c55e' : '#ef4444' }} />
              <div className="absolute -bottom-3 -right-3 w-6 h-6 border-b-6 border-r-6 rounded-br-lg"
                style={{ borderColor: isCapturingProduct ? '#3b82f6' : qualityPass ? '#22c55e' : '#ef4444' }} />

              {/* Center pulsing dot when ready */}
              {qualityPass && isIdle && (
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 bg-green-500/30 border-2 border-green-500 rounded-full animate-pulse" />
              )}

              {/* Status text inside reticle */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white text-xs bg-black/50 px-2 py-1 rounded">
                {isCapturingProduct && captureState.type === 'CAPTURING_PRODUCT'
                  ? (captureState.currentStep === 0
                    ? '📷 Capturing Main Photo...'
                    : `📷 Capturing Angle ${captureState.currentStep} of 3...`)
                  : qualityPass
                    ? '✅ Perfect! Hold still — Auto-capturing...'
                    : qualityReason === 'Blurry'
                      ? '⚠️ Blurry — Hold steady'
                      : qualityReason === 'Too dark'
                        ? '🌙 Too dark — Turn on flash'
                        : qualityReason === 'Overexposed'
                          ? '☀️ Too bright — Reduce glare'
                          : qualityReason === 'Low contrast'
                            ? '📷 Low contrast — Face label to camera'
                            : '📝 No text — Move closer to label'}
              </div>
            </div>
          </div>

          {/* 2. SHUTTER ANIMATION OVERLAY */}
          {showShutterAnimation && (
            <div
              className="fixed inset-0 bg-white z-50 animate-flash"
              style={{ animation: 'flash 0.2s ease-out' }}
            />
          )}

          {/* 3. QUALITY DEBUG OVERLAY (Top Left - Collapsible) */}
          <div className="absolute top-12 left-4 z-20">
            <details className="group">
              <summary className="cursor-pointer select-none">
                <div className={`bg-black/70 text-white text-xs p-2 rounded font-mono flex items-center justify-between gap-2 min-w-[180px] ${qualityPass ? 'border border-green-500' : 'border border-yellow-500'}`}>
                  <span>{qualityPass ? '✅ QUALITY PASS' : '⚠️ CHECKS'}</span>
                  <span className="text-yellow-400">▼</span>
                </div>
              </summary>
              <div className="bg-black/70 text-white text-xs p-2 rounded font-mono mt-1 border border-gray-600">
                <div>Sharpness: {sharpness.toFixed(0)} ({sharpness > SHARPNESS_THRESHOLD ? '✅' : '❌'} &gt;{SHARPNESS_THRESHOLD})</div>
                <div>Brightness: {brightness.toFixed(0)} ({brightness > MIN_BRIGHTNESS && brightness < MAX_BRIGHTNESS ? '✅' : '❌'} {MIN_BRIGHTNESS}-{MAX_BRIGHTNESS})</div>
                <div>Contrast: {contrast.toFixed(0)} ({contrast > MIN_CONTRAST ? '✅' : '❌'} &gt;{MIN_CONTRAST})</div>
                <div>Steady: {qualityPass || qualityReason !== 'Blurry' ? '✅' : '❌'}</div>
                <div>Distance: {qualityPass || qualityReason !== 'Too far' ? '✅' : '❌'}</div>
                <div>Text: {hasText ? '✅' : '❌'}</div>
              </div>
            </details>
          </div>

          {/* 4. STATUS BANNER (Top Center) */}
          <div className="absolute top-8 left-1/2 -translate-x-1/2 z-20 animate-slide-down">
            <div className={`px-5 py-3 rounded-full text-center font-semibold text-white text-sm shadow-lg ${
              isCapturingProduct ? 'bg-blue-600' :
              qualityPass ? 'bg-green-600' : 'bg-red-600'
            }`}>
              {isCapturingProduct && captureState.type === 'CAPTURING_PRODUCT'
                ? (captureState.currentStep === 0
                  ? '📷 Capturing Main Photo...'
                  : `📷 Capturing Angle ${captureState.currentStep} of 3...`)
                : qualityPass
                  ? '✅ Perfect! Hold still — Auto-capturing...'
                  : qualityReason === 'Blurry'
                    ? '✋ Hold phone steady'
                    : qualityReason === 'Too dark'
                      ? '🌙 Too dark — Turn on flash'
                      : qualityReason === 'Overexposed'
                        ? '☀️ Too bright — Reduce glare'
                        : qualityReason === 'Low contrast'
                          ? '📷 Face label to camera'
                          : '📝 No text — Move closer'}
            </div>
          </div>

          {/* 5. FLASH BUTTON */}
          <button
            onClick={() => {
              const track = stream?.getVideoTracks()[0];
              if (track && 'torch' in track.getCapabilities()) {
                const capabilities = track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean };
                if (capabilities.torch) {
                  track.applyConstraints({ advanced: [{ torch: !capabilities.torch }] as any }).catch(() => {});
                }
              }
            }}
            className="absolute top-16 right-4 z-20 w-12 h-12 rounded-full bg-black/60 flex items-center justify-center"
            aria-label="Toggle flash"
          >
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </button>

          {/* 6. GALLERY BUTTON */}
          {(!isCapturingProduct && !isProductCaptured) && (
            <label className="absolute top-28 right-4 z-20 w-14 h-28 bg-black/60 rounded-2xl flex flex-col items-center justify-center cursor-pointer p-2">
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleGallerySelect}
              />
              <svg className="w-6 h-6 text-white mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="text-white text-[10px] font-medium text-center">Gallery</span>
            </label>
          )}

          {/* 7. CAPTURED PRODUCTS QUEUE (Bottom - Scrollable) */}
          {(queueProducts.length > 0 || isCapturingProduct) && (
            <div className="absolute bottom-0 left-0 right-0 pb-24 px-4 z-20">
              {/* Queue Header */}
              {(queueProducts.length > 0 || isCapturingProduct) && (
                <div className="flex items-center justify-between mb-3 px-2">
                  <span className="text-white font-bold text-lg">
                    {isCapturingProduct ? 'Current Product' : `Captured: ${queueProducts.length}`}
                  </span>
                  {queueProducts.length > 0 && (
                    <span className="text-white/70 text-sm">Swipe to review</span>
                  )}
                </div>
              )}

              {/* Horizontal scroll of products */}
              <div className="flex space-x-3 pb-2 overflow-x-auto scrollbar-hide">
                {/* Current product being captured */}
                {isCapturingProduct && captureState.type === 'CAPTURING_PRODUCT' && (
                  <div className="flex-shrink-0 w-24 flex flex-col items-center">
                    <div className="relative w-20 h-20 rounded-xl border-3 bg-gray-900/50 overflow-hidden">
                      {captureState.currentStep === 0 ? (
                        <div className="w-full h-full flex items-center justify-center border-3 border-green-500">
                          <svg className="w-8 h-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                        </div>
                      ) : (
                        captureState.primaryFile && (
                          <img
                            src={URL.createObjectURL(captureState.primaryFile)}
                            className="w-full h-full object-cover"
                          />
                        )
                      )}
                      {/* Step indicator */}
                      <div className="absolute -top-2 -right-2 bg-blue-500 text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center">
                        {captureState.currentStep === 0 ? '📷' : captureState.currentStep}
                      </div>
                    </div>
                    {/* Extra angles preview */}
                    {captureState.extraFiles.length > 0 && (
                      <div className="flex space-x-1 mt-1">
                        {captureState.extraFiles.map((_, i) => (
                          <div key={i} className="w-5 h-5 rounded bg-gray-700 border border-gray-500" />
                        ))}
                        {captureState.extraFiles.length < 3 && (
                          <div className="w-5 h-5 rounded bg-gray-800 border-2 border-dashed border-gray-500" />
                        )}
                      </div>
                    )}
                    <p className="text-white text-xs text-center mt-1">
                      {captureState.currentStep === 0 ? 'Main Photo' : `Angle ${captureState.currentStep}/3`}
                    </p>
                  </div>
                )}

                {/* Captured products in queue */}
                {queueProducts.map((product, index) => (
                  <div key={index} className="flex-shrink-0 w-24 flex flex-col items-center">
                    <div className="relative w-20 h-20 rounded-xl border-3 border-primary-500 bg-gray-900/50 overflow-hidden">
                      <img
                        src={URL.createObjectURL(product.primary)}
                        className="w-full h-full object-cover"
                      />
                      {/* Number badge */}
                      <div className="absolute -top-2 -right-2 bg-primary-500 text-white text-sm font-bold w-7 h-7 rounded-full flex items-center justify-center">
                        {index + 1}
                      </div>
                      {/* Extra count */}
                      {product.extras.length > 0 && (
                        <div className="absolute bottom-1 left-1 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded">
                          +{product.extras.length}
                        </div>
                      )}
                    </div>
                    <p className="text-white text-xs text-center mt-1">Product {index + 1}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8. BOTTOM ACTION BUTTONS */}
          <div className="absolute bottom-0 left-0 right-0 p-4 pb-safe flex flex-col items-center space-y-3">
            {/* Main Action Buttons */}
            <div className="w-full max-w-md flex flex-col space-y-3">
              {isIdle && queueProducts.length === 0 && (
                // Initial state - Gallery button as main action
                <label className="w-full h-14 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center gap-3 text-white font-bold text-lg cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleGallerySelect}
                  />
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  Choose from Gallery
                </label>
              )}

              {isIdle && queueProducts.length > 0 && (
                // Process all button
                <button
                  onClick={() => handleCaptureStateAction('PROCESS_ALL')}
                  className="w-full h-14 rounded-xl bg-teal-500 text-black font-bold text-lg flex items-center justify-center gap-3 shadow-lg"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                  Process {queueProducts.length} Product{queueProducts.length !== 1 ? 's' : ''}
                </button>
              )}

              {isCapturingProduct && captureState.type === 'CAPTURING_PRODUCT' && (
                // Two buttons: Done with Product / Retake
                <div className="flex space-x-3">
                  {captureState.primaryFile && (
                    <button
                      onClick={() => handleCaptureStateAction('DONE')}
                      className="flex-1 h-14 rounded-xl bg-green-500 text-white font-bold text-lg flex items-center justify-center gap-2"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Done with Product
                    </button>
                  )}
                  <button
                    onClick={() => handleCaptureStateAction('RETAKE')}
                    className={`flex-1 h-14 rounded-xl border-2 font-bold text-lg ${
                      captureState.primaryFile
                        ? 'border-white/30 text-white/70 bg-white/5'
                        : 'border-white/20 text-white/50 bg-white/5'
                    }`}
                  >
                    {captureState.primaryFile ? '🔄 Retake' : '✖️ Cancel'}
                  </button>
                </div>
              )}

              {isProductCaptured && (
                <button
                  onClick={() => handleCaptureStateAction('CONTINUE')}
                  className="w-full h-14 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center gap-3 text-white font-bold text-lg"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                  Continue to Next Product
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PROCESSING VIEW */}
      {view === 'PROCESSING' && (
        <div className="flex-1 flex flex-col items-center justify-center bg-gray-100">
          <div className="w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mb-4"></div>
          <h2 className="text-xl font-bold text-black mb-2">Extracting Products</h2>
          <p className="text-gray-600">Using AI to read names, categories, and prices...</p>
        </div>
      )}

      {/* GRID VIEW - Camera Verification Grid */}
      {view === 'GRID' && (
        <div className="flex-1 flex flex-col bg-gray-50">
          <div className="p-4 bg-white border-b">
            <h2 className="text-lg font-semibold text-black mb-1">Products Ready ({scannedProducts.length})</h2>
            <p className="text-sm text-gray-500">Tap any product to edit details.</p>
          </div>

          <div className="flex-1 overflow-y-auto pb-24 px-4">
            <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
              {scannedProducts.map((product) => {
                const isInvalid = product.predictedName.trim() === "" || parseFloat(product.predictedPrice) <= 0;
                const needsAttention = showValidationErrors && isInvalid;

                return (
                  <div
                    key={product.id}
                    onClick={() => setEditingProduct(product)}
                    className={`bg-white rounded-xl shadow-sm border p-3 flex flex-col cursor-pointer transition-colors ${
                      needsAttention ? 'border-red-500 border-2 bg-red-50' : 'border-gray-200'
                    }`}
                  >
                    <button
                      onClick={(e) => { e.stopPropagation(); setScannedProducts(prev => prev.filter(p => p.id !== product.id)); }}
                      className="absolute top-2 right-2 w-7 h-7 bg-white/90 rounded-full flex items-center justify-center z-10 hover:bg-white"
                    >
                      <svg className="w-3.5 h-3.5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>

                    <div className="w-full aspect-square bg-gray-50 rounded-lg mb-2 relative overflow-hidden">
                      <img src={product.previewUrl} alt={product.predictedName} className="w-full h-full object-contain p-1" />
                      {product.catalogImageUrl && (
                        <span className="absolute bottom-1 left-1 bg-black/60 text-white text-[9px] px-1.5 py-0.5 rounded">
                          {product.tempImageId === product.catalogImageUrl ? 'Catalog' : 'AI Enhanced'}
                        </span>
                      )}
                    </div>

                    <p className={`text-sm font-semibold line-clamp-2 min-h-[2.5rem] ${!product.predictedName ? 'text-red-500' : 'text-black'}`}>
                      {product.predictedName || "Tap to add name"}
                    </p>
                    <p className="text-xs text-gray-500 mb-1">{product.predictedCategory}</p>
                    <div className="flex items-center justify-between mt-auto pt-1">
                      <p className={`text-sm font-bold ${parseFloat(product.predictedPrice) <= 0 ? 'text-red-500' : 'text-black'}`}>
                        ₹{product.predictedPrice || "0"} / {product.predictedUnit.replace('per_', '')}
                      </p>
                      {product.aiConfidence === 'low' && product.predictedName && (
                        <span className="text-[9px] font-medium text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">Low confidence</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-200">
            <button
              onClick={saveAllProducts}
              disabled={isSaving}
              className="w-full bg-purple-600 text-white font-bold py-3.5 rounded-full shadow-lg disabled:opacity-50"
            >
              {isSaving ? `Uploading...` : `Add ${scannedProducts.length} Products`}
            </button>
          </div>
        </div>
      )}

      {/* GALLERY GRID VIEW */}
      {view === 'GALLERY_GRID' && (
        <div className="flex-1 flex flex-col bg-gray-50">
          <div className="p-4 bg-white border-b">
            <h2 className="text-lg font-semibold text-black mb-1">Pick the best photo</h2>
            <p className="text-sm text-gray-500">Select original or clean background. Tap to edit details.</p>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pb-24 px-4">
            {galleryProducts.map((product) => (
              <div key={product.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-3 relative">
                <div className="flex justify-between items-center mb-2">
                   <button className="text-xs font-semibold text-purple-600 flex items-center">
                     <svg className="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                     </svg>
                     Crop
                   </button>
                   <div className="flex space-x-1.5">
                     <button onClick={() => setEditingProduct(product as any)} className="text-xs border border-gray-300 px-2.5 py-0.5 rounded-lg">Edit</button>
                     <button onClick={() => setGalleryProducts(prev => prev.filter(p => p.id !== product.id))} className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center">
                       <svg className="w-3 h-3 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                       </svg>
                     </button>
                   </div>
                </div>

                <div className="flex gap-2 mb-2">
                   <div onClick={() => setGalleryProducts(prev => prev.map(p => p.id === product.id ? {...p, selectedSide: 'Original'} : p))} className={`flex-1 rounded-lg border-2 overflow-hidden cursor-pointer ${product.selectedSide === 'Original' ? 'border-purple-600' : 'border-gray-200'}`}>
                     <img src={product.localUrl} className="w-full aspect-square object-cover" />
                     <p className="text-center text-[10px] py-1 bg-gray-50 border-t border-gray-100">My photo</p>
                   </div>
                   <div onClick={() => product.bgRemovedUrl && setGalleryProducts(prev => prev.map(p => p.id === product.id ? {...p, selectedSide: 'BackgroundRemoved'} : p))} className={`flex-1 rounded-lg border-2 overflow-hidden cursor-pointer ${product.selectedSide === 'BackgroundRemoved' ? 'border-purple-600' : 'border-gray-200'}`}>
                     {product.bgRemovedUrl ? (
                       <img src={getImageUrl(product.bgRemovedUrl)} className="w-full aspect-square object-cover bg-gray-50" />
                     ) : (
                       <div className="w-full aspect-square bg-gray-100 flex items-center justify-center text-xs text-gray-400">No Clean BG</div>
                     )}
                     <p className="text-center text-[10px] py-1 bg-gray-50 border-t border-gray-100">Clean BG</p>
                   </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-gray-500">More photos ({product.extraFiles.length}/3)</span>
                  <div className="flex gap-1.5">
                    {product.extraFiles.map((f: File, i: number) => (
                      <div key={i} className="relative w-7 h-7 rounded-lg overflow-hidden">
                        <img src={URL.createObjectURL(f)} className="w-full h-full object-cover" />
                        <button onClick={() => setGalleryProducts(prev => prev.map(p => p.id === product.id ? {...p, extraFiles: p.extraFiles.filter((_: File, idx: number) => idx !== i)} : p))} className="absolute top-0 right-0 bg-black/60 text-white rounded-full p-[2px]">
                           <svg className="w-2 h-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12"></path></svg>
                        </button>
                      </div>
                    ))}
                    {product.extraFiles.length < 3 && (
                      <label className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center cursor-pointer">
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            const f = e.target.files[0];
                            setGalleryProducts(prev => prev.map(p => p.id === product.id ? {...p, extraFiles: [...p.extraFiles, f]} : p));
                          }
                        }} />
                        <svg className="w-3.5 h-3.5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"></path></svg>
                      </label>
                    )}
                  </div>
                </div>

                <p className="text-sm font-semibold text-black mt-2 truncate">{product.predictedName || "Tap Edit to add name"}</p>
                <p className="text-xs text-gray-500">{product.predictedCategory} • ₹{product.predictedPrice}</p>
              </div>
            ))}
          </div>

          <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-200">
            <button
              onClick={saveAllProducts}
              disabled={isSaving}
              className="w-full bg-purple-600 text-white font-bold py-3.5 rounded-full shadow-lg disabled:opacity-50"
            >
              {isSaving ? `Uploading...` : `Add ${galleryProducts.length} Products`}
            </button>
          </div>
        </div>
      )}

      {/* EDIT MODAL */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-black mb-4">Edit Product</h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-500 mb-1 block">Product Name</label>
                <div className="flex space-x-2">
                  <input
                    value={editingProduct.predictedName}
                    onChange={e => setEditingProduct({...editingProduct, predictedName: e.target.value})}
                    className="flex-1 bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm outline-none"
                    placeholder="Name"
                  />
                  <button onClick={startVoiceInput} className="bg-purple-600 text-white p-3 rounded-lg">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd" />
                    </svg>
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-gray-500 mb-1 block">Price (₹)</label>
                <input
                  type="number"
                  value={editingProduct.predictedPrice}
                  onChange={e => setEditingProduct({...editingProduct, predictedPrice: e.target.value})}
                  className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm outline-none"
                />
              </div>

              <div className="flex space-x-2">
                 <div className="flex-1">
                   <label className="text-xs font-bold text-gray-500 mb-1 block">Unit</label>
                   <select
                     value={editingProduct.predictedUnit}
                     onChange={e => setEditingProduct({...editingProduct, predictedUnit: e.target.value})}
                     className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm outline-none"
                   >
                     <option value="per_kg">Per Kg</option>
                     <option value="per_100g">Per 100g</option>
                     <option value="per_piece">Per Piece</option>
                   </select>
                 </div>
                 <div className="flex-1">
                   <label className="text-xs font-bold text-gray-500 mb-1 block">Category</label>
                   <select
                     value={editingProduct.predictedCategory}
                     onChange={e => setEditingProduct({...editingProduct, predictedCategory: e.target.value})}
                     className="w-full bg-gray-50 border border-gray-200 rounded-lg p-3 text-sm outline-none"
                   >
                     {["Kirana", "Snacks", "Dairy", "Drinks", "Fruits & vegetables", "TechTools", "Stat.", "Others"].map(c => (
                       <option key={c} value={c}>{c}</option>
                     ))}
                   </select>
                 </div>
              </div>
            </div>

            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => setEditingProduct(null)}
                className="flex-1 py-3 border border-gray-300 rounded-lg font-bold text-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (view === 'GALLERY_GRID') {
                    setGalleryProducts(prev => prev.map(p => p.id === editingProduct.id ? { ...p, predictedName: editingProduct.predictedName, predictedPrice: editingProduct.predictedPrice, predictedCategory: editingProduct.predictedCategory, predictedUnit: editingProduct.predictedUnit } : p));
                  } else {
                    setScannedProducts(prev => prev.map(p => p.id === editingProduct.id ? editingProduct : p));
                  }
                  setEditingProduct(null);
                }}
                className="flex-1 py-3 bg-purple-600 text-white rounded-lg font-bold"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUALITY TIP MODAL */}
      {showQualityTip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setShowQualityTip(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm text-center" onClick={e => e.stopPropagation()}>
            <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">💡 Photo Tip</h3>
            <p className="text-gray-600 mb-6 whitespace-pre-line">{qualityTipMessage}</p>
            <button
              onClick={() => setShowQualityTip(false)}
              className="w-full bg-purple-600 text-white py-3 rounded-lg font-bold"
            >
              Got it, I'll Retake
            </button>
          </div>
        </div>
      )}

      {/* CSS Animations */}
      <style jsx global>{`
        @keyframes flash {
          0% { opacity: 1; }
          50% { opacity: 0.5; }
          100% { opacity: 0; }
        }
        @keyframes slide-down {
          from { opacity: 0; transform: translateX(-50%) translateY(-20px); }
          to { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
        .animate-slide-down { animation: slide-down 0.3s ease-out; }
        .animate-flash { animation: flash 0.2s ease-out; }
        .animate-pulse { animation: pulse 1s ease-in-out infinite; }
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 0.5; }
          50% { transform: scale(1.2); opacity: 0.8; }
        }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}