import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Tegami",
  description: "Tegami's privacy policy explains how we collect, use, and protect your personal information when you use our local shopping platform.",
  keywords: ["tegami privacy", "privacy policy", "data protection", "user privacy"],
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#F5F5F5] p-6 max-w-4xl mx-auto">
      <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-gray-100">
        <h1 className="text-4xl font-bold text-[#121212] mb-8">Privacy Policy</h1>
        <p className="text-gray-600 mb-8">Last updated: December 2026</p>

        <div className="prose text-gray-700 space-y-8">
          <section>
            <h2 className="text-xl font-bold text-[#121212] mb-4">1. Information We Collect</h2>
            <p>We collect information you provide directly: account details (name, phone, email), order history,
            location data (for nearby shops), reviews, and preferences.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#121212] mb-4">2. How We Use Your Information</h2>
            <ul className="list-disc list-inside space-y-2">
              <li>Provide and improve our services</li>
              <li>Process orders and communicate with shops</li>
              <li>Show relevant nearby shops and products</li>
              <li>Send order updates and promotional offers (opt-out available)</li>
              <li>Ensure security and prevent fraud</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#121212] mb-4">3. Information Sharing</h2>
            <p>We share data only with: the shops you order from (for fulfillment), payment processors,
            and when legally required. We never sell your personal data.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#121212] mb-4">4. Your Rights</h2>
            <p>You can access, correct, or delete your data. Contact <a href="mailto:privacy@tegami.avapp.in" className="text-[#6200EE] underline">privacy@tegami.avapp.in</a>.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#121212] mb-4">5. Data Security</h2>
            <p>We use encryption, secure authentication, and regular security audits to protect your information.</p>
          </section>
        </div>
      </div>
    </main>
  );
}