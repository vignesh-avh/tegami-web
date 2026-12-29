# SEO Fix Summary - Sitemap "Couldn't fetch" Error

## 🔍 Root Cause Identified

Google Search Console shows:
1. `/sitemap.xml` - **Couldn't fetch** - 0 pages
2. `/sitemap-index.xml` - Success - 91 pages

This happens because:
- **sitemap-index.xml** references `/sitemap.xml`
- **sitemap.xml** only contained static routes (homepage, shops, deals, etc.)
- **Missing**: Dynamic shop URLs (`/shop/{shopId}`) and **Product URLs** (`/product/{productId}`)

## ✅ Changes Made

### 1. Updated `app/sitemap.ts`
- Now fetches dynamic shop and product URLs from backend API (`/public/sitemap-urls`)
- Includes ALL routes in one sitemap.xml (Google expects a single comprehensive sitemap)
- Proper date formatting and caching

**Key change**: Instead of just static routes, now includes:
- Static routes (home, welcome, shops, deals, categories, etc.)
- Shop routes: `/shop/{shopId}` for each shop
- Product routes: `/product/{productId}` for each product

### 2. Updated `app/sitemap-index.xml/route.ts`
- Simplified to reference only `/sitemap.xml`
- Removed unnecessary separate product/shop sitemaps that were causing confusion

### 3. Fixed `app/shop/[shopId]/page.tsx`
- **Removed `?highlight=` from canonical URL** to prevent "Duplicate without user-selected canonical"
- Canonical now always points to `/shop/{shopId}` regardless of query parameters
- This ensures Google indexes one canonical version, not multiple variants

### 4. Verified `app/robots.txt`
- Correctly blocks: `/cart`, `/profile`, `/owner`, `/myshop`, `/coins`, `/login`, `/signup`, `/checkout`, `/orders`, `/referral`, `/api/`, `/_next/`, `/static/`
- These pages intentionally NOT indexed
- Correctly allows: `/` for all other pages

## 🎯 What This Achieves

### Sitemap Will Now Include:
```
https://tegami.avapp.in                          (homepage)
https://tegami.avapp.in/welcome                 (welcome)
https://tegami.avapp.in/shops                   (shops listing)
https://tegami.avapp.in/shop/{shopId}           (each shop)
https://tegami.avapp.in/product/{productId}     (EACH PRODUCT - FIXED!)
https://tegami.avapp.in/categories              (categories)
https://tegami.avapp.in/locations               (locations)
https://tegami.avapp.in/deals                   (deals)
... plus other static pages
```

## 📋 Deployment Checklist

### 1. Build & Deploy Frontend
```bash
# In tegami-web directory
npm run build
# Deploy to Vercel/Cloudflare Pages/etc.
```

### 2. Verify Backend API is Running
Ensure these endpoints return 200:
- `GET https://api.avapp.in/public/sitemap-urls` - Returns shops and products with last_updated
- `GET https://api.avapp.in/public/sitemap.xml` - Returns full XML sitemap

### 3. Resubmit Sitemap in Google Search Console
1. Go to **Google Search Console** → **Sitemaps**
2. Remove old sitemap
3. Add: `https://tegami.avapp.in/sitemap.xml`
4. Click **Submit**

### 4. Update Shop Page Canonical (if needed)
The shop page now uses canonical URL without the `?highlight=` parameter.

## 🔄 Next Steps

After deployment:
1. Monitor **Sitemaps** in GSC - should show pages, not "Couldn't fetch"
2. Check **Indexing → Pages** report
3. Use **URL Inspection** tool for specific product/shop URLs
4. Wait 24-48 hours for Google to crawl and index

## 📊 Pages Intentionally NOT Indexed (Correctly Blocked by robots.txt)
- `/cart` - User session page
- `/profile` - User dashboard (login required)
- `/owner` - Owner dashboard
- `/myshop` - Owner shop management
- `/coins` - Coin purchase page
- `/login`, `/signup` - Authentication pages
- `/checkout` - Checkout flow
- `/orders` - Order history
- `/referral` - Referral program

## 🐛 Troubleshooting

**Still showing "Couldn't fetch"?**
1. Check that `npm run build` succeeds
2. Verify `/sitemap.xml` returns 200 with XML content
3. Check Next.js build logs for errors
4. Ensure backend API is accessible from the frontend

**Products not appearing?**
1. Backend products must have:
   - `inStock: true`
   - `status: "visible"`
   - `last_updated` field populated

**Duplicate canonical errors?**
- Fixed - canonical URLs now exclude query parameters for shop pages