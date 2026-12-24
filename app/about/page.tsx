import { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "About Tegami | Local Commerce Visibility Platform",
  description:
    "Learn about Tegami, our mission to empower local shops, and the team behind the platform. Founded by Ambati Vignesh to bridge the gap between neighborhood stores and digital visibility.",
  keywords: [
    "about tegami",
    "Ambati Vignesh",
    "local commerce",
    "neighborhood shops",
    "pickup platform",
    "Hyderabad startup",
  ],
  canonical: "https://tegami.avapp.in/about",
};

// ===== SCHEMA MARKUP =====

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Tegami",
  "url": "https://tegami.avapp.in",
  "logo": "https://tegami.avapp.in/icon-512.png",
  "description":
    "Local commerce visibility platform connecting neighborhood stores with customers who value their time and community",
  "image": "https://tegami.avapp.in/og-image.png",
  "contactPoint": {
    "@type": "ContactPoint",
    "telephone": "+91-XXXXXXXXXX",
    "contactType": "customer service",
    "areaServed": "IN",
    "availableLanguage": ["en", "hi", "te"],
  },
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "Tegami Technologies Pvt Ltd",
    "addressLocality": "Boduppal",
    "addressRegion": "Telangana",
    "postalCode": "500092",
    "addressCountry": "IN",
  },
  "sameAs": [
    "https://www.facebook.com/tegamiapp",
    "https://instagram.com/tegamiapp",
    "https://twitter.com/tegamiapp",
  ],
};

const founderSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  "name": "Ambati Vignesh",
  "url": "https://instagram.com/a_vigneshh",
  "image": "https://instagram.com/a_vigneshh",
  "description":
    "Founder & Lead Developer of Tegami. Responsible for full-stack development of the Tegami mobile app and website. Visionary behind the 'Know before you go' philosophy.",
  "sameAs": ["https://instagram.com/a_vigneshh"],
};

const advisorSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  "name": "M. Jayanth Reddy",
  "url": "https://instagram.com/m.jayanth.reddy",
  "image": "https://instagram.com/m.jayanth.reddy",
  "description":
    "Chief Advisor & On-field Marketing Lead for Tegami. Handles ground-level strategy and provides critical insights for app features and product development based on merchant feedback.",
  "sameAs": ["https://instagram.com/m.jayanth.reddy"],
};

const headOfMarketingSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  "name": "Abhinav Goud",
  "url": "https://instagram.com/__abhinav_0000",
  "image": "https://instagram.com/__abhinav_0000",
  "description":
    "Head of Marketing at Tegami. Responsible for social media marketing, user acquisition, and leading overall marketing efforts to connect shops with customers.",
  "sameAs": ["https://instagram.com/__abhinav_0000"],
};

// ===== CORE CONTENT =====

// Team members - kept exactly as required
const team = [
  {
    name: "Ambati Vignesh",
    role: "Founder & Lead Developer",
    description:
      "Responsible for the end-to-end development of the Tegami app and website. Visionary behind the 'Know before you go' philosophy.",
    ig: "a_vigneshh",
  },
  {
    name: "M. Jayanth Reddy",
    role: "Chief Advisor & On-field Marketing",
    description:
      "Handles ground-level strategy and provides critical insights for app features and development suggestions based on merchant feedback.",
    ig: "m.jayanth.reddy",
  },
  {
    name: "Abhinav Goud",
    role: "Head of Marketing",
    description:
      "Responsible for social media presence, user acquisition, and leading the overall marketing efforts to connect shops with customers.",
    ig: "__abhinav_0000",
  },
];

// ===== THE PAGE COMPONENT =====

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#F5F5F5] pb-20">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(founderSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(advisorSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(headOfMarketingSchema) }}
        />
      </head>

      {/* ===== HERO SECTION ===== */}
      <section className="bg-[#6200EE] text-white py-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl font-extrabold mb-6">Tegami</h1>
          <p className="text-2xl font-medium opacity-90 mb-8 italic">
            "Know before you go."
          </p>
          <p className="text-xl leading-relaxed max-w-2xl mx-auto">
            The local commerce visibility platform connecting neighborhood stores with
            customers who value their time and community.
          </p>
        </div>
      </section>

      {/* ===== THE HOOK SCENARIO ===== */}
      <div className="max-w-4xl mx-auto px-6 -mt-10">
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl mb-12 border border-gray-100">
          <h2 className="text-3xl font-bold text-[#121212] mb-6">
            The Hook
          </h2>
          <p className="text-gray-600 text-sm mb-8">
            <strong>45 minutes. 3 shops. One USB-C hub.</strong>
          </p>
          <div className="grid md:grid-cols-2 gap-6 text-gray-700 leading-relaxed">
            <div>
              <h3 className="text-xl font-semibold text-[#6200EE] mb-3">The Scenario</h3>
              <ol className="list-decimal list-inside space-y-2">
                <li>
                  Google Maps — 12 pins. No stock. No prices.
                </li>
                <li>
                  Calls 3 shops — 2 don't answer. 1 says "maybe, come check."
                </li>
                <li>
                  Drives 25 minutes — They have a 60W hub. He needed 100W.
                </li>
                <li>
                  Third shop has it — ₹1,200, after 45 minutes.
                </li>
                <li>
                  Amazon — Same hub: ₹950, delivered tomorrow.
                </li>
              </ol>
              <p className="text-red-600 font-medium mt-4">
                "Next time, he opens Amazon. The local store never gets a second chance."
              </p>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-[#03DAC6] mb-3">
The Losses</h3>
              <ul className="list-disc list-inside space-y-2">
                <li>
                  <strong>30–90 min lost per failed trip</strong>
                </li>
                <li>
                  <strong>₹50–150 fuel wasted per drive</strong>
                </li>
                <li>
                  <strong>0 second chances for the store</strong>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* ===== THE PROBLEM ===== */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl mb-12 border border-gray-100">
          <h2 className="text-3xl font-bold text-[#121212] mb-6">
            The Problem
          </h2>

          <div className="grid md:grid-cols-2 gap-8 text-gray-700 leading-relaxed">
            <div>
              <h3 className="text-xl font-semibold text-[#6200EE] mb-3">
                The Customer Loses
              </h3>
              <ul className="space-y-3">
                <li>
                  <strong>Time:</strong> 30–90 minutes per failed trip
                </li>
                <li>
                  <strong>Money:</strong> Pays more locally; cannot compare prices
                </li>
                <li>
                  <strong>Trust:</strong> "Local stores never have what I need."
                </li>
                <li>
                  <strong>Convenience:</strong> No cart, no route, no reviews
                </li>
              </ul>
              <p className="italic font-medium text-gray-500">
                "Local stores never have what I need." — This is the trust we want
                to rebuild.
              </p>
            </div>

            <div>
              <h3 className="text-xl font-semibold text-[#03DAC6] mb-3">
                The Store Owner Loses
              </h3>
              <ul className="space-y-3">
                <li>
                  <strong>Intent:</strong> High-intent searchers go elsewhere
                </li>
                <li>
                  <strong>Basket:</strong> In-store shoppers add 2–3x more items
                </li>
                <li>
                  <strong>Reputation:</strong> No reviews, no trust signal
                </li>
                <li>
                  <strong>Data:</strong> Zero insight into what people want
                </li>
              </ul>
              <p className="italic font-medium text-gray-500">
                Stores are not losing to better stores. They are losing to visibility.
              </p>
            </div>
          </div>
        </div>

        {/* ===== THE IDEA ===== */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl mb-12 border border-gray-100">
          <h2 className="text-3xl font-bold text-[#121212] mb-6">
            The Idea
          </h2>
          <p className="text-gray-600 mb-6">
            <strong>deteg</strong> — Latin root: to uncover
            <strong>+</strong>
            <strong>gami</strong> — Sanskrit: going
            <strong>=</strong>
            <strong>Tegami</strong>
          </p>
          <p className="text-gray-600 mb-6">
            <strong>Not a delivery app.</strong> Not a marketplace that takes commission.
            The visibility layer for local commerce.
          </p>

          <div className="grid md:grid-cols-2 gap-6 text-gray-700 leading-relaxed">
            <div>
              <h3 className="text-xl font-semibold text-[#6200EE] mb-3">
                1. Real-time stock and prices
              </h3>
              <p>See what is on the shelf before you leave home.</p>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-[#6200EE] mb-3">
                2. Multi-shop routing
              </h3>
              <p>One cart, one optimized route across shops.</p>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-[#6200EE] mb-3">
                3. Coin loyalty
              </h3>
              <p>Every pickup earns coins that pay for routes.</p>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-[#6200EE] mb-3">
                4. Free SEO storefront
              </h3>
              <p>Each store gets an indexable public page.</p>
            </div>
          </div>

          <p className="mt-6 text-center text-gray-500">
            <strong>Zero commission · Pickup only · Free for stores</strong>
          </p>
        </div>

        {/* ===== FOR CUSTOMERS ===== */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl mb-12 border border-gray-100">
          <h2 className="text-3xl font-bold text-[#121212] mb-6">
            For Customers
          </h2>
          <p className="text-gray-600 mb-6">
            <strong>Know before you go: five steps, one session</strong>
          </p>

          <ol className="space-y-4 text-gray-700 leading-relaxed">
            <li>
              <strong>Search:</strong> "Mechanical keyboard": 3 shops within 4 km
              with stock, price, rating.
            </li>
            <li>
              <strong>Compare:</strong> Shop pages with reviews, owner replies and sale
              badges.
            </li>
            <li>
              <strong>Add and reserve:</strong> Add from several shops. One cart.
              Coins reserved.
            </li>
            <li>
              <strong>Navigate:</strong> Optimized hop order, live route, picture-in-picture
              map.
            </li>
            <li>
              <strong>Pick up and earn:</strong> Arrive, confirm, get +3 coins per item
              and a route refund.
            </li>
          </ol>

          <p className="mt-6 text-green-600 font-medium">
            Result: three shops in one navigation session, about 40% less travel time,
            and no wasted trips.
          </p>
        </div>

        {/* ===== STORE OWNERS ===== */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl mb-12 border border-gray-100">
          <h2 className="text-3xl font-bold text-[#121212] mb-6">
            For Store Owners
          </h2>

          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <div>
              <h3 className="text-xl font-semibold text-[#6200EE] mb-3">
                Live in 2 minutes
              </h3>
              <p className="text-gray-600">
                Onboard in 2 minutes — Name, mobile, type, tap "Use Current Location".
                No technical skill required.
              </p>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-[#6200EE] mb-3">
                Live customer map
              </h3>
              <p className="text-gray-600">
                See "1 customer on the way" with ETA and route before they walk in.
              </p>
            </div>
          </div>

          <div className="mb-8">
            <h3 className="text-xl font-semibold text-[#6200EE] mb-3">
              30-day performance
            </h3>
            <p className="text-gray-600">
              Sales and views over time, plus today's views, no-stock and promotions.
            </p>
          </div>

          <div>
            <h3 className="text-xl font-semibold text-[#6200EE] mb-3">
              Verified status and QR
            </h3>
            <p className="text-gray-600">
              Trust status at a glance. Share the shop with QR codes, up to 20 table
              labels.
            </p>
          </div>
        </div>

        {/* ===== INVENTORY ===== */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl mb-12 border border-gray-100">
          <h2 className="text-3xl font-bold text-[#121212] mb-6">
            Inventory Management
          </h2>

          <p className="text-gray-600 mb-6">
            30 seconds per product, by camera or by voice.
          </p>

          <h3 className="text-xl font-semibold text-[#6200EE] mb-4">
            My Products
          </h3>
          <p className="text-gray-600 text-sm mb-4">
            Tabs: In Stock · Promotion · No Stock. Edit, promote, toggle or delete
            from the 3-dot menu.
          </p>

          <p className="text-gray-600 text-sm mb-4">
            <strong>AI-assisted add:</strong> Photograph a product. AI predicts name,
            category, unit and price. Blurry photos are rejected.
          </p>
          <p className="text-gray-600 text-sm mb-4">
            <strong>Voice assistant:</strong> Hindi, Telugu or English: "Mark Bosch
            drill out of stock", "10% off all Makita for 5 days".
          </p>
        </div>

        {/* ===== GROWTH ===== */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl mb-12 border border-gray-100">
          <h2 className="text-3xl font-bold text-[#121212] mb-6">
            Growth & Verification
          </h2>

          <p className="text-gray-600 mb-6">
            A free website, a reputation engine, a trust ladder:
            <code class="bg-gray-100 px-2 rounded text-sm">tegami.avapp.in/shop/{shop_id}</code>
          </p>

          <p className="text-gray-600 mb-6">
            <strong>Schema.org LocalBusiness, Store and Product markup:</strong>
          </p>
          <ul className="list-disc list-inside space-y-2 text-gray-700">
            <li>Live price, stock and availability per product</li>
            <li>Ratings and owner replies indexed by Google</li>
            <li>Sitemap and crawlable endpoints for every shop</li>
          </ul>
        </div>

        {/* ===== LOYALTY LOOP ===== */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl mb-12 border border-gray-100">
          <h2 className="text-3xl font-bold text-[#121212] mb-6">
            A Coin Economy That Pays Customers to Keep Coming Back
          </h2>

          <table className="w-full text-left border-collapse mb-6">
            <thead>
              <tr className="border-b-2 border-gray-100">
                <th className="py-4 font-bold text-gray-500 uppercase text-xs tracking-wider">
                  Action
                </th>
                <th className="py-4 font-bold text-gray-500 uppercase text-xs tracking-wider">
                  Coins
                </th>
                <th className="py-4 font-bold text-gray-500 uppercase text-xs tracking-wider">
                  Who pays
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              <tr>
                <td className="py-4 font-semibold">Pickup, per item</td>
                <td className="py-4 text-gray-600">+3</td>
                <td className="py-4 text-gray-600">Platform</td>
              </tr>
              <tr>
                <td className="py-4 font-semibold">Route refund</td>
                <td className="py-4 text-gray-600">reserved – actual</td>
                <td className="py-4 text-gray-600">Platform</td>
              </tr>
              <tr>
                <td className="py-4 font-semibold">Referral applied</td>
                <td className="py-4 text-gray-600">+1,000</td>
                <td className="py-4 text-gray-600">Platform</td>
              </tr>
              <tr>
                <td className="py-4 font-semibold">Referral skipped</td>
                <td className="py-4 text-gray-600">+800</td>
                <td className="py-4 text-gray-600">Platform</td>
              </tr>
              <tr>
                <td className="py-4 font-semibold">Route fee</td>
                <td className="py-4 text-gray-600">10 coins / km</td>
                <td className="py-4 text-gray-600">Customer</td>
              </tr>
              <tr>
                <td className="py-4 font-semibold">
                  Coin purchase (UPI)
                </td>
                <td className="py-4 text-gray-600">Revenue</td>
                <td className="py-4 text-gray-600">Customer</td>
              </tr>
            </tbody>
          </table>

          <p className="text-center text-gray-500">
            <strong>Typical customer:</strong> 15 items/week × 3 coins ≈ 45 coins/week
            ≈ 180 coins/month, about ₹180 in route savings.
          </p>
          <p className="text-center text-gray-500">
            <strong>Platform revenue:</strong> Coin top-ups via UPI. No commission from
            stores. Ever.
          </p>
        </div>

        {/* ===== WHY TEGAMI ===== */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl border border-gray-100 overflow-hidden">
          <h2 className="text-3xl font-bold text-[#121212] mb-8">
            Why Tegami
          </h2>

          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-gray-100">
                <th className="py-4 font-bold text-gray-500 uppercase text-xs tracking-wider">
                  Alternative
                </th>
                <th className="py-4 font-bold text-gray-500 uppercase text-xs tracking-wider">
                  Their Model
                </th>
                <th className="py-4 font-bold text-gray-500 uppercase text-xs tracking-wider text-[#6200EE]">
                    Tegami Difference
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                <tr>
                  <td className="py-4 font-semibold">Quick Commerce</td>
                  <td className="py-4 text-gray-600">
                    Dark stores, 25–30% commission
                  </td>
                  <td className="py-4 text-[#6200EE] font-medium">
                    Real local stores, pickup, zero commission
                  </td>
                </tr>
                <tr>
                  <td className="py-4 font-semibold">Marketplaces</td>
                  <td className="py-4 text-gray-600">
                    15–40% commission, delivery wait
                  </td>
                  <td className="py-4 text-[#6200EE] font-medium">
                    Instant pickup, in-person returns and service
                  </td>
                </tr>
                <tr>
                  <td className="py-4 font-semibold">Google My Business</td>
                  <td className="py-4 text-gray-600">
                    Static pin and photos, no stock
                  </td>
                  <td className="py-4 text-[#6200EE] font-medium">
                    Live stock, multi-shop cart, owner replies
                  </td>
                </tr>
                <tr>
                  <td className="py-4 font-semibold">Delivery apps</td>
                  <td className="py-4 text-gray-600">
                    Per-order fee, fleet needed
                  </td>
                  <td className="py-4 text-[#6200EE] font-medium">
                    No delivery cost; customer picks up
                  </td>
                </tr>
                <tr>
                  <td className="py-4 font-semibold">Store SaaS</td>
                  <td className="py-4 text-gray-600">
                    ₹1,500–5,000 per month, no traffic
                  </td>
                  <td className="py-4 text-[#6200EE] font-medium">
                    Free, with discovery and maps built in
                  </td>
                </tr>
                <tr>
                  <td className="py-4 font-semibold">WhatsApp Business</td>
                  <td className="py-4 text-gray-600">
                    Manual catalog, no search or SEO
                  </td>
                  <td className="py-4 text-[#6200EE] font-medium">
                    Searchable, Google-indexed, analytics
                  </td>
                </tr>
              </tbody>
            </thead>
          </table>
        </div>

        {/* ===== WHAT COMES NEXT ===== */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl mb-12 border border-gray-100 overflow-hidden">
          <h2 className="text-3xl font-bold text-[#121212] mb-6">
            What Comes Next
          </h2>

          <p className="text-gray-600 mb-6">
            Built to scale, growing in phases:
          </p>

          <ul className="list-disc list-inside space-y-3 text-gray-700">
            <li>
              Delivery toggle (opt-feature, never forced, arrives only when store density
              supports it)
            </li>
            <li>Owner plan ₹999/mo</li>
            <li>B2B wholesale</li>
            <li>Working capital</li>
            <li>ONDC + agent</li>
            <li>White-label A...</li>
          </ul>
        </div>

        {/* ===== TECHNOLOGY STACK ===== */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl mb-12 border border-gray-100">
          <h2 className="text-3xl font-bold text-[#121212] mb-6">
            Technology
          </h2>

          <p className="text-gray-600 mb-6">
            <strong>Web:</strong> Next.js on Cloudflare Workers
          </p>
          <p className="text-gray-600 mb-6">
            <strong>Real-time:</strong> WebSocket + FCM
          </p>
          <p className="text-gray-600 mb-6">
            <strong>Android:</strong> Kotlin, Jetpack Compose
          </p>
          <p className="text-gray-600 mb-6">
            <strong>Maps:</strong> Ola Maps + MapLibre
          </p>
          <p className="text-gray-600 mb-6">
            <strong>Backend:</strong> FastAPI + MongoDB
          </p>
          <p className="text-gray-600 mb-6">
            <strong>Images:</strong> S3 + CloudFront
          </p>
        </div>

        {/* ===== CLOSING ===== */}
        <section className="mt-20 py-12 bg-white border-t border-gray-200">
          <div className="max-w-4xl mx-auto px-6 text-center">
            <h2 className="text-2xl font-bold mb-4 italic text-gray-400">
              "Every store deserves to be found. Every customer deserves to know."
            </h2>
            <p className="text-gray-500">Tegami connects them.</p>
          </div>
        </section>
      </div>
    </main>
  );
}