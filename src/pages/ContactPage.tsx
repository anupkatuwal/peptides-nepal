import React from 'react';
import { Mail, Camera, AlertTriangle, BookOpen } from 'lucide-react';
import { INSTAGRAM } from '../lib/site';

const EMAIL = 'contact@anup-katuwal.com.np';

// Questions and corrections only. This site does not sell anything and does not
// take orders, sourcing requests or supplier enquiries, so there is no form
// that collects a phone number or an order reference.
export const ContactPage: React.FC = () => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-10">
    <header className="border-b border-[#CBD5CF] pb-6">
      <h1 className="text-3xl sm:text-5xl font-black text-[#0E2A23] tracking-tight">
        Questions and corrections
      </h1>
      <p className="prose-serif mt-4 text-lg text-[#3F574D] max-w-[56ch]">
        Peptides Nepal is a one-person education page about peptide science. Write in if a page is wrong, unclear, or
        missing a source — that is what this address is for.
      </p>
    </header>

    <section className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-base font-bold text-amber-950">
        <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
        What this address cannot help with
      </h2>
      <ul className="mt-3 space-y-2 text-sm text-amber-950 list-disc pl-5">
        <li>Nothing is sold here, so there is no catalogue, price list, stock, order or delivery to ask about.</li>
        <li>No supplier, pharmacy, source or seller will be recommended, in Nepal or abroad.</li>
        <li>
          No doses, cycles, stacks or personal protocols — including by direct message. A registered doctor or
          pharmacist in Nepal is the right person for that.
        </li>
        <li>Nothing here is medical advice. For symptoms or a side effect, see a clinician, not this page.</li>
      </ul>
      <p className="mt-4 text-sm text-amber-950">
        If you are considering a prescription medicine such as semaglutide or tirzepatide, see a doctor registered with
        the Nepal Medical Council and fill the prescription at a pharmacy licensed by the Department of Drug
        Administration.
      </p>
    </section>

    <section className="grid gap-4 sm:grid-cols-2">
      <a
        href={`mailto:${EMAIL}`}
        className="rounded-2xl bg-white border border-[#CBD5CF] p-6 hover:border-[#0E2A23] transition-colors"
      >
        <Mail className="w-6 h-6 text-[#0E2A23]" aria-hidden="true" />
        <h2 className="mt-3 text-lg font-bold text-[#0E2A23]">Email</h2>
        <p className="mt-1 text-sm text-[#4B635A] break-words">{EMAIL}</p>
        <p className="mt-2 text-sm text-[#4B635A]">
          Best for corrections. Include the page address and the source you are going by.
        </p>
      </a>

      <a
        href={INSTAGRAM}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-2xl bg-white border border-[#CBD5CF] p-6 hover:border-[#0E2A23] transition-colors"
      >
        <Camera className="w-6 h-6 text-[#0E2A23]" aria-hidden="true" />
        <h2 className="mt-3 text-lg font-bold text-[#0E2A23]">@peptidesnepal</h2>
        <p className="mt-1 text-sm text-[#4B635A]">Instagram</p>
        <p className="mt-2 text-sm text-[#4B635A]">
          Where the posts go up, with the sources in the first comment.
        </p>
      </a>
    </section>

    <section className="rounded-2xl bg-white border border-[#CBD5CF] p-6 sm:p-8">
      <h2 className="flex items-center gap-2 text-lg font-bold text-[#0E2A23]">
        <BookOpen className="w-5 h-5 shrink-0" aria-hidden="true" />
        Most questions are already answered
      </h2>
      <ul className="mt-4 space-y-3 text-[15px]">
        <li>
          <a href="/guides/" className="font-semibold text-[#0E2A23] underline underline-offset-4">Evidence guides</a>
          <span className="block text-[#4B635A]">What each peptide is, how it works, and what the research actually shows.</span>
        </li>
        <li>
          <a href="/nepal/" className="font-semibold text-[#0E2A23] underline underline-offset-4">Peptides and the law in Nepal</a>
          <span className="block text-[#4B635A]">Which of these are registered medicines here, and which are not.</span>
        </li>
        <li>
          <a href="/steroids/" className="font-semibold text-[#0E2A23] underline underline-offset-4">Steroid harm reduction</a>
          <span className="block text-[#4B635A]">Risks, blood tests, counterfeits and coming off.</span>
        </li>
        <li>
          <a href="/myth-or-fact/" className="font-semibold text-[#0E2A23] underline underline-offset-4">Myth or fact</a>
          <span className="block text-[#4B635A]">Common claims, checked against the evidence.</span>
        </li>
      </ul>
    </section>
  </div>
);
