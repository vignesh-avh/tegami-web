import { NextResponse } from "next/server";

export async function GET() {
  try {
    // Fetch all products from backend (paginated)
    const allProducts: any[] = [];
    let skip = 0;
    const limit = 5000;
    let hasMore = true;

    while (hasMore && allProducts.length < 50000) { // Google limit: 50,000 URLs per sitemap
      const res = await fetch(`https://api.avapp.in/public/sitemap-products?skip=${skip}&limit=${limit}`, {
        next: { revalidate: 3600 }
      });

      if (!res.ok) break;

      const data = await res.json();
      const products = data.products || [];

      if (products.length === 0) break;

      allProducts.push(...products);
      hasMore = data.has_more || products.length === limit;
      skip += limit;

      if (allProducts.length >= 50000) break;
    }

    // Generate XML
    const staticRoutes = [
      { url: "https://tegami.avapp.in", lastModified: new Date().toISOString(), changeFrequency: "daily", priority: 1 },
      { url: "https://tegami.avapp.in/welcome", lastModified: new Date().toISOString(), changeFrequency: "weekly", priority: 0.8 },
      { url: "https://tegami.avapp.in/shops", lastModified: new Date().toISOString(), changeFrequency: "daily", priority: 0.9 },
      { url: "https://tegami.avapp.in/deals", lastModified: new Date().toISOString(), changeFrequency: "daily", priority: 0.8 },
      { url: "https://tegami.avapp.in/trending", lastModified: new Date().toISOString(), changeFrequency: "daily", priority: 0.8 },
    ];

    const productRoutes = allProducts.slice(0, 50000).map((p: { id: string, updated_at: string }) => ({
      url: `https://tegami.avapp.in/product/${p.id}`,
      lastModified: p.updated_at ? new Date(p.updated_at).toISOString() : new Date().toISOString(),
      changeFrequency: "daily",
      priority: 0.7,
    }));

    const allRoutes = [...staticRoutes, ...productRoutes];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allRoutes.map(route => `  <url>
    <loc>${route.url}</loc>
    <lastmod>${route.lastModified}</lastmod>
    <changefreq>${route.changeFrequency}</changefreq>
    <priority>${route.priority}</priority>
  </url>`).join('\n')}
</urlset>`;

    return new NextResponse(xml, {
      headers: {
        'Content-Type': 'application/xml',
        'Cache-Control': 'public, max-age=3600, s-maxage=86400',
        'X-Robots-Tag': 'index, follow',
      },
    });
  } catch (error) {
    console.error('Sitemap generation error:', error);
    return new NextResponse('Error generating sitemap', { status: 500 });
  }
}

export async function HEAD() {
  return new NextResponse(null, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
      'X-Robots-Tag': 'index, follow',
    },
  });
}