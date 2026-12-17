import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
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
          "/*?*utm_*",  // Block UTM tracking params
          "/*?*fbclid*",  // Block Facebook click IDs
          "/*?*gclid*",   // Block Google click IDs
          "/*?*ref*",     // Block referral params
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
      {
        userAgent: "Googlebot-Image",
        allow: "/",
        disallow: [],
      },
      {
        userAgent: "Googlebot-News",
        allow: "/",
        disallow: [],
      },
      {
        userAgent: "Googlebot-Video",
        allow: "/",
        disallow: [],
      },
    ],
    sitemap: [
      "https://tegami.avapp.in/sitemap-index.xml",
      "https://api.avapp.in/public/sitemap.xml",
      "https://api.avapp.in/public/sitemap-products.xml",
      "https://api.avapp.in/public/sitemap-shops.xml",
    ],
    host: "https://tegami.avapp.in",
  };
}