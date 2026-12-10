export interface ContentPage {
  path: string;
  kind: 'guide' | 'training';
  slug?: string;
  title: string;
  h1: string;
  description: string;
  summary?: string;
  body: [string, string[]][];
  faq?: [string, string][];
  related?: string[];
}
export interface StaticPage { path: string; title: string; description: string; h1: string; intro?: string }
export const SITE_URL: string;
export const SITE_NAME: string;
export const GUIDE_PAGES: ContentPage[];
export const TRAINING_PAGES: ContentPage[];
export const CONTENT_PAGES: ContentPage[];
export const STATIC_PAGES: StaticPage[];
