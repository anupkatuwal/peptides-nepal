import React from 'react';
import { useStore } from '../context/StoreContext';
import { BrandMark } from './Navbar';
import { SOCIAL_PROFILES } from '../lib/socialUtm';
import { DIRECTORY_DISCLAIMER } from '../lib/directoryConfig';

export const Footer: React.FC = () => {
  const { navigateTo } = useStore();

  const Link: React.FC<{ to: string; children: React.ReactNode }> = ({ to, children }) => (
    <li>
      <button type="button" onClick={() => navigateTo(to)} className="text-[#B4C7BE] hover:text-[#34D399] hover:underline underline-offset-4 transition-colors">
        {children}
      </button>
    </li>
  );

  return (
    <footer className="bg-[#060908] text-[#F2F7F4] border-t border-[#273831] mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-10">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <BrandMark size="sm" />
              <div>
                <span className="font-black text-lg tracking-tight block leading-none">Peptides Nepal</span>
                <span className="text-[11px] font-semibold text-[#849D92] tracking-wider uppercase">anabolicsnepal.store</span>
              </div>
            </div>
            <p className="prose-serif mt-4 text-sm text-[#B4C7BE] max-w-[42ch]">
              Peptide science in plain language, steroid harm-reduction education, and an Informational Pharmacy Directory aligned with Nepal DDA, FDA, and WHO public guidance.
            </p>
            <p className="mt-2.5 text-xs text-[#849D92] max-w-[46ch]">
              Serving readers across Nepal: Kathmandu, Lalitpur (Patan), Bhaktapur, Madhyapur Thimi, Pokhara, Bharatpur (Chitwan), Biratnagar, Butwal, Birgunj, and Tier 3 cities.
            </p>
            <p className="mt-4 text-xs text-[#B4C7BE] flex flex-wrap gap-x-4 gap-y-1.5">
              <a href="/shop/" className="hover:text-[#34D399] hover:underline underline-offset-4">Pharmacy Directory</a>
              <a
                href="/locations/"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                  e.preventDefault();
                  navigateTo('locations');
                }}
                className="hover:text-[#34D399] hover:underline underline-offset-4 font-semibold text-[#34D399]"
              >
                Nepal Locations Hub
              </a>
              <a href="/guides/" className="hover:text-[#34D399] hover:underline underline-offset-4">Peptide guides</a>
              <a href="/steroids/" className="hover:text-[#34D399] hover:underline underline-offset-4">Steroid safety</a>
              <a href="/posts/" className="hover:text-[#34D399] hover:underline underline-offset-4">All posts</a>
              <a href="/myth-or-fact/" className="hover:text-[#34D399] hover:underline underline-offset-4">Myth or fact</a>
              <a href="/about/" className="hover:text-[#34D399] hover:underline underline-offset-4">About</a>
            </p>
            <div className="mt-5 flex flex-wrap gap-2" aria-label="Official Peptides Nepal social channels">
              <a
                href={SOCIAL_PROFILES.instagram.url}
                target="_blank"
                rel="me noopener noreferrer"
                className="inline-flex items-center px-3.5 py-2 rounded-xl bg-[#16201C] border border-[#395147] text-[#F2F7F4] font-semibold text-xs hover:border-[#34D399] hover:text-[#34D399] transition-colors"
              >
                {SOCIAL_PROFILES.instagram.label}
              </a>
              <a
                href={SOCIAL_PROFILES.facebook.url}
                target="_blank"
                rel="me noopener noreferrer"
                className="inline-flex items-center px-3.5 py-2 rounded-xl bg-[#16201C] border border-[#395147] text-[#F2F7F4] font-semibold text-xs hover:border-[#34D399] hover:text-[#34D399] transition-colors"
              >
                {SOCIAL_PROFILES.facebook.label}
              </a>
              <a
                href={SOCIAL_PROFILES.tiktok.url}
                target="_blank"
                rel="me noopener noreferrer"
                className="inline-flex items-center px-3.5 py-2 rounded-xl bg-[#16201C] border border-[#395147] text-[#F2F7F4] font-semibold text-xs hover:border-[#34D399] hover:text-[#34D399] transition-colors"
              >
                {SOCIAL_PROFILES.tiktok.label}
              </a>
            </div>
          </div>

          <nav aria-label="Learn">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#849D92]">Learn &amp; Harm Reduction</h2>
            <ul className="mt-3.5 space-y-2.5 text-sm">
              <li><a href="/guides/" className="text-[#B4C7BE] hover:text-[#34D399] hover:underline underline-offset-4">Evidence guides</a></li>
              <li><a href="/steroids/" className="text-[#B4C7BE] hover:text-[#34D399] hover:underline underline-offset-4">Steroid safety</a></li>
              <Link to="quiz">Myth or fact quiz</Link>
              <Link to="lab-results">Lab literacy (COA)</Link>
              <Link to="calculator">Reconstitution math reference</Link>
            </ul>
          </nav>

          <nav aria-label="Informational Pharmacy Directory">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#849D92]">Directory &amp; Cities</h2>
            <ul className="mt-3.5 space-y-2.5 text-sm">
              <li>
                <a
                  href="/shop/"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    navigateTo('shop');
                  }}
                  className="text-[#B4C7BE] hover:text-[#34D399] hover:underline underline-offset-4"
                >
                  Informational Pharmacy Directory
                </a>
              </li>
              <li>
                <a
                  href="/locations/"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    navigateTo('locations');
                  }}
                  className="text-[#B4C7BE] hover:text-[#34D399] hover:underline underline-offset-4"
                >
                  Nepal Locations (Tier 1–3)
                </a>
              </li>
              <li><a href="/shop/#wellness-supplements" className="text-[#B4C7BE] hover:text-[#34D399] hover:underline underline-offset-4">Legal Wellness Supplements</a></li>
              <li><a href="/terms/" className="text-[#B4C7BE] hover:text-[#34D399] hover:underline underline-offset-4">Policies &amp; Terms</a></li>
            </ul>
          </nav>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#849D92]">Contact</h2>
            <ul className="mt-3.5 space-y-2.5 text-sm text-[#B4C7BE]">
              <li><a href="mailto:peptidesnepal2026@gmail.com" className="hover:text-[#34D399] hover:underline underline-offset-4">peptidesnepal2026@gmail.com</a></li>
              <li><button type="button" onClick={() => navigateTo('contact')} className="hover:text-[#34D399] hover:underline underline-offset-4">Editorial corrections &amp; inquiries</button></li>
              <li className="text-xs text-[#849D92]">Lazimpat / Baluwatar, Kathmandu 44600, Nepal</li>
            </ul>
          </div>
        </div>

        <p className="mt-10 pt-6 border-t border-[#1C2823] text-xs leading-relaxed text-[#849D92] max-w-4xl">
          {DIRECTORY_DISCLAIMER.body}
        </p>

        <div className="mt-6 flex flex-col sm:flex-row justify-between gap-3 text-xs text-[#849D92]">
          <p>© {new Date().getFullYear()} Peptides Nepal · anabolicsnepal.store</p>
          <div className="flex gap-5">
            <a href="/privacy/" className="hover:text-[#F2F7F4] hover:underline">Privacy</a>
            <a href="/terms/" className="hover:text-[#F2F7F4] hover:underline">Terms</a>
            <button type="button" onClick={() => navigateTo('admin')} className="hover:text-[#F2F7F4] hover:underline">Admin</button>
          </div>
        </div>
      </div>
    </footer>
  );
};
