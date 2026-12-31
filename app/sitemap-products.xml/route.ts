import { NextResponse } from "next/server";

export const dynamic = 'force-dynamic';
export const revalidate = 3600;

const API_BASE = "https://api.avapp.in";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const page = url.searchParams.get('page') || '1';

    const backendUrl = `${API_BASE}/public/sitemap-products.xml?page=${page}&limit=5000`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const res = await fetch(backendUrl, {
      signal: controller.signal,
      headers: { 'Accept': 'application/xml' },
      cache: 'no-store',
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      throw new Error(`Backend returned ${res.status}`);
    }

    const xml = await res.text();

    return new NextResponse(xml, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=600',
        'X-Robots-Tag': 'index, follow',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD',
      },
    });
  } catch (error) {
    console.error('Sitemap-products proxy error:', error);
    return new NextResponse(null, {
      status: 502,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    });
  }
}

export async function HEAD(request: Request) {
  const url = new URL(request.url);
  const page = url.searchParams.get('page') || '1';

  try {
    const backendUrl = `${API_BASE}/public/sitemap-products.xml?page=${page}&limit=5000`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const res = await fetch(backendUrl, {
      method: 'HEAD',
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    return new NextResponse(null, {
      status: res.ok ? 200 : 502,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=600',
        'X-Robots-Tag': 'index, follow',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD',
      },
    });
  } catch {
    return new NextResponse(null, { status: 502 });
  }
}