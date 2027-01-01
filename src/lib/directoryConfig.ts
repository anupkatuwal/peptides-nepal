// Informational Pharmacy Directory configuration, compliance notices, fake-UGL
// risk warnings, outbound pharmacy link resolver, and separated legal wellness
// supplement reference data.
//
// IMPORTANT: Never invent external pharmacy URLs, license numbers, or unverified
// medical claims. Outbound links default to verified official public regulatory
// verification portals (DDA Nepal, WHO, FDA) unless a vetted, licensed pharmacy
// URL is explicitly configured via VITE_AUTHORIZED_PHARMACY_URL.

import type { Product } from '../types';

const env = (typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string | undefined> }).env) || {};

export const DIRECTORY_TITLE = 'Informational Pharmacy Directory';

export const DIRECTORY_DISCLAIMER = {
  heading: 'Informational Pharmacy Directory Disclaimer',
  body: 'This website operates strictly as an educational reference and Informational Pharmacy Directory. Outbound links only point to licensed, authorized pharmacies or official public regulatory verification portals. We do not sell, dispense, or distribute prescription medications, peptides, controlled substances, or anabolic steroids, and this site offers no direct checkout or shopping cart for prescription drugs or peptides. All content aligns with public safety guidance from Nepal’s Department of Drug Administration (DDA), the US Food and Drug Administration (FDA), and the World Health Organization (WHO). Always consult a qualified, registered physician and verify pharmacy licensure before obtaining any medicine.',
  shortBody:
    'Informational Pharmacy Directory only — no direct checkout or cart for prescription medications or peptides. Outbound links point only to licensed, authorized pharmacies or official DDA/FDA/WHO public guidance. We do not sell or distribute controlled substances or anabolic steroids.',
  alignmentBadges: [
    'Nepal DDA Drugs Act 2035 Aligned',
    'FDA Public Guidance Aligned',
    'WHO SF Medical Products Guidance',
    'No Direct Sales of Controlled Substances or Steroids',
  ],
} as const;

export const FAKE_UGL_WARNING = {
  heading: 'Warning: Counterfeit & Underground Lab (UGL) Risks',
  summary:
    'Unverified underground labs (UGLs), informal social-media resellers, and unregulated cross-border imports frequently distribute counterfeit, contaminated, or misdosed products.',
  risks: [
    {
      label: 'Counterfeit & Wrong Active Ingredients',
      detail:
        'Independent laboratory surveys cited by WHO and clinical researchers routinely find vials containing no active peptide/hormone, substituted drugs, or wrong esters behind copied labels and scratch codes.',
    },
    {
      label: 'Contamination & Sterility Failures',
      detail:
        'Non-GMP underground manufacturing lacks validated cleanrooms, creating risks of bacterial endotoxins, microbial growth, heavy-metal residues, particulate matter, and injection-site abscesses or systemic infection.',
    },
    {
      label: 'Severe Misdosing & Heat Degradation',
      detail:
        'Under-dosed or dramatically over-dosed vials—and peptides degraded during unrefrigerated transit—can trigger unexpected hypoglycemia, cardiovascular strain, endocrine shutdown, or organ toxicity.',
    },
  ],
  actionNote:
    'Only verify and obtain approved prescription medicines through a licensed physician and a DDA-authorized pharmacy. Never buy injectables or prescription compounds from unverified social-media DMs or underground labs.',
} as const;

export const MEDICAL_REVIEW_METADATA = {
  reviewerPlaceholder: '[MANUAL VERIFICATION REQUIRED: Insert licensed Nepal physician or DDA-registered pharmacist reviewer name & NMC/NPC registration after clinical review]',
  sourceVerificationPlaceholder: '[MANUAL VERIFICATION REQUIRED: Confirm primary DDA Nepal gazette/registry citation, FDA/EMA labeling date, and WHO reference link before clinical sign-off]',
  disclaimer:
    'Educational and harm-reduction information only. Not medical advice, diagnosis, prescription, or treatment. Verify all clinical decisions with a registered healthcare professional.',
} as const;

export interface OutboundPharmacyLink {
  label: string;
  url: string;
  rel: 'noopener noreferrer nofollow' | 'noopener noreferrer nofollow sponsored';
  isSponsored: boolean;
  isOfficialRegulator: boolean;
  sourceName: string;
  verificationNote: string;
}

/**
 * Verified official public regulatory guidance & pharmacy-verification links.
 * Zero external commercial pharmacy URLs or license numbers are fabricated here.
 */
export const OFFICIAL_VERIFICATION_LINKS: OutboundPharmacyLink[] = [
  {
    label: 'Verify Pharmacy & Drug Registration (Nepal DDA)',
    url: 'https://www.dda.gov.np/',
    rel: 'noopener noreferrer nofollow',
    isSponsored: false,
    isOfficialRegulator: true,
    sourceName: 'Department of Drug Administration (DDA), Nepal',
    verificationNote: 'Official Nepal government regulator for licensed pharmacies and registered medicines.',
  },
  {
    label: 'WHO Substandard & Falsified Medical Products Guidance',
    url: 'https://www.who.int/health-topics/substandard-and-falsified-medical-products',
    rel: 'noopener noreferrer nofollow',
    isSponsored: false,
    isOfficialRegulator: true,
    sourceName: 'World Health Organization (WHO)',
    verificationNote: 'Public WHO guidance on counterfeit, contaminated, and substandard medical products.',
  },
  {
    label: 'FDA BeSafeRx: Verifying Licensed Online Pharmacies',
    url: 'https://www.fda.gov/drugs/quick-tips-buying-medicines-over-internet/besaferx-your-source-online-pharmacy-information',
    rel: 'noopener noreferrer nofollow',
    isSponsored: false,
    isOfficialRegulator: true,
    sourceName: 'US Food and Drug Administration (FDA)',
    verificationNote: 'Public FDA checklist for distinguishing licensed pharmacies from illegal sellers.',
  },
];

/**
 * Resolves the primary outbound link for a directory listing.
 * If an operator explicitly configures a vetted, licensed pharmacy URL via
 * VITE_AUTHORIZED_PHARMACY_URL (and optional VITE_AUTHORIZED_PHARMACY_SPONSORED=true),
 * that authorized link is returned with rel="noopener noreferrer nofollow" (or + sponsored).
 * Otherwise, safely falls back to Nepal's official DDA public verification portal
 * rather than inventing an external pharmacy URL.
 */
export function resolveOutboundPharmacyLink(product?: Pick<Product, 'name' | 'slug'>): OutboundPharmacyLink {
  const configuredUrl = (env.VITE_AUTHORIZED_PHARMACY_URL || '').trim();
  const configuredName = (env.VITE_AUTHORIZED_PHARMACY_NAME || 'Licensed Authorized Pharmacy Directory').trim();
  const isSponsored = (env.VITE_AUTHORIZED_PHARMACY_SPONSORED || '').toLowerCase() === 'true';

  if (configuredUrl && /^https:\/\//i.test(configuredUrl)) {
    return {
      label: product ? `Check Licensed Pharmacy Listing for ${product.name}` : `Visit ${configuredName}`,
      url: configuredUrl,
      rel: isSponsored ? 'noopener noreferrer nofollow sponsored' : 'noopener noreferrer nofollow',
      isSponsored,
      isOfficialRegulator: false,
      sourceName: configuredName,
      verificationNote: 'Configured authorized pharmacy destination. Verify active DDA license and valid prescription requirements on the pharmacy website.',
    };
  }

  return {
    ...OFFICIAL_VERIFICATION_LINKS[0],
    label: product
      ? `Verify Regulatory & Licensed Pharmacy Status (DDA Nepal)`
      : OFFICIAL_VERIFICATION_LINKS[0].label,
    verificationNote:
      'No commercial third-party pharmacy URL is hardcoded. Confirm product registration and licensed pharmacy status via Nepal DDA (dda.gov.np) or configure a manually verified DDA-licensed pharmacy URL via VITE_AUTHORIZED_PHARMACY_URL.',
  };
}

/**
 * Determines whether a catalogue entry is restricted to the Informational Pharmacy
 * Directory (no direct checkout or cart). Covers all prescription medications,
 * peptides, HGH, metabolic/GLP-1 compounds, secretagogues, anabolic/endocrine
 * compounds, and sterile injection supplies.
 */
const DIRECTORY_ONLY_CATEGORIES = new Set([
  'recovery',
  'hgh',
  'metabolic',
  'secretagogues',
  'longevity',
  'anabolic',
  'supplies',
]);

export function isDirectoryOnlyProduct(product: Pick<Product, 'category'>): boolean {
  return DIRECTORY_ONLY_CATEGORIES.has(product.category);
}

/**
 * Clearly separated legal wellness supplements section (protein, creatine,
 * vitamins, electrolytes). Strictly structure/function wording only — zero
 * disease-treatment, cure, or prevention claims.
 */
export interface LegalWellnessSupplement {
  id: string;
  category: 'Protein' | 'Creatine' | 'Vitamins' | 'Electrolytes';
  name: string;
  structureFunctionStatement: string;
  typicalFormat: string;
  qualityCheckTip: string;
}

export const LEGAL_WELLNESS_DISCLAIMER =
  'Structure/Function Notice: The general nutrition items below are non-prescription dietary supplements kept strictly separate from our Informational Pharmacy Directory and harm-reduction guides. These statements have not been evaluated by Nepal’s DDA or the US FDA. Dietary supplements are not intended to diagnose, treat, cure, or prevent any disease.';

export const LEGAL_WELLNESS_SUPPLEMENTS: LegalWellnessSupplement[] = [
  {
    id: 'wellness-protein',
    category: 'Protein',
    name: 'Whey & Plant Protein Powders',
    structureFunctionStatement:
      'Supports daily dietary protein intake, normal muscle protein synthesis, and post-exercise nutritional recovery as part of a balanced diet.',
    typicalFormat: 'Whey isolate, whey concentrate, or pea/rice plant protein blends',
    qualityCheckTip:
      'Look for third-party batch testing (e.g., Informed-Sport / NSF / independent heavy-metal & protein-content screening) and intact Nepal importer labels.',
  },
  {
    id: 'wellness-creatine',
    category: 'Creatine',
    name: 'Creatine Monohydrate',
    structureFunctionStatement:
      'Supports cellular ATP regeneration, muscular power output during short-duration high-intensity exercise, and normal lean mass maintenance alongside resistance training.',
    typicalFormat: 'Unflavored micronized creatine monohydrate (3–5 g daily dietary serving)',
    qualityCheckTip:
      'Choose single-ingredient creatine monohydrate without proprietary stimulant blends; verify sealed tamper-evident packaging.',
  },
  {
    id: 'wellness-vitamins',
    category: 'Vitamins',
    name: 'Essential Vitamins & Micronutrients (Vitamin D3, B-Complex, Magnesium)',
    structureFunctionStatement:
      'Supports normal bone mineralization, cellular energy metabolism, neuromuscular function, and everyday immune system maintenance when dietary intake is insufficient.',
    typicalFormat: 'Standard daily-value tablets, softgels, or capsules',
    qualityCheckTip:
      'Avoid megadose formulations unless directed by a clinician after bloodwork; check expiry dates and storage guidance.',
  },
  {
    id: 'wellness-electrolytes',
    category: 'Electrolytes',
    name: 'Electrolyte Hydration Mixes (Sodium, Potassium, Magnesium)',
    structureFunctionStatement:
      'Supports normal fluid balance, nerve-muscle signaling, and hydration replenishment during heavy sweating, endurance exercise, or hot Terai weather.',
    typicalFormat: 'Oral rehydration powder sachets or effervescent tablets',
    qualityCheckTip:
      'Check sodium and added-sugar content per serving, especially if you monitor blood pressure.',
  },
];

export const DIRECTORY_FAQS: Array<{ q: string; a: string }> = [
  {
    q: 'Does anabolicsnepal.store sell prescription medications, peptides, or anabolic steroids?',
    a: 'No. This website is an Informational Pharmacy Directory and harm-reduction publication. We do not sell, distribute, or process direct cart/checkout orders for prescription medications, peptides, controlled substances, or anabolic steroids.',
  },
  {
    q: 'Where do outbound pharmacy links on this directory point?',
    a: 'Outbound links only point to licensed, authorized pharmacies (when manually verified and configured) or official public regulatory verification resources such as Nepal’s Department of Drug Administration (DDA), WHO, and FDA guidance. All outbound links carry rel="noopener noreferrer nofollow" (and "sponsored" if ever paid).',
  },
  {
    q: 'Why are counterfeit and underground-lab (UGL) products dangerous?',
    a: 'Unregulated underground labs and informal social-media imports lack GMP manufacturing controls, leading to counterfeit labels, wrong active ingredients, bacterial or endotoxin contamination, heavy metals, and unpredictable misdosing.',
  },
  {
    q: 'How are legal wellness supplements handled on this site?',
    a: 'General wellness supplements (protein, creatine, vitamins, and electrolytes) are kept clearly separated from prescription/peptide directory listings and harm-reduction sections, described with structure/function wording only.',
  },
];
