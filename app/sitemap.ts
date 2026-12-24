import type { MetadataRoute } from "next";

/**
 * Static Sitemap for Tegami
 * This file handles ONLY static pages to ensure high speed and no timeouts.
 * Dynamic routes (shops/products) are handled by the XML sitemaps in sitemap-index.xml
 * which proxy to the backend API.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://tegami.avapp.in";
  const now = new Date();

  // Static routes only - no dynamic product/category routes
  // These are handled by the backend XML sitemaps (sitemap-index.xml → sitemap.xml → backend)
  return [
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
  ];
}
