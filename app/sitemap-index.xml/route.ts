import { NextResponse } from "next/server";

export const dynamic = 'force-dynamic';
export const revalidate = 3600;
export const fetchCache = 'force-cache';

export async function GET() {
  const baseUrl = "https://tegami.avapp.in";
  const apiBase = "https://api.avapp.in";
  const lastMod = new Date().toISOString();

  // Point to backend XML sitemaps directly - they're generated fresh from DB
  const sitemaps = [
    { url: `${baseUrl}/sitemap.xml`, lastmod: lastMod },
    { url: `${apiBase}/public/sitemap-products.xml`, lastmod: lastMod },
    { url: `${apiBase}/public/sitemap-shops.xml`, lastmod: lastMod },
    // Paginated product sitemaps (if > 5000 products)
    { url: `${apiBase}/public/sitemap-products.xml?page=2`, lastmod: lastMod },
    { url: `${apiBase}/public/sitemap-products.xml?page=3`, lastmod: lastMod },
    { url: `${apiBase}/public/sitemap-products.xml?page=4`, lastmod: lastMod },
    { url: `${apiBase}/public/sitemap-products.xml?page=5`, lastmod: lastMod },
    // Paginated shop sitemaps (if > 5000 shops)
    { url: `${apiBase}/public/sitemap-shops.xml?page=2`, lastmod: lastMod },
    { url: `${apiBase}/public/sitemap-shops.xml?page=3`, lastmod: lastMod },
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