import { NextResponse } from "next/server";

// Keep dynamic for freshness, but can be cached longer
export const dynamic = 'force-dynamic';
export const revalidate = 3600;

/**
 * Main Sitemap Index for tegami.avapp.in
 *
 * Google expects sitemap.xml to be the main sitemap with all URLs.
 * We return a single-sitemap index pointing to our main sitemap.xml.
 *
 * For large catalogs (>50k products), you could add:
 * - /sitemap-products-1.xml
 * - /sitemap-products-2.xml
 * - /sitemap-shops-1.xml
 * etc.
 */
export async function GET() {
  const baseUrl = "https://tegami.avapp.in";
  const lastMod = new Date().toISOString();

  // Single main sitemap contains everything (static + dynamic from backend)
  const sitemaps = [
    { url: `${baseUrl}/sitemap.xml`, lastmod: lastMod },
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