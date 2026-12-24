import { NextResponse } from "next/server";

export const dynamic = 'force-dynamic';
export const revalidate = 3600;
export const fetchCache = 'force-cache';

/**
 * Main Sitemap Index for tegami.avapp.in
 * This file points ONLY to sitemaps on the same domain.
 * Pointing to api.avapp.in directly often causes "Couldn't fetch" errors in GSC.
 */
export async function GET() {
  const baseUrl = "https://tegami.avapp.in";
  const lastMod = new Date().toISOString();

  // Point to LOCAL sitemap routes (which then proxy to the backend)
  // This satisfies Google's requirement that sitemaps be on the same domain.
  const sitemaps = [
    { url: `${baseUrl}/sitemap.xml`, lastmod: lastMod },           // Static pages (home, welcome, about, contact, etc.)
    { url: `${baseUrl}/sitemap-products.xml`, lastmod: lastMod },  // Product proxy
    { url: `${baseUrl}/sitemap-shops.xml`, lastmod: lastMod },     // Shop proxy
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemaps.map(sm => `  <sitemap>
    <loc>${sm.url}</loc>
    <lastmod>${sm.lastmod}</lastmod>
  </sitemap>`).join('\n')}
</sitemapindex>`;

  return new NextResponse(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=600',
      'X-Robots-Tag': 'index, follow',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD',
    },
  });
}

export async function HEAD() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=600',
      'X-Robots-Tag': 'index, follow',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD',
    },
  });
}
