import type { MetadataRoute } from "next";

const API_BASE = "https://api.avapp.in";
const BASE_URL = "https://tegami.avapp.in";

async function getSitemapData(): Promise<{
  shops: Array<{ id: string; updated_at: string | Date | null }>;
  products: Array<{ id: string; updated_at: string | Date | null; shop_id?: string }>;
}> {
  try {
    const res = await fetch(`${API_BASE}/public/sitemap-urls`, {
      next: { revalidate: 3600 }
    });
    if (!res.ok) return { shops: [], products: [] };
    return res.json();
  } catch (e) {
    console.error("Failed to fetch sitemap data:", e);
    return { shops: [], products: [] };
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE_URL, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${BASE_URL}/welcome`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${BASE_URL}/shops`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/deals`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE_URL}/trending`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE_URL}/best-price`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE_URL}/extended`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${BASE_URL}/categories`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE_URL}/locations`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE_URL}/search`, lastModified: now, changeFrequency: "daily", priority: 0.6 },
    { url: `${BASE_URL}/how-it-works`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE_URL}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE_URL}/contact`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${BASE_URL}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE_URL}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const { shops, products } = await getSitemapData();

  const formatDate = (date: string | Date | null): Date => {
    if (!date) return now;
    if (typeof date === "string") return new Date(date);
    return date;
  };

  const shopRoutes: MetadataRoute.Sitemap = shops.map(shop => ({
    url: `${BASE_URL}/shop/${shop.id}`,
    lastModified: formatDate(shop.updated_at),
    changeFrequency: "daily",
    priority: 0.8,
  }));

  const productRoutes: MetadataRoute.Sitemap = products.map(product => ({
    url: `${BASE_URL}/product/${product.id}`,
    lastModified: formatDate(product.updated_at),
    changeFrequency: "daily",
    priority: 0.7,
  }));

  return [...staticRoutes, ...shopRoutes, ...productRoutes];
}