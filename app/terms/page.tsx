import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | Tegami",
  description: "Tegami's terms of service govern your use of our local shopping platform. Please read carefully before using our services.",
  keywords: ["tegami terms", "terms of service", "terms and conditions", "user agreement"],
};

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#F5F5F5] p-6 max-w-4xl mx-auto">
      <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-gray-100">
        <h1 className="text-4xl font-bold text-[#121212] mb-8">Terms of Service</h1>
        <p className="text-gray-600 mb-8">Last updated: December 2026</p>

        <div className="prose text-gray-700 space-y-8">
          <section>
            <h2 className="text-xl font-bold text-[#121212] mb-4">1. Acceptance of Terms</h2>
            <p>By using Tegami, you agree to these terms. If you don't agree, please don't use our services.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#121212] mb-4">2. Service Description</h2>
            <p>Tegami is a platform connecting customers with local shops for in-store pickup. We don't sell products directly —
            shops are independent sellers. Orders are contracts between you and the shop.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#121212] mb-4">3. User Accounts</h2>
            <ul className="list-disc list-inside space-y-2">
              <li>You must provide accurate information</li>
              <li>You're responsible for account security</li>
              <li>One account per person</li>
              <li>Must be 18+ or have parental consent</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#121212] mb-4">4. Orders & Payments</h2>
            <ul className="list-disc list-inside space-y-2">
              <li>Prices shown are set by shops (in-store prices)</li>
              <li>Payment is between you and the shop</li>
              <li>Cancellation before preparation is free</li>
              <li>Refunds per shop's return policy</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#121212] mb-4">5. Content & Conduct</h2>
            <p>Don't post fake reviews, spam, offensive content, or misuse the platform. We may remove content and ban accounts.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#121212] mb-4">6. Disclaimers</h2>
            <p>Tegami provides the platform "as is." We don't guarantee shop availability, product quality, or uninterrupted service.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#121212] mb-4">7. Limitation of Liability</h2>
            <p>Tegami isn't liable for indirect damages, lost profits, or issues between you and shops beyond our control.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#121212] mb-4">8. Changes to Terms</h2>
            <p>We may update these terms. Continued use means acceptance. Material changes will be notified.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-[#121212] mb-4">9. Contact</h2>
            <p>Questions? Email <a href="mailto:legal@tegami.avapp.in" className="text-[#6200EE] underline">legal@tegami.avapp.in</a></p>
          </section>
        </div>
      </div>
    </main>
  );
}