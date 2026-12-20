import { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Search Local Shops & Products | Find Everything Nearby | Tegami",
  description: "Search for groceries, essentials, electronics, and clothing at local stores near you. Find the best prices and availability in your neighborhood on Tegami.",
  keywords: ["search shops near me", "local product search", "find grocery items nearby", "price comparison local shops", "Tegami search"],
  robots: {
    index: true,
    follow: true,
  },
};

const popularSearches = [
  "Milk and Dairy", "Fresh Vegetables", "Atta and Dal", "Soft Drinks",
  "Biscuits and Snacks", "Personal Care", "Cleaning Essentials", "Electronics",
  "Mobile Accessories", "Kitchenware", "Stationery", "Pet Supplies"
];

const trendingItems = [
  { name: "Amul Gold Milk", price: "33", shop: "Balaji Traders" },
  { name: "Aashirvaad Atta 5kg", price: "245", shop: "Krishna Kirana" },
  { name: "Maggi 2-Minute Noodles", price: "14", shop: "Srinivasa Stores" },
  { name: "Coca Cola 750ml", price: "40", shop: "New City Supermarket" },
];

export default function SearchPage() {
  const searchSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "url": "https://tegami.avapp.in",
    "potentialAction": {
      "@type": "SearchAction",
      "target": {
        "@type": "EntryPoint",
        "urlTemplate": "https://tegami.avapp.in/shops?q={search_term_string}"
      },
      "query-input": "required name=search_term_string"
    }
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(searchSchema) }}
      />
      <main className="min-h-screen bg-[#F5F5F5] p-6 max-w-4xl mx-auto">
        <div className="mb-10 text-center">
          <h1 className="text-3xl font-bold text-[#121212] mb-4">Search Local Marketplace</h1>
          <p className="text-gray-600">Find exactly what you need in your neighborhood.</p>

          <div className="mt-6 relative max-w-xl mx-auto">
            <input
              type="text"
              placeholder="Search for 'Milk', 'Bread', or 'Apple'..."
              className="w-full p-4 pl-12 rounded-2xl border border-gray-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#6200EE]"
            />
            <svg className="w-6 h-6 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>

        <section className="mb-12">
          <h2 className="text-xl font-bold mb-4">Popular Searches</h2>
          <div className="flex flex-wrap gap-2">
            {popularSearches.map((term) => (
              <Link
                key={term}
                href={`/shops?q=${encodeURIComponent(term)}`}
                className="bg-white px-4 py-2 rounded-full border border-gray-200 text-sm font-medium hover:border-[#6200EE] hover:text-[#6200EE] transition-all"
              >
                {term}
              </Link>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold mb-4">Trending Near You</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {trendingItems.map((item) => (
              <div key={item.name} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex justify-between items-center">
                <div>
                  <h3 className="font-semibold text-[#121212]">{item.name}</h3>
                  <p className="text-xs text-gray-500">at {item.shop}</p>
                </div>
                <div className="text-right">
                  <span className="text-[#6200EE] font-bold">₹{item.price}</span>
                  <Link href="/shops" className="block text-[10px] text-gray-400 hover:underline">View Availability</Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-16 text-center text-sm text-gray-500">
          <p>Can't find what you're looking for? Local shops update their stock daily.</p>
          <Link href="/shops" className="text-[#6200EE] font-medium hover:underline">Browse all shops</Link>
        </div>
      </main>
    </>
  );
}
