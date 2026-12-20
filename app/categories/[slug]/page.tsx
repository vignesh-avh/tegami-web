import { Metadata } from "next";
import { notFound } from "next/navigation";

interface CategoryData {
  id: string;
  name: string;
  slug: string;
  description: string;
  keywords: string[];
  icon: string;
  popularSearches: string[];
}

const categories: CategoryData[] = [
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

function getCategoryBySlug(slug: string): CategoryData | undefined {
  return categories.find(c => c.slug === slug);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);

  if (!category) return { title: "Category Not Found" };

  const baseUrl = "https://tegami.avapp.in";
  const categoryUrl = `${baseUrl}/categories/${slug}`;

  return {
    title: `${category.name} Shops Near You | Tegami`,
    description: `Find ${category.name.toLowerCase()} shops near you. ${category.description} Compare prices, read reviews, and pickup in-store.`,
    keywords: [...category.keywords, category.name.toLowerCase(), "local shops", "near me", "Tegami"],
    alternates: { canonical: categoryUrl },
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      title: `${category.name} | Tegami`,
      description: `Browse ${category.name.toLowerCase()} shops in your neighborhood on Tegami`,
      url: categoryUrl,
      siteName: "Tegami",
      type: "website",
      locale: "en_IN",
    },
    twitter: {
      card: "summary_large_image",
      title: `${category.name} | Tegami`,
      description: `Find ${category.name.toLowerCase()} shops near you on Tegami`,
    },
  };
}

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "How do I find shops by category on Tegami?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Visit the Categories page on Tegami, select your desired category, and browse all local shops in that category near your location. You can filter by distance, rating, and availability."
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

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);

  if (!category) return notFound();

  const categoryUrl = `https://tegami.avapp.in/categories/${slug}`;

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://tegami.avapp.in" },
      { "@type": "ListItem", "position": 2, "name": "Categories", "item": "https://tegami.avapp.in/categories" },
      { "@type": "ListItem", "position": 3, "name": category.name, "item": categoryUrl }
    ]
  };

  const categorySchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "name": `${category.name} Shops Near You`,
    "description": category.description,
    "url": categoryUrl,
    "mainEntity": {
      "@type": "ItemList",
      "name": `${category.name} Shops`,
      "description": `All ${category.name.toLowerCase()} shops in your area`
    }
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(categorySchema) }}
      />
      <div className="min-h-screen bg-[#F5F5F5]">
        {/* Hero Section */}
        <section className="bg-white border-b border-[#E0E0E0]">
          <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
            <nav className="mb-6 text-sm text-[#757575]" aria-label="Breadcrumb">
              <ol className="flex items-center gap-2">
                <li><a href="/" className="hover:text-[#6200EE]">Home</a></li>
                <li className="text-[#E0E0E0]">/</li>
                <li><a href="/categories" className="hover:text-[#6200EE]">Categories</a></li>
                <li className="text-[#E0E0E0]">/</li>
                <li className="text-[#121212] font-medium" aria-current="page">{category.name}</li>
              </ol>
            </nav>
            <div className="text-center">
              <div className="text-5xl mb-4">{category.icon}</div>
              <h1 className="text-3xl sm:text-4xl font-bold text-[#121212] mb-4">
                {category.name}
              </h1>
              <p className="text-lg text-[#757575] max-w-2xl mx-auto">
                {category.description}
              </p>
            </div>
          </div>
        </section>

        {/* CTA to browse shops */}
        <section className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
          <div className="text-center">
            <a
              href={`/shops?category=${encodeURIComponent(category.slug)}`}
              className="inline-flex items-center px-8 py-3 bg-[#6200EE] text-white rounded-xl font-semibold text-lg hover:bg-[#BB86FC] transition-colors shadow-lg"
            >
              Browse {category.name} Shops Near You
              <svg className="w-5 h-5 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </a>
          </div>
        </section>

        {/* Popular Searches */}
        <section className="bg-white border-t border-[#E0E0E0] py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-[#121212] mb-6 text-center">
              Popular Searches in {category.name}
            </h2>
            <div className="flex flex-wrap justify-center gap-2">
              {category.popularSearches.map((search, idx) => (
                <a
                  key={idx}
                  href={`/shops?q=${encodeURIComponent(search)}&category=${encodeURIComponent(category.slug)}`}
                  className="bg-[#F5F5F5] text-[#6200EE] px-4 py-2 rounded-full text-sm font-medium hover:bg-[#EDE7F6] hover:text-[#BB86FC] transition-colors"
                >
                  {search}
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* Related Categories */}
        <section className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-[#121212] mb-6 text-center">
            Explore Other Categories
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {categories.filter(c => c.slug !== slug).map((cat) => (
              <a
                key={cat.slug}
                href={`/categories/${cat.slug}`}
                className="group bg-white rounded-xl border border-[#E0E0E0] p-5 shadow-sm hover:shadow-md hover:border-[#BB86FC] transition-all duration-200"
              >
                <div className="text-4xl mb-3">{cat.icon}</div>
                <h3 className="text-lg font-semibold text-[#121212] mb-1 group-hover:text-[#6200EE] transition-colors">
                  {cat.name}
                </h3>
                <p className="text-sm text-[#757575] line-clamp-2">
                  {cat.description}
                </p>
              </a>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}