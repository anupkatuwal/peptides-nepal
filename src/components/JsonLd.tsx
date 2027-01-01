import React, { useEffect, useMemo } from 'react';
import { Product } from '../types';
import {
  AUTHOR_ID,
  CONTACT_EMAIL,
  CONTACT_PHONE,
  ORG_ID,
  SITE_NAME,
  SITE_URL,
  WEBSITE_ID,
  absoluteAssetUrl,
  canonicalUrl,
} from '../lib/seo';
import { ORGANIZATION_AREA_SERVED } from '../lib/locations';
import { SOCIAL_SAME_AS } from '../lib/socialUtm';
import { DIRECTORY_DISCLAIMER, MEDICAL_REVIEW_METADATA } from '../lib/directoryConfig';

interface JsonLdProps {
  id: string;
  data: Record<string, unknown>;
}

/**
 * Safely mounts a JSON-LD <script> element into document.head and removes it on unmount,
 * preventing duplicate or stale schema blocks across SPA view transitions.
 */
export const JsonLd: React.FC<JsonLdProps> = ({ id, data }) => {
  const serialized = useMemo(
    () => JSON.stringify(data).replace(/</g, '\\u003c'),
    [data]
  );

  useEffect(() => {
    const selector = `script[type="application/ld+json"][data-seo-id="${id}"]`;
    let script = document.head.querySelector(selector) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-seo-id', id);
      document.head.appendChild(script);
    }
    script.textContent = serialized;

    return () => {
      script?.remove();
    };
  }, [id, serialized]);

  return null;
};

/** Organization (Nepal Tier 1–3 areaServed + social entity graph) + WebSite schema anchored to SITE_URL. */
export const OrganizationJsonLd: React.FC = () => {
  const data = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': ORG_ID,
          name: SITE_NAME,
          alternateName: ['Anabolics Nepal Store', 'Peptides Anabolic Nepal'],
          url: `${SITE_URL}/`,
          logo: `${SITE_URL}/favicon.svg`,
          image: `${SITE_URL}/og-image.png`,
          description:
            'Evidence-backed peptide science, steroid harm-reduction education, and Informational Pharmacy Directory aligned with Nepal DDA, FDA, and WHO public guidance.',
          email: CONTACT_EMAIL,
          telephone: CONTACT_PHONE,
          address: {
            '@type': 'PostalAddress',
            streetAddress: 'Lazimpat / Baluwatar Corridor',
            addressLocality: 'Kathmandu',
            postalCode: '44600',
            addressCountry: 'NP',
          },
          areaServed: ORGANIZATION_AREA_SERVED,
          contactPoint: [
            {
              '@type': 'ContactPoint',
              contactType: 'customer support',
              telephone: CONTACT_PHONE,
              email: CONTACT_EMAIL,
              areaServed: 'NP',
              availableLanguage: ['en', 'ne'],
            },
          ],
          sameAs: SOCIAL_SAME_AS,
        },
        {
          '@type': 'WebSite',
          '@id': WEBSITE_ID,
          url: `${SITE_URL}/`,
          name: SITE_NAME,
          inLanguage: 'en',
          publisher: { '@id': ORG_ID },
          potentialAction: {
            '@type': 'SearchAction',
            target: {
              '@type': 'EntryPoint',
              urlTemplate: `${SITE_URL}/shop/?q={search_term_string}`,
            },
            'query-input': 'required name=search_term_string',
          },
        },
      ],
    }),
    []
  );

  return <JsonLd id="organization-website" data={data} />;
};

export interface BreadcrumbItem {
  name: string;
  path: string;
}

/** BreadcrumbList schema synced to the visible page trail. */
export const BreadcrumbJsonLd: React.FC<{ items: BreadcrumbItem[] }> = ({ items }) => {
  const data = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items.map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name,
        item: canonicalUrl(item.path),
      })),
    }),
    [items]
  );

  return <JsonLd id="breadcrumb" data={data} />;
};

export interface CollectionItemEntry {
  name: string;
  path: string;
  description?: string;
}

/** CollectionPage + ItemList schema synced strictly to the visibly rendered list. */
export const CollectionPageJsonLd: React.FC<{
  id?: string;
  name: string;
  description: string;
  path: string;
  items: CollectionItemEntry[];
}> = ({ id = 'collection-page', name, description, path, items }) => {
  const data = useMemo(() => {
    const url = canonicalUrl(path);
    return {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      '@id': `${url}#collection`,
      url,
      name,
      description,
      inLanguage: 'en',
      isPartOf: { '@id': WEBSITE_ID },
      publisher: { '@id': ORG_ID },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: items.length,
        itemListElement: items.map((entry, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: entry.name,
          url: canonicalUrl(entry.path),
          ...(entry.description ? { description: entry.description } : {}),
        })),
      },
    };
  }, [name, description, path, items]);

  return <JsonLd id={id} data={data} />;
};

/** FAQPage JSON-LD synced to visibly rendered questions and answers. */
export const FaqPageJsonLd: React.FC<{
  id?: string;
  path: string;
  faqs: Array<{ q: string; a: string }>;
}> = ({ id = 'faq-page', path, faqs }) => {
  const data = useMemo(() => {
    const url = canonicalUrl(path);
    return {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      url,
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: f.a,
        },
      })),
    };
  }, [path, faqs]);

  if (!faqs.length) return null;
  return <JsonLd id={id} data={data} />;
};

/**
 * MedicalWebPage + Article schema for harm-reduction, directory, and localized hub pages,
 * carrying explicit medical disclaimers and clearly marked manual-verification placeholders.
 */
export const MedicalWebPageJsonLd: React.FC<{
  id?: string;
  path: string;
  headline: string;
  description: string;
  aboutName?: string;
  dateModified?: string;
}> = ({ id = 'medical-webpage', path, headline, description, aboutName, dateModified = '2027-01-01' }) => {
  const data = useMemo(() => {
    const url = canonicalUrl(path);
    return {
      '@context': 'https://schema.org',
      '@type': ['MedicalWebPage', 'Article'],
      '@id': `${url}#medical-article`,
      url,
      mainEntityOfPage: url,
      headline,
      name: headline,
      description,
      inLanguage: 'en',
      image: `${SITE_URL}/og-image.png`,
      dateModified,
      lastReviewed: dateModified,
      medicalAudience: { '@type': 'PeopleAudience', geographicArea: { '@type': 'Country', name: 'Nepal' } },
      ...(aboutName ? { about: { '@type': 'Thing', name: aboutName } } : {}),
      author: {
        '@type': 'Organization',
        '@id': AUTHOR_ID,
        name: 'Peptides Nepal Editorial Team',
        url: `${SITE_URL}/about/`,
      },
      reviewedBy: {
        '@type': 'Person',
        name: MEDICAL_REVIEW_METADATA.reviewerPlaceholder,
      },
      citation: [
        {
          '@type': 'CreativeWork',
          name: 'Department of Drug Administration (DDA), Nepal',
          url: 'https://www.dda.gov.np/',
        },
        {
          '@type': 'CreativeWork',
          name: 'WHO Substandard and Falsified Medical Products Guidance',
          url: 'https://www.who.int/health-topics/substandard-and-falsified-medical-products',
        },
        {
          '@type': 'CreativeWork',
          name: 'US FDA BeSafeRx Pharmacy Verification Guidance',
          url: 'https://www.fda.gov/drugs/quick-tips-buying-medicines-over-internet/besaferx-your-source-online-pharmacy-information',
        },
        {
          '@type': 'CreativeWork',
          name: MEDICAL_REVIEW_METADATA.sourceVerificationPlaceholder,
        },
      ],
      publishingPrinciples: `${SITE_URL}/about/`,
      usageInfo: DIRECTORY_DISCLAIMER.shortBody,
      publisher: { '@id': ORG_ID },
      isPartOf: { '@id': WEBSITE_ID },
    };
  }, [path, headline, description, aboutName, dateModified]);

  return <JsonLd id={id} data={data} />;
};

/**
 * Informational directory entry schema (MedicalWebPage + Article + FAQPage).
 * Intentionally avoids commercial Product/Offer checkout markup for prescription
 * medications and peptides, keeping the site framed as an Informational Pharmacy Directory.
 */
export const ProductJsonLd: React.FC<{
  product: Product;
  renderedPriceNpr?: number;
  selectedOptionLabel?: string;
}> = ({ product, selectedOptionLabel }) => {
  const data = useMemo(() => {
    const url = canonicalUrl(`/products/${product.slug}/`);
    const image = product.image && product.image.startsWith('/assets/products/')
      ? absoluteAssetUrl(product.image)
      : `${SITE_URL}/og-image.png`;

    const faqs = [
      {
        q: `Can I buy ${product.name} directly on anabolicsnepal.store?`,
        a: 'No. This listing is part of our Informational Pharmacy Directory. We do not offer direct cart or checkout for prescription medications, peptides, or controlled substances. Verify licensed pharmacy status through Nepal DDA (dda.gov.np) and consult a registered physician.',
      },
      {
        q: `What counterfeit or underground-lab (UGL) risks apply to ${product.name}?`,
        a: 'Unregulated underground labs and informal social-media imports carry high risks of counterfeit packaging, wrong active ingredients, bacterial or endotoxin contamination, and inaccurate dosing.',
      },
    ];

    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': ['MedicalWebPage', 'Article'],
          '@id': `${url}#directory-entry`,
          url,
          mainEntityOfPage: url,
          headline: `${product.name} — Informational Pharmacy Directory Entry`,
          name: `${product.name} — Informational Pharmacy Directory Entry`,
          description: `${(product.description || product.shortDesc).slice(0, 320)} Educational directory entry only; no direct sales.`.slice(0, 450),
          image,
          inLanguage: 'en',
          about: {
            '@type': 'Thing',
            name: product.name,
            alternateName: [product.scientificName, selectedOptionLabel].filter(Boolean),
          },
          author: {
            '@type': 'Organization',
            '@id': AUTHOR_ID,
            name: 'Peptides Nepal Editorial Team',
            url: `${SITE_URL}/about/`,
          },
          reviewedBy: {
            '@type': 'Person',
            name: MEDICAL_REVIEW_METADATA.reviewerPlaceholder,
          },
          citation: [
            {
              '@type': 'CreativeWork',
              name: 'Department of Drug Administration (DDA), Nepal',
              url: 'https://www.dda.gov.np/',
            },
            {
              '@type': 'CreativeWork',
              name: 'WHO Substandard and Falsified Medical Products Guidance',
              url: 'https://www.who.int/health-topics/substandard-and-falsified-medical-products',
            },
            {
              '@type': 'CreativeWork',
              name: MEDICAL_REVIEW_METADATA.sourceVerificationPlaceholder,
            },
          ],
          usageInfo: DIRECTORY_DISCLAIMER.shortBody,
          publisher: { '@id': ORG_ID },
          isPartOf: { '@id': `${SITE_URL}/shop/#collection` },
        },
        {
          '@type': 'FAQPage',
          '@id': `${url}#faq`,
          mainEntity: faqs.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        },
      ],
    };
  }, [product, selectedOptionLabel]);

  return <JsonLd id="directory-entry-schema" data={data} />;
};
