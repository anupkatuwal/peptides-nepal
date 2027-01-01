// Shared Nepal Tier 1–3 city metadata and localized educational / harm-reduction
// guidance for /locations/ and Organization JSON-LD areaServed.
//
// Plain JS-compatible exports so scripts/build-learn.mjs and scripts/build-products.mjs
// can load this module directly via Vite SSR alongside the React app.
//
// NOTE: No external pharmacy URLs or license numbers are invented here. Visitors
// are directed to verify pharmacy licensing directly with Nepal's Department of
// Drug Administration (DDA).

export type CityTier = 1 | 2 | 3;

export interface CityLocation {
  slug: string;
  name: string;
  alternateName?: string;
  province: string;
  tier: CityTier;
  tierLabel: string;
  climateNote: string;
  pharmacyGuidance: string;
  harmReductionNote: string;
  bloodworkContext: string;
  localFaq: {
    q: string;
    a: string;
  };
}

export const NEPAL_CITY_TIERS: { tier: CityTier; label: string; summary: string }[] = [
  {
    tier: 1,
    label: 'Tier 1 — Kathmandu Valley Core',
    summary:
      'Kathmandu, Lalitpur (Patan), Bhaktapur, and Madhyapur Thimi: dense hospital/clinic networks, DDA central oversight, and primary clinical diagnostic laboratories.',
  },
  {
    tier: 2,
    label: 'Tier 2 — Major Regional Hubs',
    summary:
      'Pokhara, Bharatpur (Chitwan), Biratnagar, Butwal, and Birgunj: major provincial medical centers with distinct hill vs. Terai heat and cold-chain considerations.',
  },
  {
    tier: 3,
    label: 'Tier 3 — Provincial & Border Centers',
    summary:
      'Dharan, Itahari, Hetauda, Janakpur, Nepalgunj, Bhairahawa, Birtamode, and Dhangadhi: regional hubs where verifying DDA licensing and avoiding unverified cross-border imports is especially critical.',
  },
];

export const NEPAL_LOCATIONS: CityLocation[] = [
  // ── Tier 1 ───────────────────────────────────────────────────────────────
  {
    slug: 'kathmandu',
    name: 'Kathmandu',
    province: 'Bagmati Province',
    tier: 1,
    tierLabel: 'Tier 1 — Kathmandu Valley Core',
    climateNote:
      'Moderate valley temperatures (10–30 °C) still require refrigerated 2–8 °C handling for licensed temperature-sensitive biologics; summer transit without insulated cooling degrades fragile peptide chains.',
    pharmacyGuidance:
      'Verify that any dispensing pharmacy displays an active Department of Drug Administration (DDA) retail registration certificate and requires a Nepal Medical Council (NMC)-registered doctor’s prescription for scheduled medicines.',
    harmReductionNote:
      'Informal gym-counter and social-media vial offers are concentrated in urban fitness corridors. Never assume a scratch code or hologram proves sterility or accurate dosing.',
    bloodworkContext:
      'Kathmandu hosts major tertiary hospitals and NPHL-referenced diagnostic laboratories where clinicians can order baseline CBC/hematocrit, fasting lipids, liver enzymes (ALT/AST), HbA1c, and endocrine panels.',
    localFaq: {
      q: 'How can Kathmandu residents verify whether a pharmacy or medicine is authorized in Nepal?',
      a: 'Ask the pharmacy to show its current DDA registration certificate and verify product registration through Nepal’s Department of Drug Administration (dda.gov.np) before purchasing any prescription drug.',
    },
  },
  {
    slug: 'lalitpur-patan',
    name: 'Lalitpur',
    alternateName: 'Patan',
    province: 'Bagmati Province',
    tier: 1,
    tierLabel: 'Tier 1 — Kathmandu Valley Core',
    climateNote:
      'Shares Kathmandu Valley ambient swings; licensed hospital pharmacies in Patan and surrounding wards maintain monitored refrigerator logs for approved prescription injectables.',
    pharmacyGuidance:
      'Use hospital-affiliated or DDA-registered community pharmacies in Lalitpur/Patan and keep original printed tax invoices and batch numbers for pharmacovigilance traceability.',
    harmReductionNote:
      'Avoid "cash-on-delivery" peptide or steroid drops arranged through unverified Instagram or Telegram accounts; unlabelled vials carry bacterial contamination and misdosing risks.',
    bloodworkContext:
      'Lalitpur/Patan provides direct access to accredited hospital laboratories and endocrinology outpatient departments for confidential pre- and post-use safety monitoring.',
    localFaq: {
      q: 'Does anabolicsnepal.store sell or deliver prescription peptides in Lalitpur (Patan)?',
      a: 'No. This site operates strictly as an informational pharmacy directory and harm-reduction resource. We do not sell, dispense, or deliver prescription medications, peptides, or controlled substances.',
    },
  },
  {
    slug: 'bhaktapur',
    name: 'Bhaktapur',
    province: 'Bagmati Province',
    tier: 1,
    tierLabel: 'Tier 1 — Kathmandu Valley Core',
    climateNote:
      'Cooler valley mornings and warm afternoons mean uninsulated courier parcels left in transit hubs can still exceed 25 °C; licensed medical cold-chain storage is mandatory for approved biologics.',
    pharmacyGuidance:
      'Obtain prescription-only endocrine or metabolic therapies solely through DDA-licensed pharmacies in Bhaktapur or nearby Valley hospital pharmacies with a valid NMC prescription.',
    harmReductionNote:
      'Do not rely on informal gym advice for hormone suppression or recovery protocols. Speak openly with a physician if you experience blood pressure spikes, chest pain, or mood changes.',
    bloodworkContext:
      'Routine blood pressure checks and standard metabolic/hematology panels are accessible locally in Bhaktapur, with specialist cardiology and endocrinology referrals available across the Valley.',
    localFaq: {
      q: 'Where can Bhaktapur gym-goers find non-judgmental health monitoring guidance?',
      a: 'See our Steroid Safety and Peptide Evidence Guides for evidence-based checklists of blood tests (hematocrit, lipids, liver panel, blood pressure) to discuss with a registered doctor in Bhaktapur.',
    },
  },
  {
    slug: 'madhyapur-thimi',
    name: 'Madhyapur Thimi',
    province: 'Bagmati Province',
    tier: 1,
    tierLabel: 'Tier 1 — Kathmandu Valley Core',
    climateNote:
      'Located along the Araniko Highway corridor connecting Kathmandu and Bhaktapur; any approved cold-chain medicine requires verified pharmacy refrigeration rather than standard parcel shipping.',
    pharmacyGuidance:
      'Confirm that local pharmacies along the Thimi–Bhaktapur corridor hold valid DDA registration and provide intact manufacturer packaging with batch and expiry dates.',
    harmReductionNote:
      'Counterfeit vials frequently reuse well-known foreign brand names with altered lot numbers. Always check regulatory approval status before trusting marketing claims.',
    bloodworkContext:
      'Residents of Madhyapur Thimi have convenient access to local diagnostic clinics and Valley referral hospitals for periodic liver, kidney, and cardiovascular risk screening.',
    localFaq: {
      q: 'Are legal wellness supplements like protein or creatine regulated differently from prescription peptides in Madhyapur Thimi?',
      a: 'Yes. Standard dietary nutrition products (whey/plant protein, creatine monohydrate, vitamins, electrolytes) are non-prescription wellness supplements and are kept strictly separate from our prescription/peptide informational directory.',
    },
  },

  // ── Tier 2 ───────────────────────────────────────────────────────────────
  {
    slug: 'pokhara',
    name: 'Pokhara',
    province: 'Gandaki Province',
    tier: 2,
    tierLabel: 'Tier 2 — Major Regional Hubs',
    climateNote:
      'High monsoon humidity and highway transit times from Kathmandu increase moisture and heat exposure for unverified mail-order vials; licensed hospital pharmacies maintain controlled storage.',
    pharmacyGuidance:
      'In Pokhara, confirm DDA pharmacy registration and consult an NMC-licensed physician before using any approved metabolic or endocrine medicine.',
    harmReductionNote:
      'Tourist and fitness hubs often see unverified "research chemical" offers. Remember that BPC-157, TB-500, and similar unapproved peptides are not licensed medicines and are banned by WADA in sport.',
    bloodworkContext:
      'Pokhara’s teaching hospitals and private diagnostic labs offer full blood count, lipid profile, liver function, and hormone assays for clinician-guided monitoring.',
    localFaq: {
      q: 'What should athletes in Pokhara check before taking any peptide or performance supplement?',
      a: 'Check both DDA registration status and the current WADA Prohibited List. Many peptides (including BPC-157, TB-500, CJC-1295, and ipamorelin) are prohibited at all times in tested sport.',
    },
  },
  {
    slug: 'bharatpur-chitwan',
    name: 'Bharatpur',
    alternateName: 'Chitwan',
    province: 'Bagmati Province',
    tier: 2,
    tierLabel: 'Tier 2 — Major Regional Hubs',
    climateNote:
      'Inner-Terai summer temperatures routinely surpass 35–40 °C, which rapidly degrades unrefrigerated peptides and increases microbial growth risk in multi-dose vials.',
    pharmacyGuidance:
      'Bharatpur is a major medical city; always use DDA-licensed hospital or retail pharmacies with backup power for cold-chain refrigeration and insist on an itemized receipt.',
    harmReductionNote:
      'Heat-damaged or underground-lab injectables can cause sterile abscesses, bacterial infections, or unpredictable potency. Never inject cloudy or particulate solutions.',
    bloodworkContext:
      'Major medical colleges and diagnostic centers in Bharatpur/Chitwan provide comprehensive hematology, hepatic, renal, and endocrine testing under medical supervision.',
    localFaq: {
      q: 'Why does Chitwan’s climate matter for temperature-sensitive medicines?',
      a: 'High ambient heat in Bharatpur/Chitwan degrades biologic and peptide stability quickly outside validated 2–8 °C pharmacy refrigeration, making unverified courier parcels especially risky.',
    },
  },
  {
    slug: 'biratnagar',
    name: 'Biratnagar',
    province: 'Koshi Province',
    tier: 2,
    tierLabel: 'Tier 2 — Major Regional Hubs',
    climateNote:
      'Hot, humid eastern Terai summers (35–40 °C+) demand strict generator-backed pharmacy refrigeration for any licensed temperature-sensitive therapy.',
    pharmacyGuidance:
      'Because Biratnagar sits near an active cross-border trade corridor, verify that every prescription medicine carries valid Nepal DDA import/registration authorization rather than informal border stock.',
    harmReductionNote:
      'Unverified cross-border vials and counterfeit anabolic steroids are a documented public health hazard (WHO SF medical products guidance) with frequent mislabeling and heavy-metal or bacterial contamination.',
    bloodworkContext:
      'Biratnagar’s tertiary hospitals and pathology labs can run baseline cardiovascular, liver, kidney, and endocrine monitoring panels ordered by a licensed clinician.',
    localFaq: {
      q: 'How can Biratnagar residents spot counterfeit or underground-lab (UGL) products?',
      a: 'Red flags include missing DDA registration, sales via DMs without a prescription, misspelled packaging, absent batch traceability, and claims of "cure-all" healing. Consult a licensed pharmacist or physician.',
    },
  },
  {
    slug: 'butwal',
    name: 'Butwal',
    province: 'Lumbini Province',
    tier: 2,
    tierLabel: 'Tier 2 — Major Regional Hubs',
    climateNote:
      'Foothill-to-Terai transition heat in Butwal makes unmonitored parcel transit unsuitable for licensed biologics; verify cold-chain integrity directly at a licensed pharmacy counter.',
    pharmacyGuidance:
      'Use DDA-registered pharmacies in Butwal with a valid prescription from an NMC-registered doctor; avoid informal resellers promising unregulated "import" vials.',
    harmReductionNote:
      'If someone is already using anabolic steroids or unapproved peptides, non-judgmental medical checkups (blood pressure, hematocrit, lipids, liver enzymes) are far safer than self-treating side effects.',
    bloodworkContext:
      'Zonal hospital services and accredited diagnostic centers in Butwal support routine laboratory panels and blood-pressure tracking.',
    localFaq: {
      q: 'Does Peptides Nepal have a physical storefront or pharmacy counter in Butwal?',
      a: 'No. Peptides Nepal (anabolicsnepal.store) is an educational publication and informational directory only; we do not operate a pharmacy or sell controlled substances in Butwal or elsewhere.',
    },
  },
  {
    slug: 'birgunj',
    name: 'Birgunj',
    province: 'Madhesh Province',
    tier: 2,
    tierLabel: 'Tier 2 — Major Regional Hubs',
    climateNote:
      'Intense Terai heat and humidity make unrefrigerated handling hazardous for any biologic or reconstituted liquid; only licensed medical cold storage preserves stability.',
    pharmacyGuidance:
      'As Nepal’s largest border customs gateway, Birgunj sees high transit volume—verify DDA registration and licensed pharmacist dispensing rather than informal border-market purchases.',
    harmReductionNote:
      'WHO and FDA alerts highlight high counterfeit rates in unregulated performance-enhancing injectables sold outside licensed supply chains, including wrong active ingredients or zero active compound.',
    bloodworkContext:
      'Regional hospitals and diagnostic laboratories in Birgunj offer CBC, lipid, hepatic, and renal blood tests to help clinicians detect silent cardiovascular or liver strain early.',
    localFaq: {
      q: 'What guidance applies to importing prescription medicines through border cities like Birgunj?',
      a: 'Under Nepal’s Drugs Act 2035, medicines must be registered with the DDA before commercial import or sale. Personal medical exceptions require valid prescriptions and regulatory compliance—consult a licensed doctor or hospital pharmacy.',
    },
  },

  // ── Tier 3 ───────────────────────────────────────────────────────────────
  {
    slug: 'dharan',
    name: 'Dharan',
    province: 'Koshi Province',
    tier: 3,
    tierLabel: 'Tier 3 — Provincial & Border Centers',
    climateNote:
      'Warm foothill climate with seasonal rains requires dry, temperature-controlled storage for licensed medicines and verified pharmacy dispensing.',
    pharmacyGuidance:
      'Dharan benefits from major teaching-hospital clinical infrastructure—use hospital-affiliated or DDA-licensed pharmacies with valid prescriptions for any regulated medicine.',
    harmReductionNote:
      'Student and athletic communities should verify anti-doping rules (WADA) and avoid unverified gym-brokered vials that lack independent sterility assurance.',
    bloodworkContext:
      'Teaching-hospital laboratories in Dharan provide high-standard endocrine, metabolic, and cardiovascular diagnostic panels.',
    localFaq: {
      q: 'Where should Dharan residents go for evidence-based advice on endocrine or metabolic medicines?',
      a: 'Consult an endocrinologist or internal medicine physician at a licensed hospital or clinic in Dharan and review our PubMed-cited evidence guides before asking questions at your appointment.',
    },
  },
  {
    slug: 'itahari',
    name: 'Itahari',
    province: 'Koshi Province',
    tier: 3,
    tierLabel: 'Tier 3 — Provincial & Border Centers',
    climateNote:
      'Warm eastern Terai conditions along the East-West Highway corridor expose non-refrigerated parcels to extreme heat during transit.',
    pharmacyGuidance:
      'Verify DDA licensing at local retail pharmacies in Itahari or use nearby specialist hospital pharmacies in Dharan/Biratnagar for regulated prescription therapies.',
    harmReductionNote:
      'Never rely on seller-supplied PDFs alone as proof of safety; underground lab products frequently fail independent testing for dosage accuracy and sterility.',
    bloodworkContext:
      'Local pathology clinics in Itahari and nearby Koshi Province referral centers can perform routine CBC, liver, kidney, and lipid checks.',
    localFaq: {
      q: 'Can Itahari residents use this website to order prescription drugs online?',
      a: 'No. We do not offer checkout, cart ordering, or direct sales of prescription medications, peptides, or controlled substances. Our directory is strictly informational.',
    },
  },
  {
    slug: 'hetauda',
    name: 'Hetauda',
    province: 'Bagmati Province',
    tier: 3,
    tierLabel: 'Tier 3 — Provincial & Border Centers',
    climateNote:
      'Warm inner-Terai valley climate along the Tribhuvan/East-West highway junction means uninsulated transport quickly exceeds safe medicine storage limits.',
    pharmacyGuidance:
      'Verify DDA registration on site at Hetauda pharmacies and ensure any prescription medicine is dispensed only against a registered physician’s prescription.',
    harmReductionNote:
      'Unregulated oral and injectable performance compounds carry severe liver, blood-pressure, and hormone-suppression risks—read our harm-reduction blood-test guide before making any decisions.',
    bloodworkContext:
      'Provincial hospital facilities and licensed diagnostic labs in Hetauda can monitor blood pressure, hematocrit, liver enzymes, and fasting lipids.',
    localFaq: {
      q: 'What warning signs require urgent medical care after using an unregulated injectable?',
      a: 'Seek immediate hospital evaluation for spreading redness, warmth, swelling, fever, chest pain, severe shortness of breath, yellowing of eyes/skin, or sudden severe headache.',
    },
  },
  {
    slug: 'janakpur',
    name: 'Janakpur',
    province: 'Madhesh Province',
    tier: 3,
    tierLabel: 'Tier 3 — Provincial & Border Centers',
    climateNote:
      'Hot, humid Madhesh summers (often above 38 °C) accelerate chemical degradation and contamination risk in improperly stored vials.',
    pharmacyGuidance:
      'Use only DDA-licensed pharmacies in Janakpur with documented cold storage and valid pharmacist oversight; avoid informal social-media or cross-border sellers.',
    harmReductionNote:
      'Counterfeit medicines often mimic legitimate packaging while containing incorrect doses or toxic solvents. Align with WHO and DDA safety practices by sourcing exclusively via licensed channels.',
    bloodworkContext:
      'Provincial hospital and licensed pathology labs in Janakpur support routine blood pressure, blood glucose, lipid, and liver monitoring.',
    localFaq: {
      q: 'Are unapproved peptides like BPC-157 registered with Nepal’s DDA in Janakpur or nationwide?',
      a: 'No. Unapproved experimental peptides such as BPC-157, TB-500, and retatrutide are not approved medicines by the DDA, US FDA, or EMA anywhere in Nepal.',
    },
  },
  {
    slug: 'nepalgunj',
    name: 'Nepalgunj',
    province: 'Lumbini Province',
    tier: 3,
    tierLabel: 'Tier 3 — Provincial & Border Centers',
    climateNote:
      'One of Nepal’s hottest western Terai cities (summer highs exceeding 40 °C); uncooled transit rapidly ruins temperature-sensitive pharmaceuticals.',
    pharmacyGuidance:
      'Verify DDA licensing and cold-chain storage at Nepalgunj’s teaching hospitals and licensed pharmacies; do not buy unregulated injectables from informal cross-border channels.',
    harmReductionNote:
      'High heat plus unsterile underground-lab vials dramatically elevates infection and degradation hazards. Prioritize clinician-supervised care and verified pharmaceuticals.',
    bloodworkContext:
      'Regional referral hospitals and diagnostic labs in Nepalgunj provide complete blood counts, lipid profiles, hepatic panels, and endocrine testing.',
    localFaq: {
      q: 'Why does the directory include a fake-UGL warning for cities like Nepalgunj?',
      a: 'Underground labs (UGLs) operate without Good Manufacturing Practice (GMP) inspection, sterility testing, or DDA oversight—leading to misdosed, counterfeit, or contaminated vials.',
    },
  },
  {
    slug: 'bhairahawa',
    name: 'Bhairahawa',
    alternateName: 'Siddharthanagar',
    province: 'Lumbini Province',
    tier: 3,
    tierLabel: 'Tier 3 — Provincial & Border Centers',
    climateNote:
      'Hot western Terai summers require strict 2–8 °C pharmacy refrigeration for licensed biologics; ambient transit is not safe for temperature-sensitive products.',
    pharmacyGuidance:
      'In Bhairahawa (Siddharthanagar), rely on DDA-registered retail or medical-college pharmacies and verify valid prescriptions rather than informal cross-border purchases.',
    harmReductionNote:
      'Misdosed or substituted compounds from unverified sources can cause unexpected hormone suppression, cardiovascular strain, or severe allergic reactions.',
    bloodworkContext:
      'Medical-college and diagnostic laboratories in Bhairahawa offer routine safety panels to track hematocrit, lipids, liver function, and kidney markers.',
    localFaq: {
      q: 'How do I check if a pharmacy in Bhairahawa is legally licensed?',
      a: 'Look for a visible, current Nepal Department of Drug Administration (DDA) registration certificate displayed at the pharmacy and consult dda.gov.np for public guidance.',
    },
  },
  {
    slug: 'birtamode',
    name: 'Birtamode',
    province: 'Koshi Province',
    tier: 3,
    tierLabel: 'Tier 3 — Provincial & Border Centers',
    climateNote:
      'Humid subtropical Jhapa climate with heavy monsoon rainfall requires moisture-sealed, temperature-controlled licensed pharmacy storage.',
    pharmacyGuidance:
      'Use DDA-registered pharmacies and specialist hospital clinics in Birtamode/Jhapa, ensuring every prescription drug is backed by an NMC-registered doctor’s prescription.',
    harmReductionNote:
      'Avoid social-media "transformation stacks" or unlabelled vials; evidence-based nutrition (protein, creatine, electrolytes, vitamins) and medical care are safer foundations.',
    bloodworkContext:
      'Major hospitals and diagnostic centers in Birtamode offer accessible hematology, liver, renal, and metabolic blood testing.',
    localFaq: {
      q: 'Where can Birtamode readers check PubMed-backed peptide facts without sales pressure?',
      a: 'Browse our Peptide Evidence Guides (/guides/) and Steroid Safety hub (/steroids/), which cite primary PubMed, FDA, WADA, and NHS/Endocrine Society sources without selling medicines.',
    },
  },
  {
    slug: 'dhangadhi',
    name: 'Dhangadhi',
    province: 'Sudurpashchim Province',
    tier: 3,
    tierLabel: 'Tier 3 — Provincial & Border Centers',
    climateNote:
      'Far-western Terai summers regularly reach 40 °C+, making long-distance unrefrigerated shipping incompatible with temperature-sensitive medical products.',
    pharmacyGuidance:
      'In Dhangadhi, confirm DDA pharmacy licensing and consult qualified local physicians at provincial or private hospitals for any prescription therapy.',
    harmReductionNote:
      'Distance from central hubs can tempt buyers toward unverified online resellers; prioritize DDA/FDA/WHO-aligned licensed care and avoid underground-lab injectables.',
    bloodworkContext:
      'Provincial hospital services and diagnostic laboratories in Dhangadhi provide blood pressure monitoring, CBC, lipid profiles, and liver/kidney function panels.',
    localFaq: {
      q: 'How can Dhangadhi visitors report an error or suggest a verified public health resource?',
      a: 'Email peptidesnepal2026@gmail.com with the page URL and primary official source (DDA, WHO, FDA, or peer-reviewed study). We review and update pages transparently.',
    },
  },
];

/** AreaServed list for Organization JSON-LD covering Country Nepal + all Tier 1–3 cities. */
export const ORGANIZATION_AREA_SERVED = [
  { '@type': 'Country', name: 'Nepal' },
  ...NEPAL_LOCATIONS.map((loc) => ({
    '@type': 'City',
    name: loc.alternateName ? `${loc.name} (${loc.alternateName})` : loc.name,
    ...(loc.alternateName ? { alternateName: loc.alternateName } : {}),
    containedInPlace: {
      '@type': 'AdministrativeArea',
      name: loc.province,
      containedInPlace: { '@type': 'Country', name: 'Nepal' },
    },
  })),
];
