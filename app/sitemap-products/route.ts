import { NextResponse } from "next/server";

export const dynamic = 'force-dynamic';
export const revalidate = 3600;
export const fetchCache = 'force-cache';

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeout = 8000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

async function fetchAllProducts(): Promise<{ id: string; updated_at: string }[]> {
  const allProducts: { id: string; updated_at: string }[] = [];
  let skip = 0;
  const limit = 5000;
  let hasMore = true;
  let consecutiveErrors = 0;
  const maxConsecutiveErrors = 3;

  while (hasMore && allProducts.length < 50000) {
    try {
      const res = await fetchWithTimeout(
        `https://api.avapp.in/public/sitemap-products?skip=${skip}&limit=${limit}`,
        { next: { revalidate: 3600 }, headers: { 'Accept': 'application/json' } },
        10000
      );

      if (!res.ok) {
        console.warn(`Sitemap-products API returned ${res.status} at skip=${skip}`);
        consecutiveErrors++;
        if (consecutiveErrors >= maxConsecutiveErrors) break;
        skip += limit;
        continue;
      }

      const data = await res.json();
      const products = data.products || [];

      if (products.length === 0) break;

      allProducts.push(...products);
      hasMore = data.has_more === true && products.length === limit;
      skip += limit;
      consecutiveErrors = 0;

      if (allProducts.length >= 50000) break;
    } catch (error) {
      console.warn(`Failed to fetch sitemap-products batch at skip=${skip}:`, error);
      consecutiveErrors++;
      if (consecutiveErrors >= maxConsecutiveErrors) break;
      skip += limit;
    }
  }

  return allProducts.slice(0, 50000);
}

function generateSitemapXML(products: { id: string; updated_at: string }[]): string {
  const staticRoutes = [
    { url: "https://tegami.avapp.in", lastModified: new Date().toISOString(), changeFrequency: "daily", priority: 1 },
    { url: "https://tegami.avapp.in/welcome", lastModified: new Date().toISOString(), changeFrequency: "weekly", priority: 0.8 },
    { url: "https://tegami.avapp.in/shops", lastModified: new Date().toISOString(), changeFrequency: "daily", priority: 0.9 },
    { url: "https://tegami.avapp.in/deals", lastModified: new Date().toISOString(), changeFrequency: "daily", priority: 0.8 },
    { url: "https://tegami.avapp.in/trending", lastModified: new Date().toISOString(), changeFrequency: "daily", priority: 0.8 },
    { url: "https://tegami.avapp.in/best-price", lastModified: new Date().toISOString(), changeFrequency: "daily", priority: 0.8 },
    { url: "https://tegami.avapp.in/extended", lastModified: new Date().toISOString(), changeFrequency: "daily", priority: 0.8 },
  ];

  const productRoutes = products.map((p) => ({
    url: `https://tegami.avapp.in/product/${p.id}`,
    lastModified: p.updated_at ? new Date(p.updated_at).toISOString() : new Date().toISOString(),
    changeFrequency: "daily" as const,
    priority: 0.7,
  }));

  const allRoutes = [...staticRoutes, ...productRoutes];

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allRoutes.map(route => `  <url>
    <loc>${route.url}</loc>
    <lastmod>${route.lastModified}</lastmod>
    <changefreq>${route.changeFrequency}</changefreq>
    <priority>${route.priority}</priority>
  </url>`).join('\n')}
</urlset>`;
}

export async function GET() {
  try {
    const products = await fetchAllProducts();
    const xml = generateSitemapXML(products);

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
    console.error('Sitemap-products generation error:', error);
    // Return minimal valid sitemap on error instead of 500
    const fallbackXml = generateSitemapXML([]);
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