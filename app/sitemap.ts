import type { MetadataRoute } from "next";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: "https://tegami.avapp.in", lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: "https://tegami.avapp.in/welcome", lastModified: new Date(), changeFrequency: "weekly", priority: 0.8 },
    { url: "https://tegami.avapp.in/shops", lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: "https://tegami.avapp.in/deals", lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
    { url: "https://tegami.avapp.in/trending", lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
    { url: "https://tegami.avapp.in/best-price", lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
    { url: "https://tegami.avapp.in/extended", lastModified: new Date(), changeFrequency: "daily", priority: 0.8 },
  ];

  try {
    // Fetch shop IDs and product IDs from the backend with timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const res = await fetch("https://api.avapp.in/public/sitemap-urls", {
      next: { revalidate: 3600 },
      headers: { 'Accept': 'application/json' },
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      console.warn(`Sitemap API returned ${res.status}, using static routes only`);
      return staticRoutes;
    }

    const data = await res.json();

    // Shop routes
    const shopRoutes: MetadataRoute.Sitemap = (data.shops || []).map((s: { id: string, updated_at: string }) => ({
      url: `https://tegami.avapp.in/shop/${s.id}`,
      lastModified: s.updated_at ? new Date(s.updated_at) : new Date(),
      changeFrequency: "daily" as const,
      priority: 0.8,
    }));

    // Product routes - only include products from visible shops
    // Limit to 5000 products per sitemap (Google's limit), use sitemap-products for more
    const productRoutes: MetadataRoute.Sitemap = (data.products || []).slice(0, 5000).map((p: { id: string, shop_id?: string, updated_at: string }) => ({
      url: `https://tegami.avapp.in/product/${p.id}`,
      lastModified: p.updated_at ? new Date(p.updated_at) : new Date(),
      changeFrequency: "daily" as const,
      priority: 0.7,
    }));

    return [...staticRoutes, ...shopRoutes, ...productRoutes];
  } catch (error) {
    console.error('Sitemap generation failed:', error);
    return staticRoutes;
  }
}
