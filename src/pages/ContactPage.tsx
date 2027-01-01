import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';
import { BreadcrumbJsonLd } from '../components/JsonLd';
import { DirectoryDisclaimer } from '../components/DirectoryDisclaimer';
import { WHATSAPP_HELP_URL } from '../components/AskUsNote';
import { SOCIAL_PROFILES } from '../lib/socialUtm';
import { trackGA4Event } from '../lib/analytics';
import { Mail, Phone, MapPin, Send, MessageSquare, Clock, CheckCircle2, ExternalLink } from 'lucide-react';

export const ContactPage: React.FC = () => {
  const { sendMessage } = useStore();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('General Question');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage({ name, email, phone, subject, message });
    trackGA4Event('website_contact_submit', { subject });
    setSubmitted(true);
    setName('');
    setEmail('');
    setPhone('');
    setMessage('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      <BreadcrumbJsonLd
        items={[
          { name: 'Peptides Nepal', path: '/' },
          { name: 'Ask Us / Contact', path: '/' },
        ]}
      />

      {/* Header */}
      <header className="border-b border-[#E2DDD3] pb-6 space-y-4">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E3F2EA] border border-[#9FD0B7] text-[#14603F] text-xs font-bold">
          <MessageSquare className="w-4 h-4" aria-hidden="true" />
          <span>Questions, Stories &amp; Directory Inquiries Welcome</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-[#16201B] tracking-tight">
          Looking for Anything or Have Questions? Just Ask.
        </h1>
        <p className="text-sm sm:text-base text-[#4A5750] max-w-3xl leading-relaxed">
          If you can&rsquo;t find something on the website, have any questions, or want to ask about a topic, story, or Nepal city resource—send us a message right here using the form below, or message us anywhere on WhatsApp, Instagram DM, Facebook, or TikTok. We&rsquo;ll look into it for you.
        </p>

        <DirectoryDisclaimer compact />
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left In-Page Website Contact Form */}
        <div className="lg:col-span-7 bg-[#FFFFFF] rounded-3xl p-6 sm:p-8 border border-[#E2DDD3] shadow-xs space-y-6">
          <div>
            <h2 className="text-xl font-black text-[#16201B]">
              Send Us a Message on the Website
            </h2>
            <p className="text-xs text-[#4A5750] mt-1">
              Ask any question or tell us what you&rsquo;re looking for—our team checks website messages regularly.
            </p>
          </div>

          {submitted ? (
            <div className="p-8 rounded-2xl bg-[#10B981]/12 border border-[#184B3C]/35 text-center space-y-3" role="status">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" aria-hidden="true" />
              <h3 className="text-lg font-bold text-[#14532D]">Message Received!</h3>
              <p className="text-xs text-[#184B3C] max-w-md mx-auto leading-relaxed">
                Thank you for reaching out. We&rsquo;ll review your question or request and reply via email or WhatsApp as soon as possible.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-5 py-2.5 rounded-full bg-[#184B3C] text-[#FFFFFF] text-xs font-bold mt-2"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block font-bold text-[#16201B] mb-1">Your Name *</label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full p-3 bg-[#FAF8F4] border border-[#E2DDD3] rounded-xl text-[#16201B] font-medium focus:outline-none focus:border-[#184B3C]"
                    placeholder="e.g. Suman Thapa"
                  />
                </div>

                <div>
                  <label htmlFor="contact-email" className="block font-bold text-[#16201B] mb-1">Email Address *</label>
                  <input
                    id="contact-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full p-3 bg-[#FAF8F4] border border-[#E2DDD3] rounded-xl text-[#16201B] font-medium focus:outline-none focus:border-[#184B3C]"
                    placeholder="suman@example.com"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-phone" className="block font-bold text-[#16201B] mb-1">Mobile / WhatsApp Number (optional)</label>
                  <input
                    id="contact-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full p-3 bg-[#FAF8F4] border border-[#E2DDD3] rounded-xl text-[#16201B] font-mono font-medium focus:outline-none focus:border-[#184B3C]"
                    placeholder="98XXXXXXXX"
                  />
                </div>

                <div>
                  <label htmlFor="contact-subject" className="block font-bold text-[#16201B] mb-1">Topic</label>
                  <select
                    id="contact-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full p-3 bg-[#FAF8F4] border border-[#E2DDD3] rounded-xl text-[#16201B] font-medium focus:outline-none focus:border-[#184B3C]"
                  >
                    <option value="General Question">General Question</option>
                    <option value="Looking for Something / Directory Request">Looking for Something Not Listed</option>
                    <option value="Guide, Story or Topic Request">Guide, Story, or Topic Request</option>
                    <option value="Licensed Pharmacy Verification Question">Licensed Pharmacy / DDA Question</option>
                    <option value="Editorial Correction / Feedback">Editorial Correction or Feedback</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="contact-message" className="block font-bold text-[#16201B] mb-1">Your Question or Message *</label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full p-3 bg-[#FAF8F4] border border-[#E2DDD3] rounded-xl text-[#16201B] font-medium focus:outline-none focus:border-[#184B3C]"
                  placeholder="Tell us what you are looking for or ask any question..."
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-full bg-[#184B3C] text-[#FFFFFF] font-black text-xs hover:bg-[#11382D] shadow-md transition-all flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>Send Message on Website</span>
              </button>
            </form>
          )}
        </div>

        {/* Right Info Cards: Message Us Anywhere */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#FFFFFF] rounded-3xl p-6 text-[#16201B] border-2 border-[#184B3C]/35 space-y-4 shadow-sm">
            <h2 className="font-black text-base flex items-center gap-2 text-[#16201B]">
              <MessageSquare className="w-5 h-5 text-[#184B3C]" aria-hidden="true" />
              <span>Or Message Us Anywhere</span>
            </h2>
            <p className="text-xs text-[#4A5750] leading-relaxed">
              Prefer chatting directly? Send us a message on WhatsApp, Instagram, Facebook, or TikTok anytime—if you&rsquo;re looking for anything or have any questions, just ask and we&rsquo;ll look into it for you.
            </p>
            <div className="space-y-2.5">
              <a
                href={WHATSAPP_HELP_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackGA4Event('ask_us_channel_click', { channel: 'whatsapp', context: 'contact_page' })}
                className="w-full py-3 rounded-xl bg-[#1F8A5B] text-white font-black text-xs flex items-center justify-center gap-2 hover:bg-[#176E48] transition-colors shadow-xs"
              >
                <span>Message on WhatsApp (+977 9808318864)</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <a
                  href={SOCIAL_PROFILES.instagram.url}
                  target="_blank"
                  rel="me noopener noreferrer"
                  onClick={() => trackGA4Event('ask_us_channel_click', { channel: 'instagram', context: 'contact_page' })}
                  className="py-2.5 px-3 rounded-xl bg-[#F3F0EA] border border-[#C9C2B5] hover:border-[#184B3C] text-[#16201B] font-bold text-xs text-center transition-colors"
                >
                  Instagram DM
                </a>
                <a
                  href={SOCIAL_PROFILES.facebook.url}
                  target="_blank"
                  rel="me noopener noreferrer"
                  onClick={() => trackGA4Event('ask_us_channel_click', { channel: 'facebook', context: 'contact_page' })}
                  className="py-2.5 px-3 rounded-xl bg-[#F3F0EA] border border-[#C9C2B5] hover:border-[#184B3C] text-[#16201B] font-bold text-xs text-center transition-colors"
                >
                  Facebook
                </a>
                <a
                  href={SOCIAL_PROFILES.tiktok.url}
                  target="_blank"
                  rel="me noopener noreferrer"
                  onClick={() => trackGA4Event('ask_us_channel_click', { channel: 'tiktok', context: 'contact_page' })}
                  className="py-2.5 px-3 rounded-xl bg-[#F3F0EA] border border-[#C9C2B5] hover:border-[#184B3C] text-[#16201B] font-bold text-xs text-center transition-colors"
                >
                  TikTok
                </a>
              </div>
            </div>
          </div>

          <div className="bg-[#FFFFFF] rounded-3xl p-6 border border-[#E2DDD3] shadow-xs space-y-4 text-xs">
            <h2 className="font-bold text-sm text-[#16201B] uppercase tracking-wide">
              Kathmandu Editorial &amp; Directory Desk
            </h2>

            <div className="space-y-3 text-[#4A5750]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#184B3C] flex-none mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="text-[#16201B] block">Base Location &amp; Nepal Coverage:</strong>
                  <span>Lazimpat / Baluwatar Corridor, Kathmandu 44600, Nepal</span>
                  <span className="block text-[11px] text-[#6E7B74] mt-0.5">
                    Covering Kathmandu Valley, Pokhara, Bharatpur, Biratnagar, Butwal, Birgunj &amp; Tier 1–3 Nepal cities.
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#184B3C] flex-none mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="text-[#16201B] block">WhatsApp / Phone:</strong>
                  <a href="tel:+9779808318864" className="text-[#16201B] font-mono hover:underline">
                    +977 9808318864
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#184B3C] flex-none mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="text-[#16201B] block">Response Hours:</strong>
                  <span>Sunday – Friday: 9:00 AM – 6:00 PM (Nepal Time)</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#184B3C] flex-none mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="text-[#16201B] block">Email:</strong>
                  <a href="mailto:peptidesnepal2026@gmail.com" className="text-[#16201B] font-medium hover:underline">
                    peptidesnepal2026@gmail.com
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
