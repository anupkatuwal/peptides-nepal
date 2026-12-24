import React, { useEffect, useMemo } from 'react';
import { Product } from '../types';
import {
  AUTHOR_ID,
  CONTACT_EMAIL,
  CONTACT_PHONE,
  INSTAGRAM_URL,
  NEPAL_SERVICE_AREAS,
  ORG_ID,
  SITE_NAME,
  SITE_URL,
  WEBSITE_ID,
  absoluteAssetUrl,
  canonicalUrl,
} from '../lib/seo';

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

/** Organization + WebSite (with SearchAction) schema anchored to SITE_URL. */
export const OrganizationJsonLd: React.FC = () => {
  const data = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': ORG_ID,
          name: SITE_NAME,
          alternateName: 'Anabolics Nepal Store',
          url: `${SITE_URL}/`,
          logo: `${SITE_URL}/favicon.svg`,
          image: `${SITE_URL}/og-image.png`,
          description:
            'Evidence-backed peptide science guides and HPLC batch-verified supply across Nepal, serving Kathmandu, Lalitpur, Bhaktapur, Madhyapur Thimi, and Pokhara.',
          email: CONTACT_EMAIL,
          telephone: CONTACT_PHONE,
          founder: {
            '@type': 'Person',
            '@id': AUTHOR_ID,
            name: 'Anup Katuwal',
            url: `${SITE_URL}/about/`,
          },
          address: {
            '@type': 'PostalAddress',
            streetAddress: 'Lazimpat / Baluwatar Corridor',
            addressLocality: 'Kathmandu',
            postalCode: '44600',
            addressCountry: 'NP',
          },
          areaServed: NEPAL_SERVICE_AREAS.map((name) =>
            name === 'Nepal'
              ? { '@type': 'Country', name }
              : { '@type': 'City', name }
          ),
          contactPoint: [
            {
              '@type': 'ContactPoint',
              contactType: 'sales',
              telephone: CONTACT_PHONE,
              email: CONTACT_EMAIL,
              areaServed: 'NP',
              availableLanguage: ['en', 'ne'],
            },
          ],
          sameAs: [INSTAGRAM_URL],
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

/**
 * Product + Offer schema strictly synced to visibly rendered UI price (NPR),
 * stock availability, brand, HPLC purity, and batch number.
 * Deliberately omits aggregateRating/review since user ratings are not rendered on screen.
 */
export const ProductJsonLd: React.FC<{
  product: Product;
  renderedPriceNpr: number;
  selectedOptionLabel?: string;
}> = ({ product, renderedPriceNpr, selectedOptionLabel }) => {
  const data = useMemo(() => {
    const url = canonicalUrl(`/products/${product.slug}/`);
    const image = product.image && product.image.startsWith('/assets/products/')
      ? absoluteAssetUrl(product.image)
      : `${SITE_URL}/og-image.png`;

    const additionalProperty: Array<{ '@type': string; name: string; value: string }> = [
      { '@type': 'PropertyValue', name: 'HPLC Purity', value: `${product.purityPercent}%` },
      { '@type': 'PropertyValue', name: 'Batch Number', value: product.batchNumber },
    ];
    if (selectedOptionLabel) {
      additionalProperty.push({ '@type': 'PropertyValue', name: 'Selected Option', value: selectedOptionLabel });
    }
    if (product.casNumber) {
      additionalProperty.push({ '@type': 'PropertyValue', name: 'CAS Registry Number', value: product.casNumber });
    }
    if (product.molecularFormula) {
      additionalProperty.push({ '@type': 'PropertyValue', name: 'Molecular Formula', value: product.molecularFormula });
    }

    return {
      '@context': 'https://schema.org',
      '@type': 'Product',
      '@id': `${url}#product`,
      name: product.name,
      description: (product.description || product.shortDesc).slice(0, 500),
      image,
      sku: product.id,
      ...(product.brand ? { brand: { '@type': 'Brand', name: product.brand } } : {}),
      category: product.categoryLabel,
      additionalProperty,
      offers: {
        '@type': 'Offer',
        url,
        price: String(renderedPriceNpr),
        priceCurrency: 'NPR',
        availability: product.inStock
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
        itemCondition: 'https://schema.org/NewCondition',
        areaServed: NEPAL_SERVICE_AREAS.map((name) =>
          name === 'Nepal'
            ? { '@type': 'Country', name }
            : { '@type': 'City', name }
        ),
        seller: { '@id': ORG_ID },
        shippingDetails: {
          '@type': 'OfferShippingDetails',
          shippingRate: {
            '@type': 'MonetaryAmount',
            value: '7200',
            currency: 'NPR',
          },
          shippingDestination: {
            '@type': 'DefinedRegion',
            addressCountry: 'NP',
          },
          deliveryTime: {
            '@type': 'ShippingDeliveryTime',
            transitTime: {
              '@type': 'QuantitativeValue',
              minValue: 10,
              maxValue: 14,
              unitCode: 'DAY',
            },
          },
        },
      },
    };
  }, [product, renderedPriceNpr, selectedOptionLabel]);

  return <JsonLd id="product-offer" data={data} />;
};
