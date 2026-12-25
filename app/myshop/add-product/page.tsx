"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getUserIdFromToken, uploadAndPredict, bulkAddProducts } from "../../../lib/api";
import { ScannedProduct, GalleryScannedProduct, BulkProductItem } from "../../../lib/types";

// ───────────────────────── Settings (same ideas as the Android screen) ─────────────────────────
// ONE place that defines the photo box. The drawing, the checks and the saved photo all use it.
const BOX_W = 0.94;   // width as a share of the camera area
const BOX_H = 0.78;   // height as a share of the camera area
const BOX_CY = 0.55;  // vertical centre (a little low, so the status pill never covers the box)

const SHARPNESS_THRESHOLD = 20;  // raised from 12 to properly reject blurry images before backend check (was causing good images to fail downstream)
const DARK_LEVEL = 22;           // average brightness below this = too dark
const MOTION_LIMIT = 14;         // frame-to-frame change above this = camera is moving
const REQUIRED_GOOD_FRAMES = 4;  // ~1 second of everything being right (Auto mode only)
const AUTO_CAPTURE_DELAY_MS = 800;
const ANALYSIS_MS = 250;         // look at the picture 4 times per second, not every frame
const MAX_GALLERY = 15;
const MAX_EXTRAS = 3;

const CATEGORIES = ["Kirana", "Snacks", "Dairy", "Drinks", "Fruits & vegetables", "TechTools", "Stat.", "Others", "Fashion"];
const UNITS: [string, string][] = [["per_kg", "per kg"], ["per_100g", "per 100 g"], ["per_piece", "per piece"]];

type View = "CAMERA" | "PROCESSING" | "GRID" | "GALLERY_GRID";
type Status = "ok" | "steady" | "dark" | "blurry";
type Shot = { id: string; file: File; url: string };
type Bundle = { id: string; primary: Shot; extras: Shot[] };
type Draft = {
  id: string; name: string; price: string; unit: string; category: string;
  alternatives: string[]; priceFromAi: boolean; ownPhoto: string; catalogPhoto: string; photoId: string;
};

// ───────────────────────── Small helpers ─────────────────────────
const imgUrl = (idOrUrl?: string | null) =>
  !idOrUrl ? "" : idOrUrl.startsWith("http") ? idOrUrl : `https://api.avapp.in/temp/${idOrUrl}`;
const priceNum = (p: string) => parseFloat(p) || 0;
const shownPrice = (p: string) => { const n = priceNum(p); return Number.isInteger(n) ? String(n) : p; };
const unitLabel = (u: string) => u.replace("per_", "").replace("_", " ");
const newShot = (file: File): Shot => ({ id: crypto.randomUUID(), file, url: URL.createObjectURL(file) });

// Maps the green box (drawn on screen) to the matching area of the real video picture.
// The video fills the camera area with object-cover, so the picture is scaled and cut at the edges.
function boxSource(v: HTMLVideoElement, st: HTMLElement) {
  const r = st.getBoundingClientRect();
  const cw = r.width, ch = r.height;
  if (!cw || !ch || !v.videoWidth || !v.videoHeight) return null;
  const s = Math.max(cw / v.videoWidth, ch / v.videoHeight);
  const offX = (v.videoWidth * s - cw) / 2;
  const offY = (v.videoHeight * s - ch) / 2;
  const bw = cw * BOX_W, bh = ch * BOX_H;
  const bx = (cw - bw) / 2, by = ch * BOX_CY - bh / 2;
  const sx = Math.max(0, (bx + offX) / s), sy = Math.max(0, (by + offY) / s);
  const sw = Math.min(v.videoWidth - sx, bw / s), sh = Math.min(v.videoHeight - sy, bh / s);
  return { sx, sy, sw, sh };
}

function useObjectUrl(f?: File) {
  const [u, setU] = useState("");
  useEffect(() => {
    if (!f) { setU(""); return; }
    const x = URL.createObjectURL(f);
    setU(x);
    return () => URL.revokeObjectURL(x);
  }, [f]);
  return u;
}

function Icon({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={d} />
    </svg>
  );
}
const I = {
  back: "M15 19l-7-7 7-7",
  close: "M6 18L18 6M6 6l12 12",
  gallery: "M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z",
  bolt: "M13 10V3L4 14h7v7l9-11h-7z",
  layers: "M12 3L2 8l10 5 10-5-10-5zM2 13l10 5 10-5M2 17.5l10 5 10-5",
  camera: "M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9zM15 13a3 3 0 11-6 0 3 3 0 016 0z",
  check: "M5 13l4 4L19 7",
  mic: "M19 11a7 7 0 01-14 0m7 7v4m-4 0h8M12 2a3 3 0 00-3 3v6a3 3 0 006 0V5a3 3 0 00-3-3z",
  crop: "M6 2v14a2 2 0 002 2h14M2 6h14a2 2 0 012 2v14",
  plus: "M12 4v16m8-8H4",
};

// ───────────────────────── Edit sheet (bottom sheet on phones, dialog on desktop) ─────────────────────────
function EditSheet({ draft, onClose, onSave }: { draft: Draft; onClose: () => void; onSave: (d: Draft) => void }) {
  const [d, setD] = useState(draft);
  const [tried, setTried] = useState(false);
  const [listening, setListening] = useState(false);
  const priceRef = useRef<HTMLInputElement>(null);
  const hasPhotoChoice = !!d.ownPhoto && !!d.catalogPhoto && d.ownPhoto !== d.catalogPhoto;

  useEffect(() => {
    // Only the price is missing: put the cursor there straight away
    if (!d.price && d.name) { const t = setTimeout(() => priceRef.current?.focus(), 250); return () => clearTimeout(t); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const startVoice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { alert("Voice typing is not supported in this browser."); return; }
    const rec = new SR();
    rec.lang = "en-IN";
    rec.maxAlternatives = 1;
    rec.onresult = (ev: any) => {
      const spoken: string = (ev.results[0][0].transcript || "").trim();
      if (spoken) {
        const neat = spoken.split(" ").map(w => (w.length > 2 ? w.charAt(0).toUpperCase() + w.slice(1) : w)).join(" ");
        setD(p => ({ ...p, name: neat.slice(0, 70) }));
      }
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    setListening(true);
    try { rec.start(); } catch { setListening(false); }
  };

  const nameError = tried && !d.name.trim();
  const priceError = tried && priceNum(d.price) <= 0;
  const input = "w-full rounded-xl border bg-white px-3 py-3 text-base outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-200";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="flex max-h-[92dvh] w-full flex-col rounded-t-3xl bg-white text-gray-900 shadow-xl sm:max-w-md sm:rounded-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="overflow-y-auto px-5 pb-2 pt-5">
          <h2 className="mb-4 text-lg font-bold">Edit product</h2>
          <div className="space-y-4">
            {hasPhotoChoice && (
              <div className="flex gap-4">
                {[["My photo", d.ownPhoto], ["Catalog photo", d.catalogPhoto]].map(([cap, id]) => (
                  <button key={cap} type="button" onClick={() => setD({ ...d, photoId: id })} className="flex flex-col items-center gap-1">
                    <span className={`relative block h-24 w-24 overflow-hidden rounded-xl bg-gray-50 ${d.photoId === id ? "border-[3px] border-purple-600" : "border border-gray-300"}`}>
                      <img src={imgUrl(id)} alt={cap} className="h-full w-full object-contain p-1" />
                      {d.photoId === id && (
                        <span className="absolute right-1 top-1 rounded-full bg-purple-600 p-0.5 text-white"><Icon d={I.check} className="h-3 w-3" /></span>
                      )}
                    </span>
                    <span className={`text-xs ${d.photoId === id ? "font-bold" : ""}`}>{cap}</span>
                  </button>
                ))}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-gray-500">Product name</label>
              <div className="flex gap-2">
                {!hasPhotoChoice && d.photoId && (
                  <img src={imgUrl(d.photoId)} alt="" className="h-14 w-14 shrink-0 rounded-xl bg-gray-50 object-contain" />
                )}
                <input
                  value={d.name}
                  onChange={e => setD({ ...d, name: e.target.value.slice(0, 70) })}
                  className={`${input} ${nameError ? "border-red-500" : "border-gray-200"}`}
                  placeholder="Name"
                />
                <button
                  type="button"
                  onClick={startVoice}
                  aria-label="Speak the name"
                  className={`shrink-0 rounded-xl px-3 text-white ${listening ? "bg-red-500" : "bg-purple-600"}`}
                >
                  <Icon d={I.mic} />
                </button>
              </div>
              {nameError && <p className="mt-1 text-xs text-red-500">Name is required</p>}
            </div>

            {d.alternatives.length > 0 && (
              <div>
                <p className="mb-1 text-xs text-gray-500">Maybe it is: tap one to use it</p>
                <div className="flex flex-wrap gap-2">
                  {d.alternatives.map(a => (
                    <button key={a} type="button" onClick={() => setD({ ...d, name: a })} className="rounded-full border border-gray-300 px-3 py-1 text-sm">
                      {a}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-gray-500">Price (₹)</label>
              <input
                ref={priceRef}
                inputMode="decimal"
                value={d.price === "0" ? "" : d.price}
                onChange={e => {
                  const c = e.target.value.replace(/[^0-9.]/g, "");
                  if ((c.match(/\./g) || []).length <= 1 && c.length <= 9 && (c.split(".")[1] || "").length <= 2) setD({ ...d, price: c, priceFromAi: false });
                }}
                className={`${input} ${priceError ? "border-red-500" : "border-gray-200"}`}
                placeholder="0"
              />
              {priceError && <p className="mt-1 text-xs text-red-500">Add the price</p>}
              {!priceError && d.priceFromAi && priceNum(d.price) > 0 && <p className="mt-1 text-xs text-gray-500">AI estimate. Please check it.</p>}
            </div>

            <div>
              <p className="mb-1 text-xs font-bold text-gray-500">Sold per</p>
              <div className="flex flex-wrap gap-2">
                {UNITS.map(([v, label]) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setD({ ...d, unit: v })}
                    className={`rounded-full border px-4 py-2 text-sm ${d.unit === v ? "border-purple-600 bg-purple-600 font-bold text-white" : "border-gray-300"}`}
                  >
                    {d.unit === v ? "✓ " : ""}{label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-gray-500">Category</label>
              <select value={d.category} onChange={e => setD({ ...d, category: e.target.value })} className={`${input} border-gray-200`}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="flex gap-3 border-t border-gray-100 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <button onClick={onClose} className="h-12 flex-1 rounded-xl border border-gray-300 font-bold text-gray-600">Cancel</button>
          <button
            onClick={() => { setTried(true); if (d.name.trim()) onSave({ ...d, name: d.name.trim(), price: d.price || "0" }); }}
            className="h-12 flex-1 rounded-xl bg-purple-600 font-bold text-white"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

// ───────────────────────── Crop dialog (gallery photos) ─────────────────────────
function CropDialog({ src, onClose, onDone }: { src: string; onClose: () => void; onDone: (f: File) => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [scale, setScale] = useState(1);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => { const i = new Image(); i.onload = () => setImg(i); i.src = src; }, [src]);

  // Keep the picture inside the box, using its real (fitted) size
  const clamp = (o: { x: number; y: number }, s: number) => {
    const b = boxRef.current?.clientWidth || 1;
    if (!img) return o;
    const fit = Math.min(b / img.naturalWidth, b / img.naturalHeight);
    const mx = Math.max(0, (img.naturalWidth * fit * s - b) / 2);
    const my = Math.max(0, (img.naturalHeight * fit * s - b) / 2);
    return { x: Math.min(mx, Math.max(-mx, o.x)), y: Math.min(my, Math.max(-my, o.y)) };
  };
  const zoomTo = (s: number) => { const z = Math.min(5, Math.max(1, s)); setScale(z); setOff(o => clamp(o, z)); };

  const confirm = () => {
    if (!img || !boxRef.current) return;
    setBusy(true);
    const b = boxRef.current.clientWidth;
    const fit = Math.min(b / img.naturalWidth, b / img.naturalHeight);
    const total = fit * scale;
    const startX = (b - img.naturalWidth * total) / 2 + off.x;
    const startY = (b - img.naturalHeight * total) / 2 + off.y;
    const out = Math.round(Math.min(1600, Math.max(600, b / total)));
    const ratio = out / b;
    const c = document.createElement("canvas");
    c.width = out; c.height = out;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";            // empty areas are white, same as the preview
    ctx.fillRect(0, 0, out, out);
    ctx.setTransform(total * ratio, 0, 0, total * ratio, startX * ratio, startY * ratio);
    ctx.drawImage(img, 0, 0);
    c.toBlob(blob => {
      setBusy(false);
      if (blob) onDone(new File([blob], `crop_${Date.now()}.jpg`, { type: "image/jpeg" }));
      else onClose();
    }, "image/jpeg", 0.92);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4" onClick={onClose}>
      <div className="w-full rounded-t-3xl bg-white p-5 text-gray-900 sm:max-w-md sm:rounded-2xl" onClick={e => e.stopPropagation()}>
        <h2 className="text-lg font-bold">Crop photo</h2>
        <p className="mb-3 text-sm text-gray-500">Drag to move and use the slider to zoom, so the product sits inside the box.</p>
        <div
          ref={boxRef}
          className="relative mx-auto aspect-square w-full max-w-[min(100%,60dvh)] touch-none overflow-hidden rounded-xl border border-gray-300 bg-white"
          onPointerDown={e => { drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={e => {
            if (!drag.current) return;
            const dx = e.clientX - drag.current.x, dy = e.clientY - drag.current.y;
            drag.current = { x: e.clientX, y: e.clientY };
            setOff(o => clamp({ x: o.x + dx, y: o.y + dy }, scale));
          }}
          onPointerUp={() => { drag.current = null; }}
          onPointerCancel={() => { drag.current = null; }}
          onWheel={e => zoomTo(scale - e.deltaY * 0.002)}
        >
          {img && (
            <img
              src={src}
              alt="Crop preview"
              draggable={false}
              className="pointer-events-none h-full w-full select-none object-contain"
              style={{ transform: `translate(${off.x}px, ${off.y}px) scale(${scale})` }}
            />
          )}
        </div>
        <input type="range" min={1} max={5} step={0.05} value={scale} onChange={e => zoomTo(parseFloat(e.target.value))} className="mt-4 w-full accent-purple-600" aria-label="Zoom" />
        <div className="mt-4 flex gap-3">
          <button onClick={onClose} className="h-12 flex-1 rounded-xl border border-gray-300 font-bold text-gray-600">Cancel</button>
          <button onClick={confirm} disabled={busy || !img} className="h-12 flex-1 rounded-xl bg-purple-600 font-bold text-white disabled:opacity-50">
            {busy ? "Cropping…" : "Use this crop"}
          </button>
        </div>
      </div>
    </div>
  );
}

function FileThumb({ file, onRemove, size = "h-10 w-10" }: { file: File; onRemove: () => void; size?: string }) {
  const url = useObjectUrl(file);
  return (
    <div className={`relative ${size} shrink-0`}>
      {url && <img src={url} alt="" className="h-full w-full rounded-lg object-cover" />}
      <button type="button" onClick={onRemove} aria-label="Remove photo" className="absolute -right-1 -top-1 rounded-full bg-black/70 p-[3px] text-white">
        <Icon d={I.close} className="h-3 w-3" />
      </button>
    </div>
  );
}

function PhotoTile({ src, label, selected, loading, onClick }: { src?: string; label: string; selected: boolean; loading: boolean; onClick: () => void }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center">
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        className={`relative aspect-square w-full overflow-hidden rounded-xl bg-gray-50 ${selected ? "border-[3px] border-purple-600" : "border border-gray-300"}`}
      >
        {src && !loading && <img src={src} alt={label} className="h-full w-full object-contain p-1" />}
        {loading && <span className="absolute inset-0 m-auto h-7 w-7 animate-spin rounded-full border-2 border-purple-600 border-t-transparent" />}
        {!src && !loading && <span className="absolute inset-0 flex items-center justify-center text-xs text-gray-400">Not available</span>}
        {selected && !loading && <span className="absolute right-1 top-1 rounded-full bg-purple-600 p-0.5 text-white"><Icon d={I.check} className="h-3 w-3" /></span>}
      </button>
      <span className={`mt-1 text-xs ${selected ? "font-bold text-purple-700" : "text-gray-600"}`}>{label}</span>
    </div>
  );
}

// ───────────────────────── One row of the gallery verification screen ─────────────────────────
function GalleryRow({
  p, showError, onSide, onEdit, onRemove, onCropped, onAddExtras, onRemoveExtra,
}: {
  p: GalleryScannedProduct; showError: boolean; onSide: (s: "Original" | "BackgroundRemoved") => void;
  onEdit: () => void; onRemove: () => void; onCropped: (f: File) => void;
  onAddExtras: (f: File[]) => void; onRemoveExtra: (i: number) => void;
}) {
  const [crop, setCrop] = useState(false);
  const cropRequired = p.needsCrop && !p.isProcessing && p.selectedSide === "Original";
  const slotsLeft = MAX_EXTRAS - p.extraFiles.length;
  const price = priceNum(p.predictedPrice);

  return (
    <div className={`rounded-2xl border bg-white p-3 shadow-sm ${showError ? "border-2 border-red-500 bg-red-50/40" : "border-gray-200"}`}>
      <div className="mb-2 flex items-center">
        <button onClick={() => setCrop(true)} className={`flex h-9 items-center gap-1 rounded-lg px-2 text-sm ${cropRequired ? "font-bold text-red-600" : "text-purple-700"}`}>
          <Icon d={I.crop} className="h-4 w-4" /> {cropRequired ? "Crop needed" : "Crop photo"}
        </button>
        <div className="ml-auto flex items-center gap-2">
          <button onClick={onEdit} className="h-9 rounded-lg border border-gray-300 px-4 text-sm font-medium">Edit</button>
          <button onClick={onRemove} aria-label="Remove product" className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100">
            <Icon d={I.close} className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex gap-3">
        <PhotoTile src={p.localUrl} label="My photo" selected={p.selectedSide === "Original"} loading={false} onClick={() => onSide("Original")} />
        <PhotoTile
          src={p.bgRemovedUrl ? imgUrl(p.bgRemovedUrl) : undefined}
          label="Clean background"
          selected={p.selectedSide === "BackgroundRemoved"}
          loading={p.isProcessing}
          onClick={() => p.bgRemovedUrl && onSide("BackgroundRemoved")}
        />
        {p.bgRemovedUrl && p.bgRemovedUrl !== p.localUrl && (
          <span className="text-xs text-purple-600">
            Clean background available
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center gap-2">
        <span className="flex-1 text-xs text-gray-600">More photos (optional) · {p.extraFiles.length}/{MAX_EXTRAS}</span>
        <div className="flex items-center gap-2">
          {p.extraFiles.map((f, i) => <FileThumb key={i} file={f} onRemove={() => onRemoveExtra(i)} />)}
          {slotsLeft > 0 && (
            <label className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg bg-gray-200 text-gray-700" aria-label="Add extra photo">
              <input
                type="file" accept="image/*" multiple className="hidden"
                onChange={e => { const fs = Array.from(e.target.files || []).slice(0, slotsLeft); e.target.value = ""; if (fs.length) onAddExtras(fs); }}
              />
              <Icon d={I.plus} />
            </label>
          )}
        </div>
      </div>

      <p className={`mt-3 line-clamp-2 text-base font-semibold ${!p.predictedName.trim() && !p.isProcessing ? "text-red-500" : "text-gray-900"}`}>
        {p.isProcessing ? "Reading product…" : p.predictedName.trim() ? p.predictedName : "Tap Edit to add name"}
      </p>
      <p className="text-sm text-gray-500">
        {p.predictedCategory}
        {" · "}
        {price > 0
          ? <span className="font-bold text-gray-900">₹{shownPrice(p.predictedPrice)} / {unitLabel(p.predictedUnit)}</span>
          : !p.isProcessing && <span className="font-bold text-red-500">Price missing</span>}
      </p>
      {showError && (
        <p className="mt-1 text-xs font-bold text-red-500">
          {cropRequired && p.predictedName.trim() && price > 0 ? "Crop the photo, or choose the clean background" : "Missing information. Tap Edit."}
        </p>
      )}
      {p.bgRemovedUrl && !p.isProcessing && (
        <p className="mt-1 text-xs text-purple-600">
          Clean background photo available
        </p>
      )}

      {crop && (
        <CropDialog src={p.localUrl} onClose={() => setCrop(false)} onDone={f => { onCropped(f); setCrop(false); }} />
      )}
    </div>
  );
}

// ───────────────────────── The screen ─────────────────────────
export default function AddProductScreen() {
  const router = useRouter();
  const [userId, setUserId] = useState<ReturnType<typeof getUserIdFromToken> | null>(null);
  useEffect(() => { setUserId(getUserIdFromToken()); }, []);

  const [view, setView] = useState<View>("CAMERA");
  const [toast, setToast] = useState("");
  const showToast = (m: string) => setToast(m);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 3500); return () => clearTimeout(t); }, [toast]);

  // Camera
  const videoRef = useRef<HTMLVideoElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [cameraRetry, setCameraRetry] = useState(0);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const torchOnRef = useRef(false);
  const torchUserRef = useRef(false);     // the owner touched the light button
  const torchBlockedRef = useRef(false);  // the light caused glare, do not switch it on again

  // Capture state (the same ideas as the Android screen)
  const [autoMode, setAutoMode] = useState(false); // normal (manual) is the default
  const [isMulti, setIsMulti] = useState(false);
  const [batched, setBatched] = useState<Bundle[]>([]);
  const [currentPrimary, setCurrentPrimary] = useState<Shot | null>(null);
  const [currentExtras, setCurrentExtras] = useState<Shot[]>([]);
  const [isCapturing, setIsCapturing] = useState(false);
  const capturingRef = useRef(false);
  const [flashTick, setFlashTick] = useState(0);
  const [showReview, setShowReview] = useState(false);
  const [showGalleryWarning, setShowGalleryWarning] = useState(false);
  const [showExit, setShowExit] = useState(false);

  // Live picture checks: they run in BOTH modes. Auto only decides if photos are taken by themselves.
  const [status, setStatus] = useState<Status>("ok");
  const statusRef = useRef<Status>("ok");
  const analysisCanvas = useRef<HTMLCanvasElement | null>(null);
  const prevGray = useRef<Float32Array | null>(null);
  const sharpRef = useRef(0);
  const motionRef = useRef(0);
  const goodRef = useRef(0);
  const rearmRef = useRef(true);
  const lastAutoRef = useRef(0);

  // Results
  const [scannedProducts, setScannedProducts] = useState<ScannedProduct[]>([]);
  const [galleryProducts, setGalleryProducts] = useState<GalleryScannedProduct[]>([]);
  const [bulk, setBulk] = useState<{ done: number; total: number } | null>(null);
  const [editing, setEditing] = useState<{ kind: "scanned" | "gallery"; draft: Draft } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [savedCount, setSavedCount] = useState(0);
  const [showValidationErrors, setShowValidationErrors] = useState(false);

  const multiFull = isMulti && !!currentPrimary && currentExtras.length >= MAX_EXTRAS;
  const unsentCount = batched.length + (currentPrimary ? 1 : 0);
  const hasWork = !isDone && (unsentCount > 0 || scannedProducts.length > 0 || galleryProducts.length > 0);
  const isCam = view === "CAMERA";
  const galleryBusy = galleryProducts.some(p => p.isProcessing);

  // Warn before closing the tab while photos or products would be lost
  useEffect(() => {
    if (!hasWork) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [hasWork]);

  // ── Camera start / stop (stream kept in a ref, so it really stops) ──
  useEffect(() => {
    if (view !== "CAMERA") return;
    let cancelled = false;
    setCameraError("");
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error("insecure"), { name: "InsecureContext" });
        let s: MediaStream;
        try {
          s = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
            audio: false,
          });
        } catch (e: any) {
          if (e?.name === "NotAllowedError" || e?.name === "SecurityError") throw e;
          s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false }); // e.g. laptop webcam
        }
        if (cancelled) { s.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = s;
        const v = videoRef.current;
        if (v) { v.srcObject = s; await v.play().catch(() => {}); }
        const caps = (s.getVideoTracks()[0] as any)?.getCapabilities?.();
        setTorchSupported(!!caps?.torch);
        setCameraReady(true);
      } catch (e: any) {
        if (cancelled) return;
        setCameraError(
          e?.name === "NotAllowedError" ? "Camera permission is off. Allow the camera for this site, then try again."
          : e?.name === "InsecureContext" ? "The camera needs a secure (https) connection."
          : e?.name === "NotFoundError" ? "No camera was found on this device."
          : "The camera could not be opened. Close other apps that use it and try again."
        );
      }
    })();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach(t => t.stop());
      streamRef.current = null;
      setCameraReady(false);
      setTorchOn(false);
      torchOnRef.current = false;
    };
  }, [view, cameraRetry]);

  const setTorch = async (on: boolean) => {
    const t = streamRef.current?.getVideoTracks()[0];
    if (!t) return;
    try {
      await t.applyConstraints({ advanced: [{ torch: on }] } as any);
      torchOnRef.current = on;
      setTorchOn(on);
    } catch { /* light not available */ }
  };

  // ── Taking a photo: ONE place, used by the round button and by Auto mode ──
  const grabFrame = async (): Promise<File | null> => {
    const v = videoRef.current, st = stageRef.current;
    if (!v || !st) return null;
    const src = boxSource(v, st);
    if (!src) return null;
    const k = Math.min(1, 1600 / Math.max(src.sw, src.sh));
    const w = Math.round(src.sw * k), h = Math.round(src.sh * k);
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    c.getContext("2d")!.drawImage(v, src.sx, src.sy, src.sw, src.sh, 0, 0, w, h);
    const blob = await new Promise<Blob | null>(r => c.toBlob(r, "image/jpeg", 0.92));
    return blob ? new File([blob], `capture_${Date.now()}.jpg`, { type: "image/jpeg" }) : null;
  };

  const addShot = (file: File) => {
    const shot = newShot(file);
    if (isMulti) {
      if (!currentPrimary) setCurrentPrimary(shot);
      else if (currentExtras.length < MAX_EXTRAS) setCurrentExtras(x => [...x, shot]);
    } else {
      setBatched(b => [...b, { id: shot.id, primary: shot, extras: [] }]);
    }
  };

  const capture = async () => {
    if (capturingRef.current || !cameraReady || multiFull) return;
    capturingRef.current = true;
    setIsCapturing(true);
    setFlashTick(t => t + 1);
    try { navigator.vibrate?.(25); } catch { /* not supported */ }
    try {
      const f = await grabFrame();
      if (f) addShot(f); else showToast("Could not take the photo. Please try again.");
    } catch {
      showToast("Could not take the photo. Please try again.");
    } finally {
      capturingRef.current = false;
      setIsCapturing(false);
    }
  };

  // The checker below runs from a timer, so it reads the newest values from here
  const latest = useRef({ autoMode, capture, setTorch });
  latest.current = { autoMode, capture, setTorch };

  // ── Live checks: sharpness (centre of the box), darkness, movement. Never blocks the shutter. ──
  useEffect(() => {
    if (view !== "CAMERA" || !cameraReady) return;
    const id = window.setInterval(() => {
      const v = videoRef.current, st = stageRef.current;
      if (!v || !st || v.readyState < 2) return;
      const src = boxSource(v, st);
      if (!src) return;
      const aw = 160, ah = Math.max(40, Math.round((aw * src.sh) / src.sw));
      const c = analysisCanvas.current || (analysisCanvas.current = document.createElement("canvas"));
      c.width = aw; c.height = ah;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(v, src.sx, src.sy, src.sw, src.sh, 0, 0, aw, ah);
      let data: Uint8ClampedArray;
      try { data = ctx.getImageData(0, 0, aw, ah).data; } catch { return; }

      const n = aw * ah;
      const gray = new Float32Array(n);
      let sum = 0, blown = 0;
      for (let i = 0, p = 0; i < n; i++, p += 4) {
        const g = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
        gray[i] = g; sum += g; if (g >= 245) blown++;
      }
      const mean = sum / n, blownPct = (blown * 100) / n;

      // Sharpness: variance of the Laplacian, smoothed over frames
      let ls = 0, lss = 0, lc = 0;
      for (let y = 1; y < ah - 1; y++) {
        for (let x = 1; x < aw - 1; x++) {
          const i = y * aw + x;
          const l = gray[i - aw] + gray[i + aw] + gray[i - 1] + gray[i + 1] - 4 * gray[i];
          ls += l; lss += l * l; lc++;
        }
      }
      const sharpRaw = lc ? lss / lc - (ls / lc) * (ls / lc) : 1000;
      sharpRef.current = sharpRef.current <= 0 ? sharpRaw : sharpRef.current * 0.5 + sharpRaw * 0.5;

      // Movement: how much the picture changed since the last look (smoothed)
      const prev = prevGray.current;
      let motion = 0;
      if (prev && prev.length === n) {
        let s2 = 0, k = 0;
        for (let i = 0; i < n; i += 4) { s2 += Math.abs(gray[i] - prev[i]); k++; }
        motion = s2 / k;
      }
      prevGray.current = gray;
      motionRef.current = motionRef.current * 0.5 + motion * 0.5;

      let next: Status = "ok";
      if (motionRef.current > MOTION_LIMIT) next = "steady";
      else if (mean < DARK_LEVEL) next = "dark";
      else if (sharpRef.current < SHARPNESS_THRESHOLD) next = "blurry";
      if (next !== statusRef.current) { statusRef.current = next; setStatus(next); }

      // Light helper: dark shop -> light on once; glare from our own light -> off
      const L = latest.current;
      if (mean < 55 && !torchOnRef.current && !torchUserRef.current && !torchBlockedRef.current) L.setTorch(true);
      if (torchOnRef.current && !torchUserRef.current && blownPct > 15) { torchBlockedRef.current = true; L.setTorch(false); }

      // Auto mode: shoot after about 1 second of good framing, then wait for the framing to break (next product)
      const now = Date.now();
      if (next === "ok") {
        goodRef.current++;
        if (L.autoMode && goodRef.current >= REQUIRED_GOOD_FRAMES && rearmRef.current &&
            now - lastAutoRef.current > AUTO_CAPTURE_DELAY_MS && !capturingRef.current) {
          rearmRef.current = false;
          lastAutoRef.current = now;
          L.capture();
        }
      } else {
        goodRef.current = 0;
        rearmRef.current = true;
      }
    }, ANALYSIS_MS);
    return () => window.clearInterval(id);
  }, [view, cameraReady]);

  // ── Queue helpers ──
  const clearCurrent = () => {
    if (currentPrimary) URL.revokeObjectURL(currentPrimary.url);
    currentExtras.forEach(s => URL.revokeObjectURL(s.url));
    setCurrentPrimary(null);
    setCurrentExtras([]);
  };
  const switchMode = (multi: boolean) => { if (multi !== isMulti) { clearCurrent(); setIsMulti(multi); } };
  const commitBundle = () => {
    if (!currentPrimary) return;
    setBatched(b => [...b, { id: currentPrimary.id, primary: currentPrimary, extras: currentExtras }]);
    setCurrentPrimary(null);
    setCurrentExtras([]);
    showToast("Saved. Take the next product.");
  };
  const removeBundle = (index: number) => {
    const b = batched[index];
    if (b) { URL.revokeObjectURL(b.primary.url); b.extras.forEach(s => URL.revokeObjectURL(s.url)); }
    const left = batched.filter((_, i) => i !== index);
    setBatched(left);
    if (left.length === 0) setShowReview(false);
  };

  // ── Camera photos -> verification grid (shows the grid as soon as the first product is ready) ──
  const processImages = async (bundles: Bundle[]) => {
    if (!bundles.length || bulk) return;
    setScannedProducts([]);
    setShowValidationErrors(false);
    setBulk({ done: 0, total: bundles.length });
    setView("PROCESSING");
    let ok = 0;

    for (let i = 0; i < bundles.length; i += 3) {
      await Promise.all(bundles.slice(i, i + 3).map(async b => {
        let product: ScannedProduct | null = null;
        try {
          const res = await uploadAndPredict(b.primary.file);
          if (res) {
            const extraIds: string[] = [];
            for (const ex of b.extras) {
              try { const r = await uploadAndPredict(ex.file, true); if (r) extraIds.push(r.temp_image_id); } catch { /* skip this extra */ }
            }
            product = {
              id: crypto.randomUUID(),
              file: b.primary.file,
              previewUrl: imgUrl(res.temp_image_id),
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
              extraFiles: b.extras.map(x => x.file),
              extraTempIds: extraIds,
            } as ScannedProduct;
          }
        } catch (err) {
          console.error("Failed to process image:", err);
        }
        setBulk(s => (s ? { ...s, done: s.done + 1 } : s));
        if (product) {
          ok++;
          const np = product;
          setScannedProducts(prev => [...prev, np]);
          setView("GRID");
        }
      }));
    }

    setBulk(null);
    if (ok === 0) {
      // Nothing worked: go back to the camera and KEEP the photos, so nothing is lost
      showToast("Could not read the photos. Check your internet and try again.");
      setView("CAMERA");
      return;
    }
    if (ok < bundles.length) showToast(`${bundles.length - ok} photo(s) could not be read.`);
    setBatched([]);
  };

  // ── Gallery photos -> verification grid (the grid opens at once, products fill in as they are read) ──
  const handleGallerySelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    let files = Array.from(input.files || []);
    input.value = ""; // so the same photos can be picked again
    if (!files.length) return;
    if (files.length > MAX_GALLERY) { showToast(`Only the first ${MAX_GALLERY} photos were taken.`); files = files.slice(0, MAX_GALLERY); }

    batched.forEach(b => { URL.revokeObjectURL(b.primary.url); b.extras.forEach(s => URL.revokeObjectURL(s.url)); });
    clearCurrent();
    setBatched([]);
    setScannedProducts([]);
    setShowValidationErrors(false);

    const items = files.map(file => ({
      id: crypto.randomUUID(),
      localFile: file,
      localUrl: URL.createObjectURL(file),
      predictedName: "",
      predictedCategory: "Kirana",
      predictedUnit: "per_piece",
      predictedPrice: "0",
      bgRemovedUrl: undefined,
      originalS3Url: undefined,
      catalogImageUrl: undefined,
      wasCatalogUsed: false,
      aiConfidence: undefined,
      alternatives: [],
      priceFromAi: false,
      selectedSide: "Original",
      isProcessing: true,
      needsCrop: false,
      extraFiles: [],
      extraS3Urls: [],
    })) as unknown as GalleryScannedProduct[];
    setGalleryProducts(items);
    setView("GALLERY_GRID");

    for (let i = 0; i < items.length; i += 3) {
      await Promise.all(items.slice(i, i + 3).map(async it => {
        let patch: Partial<GalleryScannedProduct> = { isProcessing: false }; // if reading fails the owner can still fill it in by hand
        try {
          const res = await uploadAndPredict(it.localFile);
          if (res) {
            const bgUrl = res.was_catalog_used_by_default ? res.original_temp_id : res.temp_image_id;
            patch = {
              predictedName: res.predicted_name || "",
              predictedCategory: res.predicted_category || "Kirana",
              predictedUnit: res.predicted_unit || "per_piece",
              predictedPrice: res.predicted_price || "0",
              bgRemovedUrl: bgUrl,
              catalogImageUrl: res.catalog_image_url,
              wasCatalogUsed: res.was_catalog_used_by_default || false,
              aiConfidence: res.predicted_confidence,
              alternatives: res.alternative_names || [],
              priceFromAi: (res.predicted_price ? parseFloat(res.predicted_price) : 0) > 0,
              selectedSide: bgUrl ? "BackgroundRemoved" : "Original",
              isProcessing: false,
            } as Partial<GalleryScannedProduct>;
          }
        } catch (err) { console.error(err); }
        setGalleryProducts(prev => prev.map(p => (p.id === it.id ? { ...p, ...patch } : p)));
      }));
    }
  };

  const openGallery = () => {
    if (unsentCount > 0) setShowGalleryWarning(true);
    else galleryInputRef.current?.click();
  };

  // ── Editing ──
  const editScanned = (p: ScannedProduct) => setEditing({
    kind: "scanned",
    draft: {
      id: p.id, name: p.predictedName, price: p.predictedPrice, unit: p.predictedUnit, category: p.predictedCategory,
      alternatives: p.alternatives || [], priceFromAi: !!p.priceFromAi,
      ownPhoto: p.originalTempId || "", catalogPhoto: p.catalogImageUrl || "", photoId: p.tempImageId,
    },
  });
  const editGallery = (p: GalleryScannedProduct) => setEditing({
    kind: "gallery",
    draft: {
      id: p.id, name: p.predictedName, price: p.predictedPrice, unit: p.predictedUnit, category: p.predictedCategory,
      alternatives: p.alternatives || [], priceFromAi: !!p.priceFromAi, ownPhoto: "", catalogPhoto: "", photoId: "",
    },
  });
  const saveEdit = (d: Draft) => {
    if (editing?.kind === "gallery") {
      setGalleryProducts(prev => prev.map(p => p.id === d.id
        ? { ...p, predictedName: d.name, predictedPrice: d.price, predictedCategory: d.category, predictedUnit: d.unit, priceFromAi: d.priceFromAi } : p));
    } else {
      setScannedProducts(prev => prev.map(p => p.id === d.id
        ? { ...p, predictedName: d.name, predictedPrice: d.price, predictedCategory: d.category, predictedUnit: d.unit,
            priceFromAi: d.priceFromAi, tempImageId: d.photoId || p.tempImageId, previewUrl: imgUrl(d.photoId || p.tempImageId) } : p));
    }
    setEditing(null);
  };

  const cropGallery = (id: string, f: File) => setGalleryProducts(prev => prev.map(p => {
    if (p.id !== id) return p;
    URL.revokeObjectURL(p.localUrl);
    return { ...p, localFile: f, localUrl: URL.createObjectURL(f), originalS3Url: undefined, selectedSide: "Original", needsCrop: false };
  }));

  // ── Save everything ──
  const missing = (p: { predictedName: string; predictedPrice: string; isProcessing?: boolean }) =>
    !p.predictedName.trim() || priceNum(p.predictedPrice) <= 0 || !!p.isProcessing;

  const saveAll = async () => {
    if (isSaving || isDone) return;
    if (!userId) { showToast("Please log in again to add products."); return; }
    const isGallery = view === "GALLERY_GRID";
    const list = isGallery ? galleryProducts : scannedProducts;
    if (!list.length) return;
    if (list.some(missing)) {
      setShowValidationErrors(true);
      showToast("Fill the name and price of the products marked in red.");
      return;
    }
    setShowValidationErrors(false);
    setIsSaving(true);
    setSavedCount(0);

    try {
      const payload: BulkProductItem[] = [];
      for (const p of list) {
        let primaryTempId = "";
        let extraIds: string[] = [];
        let skipExtraBgRemoval = false;

        if (isGallery) {
          const gp = p as GalleryScannedProduct;
          skipExtraBgRemoval = gp.selectedSide === "Original";
          if (skipExtraBgRemoval) {
            primaryTempId = gp.originalS3Url || "";
            if (!primaryTempId) {
              const res = await uploadAndPredict(gp.localFile, true);
              if (res) primaryTempId = res.temp_image_id;
            }
          } else {
            primaryTempId = gp.bgRemovedUrl || "";
          }
          if (!primaryTempId) throw new Error("photo upload failed");
          for (const f of gp.extraFiles) {
            const res = await uploadAndPredict(f, true);
            if (res) extraIds.push(res.temp_image_id);
          }
        } else {
          const sp = p as ScannedProduct;
          primaryTempId = sp.tempImageId;
          extraIds = sp.extraTempIds;
        }

        payload.push({
          product_name: p.predictedName.trim(),
          price: parseFloat(p.predictedPrice),
          unit: p.predictedUnit,
          category: p.predictedCategory,
          temp_image_id: primaryTempId,
          extra_image_ids: extraIds,
          skip_extra_bg_removal: skipExtraBgRemoval,
        });
        setSavedCount(c => c + 1);
      }

      const success = await bulkAddProducts({ owner_id: userId, products: payload });
      if (success) {
        setIsDone(true);
        showToast("Products added.");
        setTimeout(() => router.push("/myshop"), 700);
      } else {
        showToast("Could not save the products. Please try again.");
      }
    } catch (err) {
      console.error(err);
      showToast("A photo did not upload. Check your internet and try again.");
    } finally {
      setIsSaving(false);
    }
  };

  // ── Back button ──
  const handleBack = () => {
    if (isSaving) return;
    if (hasWork) setShowExit(true); else router.back();
  };

  const statusText =
    status === "steady" ? "Hold the phone steady"
    : status === "dark" ? "Too dark. Turn on the light"
    : status === "blurry" ? "Looks blurry. Hold steady or move a little"
    : autoMode ? "Looks good. Hold still, taking the photo" : "Looks good. Tap the round button";
  const framedWell = status === "ok";
  const edge = framedWell ? "#4CAF50" : "#FF5252";

  const title = view === "GRID" ? "Verify products" : view === "GALLERY_GRID" ? "Review products" : "Add New Product";
  const lastShot = batched.length ? batched[batched.length - 1].primary : null;

  // ───────────────────────── UI ─────────────────────────
  return (
    <div className={`fixed inset-0 z-40 flex flex-col ${isCam ? "bg-neutral-950 text-white" : "bg-gray-50 text-gray-900"}`}>
      <input ref={galleryInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleGallerySelect} />

      {/* Header: one slim row. On the camera screen the Auto / Gallery / Light buttons live here, so nothing floats over the picture. */}
      <header className={`shrink-0 pt-[env(safe-area-inset-top)] ${isCam ? "bg-neutral-950" : "border-b border-gray-200 bg-white"}`}>
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-1 px-2 sm:gap-2 sm:px-4">
          <button onClick={handleBack} aria-label="Back" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-white/10">
            <Icon d={I.back} className="h-6 w-6" />
          </button>
          <h1 className="min-w-0 flex-1 truncate text-base font-semibold">{title}</h1>

          {isCam && (
            <>
              <button
                onClick={() => setAutoMode(a => !a)}
                aria-pressed={autoMode}
                className={`h-10 shrink-0 rounded-full px-3 text-sm font-bold ${autoMode ? "bg-purple-600 text-white" : "bg-white/10 text-white"}`}
              >
                Auto: {autoMode ? "ON" : "OFF"}
              </button>
              <button onClick={openGallery} aria-label="Choose photos from gallery" className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3 text-sm font-medium">
                <Icon d={I.gallery} className="h-5 w-5" />
                <span className="hidden sm:inline">Gallery</span>
              </button>
              {torchSupported && (
                <button
                  onClick={() => { torchUserRef.current = true; setTorch(!torchOn); }}
                  aria-label="Light"
                  aria-pressed={torchOn}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 ${torchOn ? "text-yellow-300" : "text-white"}`}
                >
                  <Icon d={I.bolt} />
                </button>
              )}
            </>
          )}
        </div>
      </header>

      {/* ───── CAMERA ───── */}
      {view === "CAMERA" && (
        <>
          <div ref={stageRef} className="relative mx-auto min-h-0 w-full max-w-[560px] flex-1 overflow-hidden bg-black">
            <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 h-full w-full object-cover" />

            {/* The box = exactly the area that is saved. Green = good, red = fix something (both modes). */}
            <div
              className="pointer-events-none absolute rounded-2xl border-4 transition-colors duration-200"
              style={{
                left: `${((1 - BOX_W) / 2) * 100}%`,
                top: `${(BOX_CY - BOX_H / 2) * 100}%`,
                width: `${BOX_W * 100}%`,
                height: `${BOX_H * 100}%`,
                borderColor: edge,
                boxShadow: "0 0 0 9999px rgba(0,0,0,0.20)",
              }}
            >
              <span className="absolute left-1/2 top-1/2 h-0.5 w-7 -translate-x-1/2 -translate-y-1/2 opacity-70" style={{ background: edge }} />
              <span className="absolute left-1/2 top-1/2 h-7 w-0.5 -translate-x-1/2 -translate-y-1/2 opacity-70" style={{ background: edge }} />
            </div>

            <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-4">
              <p className={`max-w-full rounded-full bg-black/70 px-4 py-2 text-center text-sm font-semibold ${framedWell ? "text-white" : "text-red-400"}`}>
                {cameraReady ? statusText : "Starting the camera…"}
              </p>
            </div>

            {flashTick > 0 && <div key={flashTick} className="pointer-events-none absolute inset-0 bg-white" style={{ animation: "avflash 250ms ease-out forwards" }} />}

            {cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-neutral-950 px-8 text-center">
                <Icon d={I.camera} className="h-14 w-14 text-white/50" />
                <p className="text-base">{cameraError}</p>
                <p className="text-sm text-white/60">You can also add products from your gallery.</p>
                <button onClick={() => setCameraRetry(n => n + 1)} className="mt-2 h-12 w-full max-w-xs rounded-xl bg-purple-600 font-bold">Try again</button>
                <button onClick={openGallery} className="flex h-12 w-full max-w-xs items-center justify-center gap-2 rounded-xl border border-white/30 font-medium">
                  <Icon d={I.gallery} className="h-5 w-5" /> Choose from gallery
                </button>
              </div>
            )}
          </div>

          {/* Controls: plain black, same as the page, no grey panel */}
          {!cameraError && (
            <div className="mx-auto w-full max-w-[560px] shrink-0 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
              <div className="mx-auto mb-3 flex w-fit rounded-full bg-white/10 p-1">
                {[false, true].map(multi => (
                  <button
                    key={String(multi)}
                    onClick={() => switchMode(multi)}
                    aria-pressed={isMulti === multi}
                    className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold ${isMulti === multi ? "bg-purple-600 text-white" : "text-white/60"}`}
                  >
                    <Icon d={multi ? I.layers : I.camera} className="h-[18px] w-[18px]" />
                    {multi ? "4 photos" : "1 photo"}
                  </button>
                ))}
              </div>

              {isMulti && (
                <div className="mb-3 flex items-center justify-center gap-2">
                  <div className={`h-14 w-14 overflow-hidden rounded-lg bg-white/20 ${!currentPrimary ? "ring-2 ring-purple-500" : ""}`}>
                    {currentPrimary && <img src={currentPrimary.url} alt="Main photo" className="h-full w-full object-cover" />}
                  </div>
                  {[0, 1, 2].map(i => (
                    <div key={i} className={`h-12 w-12 overflow-hidden rounded-lg bg-white/20 ${currentPrimary && currentExtras.length === i ? "ring-2 ring-teal-400" : ""}`}>
                      {currentExtras[i] && <img src={currentExtras[i].url} alt={`Extra photo ${i + 1}`} className="h-full w-full object-cover" />}
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                <div className="flex justify-start">
                  {lastShot && (
                    <button onClick={() => setShowReview(true)} aria-label="See your photos" className="relative h-14 w-14">
                      <img src={lastShot.url} alt="Last photo" className="h-full w-full rounded-xl border-2 border-white object-cover" />
                      <span className="absolute -right-1.5 -top-1.5 rounded-full bg-purple-600 px-2 py-0.5 text-xs font-bold">{batched.length}</span>
                    </button>
                  )}
                </div>

                <button
                  onClick={capture}
                  disabled={isCapturing || multiFull || !cameraReady}
                  aria-label="Take photo"
                  className={`flex h-20 w-20 items-center justify-center rounded-full border-4 border-white transition-transform active:scale-95 ${isCapturing || multiFull || !cameraReady ? "bg-gray-500" : "bg-purple-600"}`}
                >
                  <Icon d={I.camera} className="h-8 w-8" />
                </button>

                <div className="flex justify-end">
                  {isMulti && currentPrimary ? (
                    <button onClick={commitBundle} className="h-12 rounded-xl bg-purple-600 px-5 font-bold">Next</button>
                  ) : batched.length > 0 ? (
                    <button onClick={() => processImages(batched)} className="h-12 rounded-xl bg-teal-400 px-5 font-bold text-black">
                      Process ({batched.length})
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ───── PROCESSING ───── */}
      {view === "PROCESSING" && (
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="mb-6 h-16 w-16 animate-spin rounded-full border-4 border-purple-600 border-t-transparent" />
          <h2 className="text-xl font-bold">Extracting products</h2>
          <p className="mt-2 text-gray-500">Reading names, categories and prices…</p>
          {bulk && <p className="mt-1 text-sm text-gray-500">{bulk.done} / {bulk.total}</p>}
        </div>
      )}

      {/* ───── CAMERA VERIFICATION GRID ───── */}
      {view === "GRID" && (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-6xl px-4 py-4">
              <h2 className="text-base font-semibold">{scannedProducts.length} product{scannedProducts.length === 1 ? "" : "s"} ready</h2>
              <p className="mb-3 text-sm text-gray-500">Tap a product to edit it. Tap ✕ to remove it.</p>
              {bulk && (
                <p className="mb-3 flex items-center gap-2 text-sm text-purple-700">
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-purple-600 border-t-transparent" />
                  Reading the rest: {bulk.done} / {bulk.total}
                </p>
              )}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {scannedProducts.map(p => {
                  const bad = showValidationErrors && missing(p);
                  const price = priceNum(p.predictedPrice);
                  const low = p.aiConfidence === "low" && !!p.predictedName;
                  return (
                    <div
                      key={p.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => editScanned(p)}
                      onKeyDown={e => { if (e.key === "Enter") editScanned(p); }}
                      className={`relative flex cursor-pointer flex-col rounded-2xl border bg-white p-3 shadow-sm ${bad ? "border-2 border-red-500 bg-red-50" : "border-gray-200"}`}
                    >
                      <button
                        onClick={e => { e.stopPropagation(); setScannedProducts(prev => prev.filter(x => x.id !== p.id)); }}
                        aria-label="Remove product"
                        className="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 shadow"
                      >
                        <Icon d={I.close} className="h-4 w-4" />
                      </button>
                      {bad && <p className="mb-1 text-xs font-bold text-red-500">Missing information</p>}
                      <div className="relative mb-2 aspect-square overflow-hidden rounded-lg bg-gray-50">
                        <img src={p.previewUrl} alt={p.predictedName} className="h-full w-full object-contain p-1" />
                        {p.catalogImageUrl && (
                          <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">
                            {p.tempImageId === p.catalogImageUrl ? "Catalog photo" : "My photo"}
                          </span>
                        )}
                      </div>
                      <p className={`line-clamp-2 min-h-[2.5rem] text-sm font-semibold ${!p.predictedName.trim() ? "text-red-500" : ""}`}>
                        {p.predictedName.trim() || "Tap to add name"}
                      </p>
                      <p className="text-xs text-gray-500">{p.predictedCategory}</p>
                      <p className={`mt-1 text-sm font-bold ${price > 0 ? "" : "text-red-500"}`}>
                        {price > 0 ? `₹${shownPrice(p.predictedPrice)} / ${unitLabel(p.predictedUnit)}` : "Tap to add price"}
                      </p>
                      <p className={`min-h-[1rem] text-[11px] ${low ? "text-amber-600" : "text-gray-500"}`}>
                        {low ? "Low confidence. Please check." : price > 0 && p.priceFromAi ? "AI estimate" : ""}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <SaveBar
            count={scannedProducts.length}
            missingCount={scannedProducts.filter(missing).length}
            disabled={isSaving || isDone || !!bulk || scannedProducts.length === 0}
            saving={isSaving}
            saved={savedCount}
            onSave={saveAll}
          />
        </>
      )}

      {/* ───── GALLERY VERIFICATION GRID ───── */}
      {view === "GALLERY_GRID" && (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-6xl px-4 py-4">
              <h2 className="text-base font-semibold">Pick the best photo for each product</h2>
              <p className="mb-3 text-sm text-gray-500">Tap a photo to select it. You can also crop it or add more photos.</p>
              {galleryBusy && (
                <p className="mb-3 flex items-center gap-2 text-sm text-purple-700">
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-purple-600 border-t-transparent" />
                  Reading products {galleryProducts.filter(p => !p.isProcessing).length} / {galleryProducts.length}
                </p>
              )}
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {galleryProducts.map(p => (
                  <GalleryRow
                    key={p.id}
                    p={p}
                    showError={showValidationErrors && missing(p)}
                    onSide={side => setGalleryProducts(prev => prev.map(x => (x.id === p.id ? { ...x, selectedSide: side } : x)))}
                    onEdit={() => editGallery(p)}
                    onRemove={() => { URL.revokeObjectURL(p.localUrl); setGalleryProducts(prev => prev.filter(x => x.id !== p.id)); }}
                    onCropped={f => cropGallery(p.id, f)}
                    onAddExtras={fs => setGalleryProducts(prev => prev.map(x => (x.id === p.id ? { ...x, extraFiles: [...x.extraFiles, ...fs].slice(0, MAX_EXTRAS) } : x)))}
                    onRemoveExtra={i => setGalleryProducts(prev => prev.map(x => (x.id === p.id ? { ...x, extraFiles: x.extraFiles.filter((_, idx) => idx !== i) } : x)))}
                  />
                ))}
              </div>
            </div>
          </div>
          <SaveBar
            count={galleryProducts.length}
            missingCount={galleryProducts.filter(missing).length}
            disabled={isSaving || isDone || galleryBusy || galleryProducts.length === 0}
            saving={isSaving}
            saved={savedCount}
            onSave={saveAll}
          />
        </>
      )}

      {/* ───── Dialogs ───── */}
      {editing && <EditSheet draft={editing.draft} onClose={() => setEditing(null)} onSave={saveEdit} />}

      {showReview && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4" onClick={() => setShowReview(false)}>
          <div className="w-full rounded-t-3xl bg-white p-5 text-gray-900 sm:max-w-md sm:rounded-2xl" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold">Your photos ({batched.length})</h2>
            <p className="mb-3 text-sm text-gray-500">Remove any blurry or wrong photo, then tap Done.</p>
            <div className="flex gap-3 overflow-x-auto pb-2 pt-2">
              {batched.map((b, i) => (
                <div key={b.id} className="relative h-24 w-24 shrink-0">
                  <img src={b.primary.url} alt={`Photo ${i + 1}`} className="h-full w-full rounded-xl bg-gray-100 object-cover" />
                  {b.extras.length > 0 && <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 text-[10px] text-white">+{b.extras.length}</span>}
                  <button onClick={() => removeBundle(i)} aria-label="Remove photo" className="absolute -right-1.5 -top-1.5 rounded-full bg-black/80 p-1 text-white">
                    <Icon d={I.close} className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            <button onClick={() => setShowReview(false)} className="mt-3 h-12 w-full rounded-xl bg-purple-600 font-bold text-white">Done</button>
          </div>
        </div>
      )}

      {showGalleryWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setShowGalleryWarning(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 text-gray-900" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold">Switch to gallery?</h2>
            <p className="mt-2 text-sm text-gray-600">Photos you took but did not process yet will be lost if you pick from the gallery.</p>
            <div className="mt-5 flex gap-3">
              <button onClick={() => setShowGalleryWarning(false)} className="h-12 flex-1 rounded-xl border border-gray-300 font-bold text-gray-600">Cancel</button>
              <button onClick={() => { setShowGalleryWarning(false); galleryInputRef.current?.click(); }} className="h-12 flex-1 rounded-xl bg-purple-600 font-bold text-white">Continue</button>
            </div>
          </div>
        </div>
      )}

      {showExit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setShowExit(false)}>
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 text-gray-900" onClick={e => e.stopPropagation()}>
            <h2 className="text-lg font-bold">Discard these products?</h2>
            <p className="mt-2 text-sm text-gray-600">Photos and products you have not added yet will be lost.</p>
            <div className="mt-5 flex gap-3">
              <button onClick={() => setShowExit(false)} className="h-12 flex-1 rounded-xl border border-gray-300 font-bold text-gray-600">No</button>
              <button onClick={() => { setShowExit(false); router.back(); }} className="h-12 flex-1 rounded-xl bg-purple-600 font-bold text-white">Yes</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-[max(4.5rem,calc(env(safe-area-inset-top)+4rem))] z-[60] flex justify-center px-4">
          <p className="max-w-md rounded-full bg-gray-900/95 px-4 py-2 text-center text-sm font-medium text-white shadow-lg">{toast}</p>
        </div>
      )}

      <style jsx global>{`
        @keyframes avflash { from { opacity: 0.8; } to { opacity: 0; } }
        @media (prefers-reduced-motion: reduce) { .animate-spin { animation-duration: 2s; } }
      `}</style>
    </div>
  );
}

// ───────────────────────── Bottom bar of both verification grids ─────────────────────────
function SaveBar({
  count, missingCount, disabled, saving, saved, onSave,
}: { count: number; missingCount: number; disabled: boolean; saving: boolean; saved: number; onSave: () => void }) {
  return (
    <div className="shrink-0 border-t border-gray-200 bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
      <div className="mx-auto w-full max-w-md">
        {missingCount > 0 && (
          <p className="mb-2 text-sm text-red-500">
            {missingCount === 1 ? "1 product needs attention. Tap it to edit." : `${missingCount} products need attention. Tap each to edit.`}
          </p>
        )}
        <button
          onClick={onSave}
          disabled={disabled}
          className="flex h-12 w-full items-center justify-center gap-3 rounded-full bg-purple-600 font-semibold text-white shadow-lg disabled:opacity-50"
        >
          {saving ? (
            <>
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Uploading {saved} / {count}
            </>
          ) : (
            `Add ${count} product${count === 1 ? "" : "s"}`
          )}
        </button>
      </div>
    </div>
  );
}