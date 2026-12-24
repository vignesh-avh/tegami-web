import { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "About Tegami | Local Commerce Visibility Platform",
  description: "Learn about Tegami, our mission to empower local shops, and the team behind the platform. Founded by Ambati Vignesh to bridge the gap between neighborhood stores and digital visibility.",
  keywords: ["about tegami", "Ambati Vignesh", "local commerce", "neighborhood shops", "pickup platform", "Hyderabad startup"],
  alternates: {
    canonical: "https://tegami.avapp.in/about",
  },
};

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Tegami",
  "url": "https://tegami.avapp.in",
  "logo": "https://tegami.avapp.in/icon-512.png",
  "description": "Local commerce visibility platform connecting neighborhood stores with customers who value their time and community",
  "image": "https://tegami.avapp.in/og-image.png",
  "contactPoint": {
    "@type": "ContactPoint",
    "telephone": "+91-XXXXXXXXXX",
    "contactType": "customer service",
    "areaServed": "IN",
    "availableLanguage": ["en", "hi", "te"]
  },
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "Tegami Technologies Pvt Ltd",
    "addressLocality": "Boduppal",
    "addressRegion": "Telangana",
    "postalCode": "500092",
    "addressCountry": "IN"
  },
  "sameAs": [
    "https://www.facebook.com/tegamiapp",
    "https://instagram.com/tegamiapp",
    "https://twitter.com/tegamiapp"
  ]
};

const founderSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  "name": "Ambati Vignesh",
  "url": "https://instagram.com/a_vigneshh",
  "image": "https://instagram.com/a_vigneshh",
  "description": "Founder & Lead Developer of Tegami. Responsible for full-stack development of the Tegami mobile app and website. Visionary behind the 'Know before you go' philosophy.",
  "sameAs": ["https://instagram.com/a_vigneshh"]
};

const advisorSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  "name": "M. Jayanth Reddy",
  "url": "https://instagram.com/m.jayanth.reddy",
  "image": "https://instagram.com/m.jayanth.reddy",
  "description": "Chief Advisor & On-field Marketing Lead for Tegami. Handles ground-level strategy and provides critical insights for app features and product development based on merchant feedback.",
  "sameAs": ["https://instagram.com/m.jayanth.reddy"]
};

const headOfMarketingSchema = {
  "@context": "https://schema.org",
  "@type": "Person",
  "name": "Abhinav Goud",
  "url": "https://instagram.com/__abhinav_0000",
  "image": "https://instagram.com/__abhinav_0000",
  "description": "Head of Marketing at Tegami. Responsible for social media marketing, user acquisition, and leading overall marketing efforts to connect shops with customers.",
  "sameAs": ["https://instagram.com/__abhinav_0000"]
};

export default function AboutPage() {
  const team = [
    {
      name: "Ambati Vignesh",
      role: "Founder & Lead Developer",
      description: "Responsible for the end-to-end development of the Tegami app and website. Visionary behind the 'Know before you go' philosophy.",
      ig: "a_vigneshh"
    },
    {
      name: "M. Jayanth Reddy",
      role: "Chief Advisor & On-field Marketing",
      description: "Handles ground-level strategy and provides critical insights for app features and development suggestions based on merchant feedback.",
      ig: "m.jayanth.reddy"
    },
    {
      name: "Abhinav Goud",
      role: "Head of Marketing",
      description: "Responsible for social media presence, user acquisition, and leading the overall marketing efforts to connect shops with customers.",
      ig: "__abhinav_0000"
    }
  ];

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
      <section className="bg-[#6200EE] text-white py-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-5xl font-extrabold mb-6">Tegami</h1>
          <p className="text-2xl font-medium opacity-90 mb-8 italic">"Know before you go."</p>
          <p className="text-xl leading-relaxed max-w-2xl mx-auto">
            The local commerce visibility platform connecting neighborhood stores with customers who value their time and community.
          </p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-6 -mt-10">
        {/* Abstract / Problem */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl mb-12 border border-gray-100">
          <h2 className="text-3xl font-bold text-[#121212] mb-6">The Problem We're Solving</h2>
          <div className="grid md:grid-cols-2 gap-8 text-gray-700 leading-relaxed">
            <div>
              <h3 className="text-xl font-semibold text-[#6200EE] mb-3">For Customers</h3>
              <p className="mb-4">
                You cannot see what neighbourhood stores have in stock until you walk in. This leads to failed trips, wasted fuel (₹50–150 per drive), and lost time (30–90 minutes per failed trip).
              </p>
              <p className="italic font-medium">"Local stores never have what I need." — This is the trust we want to rebuild.</p>
            </div>
            <div>
              <h3 className="text-xl font-semibold text-[#03DAC6] mb-3">For Store Owners</h3>
              <p className="mb-4">
                Great stores often have no digital presence. High-intent searchers go to big e-commerce platforms instead because they can see what's available there. Stores are not losing to better stores; they are losing to visibility.
              </p>
              <p className="italic font-medium">In-store shoppers add 2–3x more items to their basket than online shoppers.</p>
            </div>
          </div>
        </div>

        {/* The Solution */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">
          <div className="bg-white rounded-3xl p-8 shadow-md border border-gray-100 hover:shadow-lg transition-shadow">
            <h3 className="text-xl font-bold text-[#121212] mb-4 flex items-center">
              <span className="w-8 h-8 bg-[#6200EE] text-white rounded-full flex items-center justify-center mr-3 text-sm">1</span>
              Real-time Visibility
            </h3>
            <p className="text-gray-600">See what is on the shelf before you leave home. Real-time stock levels and actual in-store prices.</p>
          </div>
          <div className="bg-white rounded-3xl p-8 shadow-md border border-gray-100 hover:shadow-lg transition-shadow">
            <h3 className="text-xl font-bold text-[#121212] mb-4 flex items-center">
              <span className="w-8 h-8 bg-[#6200EE] text-white rounded-full flex items-center justify-center mr-3 text-sm">2</span>
              Multi-shop Routing
            </h3>
            <p className="text-gray-600">One cart, one optimized route across several shops. Reduce travel time by about 40%.</p>
          </div>
          <div className="bg-white rounded-3xl p-8 shadow-md border border-gray-100 hover:shadow-lg transition-shadow">
            <h3 className="text-xl font-bold text-[#121212] mb-4 flex items-center">
              <span className="w-8 h-8 bg-[#6200EE] text-white rounded-full flex items-center justify-center mr-3 text-sm">3</span>
              Coin Loyalty
            </h3>
            <p className="text-gray-600">Every pickup earns coins. A coin economy that pays customers to keep coming back to local stores.</p>
          </div>
          <div className="bg-white rounded-3xl p-8 shadow-md border border-gray-100 hover:shadow-lg transition-shadow">
            <h3 className="text-xl font-bold text-[#121212] mb-4 flex items-center">
              <span className="w-8 h-8 bg-[#6200EE] text-white rounded-full flex items-center justify-center mr-3 text-sm">4</span>
              Free SEO Storefront
            </h3>
            <p className="text-gray-600">Each store gets a Google-indexed indexable public page. Live in 2 minutes, with zero technical skills required.</p>
          </div>
        </div>

        {/* The Team */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl mb-12 border border-gray-100">
          <h2 className="text-3xl font-bold text-[#121212] mb-8 text-center">The Team Behind Tegami</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {team.map((member) => (
              <div key={member.name} className="text-center">
                <div className="w-24 h-24 bg-gray-200 rounded-full mx-auto mb-4 flex items-center justify-center text-3xl font-bold text-gray-400">
                  {member.name[0]}
                </div>
                <h4 className="text-xl font-bold text-[#121212]">{member.name}</h4>
                <p className="text-[#6200EE] font-medium text-sm mb-3 uppercase tracking-wider">{member.role}</p>
                <p className="text-gray-600 text-sm mb-4 leading-relaxed">{member.description}</p>
                <a
                  href={`https://instagram.com/${member.ig}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center text-sm font-semibold text-pink-600 hover:underline"
                >
                  @{member.ig}
                </a>
              </div>
            ))}
          </div>
        </div>

        {/* Comparisons */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl border border-gray-100 overflow-hidden">
          <h2 className="text-3xl font-bold text-[#121212] mb-8">How We Compare</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-gray-100">
                  <th className="py-4 font-bold text-gray-500 uppercase text-xs tracking-wider">Alternative</th>
                  <th className="py-4 font-bold text-gray-500 uppercase text-xs tracking-wider">Their Model</th>
                  <th className="py-4 font-bold text-gray-500 uppercase text-xs tracking-wider text-[#6200EE]">Tegami Difference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                <tr>
                  <td className="py-4 font-semibold">Quick Commerce</td>
                  <td className="py-4 text-gray-600">Dark stores, 25–30% commission</td>
                  <td className="py-4 text-[#6200EE] font-medium">Real local stores, pickup, zero commission</td>
                </tr>
                <tr>
                  <td className="py-4 font-semibold">Marketplaces</td>
                  <td className="py-4 text-gray-600">15–40% commission, delivery wait</td>
                  <td className="py-4 text-[#6200EE] font-medium">Instant pickup, in-person returns and service</td>
                </tr>
                <tr>
                  <td className="py-4 font-semibold">Google My Business</td>
                  <td className="py-4 text-gray-600">Static pin and photos, no stock</td>
                  <td className="py-4 text-[#6200EE] font-medium">Live stock, multi-shop cart, owner replies</td>
                </tr>
                <tr>
                  <td className="py-4 font-semibold">WhatsApp Business</td>
                  <td className="py-4 text-gray-600">Manual catalog, no search or SEO</td>
                  <td className="py-4 text-[#6200EE] font-medium">Searchable, Google-indexed, analytics</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <section className="mt-20 py-12 bg-white border-t border-gray-200">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-2xl font-bold mb-4 italic text-gray-400">"Every store deserves to be found. Every customer deserves to know."</h2>
          <p className="text-gray-500">Tegami connects them.</p>
        </div>
      </section>
    </main>
  );
}