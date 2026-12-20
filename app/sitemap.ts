import type { MetadataRoute } from "next";

/**
 * Static Sitemap for Tegami
 * This file handles static pages only to ensure high speed and no timeouts.
 * Dynamic routes (shops/products) are handled by the XML sitemaps in sitemap-index.xml.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://tegami.avapp.in";
  const now = new Date();

  // Static routes - always included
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
    // Category pages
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
}
