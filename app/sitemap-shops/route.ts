import { NextResponse } from "next/server";

export const dynamic = 'force-dynamic';
export const revalidate = 3600;
export const fetchCache = 'force-cache';

const API_BASE = "https://api.avapp.in";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const page = url.searchParams.get('page') || '1';

    const backendUrl = `${API_BASE}/public/sitemap-shops.xml?page=${page}&limit=5000`;

    const res = await fetch(backendUrl, {
      next: { revalidate: 3600 },
      headers: { 'Accept': 'application/xml' },
    });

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
    console.error('Sitemap-shops proxy error:', error);
    const fallbackXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
</urlset>`;
    return new NextResponse(fallbackXml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=300, s-maxage=600',
        'X-Robots-Tag': 'index, follow',
      },
    });
  }
}

export async function HEAD(request: Request) {
  const url = new URL(request.url);
  const page = url.searchParams.get('page') || '1';

  try {
    const backendUrl = `${API_BASE}/public/sitemap-shops.xml?page=${page}&limit=5000`;
    const res = await fetch(backendUrl, { method: 'HEAD', next: { revalidate: 3600 } });

    return new NextResponse(null, {
      status: res.ok ? 200 : 500,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=600',
        'X-Robots-Tag': 'index, follow',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD',
      },
    });
  } catch {
    return new NextResponse(null, { status: 500 });
  }
}