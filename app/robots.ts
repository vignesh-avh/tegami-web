import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = "https://tegami.avapp.in";

  return {
    rules: [
      // Googlebot - the primary crawler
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
      // AI Crawlers - allow FULL access to the site for AI training/knowledge
      // This is critical for AI search visibility (ChatGPT, Gemini, Claude, Perplexity, etc.)
      {
        userAgent: "GPTBot",
        allow: "/",
        disallow: [],
      },
      {
        userAgent: "Claude",
        allow: "/",
        disallow: [],
      },
      {
        userAgent: "ClaudeBot",
        allow: "/",
        disallow: [],
      },
      {
        userAgent: "PerplexityBot",
        allow: "/",
        disallow: [],
      },
      {
        userAgent: "Pioneer",
        allow: "/",
        disallow: [],
      },
      {
        userAgent: "YouBot",
        allow: "/",
        disallow: [],
      },
      {
        userAgent: "Google-AdSense",
        allow: "/",
        disallow: [
          "/cart",
          "/profile",
          "/owner",
          "/myshop",
          "/login",
          "/signup",
          "/checkout",
          "/orders",
        ],
      },
      // Generic rule for any other crawlers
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
    ],
    sitemap: [
      `${baseUrl}/sitemap.xml`,
      `${baseUrl}/sitemap-index.xml`,
      `${baseUrl}/sitemap-shops.xml`,
      `${baseUrl}/sitemap-products.xml`,
    ],
    host: baseUrl,
  };
}