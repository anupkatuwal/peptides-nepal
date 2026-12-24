// Shop catalogue grouping, aliases and search.
//
// The store's own `product.category` values stay exactly as they are (the
// admin dashboard, Firestore documents and the built product pages all depend
// on them). This module adds a second, coarser layer on top for the shop's
// filter pills, so the catalogue can be browsed by what a compound *is*
// rather than by the internal category name.

import { Product } from '../types';

export type CatalogGroupId =
  | 'all'
  | 'peptides'
  | 'anabolic-endocrine'
  | 'ancillaries'
  | 'sarms-ligands'
  | 'metabolic';

export interface CatalogGroup {
  id: CatalogGroupId;
  label: string;
  /** Shown under an empty group so the pill never looks broken. */
  emptyNote: string;
}

export const CATALOG_GROUPS: CatalogGroup[] = [
  {
    id: 'all',
    label: 'All',
    emptyNote: 'Nothing matches the current search.',
  },
  {
    id: 'peptides',
    label: 'Peptides',
    emptyNote: 'No peptides match the current search.',
  },
  {
    id: 'anabolic-endocrine',
    label: 'Anabolic/Endocrine',
    emptyNote:
      'Nothing listed in this group right now. Growth hormone and other endocrine items appear here when in stock.',
  },
  {
    id: 'ancillaries',
    label: 'Ancillaries',
    emptyNote:
      'No ancillaries listed right now. This covers bacteriostatic water, syringes and prep supplies.',
  },
  {
    id: 'sarms-ligands',
    label: 'SARMs/Ligands',
    emptyNote:
      'Nothing listed in this group. Ask on WhatsApp for live availability on receptor-ligand compounds.',
  },
  {
    id: 'metabolic',
    label: 'Metabolic',
    emptyNote:
      'No metabolic compounds match the current search. This covers the GLP-1 and GIP family.',
  },
];

// Internal `product.category` -> shop group. Categories that may be added to
// the catalogue later are mapped here too, so a new product lands in the right
// pill without another code change.
const CATEGORY_TO_GROUP: Record<string, CatalogGroupId> = {
  recovery: 'peptides',
  secretagogues: 'peptides',
  longevity: 'peptides',
  peptides: 'peptides',

  hgh: 'anabolic-endocrine',
  anabolic: 'anabolic-endocrine',
  endocrine: 'anabolic-endocrine',
  aas: 'anabolic-endocrine',

  supplies: 'ancillaries',
  ancillaries: 'ancillaries',
  serm: 'ancillaries',
  ai: 'ancillaries',

  sarms: 'sarms-ligands',
  ligands: 'sarms-ligands',

  metabolic: 'metabolic',
};

export const groupOf = (product: Pick<Product, 'category'>): CatalogGroupId =>
  CATEGORY_TO_GROUP[product.category] ?? 'peptides';

export const inGroup = (product: Pick<Product, 'category'>, group: CatalogGroupId): boolean =>
  group === 'all' || groupOf(product) === group;

export const groupCounts = (products: Pick<Product, 'category'>[]): Record<CatalogGroupId, number> => {
  const counts = {
    all: products.length,
    peptides: 0,
    'anabolic-endocrine': 0,
    ancillaries: 0,
    'sarms-ligands': 0,
    metabolic: 0,
  } as Record<CatalogGroupId, number>;
  for (const p of products) counts[groupOf(p)] += 1;
  return counts;
};

// ---------------------------------------------------------------------------
// Aliases and codes
// ---------------------------------------------------------------------------

// Shorthand and trade names people actually type, mapped to the text that
// appears in the listing. Searching "tb500" or "tb-500" finds TB-500; "reta"
// finds Retatrutide; "ghk" finds GHK-Cu.
const ALIASES: Record<string, string[]> = {
  'bpc-157': ['bpc157', 'bpc 157', 'body protection compound', 'pentadecapeptide'],
  'tb-500': ['tb500', 'tb 500', 'thymosin beta 4', 'thymosin beta-4', 'tb4'],
  'ghk-cu': ['ghkcu', 'ghk cu', 'ghk', 'copper peptide', 'copper tripeptide'],
  'cjc-1295': ['cjc1295', 'cjc 1295', 'cjc', 'mod grf', 'modified grf', 'grf 1-29'],
  ipamorelin: ['ipam', 'ipamorelin acetate'],
  'ghrp-2': ['ghrp2', 'ghrp 2', 'pralmorelin'],
  'ghrp-6': ['ghrp6', 'ghrp 6'],
  hexarelin: ['hex', 'examorelin'],
  tesamorelin: ['tesa', 'egrifta'],
  sermorelin: ['sermo', 'grf 1-29'],
  // Class-level terms ("growth hormone", "GLP-1", "GIP") are deliberately not
  // listed as synonyms: several compounds mention them, so treating them as
  // aliases made a search for "sema" return every Retatrutide listing.
  somatropin: ['hgh', 'rhgh', 'somatotropin'],
  semaglutide: ['sema', 'ozempic', 'wegovy'],
  tirzepatide: ['tirze', 'mounjaro', 'zepbound'],
  retatrutide: ['reta', 'ly3437943', 'triple agonist'],
  'aod-9604': ['aod9604', 'aod 9604', 'aod'],
  'mots-c': ['motsc', 'mots c'],
  'epithalon': ['epitalon', 'epithalamin'],
  'melanotan-2': ['mt2', 'mt-2', 'melanotan 2', 'melanotan ii'],
  'pt-141': ['pt141', 'pt 141', 'bremelanotide'],
  'hcg': ['chorionic gonadotropin', 'gonadotropin'],
  'bacteriostatic water': ['bac water', 'bacwater', 'bac-water', 'bw', 'diluent'],
};

/** Normalises text so "BPC 157", "bpc-157" and "bpc157" all reduce to one form. */
const normalise = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

/**
 * Every string a term may be matched against the start of: each word of the
 * listing, plus runs of up to three adjoining words joined together. The joined
 * runs are what let "bpc157" find "BPC-157", "tb500" find "TB-500" and
 * "137525510" find the CAS number "137525-51-0".
 *
 * Terms are matched against the START of these tokens rather than anywhere in
 * the text. That is deliberate: a plain substring search makes "reta" match
 * "se-creta-gogues", which buried Retatrutide under two dozen unrelated vials,
 * and "gh" match every "GHRP" listing.
 */
const tokenise = (text: string): string[] => {
  const words = text.split(/[^a-z0-9]+/i).filter(Boolean);
  const tokens: string[] = [...words];
  for (let i = 0; i < words.length; i += 1) {
    if (i + 1 < words.length) tokens.push(words[i] + words[i + 1]);
    if (i + 2 < words.length) tokens.push(words[i] + words[i + 1] + words[i + 2]);
  }
  return tokens;
};

/**
 * All the tokens a product can be found by: its own fields, plus the aliases of
 * every compound it actually names. An alias table entry is applied only when
 * one of its forms matches a whole token of the listing, never a fragment of
 * one.
 */
export const searchTokensFor = (product: Product): string[] => {
  const text = [
    product.name,
    product.slug,
    product.brand,
    product.scientificName,
    product.format,
    product.categoryLabel,
    product.batchNumber,
    product.casNumber,
    product.molecularFormula,
    product.sequence,
    product.shortDesc,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const tokens = tokenise(text);
  const present = new Set(tokens);

  const extra: string[] = [];
  for (const [key, forms] of Object.entries(ALIASES)) {
    const names = [key, ...forms];
    const named = names.some(name => present.has(normalise(name)));
    if (named) extra.push(...names.map(normalise));
  }

  return [...tokens, ...extra];
};

/** Kept for callers that want a plain string; tokens are what search uses. */
export const searchIndexFor = (product: Product): string =>
  searchTokensFor(product).join(' ');

/**
 * Matches a product against a free-text query across name, brand, scientific
 * name, format, batch ID, CAS number, molecular formula, sequence and the
 * alias table. Every whitespace-separated term must match the start of some
 * token, so "ipam" finds Ipamorelin and "reta" finds Retatrutide only.
 */
export const matchesQuery = (product: Product, query: string, tokens?: string[]): boolean => {
  const terms = query.split(/\s+/).map(normalise).filter(Boolean);
  if (terms.length === 0) return true;

  const list = tokens ?? searchTokensFor(product);
  return terms.every(term => list.some(token => token.startsWith(term)));
};

// ---------------------------------------------------------------------------
// Card and table fields
// ---------------------------------------------------------------------------

/** The code shown on the card: CAS number if known, otherwise the batch ID. */
export const productCode = (product: Product): { label: string; value: string } =>
  product.casNumber
    ? { label: 'CAS', value: product.casNumber }
    : { label: 'Batch', value: product.batchNumber };

/**
 * The storage line, shortened for a card. Falls back to a sensible default by
 * product type when the listing has no storage text.
 */
export const storageNote = (product: Product): string => {
  const text = product.storageInstructions?.trim();
  if (text) {
    const first = text.split(/(?<=\.)\s/)[0];
    return first.length > 90 ? `${first.slice(0, 87)}…` : first;
  }
  return product.category === 'supplies'
    ? 'Room temperature, away from light.'
    : 'Keep at 2–8 °C. Lyophilised vials tolerate room temperature in transit.';
};

/** Short temperature tag for the drawer, e.g. "2–8 °C". */
export const storageTemp = (product: Product): string => {
  const text = `${product.storageInstructions ?? ''}`;
  const range = text.match(/(-?\d+\s*°?\s*C\s*(?:to|–|-|—)\s*-?\d+\s*°?\s*C)/i);
  if (range) return range[1].replace(/\s+/g, ' ');
  const single = text.match(/(-?\d+\s*°\s*C)/i);
  if (single) return single[1].replace(/\s+/g, ' ');
  if (/freez/i.test(text)) return 'Below -18 °C';
  if (/room temp/i.test(text)) return 'Room temperature';
  return product.category === 'supplies' ? 'Room temperature' : '2–8 °C';
};

export type StockLevel = 'out' | 'low' | 'in';

export const stockLevel = (product: Product): StockLevel => {
  if (!product.inStock || product.stockCount <= 0) return 'out';
  return product.stockCount <= 5 ? 'low' : 'in';
};

export const stockLabel = (product: Product): string => {
  const level = stockLevel(product);
  if (level === 'out') return 'Out of stock';
  if (level === 'low') return `Low stock · ${product.stockCount} left`;
  return 'In stock';
};
