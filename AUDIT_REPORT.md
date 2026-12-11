# Tegami Customer-Side UI Audit Report

## 1. Customer Pages & Components Inventory

### Customer-Facing Pages
| Page | Route | Client Component | Status |
|------|-------|------------------|--------|
| Welcome Screen | `/welcome` | `WelcomeScreen` | ✅ Working |
| Customer Home | `/` | `CustomerHomePage` | ✅ Working |
| Shops List | `/shops` | `ShopsScreen` | ✅ Working |
| Shop Details | `/shop/[shopId]` | `ShopDetailsClient` | ✅ Working |
| Product Details | `/product/[productId]` | `ProductDetailsClient` | ✅ Working |
| Cart | `/cart` | `CartScreen` | ✅ Working |
| Coins History | `/coins` | `CoinsHistoryPage` | ✅ Working |
| Profile | `/profile` | (page.tsx) | ✅ Working |
| Login/Signup | `/login`, `/signup` | (page.tsx) | ✅ Working |

### Reusable Customer Components
| Component | Used By | Status |
|-----------|---------|--------|
| `ProductCard` | Home page sections | ✅ Active |
| `FullProductCard` | "See All" pages | ✅ Active |
| `ProductSection` | Home page | ✅ Active |
| `FullProductSectionClient` | Trending, Deals, Best Price, Extended | ✅ Active |
| `CategoryScrollRow` | Home, Shop Details, Shops | ✅ Active |
| `LiveFindsSection` | Home page | ✅ Active |
| `InstallAppBanner` | Home page | ✅ Active |
| `ProfileSidebar` | Home page | ✅ Active |
| `BottomNav` | All customer pages | ✅ Active |
| `ShopListItem` | Shops page | ✅ Active |
| `ShopListSkeleton` | Shops page | ✅ Active |

### Component Duplication / Overlap
| Issue | Files | Notes |
|-------|-------|-------|
| **Two Product Card implementations** | `ProductCard.tsx`, `FullProductCard.tsx` | 90% same logic, different styling. Must unify. |
| **Two Section implementations** | `ProductSection.tsx`, `FullProductSectionClient.tsx` | Same data, different layouts. Can unify. |
| **Category icons defined in 3 places** | `CategoryScrollRow.tsx`, `ShopsScreen.tsx`, `LiveFindsSection.tsx` | Single source of truth needed. |
| **Color tokens in 2 places** | `globals.css` (CSS vars), `CartScreen.tsx` (JS const `C`) | Must consolidate. |

---

## 2. Design Token Inventory

### Current Colours (from `globals.css` + `CartScreen.tsx`)
```css
/* CSS Variables */
--color-avPrimary: #6200EE;        /* Brand purple */
--color-avPrimaryDark: #BB86FC;    /* Lighter purple (unused?) */
--color-avSecondary: #03DAC5;      /* Teal - coins/secondary actions */
--color-avAccent: #018786;         /* Dark teal */
--color-avBackgroundLight: #F5F5F5;
--color-avSurfaceLight: #FFFFFF;
--color-avTextPrimaryLight: #121212;
--color-avTextSecondaryLight: #757575;
--color-avSuccess: #4CAF50;        /* Green - "updated today", verified */
--color-avError: #B00020;          /* Red - errors, out of stock */
--color-avBorderLight: #E0E0E0;
--color-avBorderDark: #374151;
```

### Colours Used Inline (Hardcoded - Need Migration)
| Colour | Where Used | Should Be |
|--------|------------|-----------|
| `#D32F2F` | Sale badge (`FullProductCard`, `ProductCarouselCard`, `ShopProductCard`) | `--color-avError` or new `--color-urgency` |
| `#FFB300` | Stars/ratings | Keep as star yellow (not in tokens) |
| `#059669` | Verified badge, "Updated X days ago" | `--color-avSuccess` |
| `#10B981` | Verified badge | `--color-avSuccess` |
| `#EF4444` | Live Finds user avatar | Random palette - keep inline |
| `#F59E0B` | Live Finds user avatar | Random palette - keep inline |
| `#3B82F6` | Live Finds user avatar | Random palette - keep inline |
| `#8B5CF6` | Live Finds user avatar | Random palette - keep inline |
| `#06B6D4` | "+3 coins" badge | Different from `--color-avSecondary` - should unify |
| `#B00020` | "SOLD OUT" badge | `--color-avError` ✅ |
| `#047857` | Live pulse dot | `--color-avSuccess` with opacity |

### Typography (Inconsistent)
| Size | Used Where | Weight |
|------|------------|--------|
| `text-[24px]` | Home title "Tegami" | font-semibold |
| `text-[22px]` | Section titles (Deals, Trending, etc.) | font-bold |
| `text-[18px]` | Shop name in hero | font-bold |
| `text-[17px]` | Coin count in header | font-bold |
| `text-[16px]` | Various | font-bold/medium |
| `text-[14px]` | Product names, descriptions | font-semibold |
| `text-[13px]` | Product names (FullProductCard) | font-semibold |
| `text-[12px]` | Unit, meta, small text | various |
| `text-[11px]` | Small meta | various |
| `text-[10px]` | Tiny badges, "days ago" | various |
| `text-[9px]` | "+3 coins" badge | font-bold |

**Issues**: 12+ distinct sizes, no scale, weights inconsistent.

### Radii
| Value | Used Where |
|-------|------------|
| `rounded-full` | Chips, pills, avatar, bottom nav items |
| `rounded-[16px]` / `rounded-xl` | Cards, modals, buttons |
| `rounded-[20px]` | Hero banner |
| `rounded-[12px]` | Category buttons (ShopsScreen) |
| `rounded-[10px]` | Preview images |
| `rounded-[8px]` | Small chips |
| `rounded-[4px]` | Tiny buttons |
| `rounded-2xl` | Cart screen cards |

**Issues**: 8+ values, no scale.

### Shadows
| Shadow | Used Where |
|--------|------------|
| `shadow-sm` | Cards, ProfileSidebar |
| `shadow-md` | Hero banner |
| `shadow-lg` | InstallAppBanner |
| `shadow-[0_1px_2px_rgba(0,0,0,0.05)]` | ShopListItem |
| `shadow-[0_2px_4px_rgba(255,215,0,0.5)]` | Coin badge |
| `shadow-[0_8px_30px_rgba(0,0,0,0.12)]` | Cart bubble |

**Issues**: Inconsistent elevation system.

### Spacing
No consistent grid. Values range from `0.5` to `8` with no pattern.

---

## 3. Confirmed Issues from Requirements

### 🔴 Fabricated Numbers (Trust Violations)
| Location | Current | Problem |
|----------|---------|---------|
| `CustomerHomePage:156` | `seed % 8 + 2` → "X shops changed prices in 30 min" | **Completely fabricated** |
| `ProductCard:17`, `FullProductCard:36`, `ShopProductCard:1264` | `5 + sold_count` → "views" | **Fake views** |
| `ProductSection.tsx:58` tooltip | "Views refresh every two months" | Contradicts "last 1 hour" claim |

### 🟠 Search Bar Misdirection
- `CustomerHomePage:532-538` - Placeholder says "Search bananas" / "Search for products near you"
- Clicking navigates to `/shops` (shop list), NOT product search

### 🟠 Consent + Referral Dialog Conflict
- Both use `z-[200]` - can stack
- `alert()` used for feedback (not in-UI)

### 🟠 Trending Tooltip Mobile
- `ProductSection:49-60` - hover-only, no tap support on mobile

### 🟠 "+3 Coins" Badge Noise
- Appears on EVERY card (`ProductCard:25`, `FullProductCard:90`, `ProductCarouselCard:1067`, `ShopProductCard:1326`)
- No signal value when universal

### 🟠 Discount % Missing on Deals
- `ProductCard:47-49` shows % only for `BEST_PRICE` section
- `FullProductCard:147-149` same issue
- Deals section should show % OFF

### 🟠 First Screen Crowded
Chrome before products:
1. InstallAppBanner (full width)
2. Header (logo, coins, profile)
3. Subtitle "Find what's available nearby..."
4. Live indicator + shop count
5. Search bar
6. Category row
7. Location row
**≈ 400px before first product**

---

## 4. Reusable vs Missing

### ✅ Can Reuse / Extend
- `CategoryScrollRow` - good pattern, needs token migration
- `LiveFindsSection` - self-contained, works
- `ProfileSidebar` - functional, needs visual polish
- `BottomNav` - works, needs token colours
- `ShopsScreen` / `ShopListItem` - good grid patterns
- `FullProductSectionClient` - good infinite scroll, skeleton
- API layer (`lib/api.ts`) - complete, typed
- Types (`lib/types.ts`) - complete
- Utils (`lib/utils.ts`) - complete

### ❌ Missing / Need Creation
| Need | For |
|------|-----|
| **Single design tokens file** | Centralise colours, type, spacing, radii, shadows |
| **Unified ProductCard** | Replace ProductCard + FullProductCard + ProductCarouselCard + ShopProductCard |
| **Unified Section component** | Replace ProductSection + FullProductSectionClient |
| **Toast/inline feedback system** | Replace `alert()` |
| **Search results page** | Product + shop search (not just shops) |
| **Consistent empty/loading/error states** | All sections |
| **Cart bar redesign** | Replace bubble with bar |

---

## 5. Proposed Phased Plan

### Phase 1: Design Tokens & Primitives
- Create `lib/design-tokens.ts` (or extend `globals.css` @theme)
- Migrate ALL hardcoded colours to tokens
- Define type scale (4 sizes + 1 display), spacing scale (4/8 grid), radii scale (3 values), shadow scale (3 elevations)
- Create `components/ui/` primitives: `Button`, `Badge`, `Chip`, `Card`, `Skeleton`, `Toast`

### Phase 2: Unified Product Card & Skeletons
- Build ONE `ProductCard` handling all section types via props
- Variants: `home`, `see-all`, `shop-details`, `carousel`
- Square image tile, aspect-square, rounded-2xl
- Overlays: % OFF (top-left), distance pill (bottom-left), coins (top-right, conditional)
- Below tile: price (bold), strikethrough + timer / %, name (2-line clamp), shop name (truncated)
- Width: ~44vw (150-200px clamp), scroll-snap, 12px gap
- Skeletons matching final size exactly

### Phase 3: Section Layout & Headers
- Single `ProductSection` component
- Header: accent icon, title, truthful subtitle, "See all"
- Section-specific treatment:
  - Deals: timer emphasis, % OFF badge
  - Trending: real view count (if API provides), remove fake
  - Best Price: price emphasis, % OFF
  - Distance: distance emphasis
- Empty/loading/error states per section

### Phase 4: Search, Categories, Location, Dialogs
- **Search**: Full-width, elevated, min-44px, sticky with categories
- **Categories**: Compact icon+label chips from single source
- **Location**: Compact chip in top bar (tap to change/retry)
- **Consent/Referral**: Sequential (consent first), in-UI feedback (toast), no `alert()`
- **Install Banner**: Dismissible, slim, shown later or bottom

### Phase 5: Cart Bar, Bottom Nav, Desktop
- **Cart Bar**: Above bottom nav, item count, total, "View List" action (non-delivery app)
- Thumbnails larger, remove tap-safe
- **Desktop**: Max-width container, responsive grids (4-6 cols), hover states, keyboard nav

### Phase 6: Polish & Verify
- Replace all fabricated numbers with real API data or remove
- Fix search placeholder → destination mismatch
- Run type-check, lint, build
- Mobile + desktop visual review
- Accessibility audit

---

## 6. Questions for Clarification

1. **Cart purpose**: Since this is in-store pickup only, what does "View Cart" actually do? Navigate to `/cart` page? Show a list? The label should match the action.

2. **Real data availability**: Do any APIs return:
   - Actual "shops updated recently" count?
   - Actual product view counts?
   - "Open now" status for shops?
   - Real-time price change timestamps?

3. **Search scope**: Should the search bar search products AND shops (unified), or just products?

4. **Coins badge**: Is "+3 coins" earned per product added to cart? Or per purchase? Should it show only on eligible products?

5. **Desktop breakpoint**: Current max-w-7xl (1280px). Should we go wider (max-w-[1400px]) for 5-6 column grids?

---

## 7. Files to Create/Modify (Phase 1 Preview)

```
NEW:
  lib/design-tokens.ts          # Single source of truth
  components/ui/Button.tsx
  components/ui/Badge.tsx
  components/ui/Chip.tsx
  components/ui/Card.tsx
  components/ui/Skeleton.tsx
  components/ui/Toast.tsx

MODIFY:
  app/globals.css               # Import tokens, remove duplicates
  components/ProductCard.tsx    # → Unified ProductCard (Phase 2)
  components/FullProductCard.tsx # → Delete after migration
  components/ProductSection.tsx # → Unified Section (Phase 3)
  components/FullProductSectionClient.tsx # → Delete after migration
  app/CustomerHomePage.tsx      # Apply new tokens, structure
  components/CategoryScrollRow.tsx # Migrate to tokens
  components/InstallAppBanner.tsx # Migrate, make dismissible
  components/BottomNav.tsx      # Migrate to tokens
  components/ProfileSidebar.tsx # Visual polish
  app/cart/page.tsx             # Cart bar redesign (Phase 5)
```

---

**Ready for approval to begin Phase 1.**