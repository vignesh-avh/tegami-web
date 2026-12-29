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
      // Allow AI crawlers to access llms.txt
      {
        userAgent: "GPTBot",
        allow: "/llms.txt",
        disallow: "/",
      },
      {
        userAgent: "Claude",
        allow: "/llms.txt",
        disallow: "/",
      },
      {
        userAgent: "PerplexityBot",
        allow: "/llms.txt",
        disallow: "/",
      },
      {
        userAgent: "Pioneer",
        allow: "/llms.txt",
        disallow: "/",
      },
      {
        userAgent: "YouBot",
        allow: "/llms.txt",
        disallow: "/",
      },
    ],
    sitemap: [
      `${baseUrl}/sitemap.xml`,
    ],
    host: baseUrl,
  };
}
