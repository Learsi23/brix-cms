// A starter site: pages, menu/footer and theme. Plain data, so a template is
// easy to copy and change. Checked by src/__tests__/prisma/templates.test.ts.
export interface TemplateBlock {
  type: string;
  data: Record<string, string>;
  children?: TemplateBlock[];
}

export interface TemplatePage {
  title: string;
  /** '' is the home page. */
  slug: string;
  description: string;
  /** Blog posts live at /blog/<slug> and stay out of the menu. */
  pageType?: 'standard' | 'blog';
  ogImage?: string;
  background?: string;
  blocks: TemplateBlock[];
}

export interface Template {
  siteName: string;
  /** true: a bare start, with a minimal footer. */
  placeholder?: boolean;
  colors: { background: string; text: string; footerBackground: string; footerText: string };
  theme: { palette: string[]; fontFamily: string };
  pages: TemplatePage[];
}

export const block = (type: string, data: Record<string, string>, children?: TemplateBlock[]): TemplateBlock =>
  ({ type, data, children });
