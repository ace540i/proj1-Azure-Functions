export interface ORDSResponse {
  items: Record<string, string | number | boolean>[];
  hasMore: boolean;
  limit: number;
  offset: number;
  count: number; // number of elements in the current page (not total)
  links: ORDSLink[];
}

export interface ORDSLink {
  rel: 'self' | 'edit' | 'describedby' | 'first' | 'next';
  href: string;
}
