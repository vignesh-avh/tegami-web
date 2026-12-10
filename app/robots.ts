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
    sitemap: [
      "https://tegami.avapp.in/sitemap-index.xml",
      "https://tegami.avapp.in/sitemap.xml",
      "https://tegami.avapp.in/sitemap-products",
    ],
    host: "https://tegami.avapp.in",
  };
}