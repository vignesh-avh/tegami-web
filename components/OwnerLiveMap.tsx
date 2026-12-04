"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import * as maplibregl from "maplibre-gl";
import { setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { getIncomingCustomers, getNavigationRoute } from "../lib/api";
import { IncomingCustomer, IncomingCustomersResponse, ShopDetails, ShopLocationMapData } from "../lib/types";
import { calculateDistance, decodePolyline, truncatePolyline } from "../lib/utils";

if (typeof window !== "undefined") {
  setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());
}

const PHASE_COLORS = {
  TO_ME: "#1A73E8",
  AT_SHOP: "#10B981",
  TO_OTHER: "#F59E0B",
  UNKNOWN: "#6B7280",
} as const;

type CustomerPhase = keyof typeof PHASE_COLORS;

const OWNER_PIN_COLOR = "#E53935";
const OTHER_SHOP_PIN_COLOR = "#1A73E8";

function formatMeters(m: number): string {
  if (m < 1000) return `${Math.max(10, Math.floor(m / 10) * 10)} m`;
  return `${(m / 1000).toFixed(1)} km`;
}

function OwnerCustomerStatusList({ rows }: { rows: any[] }) {
  if (rows.length === 0) return null;
  return (
    <div className="bg-white rounded-[10px] border border-[#E5E7EB] mt-2 max-h-[190px] overflow-y-auto">
      {rows.map((row, index) => (
        <div key={row.number}>
          {index > 0 && <div className="h-px bg-[#F1F5F9] w-full" />}
          <div className="flex items-center p-3">
            <div className="w-[22px] h-[22px] rounded-full flex items-center justify-center text-[12px] font-bold text-white shrink-0" style={{ backgroundColor: row.color }}>
              {row.number}
            </div>
            <div className="ml-2.5">
              <p className="text-[13px] font-semibold text-black">{row.title}</p>
              <p className="text-[12px] text-[#6B7280]">{row.subtitle}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

class MapManagers {
  customerSymbols: { [key: string]: any } = {};
  customerLineSourceIds: { [key: string]: string } = {};
  customerAnimators: { [key: string]: number } = {};
  fullRoutes: { [key: string]: { lat: number, lng: number }[] } = {};
  lastPolylines: { [key: string]: string } = {};
  lastMoveAt: { [key: string]: number } = {};
  isStaticDrawn = false;
}

function createPinSvg(color: string, number: number, headingDeg: number | null): string {
  const size = 96;
  const r = 36;
  const ringWidth = 4;
  const k = r / 36;
  const cx = size / 2;
  const cy = size / 2;

  let arrowSvg = "";
  if (headingDeg !== null) {
    const arrowOffset = 14 * k;
    const arrowBottom = r - 14 * k;
    const arrowInnerBottom = 4 * k;
    const arrowPath = `M ${cx} ${cy - r + arrowOffset} L ${cx - arrowOffset} ${cy + arrowBottom} L ${cx} ${cy + arrowInnerBottom} L ${cx + arrowOffset} ${cy + arrowBottom} Z`;
    arrowSvg = `<path d="${arrowPath}" fill="white" transform="rotate(${headingDeg} ${cx} ${cy})" filter="drop-shadow(0 1px 1px rgba(0,0,0,0.3))"/>`;
  }

  const badgeX = size - 17;
  const badgeY = size - 17;
  const badgeR = 13;
  let badgeSvg = "";
  if (number > 0) {
    badgeSvg = `
      <circle cx="${badgeX}" cy="${badgeY}" r="16" fill="white"/>
      <circle cx="${badgeX}" cy="${badgeY}" r="${badgeR}" fill="${color}"/>
      <text x="${badgeX}" y="${badgeY + 5}" font-size="18" font-weight="bold" fill="white" text-anchor="middle">${number}</text>
    `;
  }

  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <circle cx="${cx}" cy="${cy}" r="${r + ringWidth}" fill="white"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/>
      ${arrowSvg}
      ${badgeSvg}
    </svg>
  `;
}

function createTeardropSvg(color: string, text: string): string {
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="50" viewBox="0 0 40 50">
      <path d="M20 0C8.95 0 0 8.95 0 20c0 15 20 30 20 30s20-15 20-30C40 8.95 31.05 0 20 0z" fill="${color}"/>
      <text x="20" y="26" font-size="14" font-family="Arial, sans-serif" font-weight="bold" fill="white" text-anchor="middle">${text}</text>
    </svg>
  `;
}

export default function OwnerLiveMap({ ownerId, shop, allShops }: { ownerId: string, shop: ShopDetails | null, allShops: ShopLocationMapData[] }) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const managersRef = useRef<MapManagers>(new MapManagers());
  const ownerUserZoomedRef = useRef(false);
  const imagesAddedRef = useRef(false);

  const [customers, setCustomers] = useState<Record<string, IncomingCustomer>>({});
  const [imageReady, setImageReady] = useState(false);

  const ownerLat = shop?.latitude || 0;
  const ownerLng = shop?.longitude || 0;

  console.log("[OwnerLiveMap] Props:", { ownerId, ownerLat, ownerLng, allShops: allShops, allShopsCount: allShops?.length, shop });

  // ── Sync Logic ──
  const fetchCustomers = async () => {
    try {
      const res: IncomingCustomersResponse = await getIncomingCustomers(ownerId);
      console.log("[OwnerLiveMap] Raw API response:", res);
      if (res?.customers) {
        const updated: Record<string, any> = {};
        for (const c of res.customers) {
          console.log("[OwnerLiveMap] Customer data:", {
            customer_id: c.customer_id,
            customer_name: c.customer_name,
            latitude: c.latitude,
            longitude: c.longitude,
            route_polyline: c.route_polyline?.substring(0, 50),
            heading: c.heading,
            isStale: c.isStale
          });
          if (c.latitude != null && c.longitude != null && !isNaN(c.latitude) && !isNaN(c.longitude)) {
            // Map snake_case to camelCase for internal use
            const customer = {
              customerId: c.customer_id,
              customerName: c.customer_name,
              latitude: c.latitude,
              longitude: c.longitude,
              eta: c.eta,
              routePolyline: c.route_polyline,
              heading: c.heading,
              isStale: c.isStale
            };
            updated[c.customer_id] = customer;
          }
        }
        setCustomers(updated);
        console.log("[OwnerLiveMap] Fetched customers:", Object.keys(updated).length);
      }
    } catch (e) {
      console.error("[OwnerLiveMap] Error fetching customers:", e);
    }
  };

  useEffect(() => {
    fetchCustomers();
    const interval = setInterval(fetchCustomers, 15000);
    return () => clearInterval(interval);
  }, [ownerId]);

  // ── Status Calculation ──
  const statuses = useMemo(() => {
    const s: Record<string, { phase: CustomerPhase; dist: number; number: number; otherShopName?: string }> = {};
    if (!ownerLat || !ownerLng) return s;

    Object.entries(customers).forEach(([id, c]) => {
      const lat = c.latitude ?? 0;
      const lng = c.longitude ?? 0;
      const toMe = calculateDistance(lat, lng, ownerLat, ownerLng) * 1000;
      let phase: CustomerPhase = "UNKNOWN";
      let otherShopName: string | undefined;

      // Use routePolyline (camelCase mapped from snake_case)
      const poly = c.routePolyline;
      if (!poly || poly === "null" || poly.trim() === "") {
        phase = "UNKNOWN";
      } else {
        try {
          const decoded = decodePolyline(poly);
          if (decoded.length >= 2) {
            const end = decoded[decoded.length - 1];
            const endLatLng = { latitude: end.lat, longitude: end.lng };
            const distEndToMe = calculateDistance(endLatLng.latitude, endLatLng.longitude, ownerLat, ownerLng) * 1000;

            let minOtherDist = Infinity;
            allShops.forEach(shop => {
              if (calculateDistance(shop.latitude, shop.longitude, ownerLat, ownerLng) * 1000 < 15) return;
              const d = calculateDistance(endLatLng.latitude, endLatLng.longitude, shop.latitude, shop.longitude) * 1000;
              if (d < minOtherDist) { minOtherDist = d; otherShopName = shop.name; }
            });

            if (distEndToMe <= 80 && distEndToMe <= minOtherDist) {
              phase = toMe <= 30 ? "AT_SHOP" : "TO_ME";
            } else if (minOtherDist <= 80) {
              phase = "TO_OTHER";
            } else {
              phase = "UNKNOWN";
            }
          } else { phase = "UNKNOWN"; }
        } catch (e) { phase = "UNKNOWN"; }
      }
      s[id] = { phase, dist: toMe, number: 0, otherShopName };
    });

    const usedNumbers = new Set<number>();
    Object.keys(s).sort().forEach(id => { let n = 1; while (usedNumbers.has(n)) n++; s[id].number = n; usedNumbers.add(n); });
    return s;
  }, [customers, ownerLat, ownerLng, allShops]);

  // ── Map Initialization ──
  useEffect(() => {
    if (!mapContainerRef.current || !ownerLat) return;
    const apiKey = process.env.NEXT_PUBLIC_OLA_MAPS_API_KEY;
    let cancelled = false;

    const initMap = async () => {
      try {
        const styleUrl = `https://api.olamaps.io/tiles/vector/v1/styles/default-light-standard/style.json?api_key=${apiKey}`;
        const res = await fetch(styleUrl);
        if (cancelled) return;
        const styleJson = await res.json();
        if (styleJson.layers) styleJson.layers = styleJson.layers.filter((l: any) => l.id !== "3d_model_data" && l["source-layer"] !== "3d_model");

        mapRef.current = new maplibregl.Map({
          container: mapContainerRef.current!,
          style: styleJson,
          center: [ownerLng, ownerLat],
          zoom: 15,
          transformRequest: (url) => {
            if (url.includes("api.olamaps.io") && !url.includes("api_key=")) {
              const sep = url.includes("?") ? "&" : "?";
              return { url: `${url}${sep}api_key=${apiKey}` };
            }
            return { url };
          },
        });

        mapRef.current.on('error', (e) => {
          console.warn("MapLibre warning (ignoring):", e.error?.message || e);
        });

        // Set missing style image resolver early (on style.load)
        mapRef.current.on('style.load', () => {
          if (cancelled || !mapRef.current) return;
          const map = mapRef.current;
          map.setMissingStyleImageResolver((id) => {
            if (id === "ola-mobility-fastcharger" || id.includes("fastcharger")) {
              const canvas = document.createElement("canvas");
              canvas.width = 1; canvas.height = 1;
              const ctx = canvas.getContext("2d"); if (ctx) ctx.clearRect(0, 0, 1, 1);
              return canvas as any;
            }
            return;
          });
        });

        // Load images and draw on full map load (like MapWidget)
        mapRef.current.on('load', async () => {
          if (cancelled || !mapRef.current) return;
          const map = mapRef.current;

          // Add pin images using SVG data URLs (like MapWidget does - THIS WORKS)
          try {
            const ownerSvg = createTeardropSvg(OWNER_PIN_COLOR, "Te");
            const ownerImg = new Image(40, 50);
            ownerImg.src = 'data:image/svg+xml;base64,' + btoa(ownerSvg);
            await new Promise(r => ownerImg.onload = r);
            if (!map.hasImage('owner-pin')) map.addImage('owner-pin', ownerImg);

            const otherShopSvg = createTeardropSvg(OTHER_SHOP_PIN_COLOR, "Te");
            const otherShopImg = new Image(40, 50);
            otherShopImg.src = 'data:image/svg+xml;base64,' + btoa(otherShopSvg);
            await new Promise(r => otherShopImg.onload = r);
            if (!map.hasImage('other-shop-pin')) map.addImage('other-shop-pin', otherShopImg);

            // Pre-create customer pin images for each phase (will update dynamically per customer)
            // We'll create them on-demand in drawCustomers
            setImageReady(true);
            console.log("[OwnerLiveMap] Pin images loaded successfully");
          } catch (e) {
            console.error("[OwnerLiveMap] Failed to load pin images:", e);
            setImageReady(true); // Continue anyway
          }

          drawCustomers(map);
          managersRef.current.isStaticDrawn = true;
        });

        mapRef.current.setCenter([ownerLng, ownerLat]);
        mapRef.current.setZoom(15);
      } catch (e) { console.error("[OwnerLiveMap] Error initializing map:", e); }
    };

    initMap();
    return () => {
      cancelled = true;
      Object.values(managersRef.current.customerAnimators).forEach(a => cancelAnimationFrame(a));
      mapRef.current?.remove();
    };
  }, [ownerLat, allShops]);

  // ── Centering Logic ──
  useEffect(() => {
    if (!mapRef.current || !ownerLat || !ownerLng || !imageReady) return;
    const managers = managersRef.current;
    const hasActiveCustomers = Object.keys(customers).length > 0 && Object.values(statuses).some(s => s.phase !== "TO_OTHER");

    if (hasActiveCustomers) {
      let farthestM = 0;
      Object.entries(customers).forEach(([id, c]) => {
        if (statuses[id]?.phase !== "TO_OTHER") {
          const lat = c.latitude ?? 0, lng = c.longitude ?? 0;
          const dist = calculateDistance(lat, lng, ownerLat, ownerLng) * 1000;
          if (dist > farthestM) farthestM = dist;
        }
      });
      if (farthestM > 0) {
        const metersPerPixelAtZoom0 = 78271.517 * Math.cos(ownerLat * Math.PI / 180);
        const mapContainer = mapContainerRef.current;
        if (mapContainer) {
          const halfSide = Math.min(mapContainer.clientWidth, mapContainer.clientHeight) / 2;
          const usablePx = halfSide * 0.75;
          const rawZoom = Math.log2(metersPerPixelAtZoom0 * usablePx / Math.max(farthestM, 15));
          const targetZoom = Math.min(Math.max(rawZoom, 11.5), 18.5);
          const currentZoom = mapRef.current.getZoom();
          const currentCenter = mapRef.current.getCenter();
          const distDrift = calculateDistance(currentCenter.lat, currentCenter.lng, ownerLat, ownerLng) * 1000;
          if (Math.abs(currentZoom - targetZoom) > 0.35 || distDrift > 10) {
            mapRef.current.easeTo({ center: [ownerLng, ownerLat], zoom: targetZoom, duration: 1000 });
          }
        }
      }
    } else if (!ownerUserZoomedRef.current) {
      mapRef.current.easeTo({ center: [ownerLng, ownerLat], zoom: 15, duration: 800 });
    }
  }, [customers, statuses, ownerLat, ownerLng, imageReady]);

  useEffect(() => {
    if (!mapRef.current) return;
    const handler = () => { ownerUserZoomedRef.current = true; };
    mapRef.current.on('movestart', handler);
    return () => { if (mapRef.current) mapRef.current.off('movestart', handler); };
  }, []);

  // ── Draw/Update Customers ──
  useEffect(() => {
    if (mapRef.current?.isStyleLoaded() && imageReady) drawCustomers(mapRef.current);
  }, [customers, statuses, imageReady]);

  const drawCustomers = (map: maplibregl.Map) => {
    const managers = managersRef.current;
    const activeIds = Object.keys(customers);

    // Remove disconnected customers
    const disconnectedIds = Object.keys(managers.customerSymbols).filter(id => !activeIds.includes(id));
    disconnectedIds.forEach(id => {
      cancelAnimationFrame(managers.customerAnimators[id]);
      const sourceId = managers.customerLineSourceIds[id];
      const layerId = `customer-route-layer-${id}`;
      const symbolLayerId = `customer-symbol-${id}`;
      if (map.getLayer(symbolLayerId)) map.removeLayer(symbolLayerId);
      if (map.getLayer(layerId)) map.removeLayer(layerId);
      if (map.getSource(sourceId)) map.removeSource(sourceId);
      delete managers.customerLineSourceIds[id];
      delete managers.customerSymbols[id];
      delete managers.customerAnimators[id];
      delete managers.fullRoutes[id];
      delete managers.lastPolylines[id];
      delete managers.lastMoveAt[id];
    });

    // Draw/Update active customers
    activeIds.forEach(id => {
      const c = customers[id];
      const s = statuses[id];
      if (!s) return;

      const lat = c.latitude ?? 0, lng = c.longitude ?? 0;
      // ONLY show route for customers coming to THIS shop (TO_ME or AT_SHOP)
      const routeToShow = (s.phase === "TO_ME" || s.phase === "AT_SHOP") ? c.routePolyline : null;
      const headingDeg = c.heading != null ? Math.round((((c.heading % 360) + 360) % 360) / 15) * 15 % 360 : null;
      const phaseColor = PHASE_COLORS[s.phase];
      const sourceId = `customer-route-${id}`;
      const layerId = `customer-route-layer-${id}`;
      const symbolLayerId = `customer-symbol-${id}`;
      const symbolSourceId = `customer-symbol-source-${id}`;

      console.log(`[OwnerLiveMap] Drawing customer ${id}: phase=${s.phase}, number=${s.number}, hasRoute=${!!routeToShow}, heading=${headingDeg}`);

      // Create/update customer pin image (unique per customer + phase + heading)
      const pinImgId = `cust-pin-${id}-${s.phase}-${headingDeg ?? 'none'}-${s.number}`;
      if (!map.hasImage(pinImgId)) {
        const pinSvg = createPinSvg(phaseColor, s.number, headingDeg);
        const pinImg = new Image(48, 48);
        pinImg.src = 'data:image/svg+xml;base64,' + btoa(pinSvg);
        pinImg.onload = () => {
          if (map.hasImage(pinImgId)) return;
          try { map.addImage(pinImgId, pinImg); } catch (e) {}
        };
      }

      // Route line handling - if no routePolyline, fetch it for customers coming to this shop
      let finalRouteToShow = routeToShow;

      // If customer is coming to this shop (TO_ME or AT_SHOP) but has no route, fetch it
      if ((s.phase === "TO_ME" || s.phase === "AT_SHOP") && (!routeToShow || routeToShow === "null" || routeToShow.trim() === "")) {
        // Check if we already tried to fetch for this customer
        const fetchKey = `fetched-route-${id}`;
        if (!(managers as any)[fetchKey]) {
          (managers as any)[fetchKey] = true;
          // Fetch route from customer's current location to this shop
          getNavigationRoute({ user_lat: lat, user_lng: lng, shop_id: ownerId }).then(routeRes => {
            if (routeRes && routeRes.route_polyline) {
              console.log(`[OwnerLiveMap] Fetched route for customer ${id}:`, routeRes.route_polyline.substring(0, 50));
              // Update the customer's routePolyline in state to trigger redraw
              setCustomers(prev => {
                const updated = { ...prev };
                if (updated[id]) {
                  updated[id] = { ...updated[id], routePolyline: routeRes.route_polyline };
                }
                return updated;
              });
            }
          }).catch(e => console.error("[OwnerLiveMap] Failed to fetch route:", e));
        }
      }

      if (finalRouteToShow && finalRouteToShow !== "null" && finalRouteToShow.trim() !== "") {
        const lastPoly = managers.lastPolylines[id];
        if (lastPoly !== finalRouteToShow) {
          cancelAnimationFrame(managers.customerAnimators[id]);
          try {
            const fullPath = decodePolyline(finalRouteToShow);
            console.log(`[OwnerLiveMap] Decoded route for ${id}: ${fullPath.length} points`);
            if (fullPath.length >= 2) {
              const truncated = truncatePolyline(fullPath, [lng, lat]);
              console.log(`[OwnerLiveMap] Truncated route for ${id}: ${truncated.length} points`);
              if (truncated.length >= 2) {
                if (map.getLayer(layerId)) map.removeLayer(layerId);
                if (map.getSource(sourceId)) map.removeSource(sourceId);
                map.addSource(sourceId, { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: truncated } } });
                map.addLayer({ id: layerId, type: "line", source: sourceId, paint: { "line-color": phaseColor, "line-width": 6 }, layout: { "line-join": "round", "line-cap": "round" } });
                managers.customerLineSourceIds[id] = sourceId;
                managers.fullRoutes[id] = fullPath;
                managers.lastPolylines[id] = finalRouteToShow;
              }
            }
          } catch (e) { console.error("[OwnerLiveMap] Could not draw route for", id, e); }
        } else if (managers.fullRoutes[id] && map.getSource(sourceId)) {
          const truncated = truncatePolyline(managers.fullRoutes[id], [lng, lat]);
          if (truncated.length >= 2) {
            const source = map.getSource(sourceId);
            if (source && 'setData' in source) (source as any).setData({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: truncated } });
          }
        }
      } else if (managers.customerLineSourceIds[id]) {
        cancelAnimationFrame(managers.customerAnimators[id]);
        if (map.getLayer(layerId)) map.removeLayer(layerId);
        if (map.getSource(managers.customerLineSourceIds[id])) map.removeSource(managers.customerLineSourceIds[id]);
        delete managers.customerLineSourceIds[id]; delete managers.fullRoutes[id]; delete managers.lastPolylines[id];
      }

      // Customer symbol handling (using symbol layer like MapWidget)
      if (managers.customerSymbols[id]) {
        // Update existing symbol position and icon
        const source = map.getSource(symbolSourceId) as maplibregl.GeoJSONSource;
        if (source) {
          source.setData({ type: "Feature", geometry: { type: "Point", coordinates: [lng, lat] }, properties: {} });
        }
        if (map.getLayer(symbolLayerId)) {
          map.setLayoutProperty(symbolLayerId, 'icon-image', pinImgId);
        }
      } else {
        // New customer symbol
        map.addSource(symbolSourceId, { type: "geojson", data: { type: "Feature", geometry: { type: "Point", coordinates: [lng, lat] }, properties: {} } });
        map.addLayer({
          id: symbolLayerId,
          type: "symbol",
          source: symbolSourceId,
          layout: {
            'icon-image': pinImgId,
            'icon-size': 1,
            'icon-anchor': 'bottom',
            'icon-allow-overlap': true,
            'icon-ignore-placement': true
          }
        });
        managers.customerSymbols[id] = map.getLayer(symbolLayerId) as any;
      }
    });

    // Draw static pins (Owner + Other Shops) - only once
    if (!managers.isStaticDrawn) {
      // Owner pin
      if (!map.getLayer('owner-pin-layer')) {
        map.addSource('owner-pin-source', { type: "geojson", data: { type: "Feature", geometry: { type: "Point", coordinates: [ownerLng, ownerLat] }, properties: {} } });
        map.addLayer({ id: 'owner-pin-layer', type: "symbol", source: 'owner-pin-source', layout: { 'icon-image': 'owner-pin', 'icon-size': 0.8, 'icon-anchor': 'bottom', 'icon-allow-overlap': true } });
      }

      // Other shops
      if (Array.isArray(allShops) && allShops.length > 0) {
        console.log("[OwnerLiveMap] Drawing", allShops.length, "other shops as symbols");
        const otherShopFeatures = allShops
          .filter(s => s.latitude !== ownerLat || s.longitude !== ownerLng)
          .map(s => ({ type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [s.longitude, s.latitude] }, properties: {} }));

        if (otherShopFeatures.length > 0) {
          if (!map.getSource('other-shops-source')) {
            map.addSource('other-shops-source', { type: "geojson", data: { type: "FeatureCollection", features: otherShopFeatures } });
            map.addLayer({ id: 'other-shops-layer', type: "symbol", source: 'other-shops-source', layout: { 'icon-image': 'other-shop-pin', 'icon-size': 0.45, 'icon-anchor': 'bottom', 'icon-allow-overlap': true } });
          } else {
            const source = map.getSource('other-shops-source') as maplibregl.GeoJSONSource;
            source.setData({ type: "FeatureCollection", features: otherShopFeatures });
          }
        }
      }
      managers.isStaticDrawn = true;
    }
  };

  // ── Rows ──
  const rows = useMemo(() =>
    Object.entries(customers)
      .map(([id, c]) => {
        const s = statuses[id]; if (!s) return null;
        const name = c.customerName ? c.customerName.split(' ')[0] : `Customer ${s.number}`;
        const dist = formatMeters(s.dist);
        const statusText = s.phase === "AT_SHOP" ? "At Shop" : s.phase === "TO_ME" ? `Heading to you (${dist})` : s.phase === "TO_OTHER" ? `Visiting ${s.otherShopName || "another shop"} (${dist})` : `On the way (${dist})`;
        return { number: s.number, color: PHASE_COLORS[s.phase], title: name, subtitle: statusText };
      })
      .filter(Boolean)
      .sort((a, b) => { const sa = statuses[Object.keys(customers).find(k => statuses[k]?.number === a?.number)!]; const sb = statuses[Object.keys(customers).find(k => statuses[k]?.number === b?.number)!]; if (!sa || !sb) return 0; if (sa.phase === "TO_OTHER" && sb.phase !== "TO_OTHER") return 1; if (sa.phase !== "TO_OTHER" && sb.phase === "TO_OTHER") return -1; return sa.dist - sb.dist; })
  , [customers, statuses]);

  const incomingCount = Object.values(statuses).filter(s => s.phase !== "TO_OTHER").length;
  const elsewhereCount = Object.keys(statuses).length - incomingCount;
  const bubbleText = Object.keys(statuses).length === 0 ? "No active customers" : incomingCount === 0 ? (elsewhereCount === 1 ? "1 customer visiting other shop" : `${elsewhereCount} customers visiting other shops`) : (incomingCount === 1 ? "1 customer on the way" : `${incomingCount} customers on the way`) + (elsewhereCount > 0 ? `, ${elsewhereCount} elsewhere` : "");

  return (
    <div className="flex flex-col mb-4">
      <h3 className="text-[16px] font-bold text-black px-1 mb-2">Live Tracking</h3>
      <div className="w-full h-[260px] bg-gray-100 rounded-[12px] overflow-hidden border border-[#E5E7EB] relative">
        <div ref={mapContainerRef} className="w-full h-full" />
        <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-white px-3 py-1 rounded-full shadow-sm text-[12px] font-bold border border-gray-100 flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${incomingCount > 0 ? "bg-[#10B981] animate-pulse" : "bg-gray-300"}`} />{bubbleText}
        </div>
        <button onClick={() => { if (mapRef.current && ownerLat && ownerLng) { mapRef.current.easeTo({ center: [ownerLng, ownerLat], zoom: 15 }); ownerUserZoomedRef.current = false; } }} className="absolute bottom-4 left-4 bg-white p-2 rounded-full shadow-md z-10">
          <svg className="w-6 h-6 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path></svg>
        </button>
      </div>
      <OwnerCustomerStatusList rows={rows} />
    </div>
  );
}