import React from 'react';
import { useContent, type View } from '../context/ContentContext';
import { BrandMark } from './Navbar';
import { INSTAGRAM } from '../lib/site';

export const Footer: React.FC = () => {
  const { navigateTo } = useContent();

  const ViewLink: React.FC<{ to: View; children: React.ReactNode }> = ({ to, children }) => (
    <li>
      <button onClick={() => navigateTo(to)} className="text-[#B9C7BF] hover:text-white hover:underline underline-offset-4">
        {children}
      </button>
    </li>
  );

  const PageLink: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => (
    <li>
      <a href={href} className="text-[#B9C7BF] hover:text-white hover:underline underline-offset-4">
        {children}
      </a>
    </li>
  );

  return (
    <footer className="bg-[#0A1F19] text-white mt-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-10">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <BrandMark size="sm" />
              <span className="font-bold text-lg tracking-tight">Peptides Nepal</span>
            </div>
            <p className="prose-serif mt-4 text-[#B9C7BF] max-w-[38ch]">
              Peptide science in plain language, with the sources, for people in Nepal. Education only — nothing is
              sold here.
            </p>
            <a
              href={INSTAGRAM}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block mt-5 px-4 py-2.5 rounded-lg bg-white text-[#0E2A23] font-semibold text-sm hover:bg-[#E4EBE7]"
            >
              Follow @peptidesnepal
            </a>
          </div>

          <nav aria-label="Peptide guides">
            <h2 className="text-sm font-bold text-white">Peptides</h2>
            <ul className="mt-3 space-y-2 text-[15px]">
              <PageLink href="/guides/">Evidence guides</PageLink>
              <PageLink href="/guides/semaglutide/">Semaglutide</PageLink>
              <PageLink href="/guides/tirzepatide/">Tirzepatide</PageLink>
              <PageLink href="/guides/bpc-157/">BPC-157</PageLink>
            </ul>
          </nav>

          <nav aria-label="Safety and evidence">
            <h2 className="text-sm font-bold text-white">Safety</h2>
            <ul className="mt-3 space-y-2 text-[15px]">
              <PageLink href="/steroids/">Steroid harm reduction</PageLink>
              <PageLink href="/nepal/">Peptides and the law in Nepal</PageLink>
              <ViewLink to="quiz">Myth or fact quiz</ViewLink>
              <PageLink href="/posts/">All posts</PageLink>
            </ul>
          </nav>

          <nav aria-label="About this site">
            <h2 className="text-sm font-bold text-white">About</h2>
            <ul className="mt-3 space-y-2 text-[15px]">
              <PageLink href="/about/">Who runs this site</PageLink>
              <PageLink href="/about/#corrections">Report a correction</PageLink>
              <ViewLink to="contact">Ask a question</ViewLink>
              <PageLink href="/privacy/">Privacy</PageLink>
            </ul>
          </nav>
        </div>

        <p className="mt-12 pt-6 border-t border-white/10 text-[13px] leading-relaxed text-[#8FA79B] max-w-4xl">
          Education and reference only. Nothing on this site is for sale, and no supplier, source or price is listed
          here. Unapproved peptides such as BPC-157, TB-500 and retatrutide are not licensed as medicines by Nepal's
          Department of Drug Administration (DDA) or the US FDA. BPC-157, TB-500, CJC-1295 and ipamorelin are
          prohibited in sport by the World Anti-Doping Agency (WADA). Nothing here is medical advice, diagnosis or
          treatment — talk to a registered doctor or pharmacist in Nepal before taking any medicine.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row justify-between gap-3 text-[13px] text-[#6F877C]">
          <p>© {new Date().getFullYear()} Peptides Nepal</p>
          <div className="flex gap-5">
            <a href="/privacy/" className="hover:text-white hover:underline">Privacy</a>
            <a href="/terms/" className="hover:text-white hover:underline">Terms</a>
          </div>
        </div>
      </div>
    </footer>
  );
};
