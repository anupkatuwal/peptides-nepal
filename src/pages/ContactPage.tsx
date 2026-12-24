import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { BreadcrumbJsonLd } from '../components/JsonLd';
import { Mail, Phone, MapPin, Send, MessageSquare, Clock, ShieldCheck, CheckCircle2 } from 'lucide-react';

export const ContactPage: React.FC = () => {
  const { sendMessage } = useStore();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('98');
  const [subject, setSubject] = useState('Product / Cold-Chain Inquiry');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage({ name, email, phone, subject, message });
    setSubmitted(true);
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
      <BreadcrumbJsonLd
        items={[
          { name: 'Peptides Nepal', path: '/' },
          { name: 'Contact', path: '/' },
        ]}
      />
      
      {/* Header */}
      <div className="border-b border-[#273831] pb-6 space-y-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#16201C] text-[#F2F7F4] text-xs font-bold">
          <MessageSquare className="w-4 h-4" />
          <span>Nepal Sales Desk &amp; Sourcing Inquiries</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-[#F2F7F4] tracking-tight">
          Sales &amp; Peptide Sourcing Desk
        </h1>
        <p className="text-base text-[#B4C7BE] max-w-3xl leading-relaxed">
          <strong>Pricing, Unlisted Items &amp; Nepal Stock:</strong> Listed prices are not always up to date—if you ask about anything, someone on our team will confirm current pricing and availability for you. Even products not listed on the website are sometimes available on request, and select small non-cold-chain items may already be in stock in Nepal (Kathmandu, Lalitpur, Bhaktapur, Madhyapur Thimi, or Pokhara)—so just ask!
        </p>

        {/* Strict Chat Policy Warning Strip */}
        <div className="bg-[#F59E0B]/10 border-2 border-[#F59E0B]/45 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 text-xs text-[#FDE68A]">
          <ShieldCheck className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <h2 className="font-bold text-sm text-[#FDE68A]">
              ⚠️ Strict Policy: Direct Chats Are for Sales Enquiries Only
            </h2>
            <p className="leading-relaxed text-[#FDE68A]">
              <strong>No spam or information-only queries in the chat.</strong> Please do your own research before reaching out. We have published extensive educational breakdowns, clinical trials, and dosage calculators directly on this website, as well as on our Instagram (<a href="https://instagram.com/peptidesnepal" target="_blank" rel="noopener noreferrer" className="font-bold underline text-[#FDE68A] hover:text-[#F2F7F4]">@peptidesnepal</a>) covering various peptides, secretagogues, and Amino Acids (AAs).
            </p>
            <p className="text-[11px] font-semibold text-[#FBBF24]">
              Our direct WhatsApp and phone lines are strictly dedicated to purchase orders, specific peptide/AA sourcing requests, and payment QR dispatch.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Left Contact Form */}
        <div className="lg:col-span-7 bg-[#111815] rounded-3xl p-6 sm:p-8 border border-[#273831] shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-[#F2F7F4]">
            Send Us a Message
          </h2>

          {submitted ? (
            <div className="p-8 rounded-2xl bg-[#10B981]/12 border border-[#34D399]/35 text-center space-y-3 animate-in fade-in">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h3 className="text-lg font-bold text-[#A7F3D0]">Message Received!</h3>
              <p className="text-xs text-[#34D399] max-w-md mx-auto">
                Thank you for reaching out. One of our laboratory associates will respond to your email or WhatsApp within 12 business hours.
              </p>
              <button
                onClick={() => setSubmitted(false)}
                className="px-5 py-2 rounded-full bg-[#34D399] text-[#04150F] text-xs font-bold mt-2"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-[#F2F7F4] mb-1">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full p-3 bg-[#090D0B] border border-[#273831] rounded-xl text-[#F2F7F4] font-medium focus:outline-none focus:border-[#34D399]"
                    placeholder="e.g. Suman Thapa"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#F2F7F4] mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full p-3 bg-[#090D0B] border border-[#273831] rounded-xl text-[#F2F7F4] font-medium focus:outline-none focus:border-[#34D399]"
                    placeholder="suman@example.com"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-[#F2F7F4] mb-1">Mobile / WhatsApp Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full p-3 bg-[#090D0B] border border-[#273831] rounded-xl text-[#F2F7F4] font-mono font-medium focus:outline-none focus:border-[#34D399]"
                    placeholder="98XXXXXXXX"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#F2F7F4] mb-1">Subject</label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full p-3 bg-[#090D0B] border border-[#273831] rounded-xl text-[#F2F7F4] font-medium focus:outline-none focus:border-[#34D399]"
                  >
                    <option value="Product / Cold-Chain Inquiry">Cold-Chain &amp; Delivery Inquiry</option>
                    <option value="Batch COA Verification">Batch HPLC Certificate Question</option>
                    <option value="Order Tracking">Order Tracking &amp; Dispatch</option>
                    <option value="Scientific Research Question">Scientific Research Question</option>
                    <option value="Wholesale & Academic Supply">Academic / Wholesale Inquiry</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#F2F7F4] mb-1">Your Message *</label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full p-3 bg-[#090D0B] border border-[#273831] rounded-xl text-[#F2F7F4] font-medium focus:outline-none focus:border-[#34D399]"
                  placeholder="How can we assist you?"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-[#34D399] text-[#04150F] font-bold text-xs hover:bg-[#10241E] shadow-md transition-all flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>Submit Inquiry</span>
              </button>
            </form>
          )}
        </div>

        {/* Right Info Cards */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Quick WhatsApp & Direct Help */}
          <div className="bg-[#111815] rounded-3xl p-6 text-[#F2F7F4] border border-[#34D399]/35 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-[#E3A81B]" />
                <span>Sales Orders &amp; Sourcing Desk</span>
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-[#EF4444]/120/20 text-red-300 border border-red-500/40 text-[10px] font-bold">
                Sales Only
              </span>
            </div>
            <p className="text-xs text-[#B9C7BF] leading-relaxed">
              <strong>Prices change constantly</strong> and not all products are listed online. If you need any specific peptide, blend, or Amino Acid (AA), ask us directly for pricing.
            </p>
            <div className="p-3 rounded-xl bg-black/20 border border-white/10 text-[11px] text-amber-200">
              ⚡ <strong>Chat Policy:</strong> Strictly for sales inquiries and order verification. No spam or info-only queries. Read our guides &amp; Instagram for research data.
            </div>
            <a
              href="https://wa.me/9779808318864?text=Namaste%20Peptides%20Nepal%2C%20I%20have%20a%20sales%20enquiry%20%2F%20sourcing%20request%20for%20a%20peptide."
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 rounded-full bg-[#25D366] text-white font-bold text-xs flex items-center justify-center gap-2 hover:bg-[#1EBE5D] transition-colors shadow-sm"
            >
              <span>WhatsApp Sales Desk (+977 9808318864)</span>
            </a>
          </div>

          {/* Operational Hours & Dispatch Location */}
          <div className="bg-[#111815] rounded-3xl p-6 border border-[#273831] shadow-xs space-y-4 text-xs">
            <h2 className="font-bold text-sm text-[#F2F7F4] uppercase tracking-wide">
              Kathmandu Operations &amp; Nepal Dispatch
            </h2>

            <div className="space-y-3 text-[#B4C7BE]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#B4C7BE] flex-none mt-0.5" />
                <div>
                  <strong className="text-[#F2F7F4] block">Central Storage Facility &amp; Service Areas:</strong>
                  <span>Lazimpat / Baluwatar Corridor, Kathmandu 44600, Nepal</span>
                  <span className="block text-[11px] text-[#B4C7BE] mt-0.5">
                    Delivering across Kathmandu, Lalitpur, Bhaktapur, Madhyapur Thimi, Pokhara &amp; Nepal bhari.
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#B4C7BE] flex-none mt-0.5" />
                <div>
                  <strong className="text-[#F2F7F4] block">Phone / WhatsApp Support:</strong>
                  <a href="tel:+9779808318864" className="text-[#F2F7F4] font-mono hover:underline">
                    +977 9808318864
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#B4C7BE] flex-none mt-0.5" />
                <div>
                  <strong className="text-[#F2F7F4] block">Dispatch Hours:</strong>
                  <span>Sunday – Friday: 9:00 AM – 6:00 PM</span>
                  <span className="block text-[#849D92]">Closed Saturdays &amp; National Public Holidays</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#B4C7BE] flex-none mt-0.5" />
                <div>
                  <strong className="text-[#F2F7F4] block">Official Inquiries &amp; Orders Email:</strong>
                  <a href="mailto:peptidesnepal2026@gmail.com" className="text-[#F2F7F4] font-medium hover:underline">
                    peptidesnepal2026@gmail.com
                  </a>
                  <span className="block text-[10px] text-[#849D92] mt-0.5">Direct response from the Nepal dispatch desk</span>
                </div>
              </div>
            </div>
          </div>

          {/* FAQ Accordion Summary */}
          <div className="bg-[#16201C] rounded-3xl p-6 border border-[#273831] space-y-3 text-xs">
            <h2 className="font-bold text-sm text-[#F2F7F4]">
              Frequently Asked Questions
            </h2>
            <div className="space-y-2">
              <details className="bg-[#111815] p-3 rounded-xl border border-[#273831]">
                <summary className="font-bold text-[#F2F7F4] cursor-pointer">
                  How are cold-chain peptides shipped?
                </summary>
                <p className="text-[#B4C7BE] mt-1.5 leading-relaxed">
                  Lyophilized (freeze-dried) powder is stable at ambient temperature for 30–60 days, but we package every shipment in thermal insulated pouches with frozen gel refrigerant to ensure zero thermal degradation during transit across Nepal.
                </p>
              </details>

              <details className="bg-[#111815] p-3 rounded-xl border border-[#273831]">
                <summary className="font-bold text-[#F2F7F4] cursor-pointer">
                  Is Cash on Delivery (COD) available in Nepal?
                </summary>
                <p className="text-[#B4C7BE] mt-1.5 leading-relaxed">
                  No. Due to cross-border temperature-controlled cold-chain customs clearance directly from our Delhi and Mumbai partner companies, all orders must be paid 100% upfront. Orders are placed strictly after full payment confirmation. We accept eSewa, Khalti, Fonepay, Direct Bank Transfer (NIC Asia, Nabil), and Indian UPI / IMPS.
                </p>
              </details>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
