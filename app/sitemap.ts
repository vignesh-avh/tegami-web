import type { MetadataRoute } from "next";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://tegami.avapp.in";
  const now = new Date();

  // Static routes - always included
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/welcome`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${baseUrl}/shops`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/deals`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/trending`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/best-price`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/extended`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/categories`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/locations`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${baseUrl}/search`, lastModified: now, changeFrequency: "daily", priority: 0.6 },
    { url: `${baseUrl}/how-it-works`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    // Category pages for each category
    { url: `${baseUrl}/categories/grocery-supermarket`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${baseUrl}/categories/fresh-produce-fruits`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${baseUrl}/categories/dairy-bakery`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${baseUrl}/categories/meat-fish-eggs`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${baseUrl}/categories/pharmacy-wellness`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${baseUrl}/categories/electronics-mobile`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${baseUrl}/categories/stationery-office-supplies`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${baseUrl}/categories/home-kitchen`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${baseUrl}/categories/personal-care-beauty`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${baseUrl}/categories/pet-supplies`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${baseUrl}/categories/automotive-bike-accessories`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
  ];

  // Try to fetch dynamic routes from backend XML sitemaps (more reliable than JSON API)
  // We'll parse the XML directly - but for Next.js sitemap.ts, we need JSON.
  // Fallback: use the JSON API with shorter timeout and better error handling
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000); // Reduced timeout

    const res = await fetch("https://api.avapp.in/public/sitemap-urls", {
      next: { revalidate: 3600 },
      headers: { 'Accept': 'application/json' },
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();

      // Shop routes (limit to 5000 for main sitemap)
      const shopRoutes: MetadataRoute.Sitemap = (data.shops || []).slice(0, 5000).map((s: { id: string, updated_at: string }) => ({
        url: `${baseUrl}/shop/${s.id}`,
        lastModified: s.updated_at ? new Date(s.updated_at) : now,
        changeFrequency: "daily" as const,
        priority: 0.8,
      }));

      // Product routes (limit to 5000 for main sitemap)
      const productRoutes: MetadataRoute.Sitemap = (data.products || []).slice(0, 5000).map((p: { id: string, shop_id?: string, updated_at: string }) => ({
        url: `${baseUrl}/product/${p.id}`,
        lastModified: p.updated_at ? new Date(p.updated_at) : now,
        changeFrequency: "daily" as const,
        priority: 0.7,
      }));

      return [...staticRoutes, ...shopRoutes, ...productRoutes];
    }
  } catch (error) {
    console.warn('Sitemap API fetch failed, using static routes only:', error);
  }

  return staticRoutes;
}
