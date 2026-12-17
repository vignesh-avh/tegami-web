import { Metadata } from "next";

export const metadata: Metadata = {
  title: "How Tegami Works | Local Shopping Made Simple",
  description: "Learn how Tegami connects you with local shops for instant pickup. Browse, compare, order, and pickup - all in minutes. No delivery fees, support local businesses.",
  keywords: ["how tegami works", "local shopping app", "in-store pickup", "how to use tegami", "local marketplace"],
};

export default function HowItWorksPage() {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "How do I place an order on Tegami?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Download the Tegami app, browse local shops near you, add products to cart, and place your order. The shop will prepare your items and notify you when they're ready for pickup."
        }
      },
      {
        "@type": "Question",
        "name": "Is there a delivery fee?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "No! Tegami is in-store pickup only. You pay the exact in-store price with no delivery fees, service charges, or minimum order requirements."
        }
      },
      {
        "@type": "Question",
        "name": "How long does it take for my order to be ready?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Most shops prepare orders within 15-30 minutes. You'll get a notification as soon as your order is ready for pickup."
        }
      },
      {
        "@type": "Question",
        "name": "What if an item is out of stock?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "If an item is unavailable, the shop will contact you through the app to suggest alternatives or process a refund for that item instantly."
        }
      },
      {
        "@type": "Question",
        "name": "Can I cancel my order?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes, you can cancel before the shop starts preparing your order. Once preparation begins, contact the shop directly through the app."
        }
      }
    ]
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <main className="min-h-screen bg-[#F5F5F5] p-6 max-w-4xl mx-auto">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold text-[#121212] mb-4">How Tegami Works</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Shop local without the hassle. Find products, compare prices, and pickup in minutes — all from your phone.
          </p>
        </div>

        <section className="space-y-8 mb-16">
          {[
            {
              number: "01",
              title: "Discover Local Shops",
              description: "Open Tegami and instantly see all verified shops near you. Filter by category — Grocery, Pharmacy, Electronics, and more.",
              icon: "🔍"
            },
            {
              number: "02",
              title: "Browse & Compare",
              description: "See real in-store prices, availability, and reviews. Compare the same product across multiple shops to find the best deal.",
              icon: "💰"
            },
            {
              number: "03",
              title: "Add to Cart & Order",
              description: "Build your cart from one or multiple shops. Place your order securely with UPI, card, or cash on pickup.",
              icon: "🛒"
            },
            {
              number: "04",
              title: "Shop Prepares Your Order",
              description: "The shop gets your order instantly. They hand-pick fresh items and pack everything ready for you.",
              icon: "📦"
            },
            {
              number: "05",
              title: "Get Notified & Pickup",
              description: "Receive a push notification when your order is ready. Walk in, show your order code, and collect — no queues, no waiting.",
              icon: "✅"
            },
            {
              number: "06",
              title: "Rate & Save",
              description: "Leave a review, earn coins for future orders, and help your neighbors discover great local shops.",
              icon: "⭐"
            }
          ].map((step) => (
            <div key={step.number} className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-gray-100 flex flex-col md:flex-row gap-8 items-start">
              <div className="flex-shrink-0 w-16 h-16 bg-[#6200EE10] rounded-2xl flex items-center justify-center text-4xl">
                {step.icon}
              </div>
              <div className="flex-1">
                <div className="text-[#6200EE] font-bold text-lg mb-2">Step {step.number}</div>
                <h3 className="text-2xl font-bold text-[#121212] mb-3">{step.title}</h3>
                <p className="text-gray-600 text-lg leading-relaxed">{step.description}</p>
              </div>
            </div>
          ))}
        </section>

        <section className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-gray-100">
          <h2 className="text-3xl font-bold text-center text-[#121212] mb-12">Why Choose Tegami?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { title: "Same In-Store Prices", desc: "No markup, no hidden fees. You pay exactly what the shop charges in person." },
              { title: "Instant Pickup", desc: "No delivery windows. Order ready in 15-30 mins, collect on your schedule." },
              { title: "Verified Shops Only", desc: "Every shop is verified with real reviews, ratings, and trust badges." },
              { title: "Fresh Guaranteed", desc: "Shops hand-pick fresh produce for your order. Quality you can trust." },
              { title: "Support Local", desc: "100% of your money goes to local business owners in your community." },
              { title: "Earn Rewards", desc: "Get coins on every order, referral bonuses, and exclusive local deals." }
            ].map((benefit, i) => (
              <div key={i} className="text-center p-4">
                <div className="w-14 h-14 mx-auto mb-4 bg-[#6200EE10] rounded-xl flex items-center justify-center text-2xl">
                  {["💰", "⚡", "✅", "🥬", "🏪", "🎁"][i]}
                </div>
                <h3 className="text-lg font-semibold text-[#121212] mb-2">{benefit.title}</h3>
                <p className="text-gray-600">{benefit.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
