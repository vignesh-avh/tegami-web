import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = "https://tegami.avapp.in";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/cart",
          "/profile",
          "/owner",
          "/myshop",
          "/coins",
          "/login",
          "/signup",
          "/checkout",
          "/orders",
          "/referral",
          "/api/",
          "/_next/",
          "/static/",
          "/*?*utm_*",
          "/*?*fbclid*",
          "/*?*gclid*",
          "/*?*ref*",
        ],
      },
      {
        userAgent: "Googlebot",
        allow: "/",
        disallow: [
          "/cart",
          "/profile",
          "/owner",
          "/myshop",
          "/coins",
          "/login",
          "/signup",
          "/checkout",
          "/orders",
          "/referral",
          "/api/",
          "/_next/",
          "/static/",
        ],
      },
    ],
    // Point ONLY to the frontend sitemap index (same domain).
    // Cross-domain sitemaps (pointing to api.avapp.in) cause "Couldn't fetch" errors.
    sitemap: [
      `${baseUrl}/sitemap-index.xml`,
    ],
    host: baseUrl,
  };
}
