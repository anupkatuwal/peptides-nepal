// Content types for the education site. Nothing here describes a product, a
// price, an order or a customer: this site sells nothing.

export interface GuideFact {
  label: string;
  text: string;
}

export interface GuideSource {
  title: string;
  url: string;
}

export interface GuideSection {
  heading: string;
  paragraphs: string[];
}

export interface GuideFaq {
  q: string;
  a: string;
}

export interface GuideItem {
  id: string;
  slug?: string; // fixed URL part for /guides/<slug>/ (never change once published)
  name: string;
  aka: string;
  status: 'Approved' | 'In trials' | 'Not approved';
  badge: string;
  facts: GuideFact[];
  sources: GuideSource[];
  dopingStatus?: string;
  nepalRegulatoryStatus?: string;
  summary?: string;
  sections?: GuideSection[];
  faq?: GuideFaq[];
}

export interface QuizQuestion {
  id: string;
  statement: string;
  answer: 'myth' | 'fact';
  explanation: string;
  reference: string;
}
