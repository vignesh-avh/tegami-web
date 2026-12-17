import { Metadata } from "next";

export const metadata: Metadata = {
  title: "About Tegami | Empowering Local Communities",
  description: "Tegami connects you with verified local shops for instant pickup. Our mission is to support local businesses and make neighborhood shopping convenient.",
  keywords: ["about tegami", "local shopping platform", "support local businesses", "neighborhood marketplace"],
};

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[#F5F5F5] p-6 max-w-4xl mx-auto">
      <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-gray-100">
        <h1 className="text-4xl font-bold text-[#121212] mb-8">About Tegami</h1>

        <div className="prose text-gray-700 space-y-8">
          <p className="text-xl leading-relaxed">
            <strong>Tegami</strong> (meaning "message" or "letter" in Japanese) was born from a simple idea:
            local shops are the heartbeat of every neighborhood, yet they're disappearing under the weight
            of giant e-commerce platforms.
          </p>

          <h2 className="text-2xl font-bold text-[#121212]">Our Mission</h2>
          <p>To empower local shop owners with technology that helps them compete, while giving customers
          the convenience of digital browsing without losing the freshness, trust, and community of local shopping.</p>

          <h2 className="text-2xl font-bold text-[#121212]">What Makes Us Different</h2>
          <ul className="list-disc list-inside space-y-4">
            <li><strong>In-Store Pickup Only:</strong> No delivery logistics, no cold chain failures, no markup.</li>
            <li><strong>Same In-Store Prices:</strong> You pay exactly what you'd pay walking in.</li>
            <li><strong>Verified Local Shops:</strong> Every shop is real, verified, and reviewed by your neighbors.</li>
            <li><strong>Freshness Guaranteed:</strong> Shops hand-pick items for your order — produce, dairy, everything.</li>
            <li><strong>Community First:</strong> 100% of revenue stays in your local economy.</li>
          </ul>

          <h2 className="text-2xl font-bold text-[#121212]">Our Story</h2>
          <p>Started in Boduppal, Hyderabad, Tegami now serves thousands of customers across neighborhoods.
          We're a team of locals who believe technology should strengthen communities, not replace them.</p>

          <h2 className="text-2xl font-bold text-[#121212]">Join Us</h2>
          <p>Whether you're a shop owner looking to grow or a customer who loves their neighborhood —
          there's a place for you on Tegami.</p>
        </div>
      </div>
    </main>
  );
}