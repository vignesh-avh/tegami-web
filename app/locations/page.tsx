import { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Shops by Location | Find Stores Near You | Tegami",
  description: "Browse local shops and stores by neighborhood, city, and area. Find groceries, essentials, and more in your local community on Tegami.",
  keywords: ["shops near me", "local stores by area", "Boduppal shops", "Hyderabad local stores", "neighborhood shopping"],
  robots: {
    index: true,
    follow: true,
  },
};

// Mock locations based on your primary area (Boduppal/Hyderabad)
const locations = [
  { name: "Boduppal", city: "Hyderabad", count: 150 },
  { name: "Uppal", city: "Hyderabad", count: 85 },
  { name: "Peerzadiguda", city: "Hyderabad", count: 42 },
  { name: "Medipally", city: "Hyderabad", count: 38 },
  { name: "Chengicherla", city: "Hyderabad", count: 25 },
  { name: "Nacharam", city: "Hyderabad", count: 64 },
];

export default function LocationsPage() {
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://tegami.avapp.in" },
      { "@type": "ListItem", "position": 2, "name": "Locations", "item": "https://tegami.avapp.in/locations" }
    ]
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <main className="min-h-screen bg-[#F5F5F5] p-6 max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-[#121212] mb-2">Shop by Location</h1>
        <p className="text-gray-600 mb-8">Discover local businesses and stores in your neighborhood.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {locations.map((loc) => (
            <Link
              key={loc.name}
              href={`/shops?location=${encodeURIComponent(loc.name)}`}
              className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 hover:border-[#6200EE] transition-colors flex justify-between items-center"
            >
              <div>
                <h2 className="text-xl font-semibold text-[#121212]">{loc.name}</h2>
                <p className="text-sm text-gray-500">{loc.city}</p>
              </div>
              <span className="bg-[#6200EE10] text-[#6200EE] px-3 py-1 rounded-full text-sm font-medium">
                {loc.count}+ Shops
              </span>
            </Link>
          ))}
        </div>

        <section className="mt-12 p-8 bg-white rounded-3xl border border-gray-100 shadow-sm">
          <h2 className="text-2xl font-bold mb-4">Why Shop Local on Tegami?</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div>
              <h3 className="font-semibold text-[#6200EE] mb-2">Instant Pickup</h3>
              <p className="text-sm text-gray-600">No waiting for delivery. Order and pick up from your neighborhood store in minutes.</p>
            </div>
            <div>
              <h3 className="font-semibold text-[#6200EE] mb-2">Verified Prices</h3>
              <p className="text-sm text-gray-600">Get the same prices as in-store. No hidden delivery markups or convenience fees.</p>
            </div>
            <div>
              <h3 className="font-semibold text-[#6200EE] mb-2">Support Local</h3>
              <p className="text-sm text-gray-600">Keep your community thriving by supporting small business owners directly.</p>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
