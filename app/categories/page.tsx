import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shop by Category | Groceries, Electronics, Pharmacy & More",
  description: "Browse local shops by category on Tegami. Find groceries, fresh produce, electronics, pharmacy, stationery, and daily essentials near you. Compare prices and pickup in-store.",
  alternates: {
    canonical: "https://tegami.avapp.in/categories",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "Shop by Category | Tegami",
    description: "Find local shops by category - groceries, electronics, pharmacy, stationery & more",
    url: "https://tegami.avapp.in/categories",
    siteName: "Tegami",
    type: "website",
    locale: "en_IN",
  },
};

const categories = [
  {
    id: "grocery",
    name: "Grocery & Supermarket",
    slug: "grocery-supermarket",
    description: "Fresh groceries, pantry staples, beverages, snacks, and household essentials from local supermarkets and kirana stores.",
    keywords: ["grocery store near me", "supermarket nearby", "kirana shop", "daily essentials", "pantry items"],
    icon: "🛒",
    popularSearches: ["rice", "dal", "cooking oil", "spices", "snacks", "beverages", "breakfast items"]
  },
  {
    id: "fresh-produce",
    name: "Fresh Produce & Fruits",
    slug: "fresh-produce-fruits",
    description: "Farm-fresh vegetables, seasonal fruits, herbs, and organic produce from local vendors and farmers markets.",
    keywords: ["fresh vegetables near me", "fruit shop nearby", "organic produce", "farmers market", "seasonal fruits"],
    icon: "🥬",
    popularSearches: ["tomatoes", "onions", "potatoes", "bananas", "apples", "leafy greens", "herbs"]
  },
  {
    id: "dairy-bakery",
    name: "Dairy & Bakery",
    slug: "dairy-bakery",
    description: "Fresh milk, curd, paneer, cheese, bread, cakes, and baked goods from local dairies and bakeries.",
    keywords: ["dairy shop near me", "fresh milk delivery", "bakery nearby", "bread and cakes", "paneer shop"],
    icon: "🥛",
    popularSearches: ["milk", "curd", "paneer", "bread", "butter", "cheese", "cakes", "cookies"]
  },
  {
    id: "meat-seafood",
    name: "Meat, Fish & Eggs",
    slug: "meat-fish-eggs",
    description: "Fresh chicken, mutton, fish, seafood, and eggs from trusted local butchers and fish markets.",
    keywords: ["meat shop near me", "chicken shop nearby", "fresh fish market", "mutton shop", "eggs delivery"],
    icon: "🍗",
    popularSearches: ["chicken", "mutton", "fish", "prawns", "eggs", "seafood"]
  },
  {
    id: "pharmacy",
    name: "Pharmacy & Wellness",
    slug: "pharmacy-wellness",
    description: "Prescription medicines, OTC drugs, vitamins, supplements, personal care, and wellness products from local pharmacies.",
    keywords: ["pharmacy near me", "medical store nearby", "medicine delivery", "health supplements", "vitamins"],
    icon: "💊",
    popularSearches: ["paracetamol", "vitamins", "pain relief", "first aid", "skincare", "baby care"]
  },
  {
    id: "electronics",
    name: "Electronics & Mobile",
    slug: "electronics-mobile",
    description: "Smartphones, accessories, chargers, headphones, and small electronics from local mobile shops and electronics stores.",
    keywords: ["mobile shop near me", "electronics store nearby", "phone accessories", "charger cable", "headphones"],
    icon: "📱",
    popularSearches: ["phone case", "screen protector", "charger", "earphones", "power bank", "cable"]
  },
  {
    id: "stationery",
    name: "Stationery & Office Supplies",
    slug: "stationery-office-supplies",
    description: "Notebooks, pens, school supplies, office stationery, printing, and educational materials from local stationers.",
    keywords: ["stationery shop near me", "school supplies nearby", "office stationery", "notebooks pens", "printing shop"],
    icon: "📝",
    popularSearches: ["notebooks", "pens", "pencils", "A4 paper", "files", "school bags", "art supplies"]
  },
  {
    id: "home-kitchen",
    name: "Home & Kitchen",
    slug: "home-kitchen",
    description: "Cookware, utensils, storage, cleaning supplies, home decor, and kitchen appliances from local home stores.",
    keywords: ["home store near me", "kitchenware shop nearby", "utensils shop", "cleaning supplies", "home decor"],
    icon: "🏠",
    popularSearches: ["pressure cooker", "utensils", "storage containers", "cleaning products", "mop bucket"]
  },
  {
    id: "personal-care",
    name: "Personal Care & Beauty",
    slug: "personal-care-beauty",
    description: "Shampoo, soap, skincare, hair care, cosmetics, grooming products, and hygiene essentials from local beauty shops.",
    keywords: ["beauty shop near me", "cosmetics store nearby", "skincare products", "hair care", "grooming essentials"],
    icon: "🧴",
    popularSearches: ["shampoo", "body wash", "face cream", "toothpaste", "deodorant", "sunscreen"]
  },
  {
    id: "pet-supplies",
    name: "Pet Supplies",
    slug: "pet-supplies",
    description: "Pet food, accessories, toys, grooming products, and veterinary supplies from local pet shops.",
    keywords: ["pet shop near me", "dog food nearby", "cat supplies", "pet accessories", "veterinary clinic"],
    icon: "🐾",
    popularSearches: ["dog food", "cat food", "pet toys", "cat litter", "dog treats", "pet grooming"]
  },
  {
    id: "automotive",
    name: "Automotive & Bike Accessories",
    slug: "automotive-bike-accessories",
    description: "Bike accessories, car care, helmets, lubricants, and auto parts from local automotive shops.",
    keywords: ["bike accessories near me", "car care shop nearby", "helmet shop", "bike service", "auto parts"],
    icon: "🏍️",
    popularSearches: ["helmet", "engine oil", "bike cover", "car shampoo", "tyre puncture kit"]
  },
];

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "How do I find shops by category on Tegami?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Visit the Categories page on Tegami, select your desired category (e.g., Grocery, Pharmacy, Electronics), and browse all local shops in that category near your location. You can filter by distance, rating, and availability."
      }
    },
    {
      "@type": "Question",
      "name": "Can I see products from a specific category across all shops?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Yes! When you select a category, you can browse all shops in that category and view their available products. You can also use the search feature to find specific products within a category."
      }
    },
    {
      "@type": "Question",
      "name": "Are the shops on Tegami verified?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Yes, Tegami verifies shops before listing them. Verified shops display a trust badge and have authentic customer reviews, ratings, and real-time inventory updates."
      }
    },
    {
      "@type": "Question",
      "name": "How does in-store pickup work?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Browse products on Tegami, add to cart, and place your order. The shop prepares your items and notifies you when ready. Visit the shop to collect your order - no delivery fees, instant pickup!"
      }
    },
    {
      "@type": "Question",
      "name": "Can I compare prices across shops in the same category?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Absolutely! Tegami shows you prices from multiple shops in the same category so you can compare and choose the best deal. Use the 'Best Price' feature to find the lowest price for any product."
      }
    }
  ]
};

export default function CategoriesPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <div className="min-h-screen bg-[#F5F5F5]">
        {/* Hero Section */}
        <section className="bg-white border-b border-[#E0E0E0]">
          <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
            <div className="text-center">
              <h1 className="text-3xl sm:text-4xl font-bold text-[#121212] mb-4">
                Shop by Category
              </h1>
              <p className="text-lg text-[#757575] max-w-2xl mx-auto">
                Find exactly what you need from local shops near you.
                Browse 12+ categories with verified stores, real prices, and instant pickup.
              </p>
            </div>
          </div>
        </section>

        {/* Categories Grid */}
        <section className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {categories.map((category) => (
              <article
                key={category.id}
                className="group bg-white rounded-xl border border-[#E0E0E0] p-5 shadow-sm hover:shadow-md hover:border-[#BB86FC] transition-all duration-200"
              >
                <div className="text-4xl mb-3">{category.icon}</div>
                <h2 className="text-lg font-semibold text-[#121212] mb-1 group-hover:text-[#6200EE] transition-colors">
                  {category.name}
                </h2>
                <p className="text-sm text-[#757575] mb-3 line-clamp-2">
                  {category.description}
                </p>
                <a
                  href={`/shops?category=${encodeURIComponent(category.slug)}`}
                  className="inline-flex items-center text-sm font-medium text-[#6200EE] hover:text-[#BB86FC] transition-colors"
                >
                  Browse shops
                  <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </a>
              </article>
            ))}
          </div>
        </section>

        {/* Popular Searches Section */}
        <section className="bg-white border-t border-[#E0E0E0] py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-[#121212] mb-6 text-center">
              Popular Searches
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {categories.map((category) => (
                <div key={`${category.id}-searches`} className="bg-[#F5F5F5] rounded-lg p-4">
                  <h3 className="font-medium text-[#121212] mb-2 flex items-center gap-1">
                    {category.icon} {category.name}
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {category.popularSearches.slice(0, 5).map((search, idx) => (
                      <a
                        key={idx}
                        href={`/shops?q=${encodeURIComponent(search)}`}
                        className="text-xs bg-white text-[#6200EE] px-2 py-1 rounded-full hover:bg-[#EDE7F6] hover:text-[#BB86FC] transition-colors"
                      >
                        {search}
                      </a>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-[#121212] mb-8 text-center">
            How Tegami Works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: 1,
                title: "Browse Categories",
                description: "Choose from 12+ categories or search for any product you need"
              },
              {
                step: 2,
                title: "Compare & Select",
                description: "See real prices, availability, and reviews from nearby verified shops"
              },
              {
                step: 3,
                title: "Pickup Instantly",
                description: "Order on the app, shop prepares it, you pick up - no delivery wait"
              }
            ].map((step) => (
              <div key={step.step} className="text-center p-6 bg-white rounded-xl border border-[#E0E0E0]">
                <div className="w-12 h-12 bg-[#6200EE] text-white rounded-full flex items-center justify-center mx-auto mb-4 text-xl font-bold">
                  {step.step}
                </div>
                <h3 className="text-lg font-semibold text-[#121212] mb-2">{step.title}</h3>
                <p className="text-[#757575]">{step.description}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}