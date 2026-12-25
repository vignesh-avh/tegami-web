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
  alternates: {
    canonical: "https://tegami.avapp.in/about",
  },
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
  "founder": {
    "@type": "Person",
    "name": "Ambati Vignesh",
  },
  // Add a real phone number, then uncomment. Never publish a placeholder.
  // "contactPoint": {
  //   "@type": "ContactPoint",
  //   "telephone": "+91-XXXXXXXXXX",
  //   "contactType": "customer service",
  //   "areaServed": "IN",
  //   "availableLanguage": ["en", "hi", "te"],
  // },
  "address": {
    "@type": "PostalAddress",
    "addressLocality": "Boduppal, Hyderabad",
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
  "jobTitle": "Founder & Lead Developer",
  "worksFor": {
    "@type": "Organization",
    "name": "Tegami",
    "url": "https://tegami.avapp.in",
  },
  "url": "https://instagram.com/a_vigneshh",
  "description":
    "Founder & Lead Developer of Tegami. Responsible for full-stack development of the Tegami mobile app and website. Visionary behind the 'Know before you go' philosophy.",
  "sameAs": ["https://instagram.com/a_vigneshh"],
};

const advisorSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  "name": "M. Jayanth Reddy",
  "jobTitle": "Chief Advisor & On-field Marketing Lead",
  "worksFor": {
    "@type": "Organization",
    "name": "Tegami",
    "url": "https://tegami.avapp.in",
  },
  "url": "https://instagram.com/m.jayanth.reddy",
  "email": "jayanthreddymandadi12@gmail.com",
  "description":
    "Chief Advisor & On-field Marketing Lead for Tegami. Handles ground-level strategy and provides critical insights for app features and product development based on merchant feedback.",
  "sameAs": [
    "https://instagram.com/m.jayanth.reddy",
    "https://www.linkedin.com/in/mandadi-jayanth-reddy",
  ],
};

const headOfMarketingSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  "name": "Macha Abhinav Goud",
  "jobTitle": "Head of Marketing",
  "worksFor": {
    "@type": "Organization",
    "name": "Tegami",
    "url": "https://tegami.avapp.in",
  },
  "url": "https://instagram.com/__abhinav_0000",
  "email": "abhinavgoud403@gmail.com",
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
    role: "Chief Advisor & On-field Marketing Lead",
    description:
      "Handles ground-level strategy and provides critical insights for app features and development suggestions based on merchant feedback.",
    ig: "m.jayanth.reddy",
    email: "jayanthreddymandadi12@gmail.com",
    linkedin: "https://www.linkedin.com/in/mandadi-jayanth-reddy",
  },
  {
    name: "Macha Abhinav Goud",
    role: "Head of Marketing",
    description:
      "Responsible for social media presence, user acquisition, and leading the overall marketing efforts to connect shops with customers.",
    ig: "__abhinav_0000",
    email: "abhinavgoud403@gmail.com",
  },
];

// ===== THE PAGE COMPONENT =====

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#F5F5F5] pb-20">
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

      {/* ===== OUR STORY ===== */}
      {/* Changed from "The Hook" to "Our Story" - easier to understand */}
      <div className="max-w-4xl mx-auto px-6 -mt-10">
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl mb-12 border border-gray-100">
          <h2 className="text-3xl font-bold text-[#121212] mb-6">
            Our Story
          </h2>
          <p className="text-gray-600 text-sm mb-8">
            <strong>An example: 45 minutes. 3 shops. One USB-C hub.</strong>
          </p>
          <div className="grid md:grid-cols-2 gap-6 text-gray-700 leading-relaxed">
            <div>
              <h3 className="text-xl font-semibold text-[#6200EE] mb-3">
                The Scenario
              </h3>
              <ol className="list-decimal list-inside space-y-2">
                <li>Google Maps: 12 pins. No stock. No prices.</li>
                <li>
                  Calls 3 shops: 2 don't answer. 1 says "maybe, come check."
                </li>
                <li>
                  Drives 25 minutes: the shop has a 60W hub, but the customer needs 100W.
                </li>
                <li>The third shop has it for ₹1,200, after 45 minutes.</li>
                <li>
                  Amazon: the same hub for ₹950, delivered tomorrow.
                </li>
              </ol>
              <p className="text-red-600 font-medium mt-4">
                "Next time, this person opens an online app. The local store never gets a second chance."
              </p>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-[#03DAC6] mb-3">
                The Losses
              </h3>
              <ul className="list-disc list-inside space-y-2">
                <li><strong>Time lost on every failed trip</strong></li>
                <li><strong>Fuel wasted on the drive</strong></li>
                <li><strong>The store may not get a second chance</strong></li>
              </ul>
            </div>
          </div>
        </div>

        {/* ===== OUR TEAM ===== */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl mb-12 border border-gray-100">
          <h2 className="text-3xl font-bold text-[#121212] mb-6">
            Our Team
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            {team.map((member) => (
              <div key={member.name} className="text-center">
                <div className="w-24 h-24 bg-[#6200EE] rounded-full mx-auto mb-4 flex items-center justify-center">
                  <span className="text-4xl font-bold text-white">{member.name[0]}</span>
                </div>
                <h4 className="text-xl font-bold text-[#121212]">{member.name}</h4>
                <p className="text-[#6200EE] font-medium text-sm mb-3 uppercase tracking-wider">{member.role}</p>
                <p className="text-gray-600 text-sm mb-4 leading-relaxed">{member.description}</p>
                <div className="flex flex-col items-center gap-2">
                  <a
                    href={`https://instagram.com/${member.ig}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-sm font-semibold text-[#6200EE] hover:underline"
                  >
                    @{member.ig}
                  </a>
                  {member.email && (
                    <a
                      href={`mailto:${member.email}`}
                      className="text-sm text-[#6200EE] hover:underline break-all"
                    >
                      {member.email}
                    </a>
                  )}
                  {member.linkedin && (
                    <a
                      href={member.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-semibold text-[#6200EE] hover:underline"
                    >
                      LinkedIn
                    </a>
                  )}
                </div>
              </div>
            ))}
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
                <li><strong>Time:</strong> Lost on trips that end empty-handed</li>
                <li>
                  <strong>Money:</strong> Hard to compare local prices
                </li>
                <li><strong>Trust:</strong> "Local stores never have what I need."</li>
                <li><strong>Convenience:</strong> No cart, no route, no reviews</li>
              </ul>
              <p className="italic font-medium text-gray-500">
                "Local stores never have what I need." This is the trust we want
                to rebuild.
              </p>
            </div>

            <div>
              <h3 className="text-xl font-semibold text-[#03DAC6] mb-3">
                The Store Owner Loses
              </h3>
              <ul className="space-y-3">
                <li><strong>Intent:</strong> Ready-to-buy searchers may go elsewhere</li>
                <li><strong>Basket:</strong> Misses the extra items shoppers pick up in store</li>
                <li><strong>Reputation:</strong> No reviews, no trust signal</li>
                <li><strong>Data:</strong> Zero insight into what people want</li>
              </ul>
              <p className="italic font-medium text-gray-500">
                Stores are not losing to better stores. They are losing on visibility.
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
            <strong>detegere</strong> (Latin: to uncover){" "}
            <strong>+</strong>{" "}
            <strong>gami</strong> (Sanskrit: going){" "}
            <strong>=</strong>{" "}
            <strong>Tegami</strong>
          </p>
          <p className="text-gray-600 mb-6">
            <strong>Not a delivery app.</strong> Not a marketplace that takes commission.
            The visibility layer for local commerce.
          </p>

          <div className="grid md:grid-cols-2 gap-6 text-gray-700 leading-relaxed">
            <div>
              <h3 className="text-xl font-semibold text-[#6200EE] mb-3">
                1. Stock and prices
              </h3>
              <p>Check what shops have listed before you leave home.</p>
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
              <p>Every pickup earns coins that can be used for routes.</p>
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
            Result: three shops in one navigation session, designed to cut travel time and wasted trips.
          </p>
        </div>

        {/* ===== FOR STORE OWNERS ===== */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl mb-12 border border-gray-100">
          <h2 className="text-3xl font-bold text-[#121212] mb-6">
            For Store Owners
          </h2>

          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <div>
              <h3 className="text-xl font-semibold text-[#6200EE] mb-3">
                Quick setup
              </h3>
              <p className="text-gray-600">
                Onboard with your name, mobile, shop type, then tap "Use Current Location".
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
              Sales and views over time, plus today's views, out-of-stock items and promotions.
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
            Manage products by camera or by voice.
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

        {/* ===== LOYALTY LOOP ===== */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl mb-12 border border-gray-100 overflow-x-auto">
          <h2 className="text-3xl font-bold text-[#121212] mb-6">
            Coin Rewards That Bring Customers Back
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
                  From / used by
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="py-4 font-semibold">Pickup, per item</td>
                <td className="py-4 text-gray-600">+3</td>
                <td className="py-4 text-gray-600">Platform</td>
              </tr>
              <tr>
                <td className="py-4 font-semibold">Route refund</td>
                <td className="py-4 text-gray-600">Reserved – actual</td>
                <td className="py-4 text-gray-600">Platform</td>
              </tr>
              <tr>
                <td className="py-4 font-semibold">Signup bonus</td>
                <td className="py-4 text-gray-600">+800</td>
                <td className="py-4 text-gray-600">Platform</td>
              </tr>
              <tr>
                <td className="py-4 font-semibold">Signup with a referral code</td>
                <td className="py-4 text-gray-600">+200 extra</td>
                <td className="py-4 text-gray-600">Platform</td>
              </tr>
              <tr>
                <td className="py-4 font-semibold">Route fee</td>
                <td className="py-4 text-gray-600">10 coins / km</td>
                <td className="py-4 text-gray-600">Customer</td>
              </tr>
            </tbody>
          </table>

          <p className="text-center text-gray-500">
            <strong>Typical customer:</strong> 15 items/week × 3 coins ≈ 45 coins/week
            ≈ 180 coins/month, enough for about 18 km of route fees. Coins are reward
            points only. They are not money and have no cash value.
          </p>
          <p className="text-center text-gray-500">
            Zero commission. Free for stores.
          </p>
        </div>

        {/* ===== WHY TEGAMI ===== */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl mb-12 border border-gray-100 overflow-x-auto">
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
                <th className="py-4 font-bold uppercase text-xs tracking-wider text-[#6200EE]">
                  Tegami Difference
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="py-4 font-semibold">Quick Commerce</td>
                <td className="py-4 text-gray-600">
                  Dark stores and delivery
                </td>
                <td className="py-4 text-[#6200EE] font-medium">
                  Real local stores, pickup, zero commission
                </td>
              </tr>
              <tr>
                <td className="py-4 font-semibold">Marketplaces</td>
                <td className="py-4 text-gray-600">
                  Seller commissions, delivery wait
                </td>
                <td className="py-4 text-[#6200EE] font-medium">
                  Local pickup, in-person returns and service
                </td>
              </tr>
              <tr>
                <td className="py-4 font-semibold">Google Business Profile</td>
                <td className="py-4 text-gray-600">
                  Pin, photos and reviews; no live stock
                </td>
                <td className="py-4 text-[#6200EE] font-medium">
                  Live stock, multi-shop cart and routing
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
                  Paid plans, limited customer discovery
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
          </table>
        </div>

        {/* ===== HOW WE GROW ===== */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl mb-12 border border-gray-100 overflow-hidden">
          <h2 className="text-3xl font-bold text-[#121212] mb-6">
            How We Grow
          </h2>

          <p className="text-gray-600 mb-6">
            We are pickup only. We may consider delivery after we fully cover one area
            and have a strong density of shops and users there, and then expand from
            that base.
          </p>
          <p className="text-gray-600 mb-6">
            We plan to visit each store to verify it, collect the owner's feedback and
            take their suggestions.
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