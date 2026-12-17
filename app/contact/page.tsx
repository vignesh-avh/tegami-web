import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Us | Tegami Support",
  description: "Get in touch with Tegami for support, partnerships, or general inquiries. We're here to help you shop local better.",
  keywords: ["tegami contact", "tegami support", "customer service", "partnership inquiries"],
};

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-[#F5F5F5] p-6 max-w-4xl mx-auto">
      <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-gray-100">
        <h1 className="text-4xl font-bold text-[#121212] mb-8">Contact Us</h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
          <div>
            <h2 className="text-xl font-bold text-[#121212] mb-4">Customer Support</h2>
            <p className="text-gray-600 mb-4">Need help with an order, app issue, or have a question?</p>
            <a href="mailto:support@tegami.avapp.in" className="text-[#6200EE] font-medium hover:underline">support@tegami.avapp.in</a>
          </div>

          <div>
            <h2 className="text-xl font-bold text-[#121212] mb-4">Shop Partnerships</h2>
            <p className="text-gray-600 mb-4">Want to list your shop on Tegami?</p>
            <a href="mailto:partnerships@tegami.avapp.in" className="text-[#6200EE] font-medium hover:underline">partnerships@tegami.avapp.in</a>
          </div>
        </div>

        <div className="bg-[#F5F5F5] rounded-2xl p-8">
          <h2 className="text-xl font-bold text-[#121212] mb-4">Office Address</h2>
          <p className="text-gray-600">Tegami Technologies Pvt Ltd</p>
          <p className="text-gray-600">Boduppal, Hyderabad, Telangana - 500092</p>
          <p className="text-gray-600">India</p>
        </div>
      </div>
    </main>
  );
}