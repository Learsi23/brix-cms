// Blog post page — fetches Pages with pageType='blog' (blog posts are just Pages
// tagged as blog, edited with the same block editor as any other page).
// Delegates block rendering to the same BlockRenderer used by the CMS catch-all route.
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/db';
import { siteUrl } from '@/lib/site-url';
import BlockRenderer from '@/components/blocks/BlockRenderer';
import type { BlockData } from '@/lib/blocks/types';
import { getBreadcrumbTrail, getBlogPosts } from '@/lib/page-utils';
import type { Metadata } from 'next';
import Link from 'next/link';

interface Props {
  params: Promise<{ slug: string }>;
}

async function getPost(slug: string) {
  let page = await prisma.page.findFirst({
    where: { slug, pageType: 'blog', isPublished: true },
    include: { blocks: { orderBy: { sortOrder: 'asc' } } },
  });
  if (!page) {
    page = await prisma.page.findFirst({
      where: { slug, isPublished: true },
      include: { blocks: { orderBy: { sortOrder: 'asc' } } },
    });
  }
  return page;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await prisma.page.findFirst({
    where: { slug, isPublished: true },
    select: { title: true, description: true, ogImage: true, metaKeywords: true },
  });

  const baseUrl = siteUrl();

  return {
    metadataBase: baseUrl ? new URL(baseUrl) : undefined,
    alternates: baseUrl ? { canonical: `${baseUrl}/blog/${slug}` } : undefined,
    title: page?.title ?? 'Blog',
    description: page?.description ?? '',
    keywords: page?.metaKeywords || undefined,
    openGraph: {
      title: page?.title ?? 'Blog',
      description: page?.description ?? '',
      url: baseUrl && `${baseUrl}/blog/${slug}`,
      type: 'article',
      images: page?.ogImage ? [{ url: page.ogImage }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title: page?.title ?? 'Blog',
      description: page?.description ?? '',
      images: page?.ogImage ? [page.ogImage] : [],
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const page = await getPost(slug);

  if (!page) return notFound();

  const rootBlocks = page.blocks.filter(b => !b.parentId);
  const childrenByParent = page.blocks
    .filter(b => b.parentId)
    .reduce<Record<string, typeof page.blocks>>((acc, b) => {
      if (!acc[b.parentId!]) acc[b.parentId!] = [];
      acc[b.parentId!].push(b);
      return acc;
    }, {});

  const pageSettings = page.jsonData ? JSON.parse(page.jsonData) : {};
  const bgColor = pageSettings.BackgroundColor?.Value ?? '#ffffff';

  const hasBreadcrumb = page.blocks.some(b => b.type === 'BreadcrumbBlock');
  const breadcrumb = hasBreadcrumb ? await getBreadcrumbTrail(page) : undefined;
  const posts = page.blocks.some(b => b.type === 'BlogListBlock') ? await getBlogPosts() : undefined;

  return (
    <article>
      {/* Blog meta header */}
      <div className="bg-white border-b border-gray-100 py-6">
        <div className="max-w-3xl mx-auto px-4">
          <nav className="text-sm text-gray-400 mb-3">
            <Link href="/" className="hover:text-gray-600 transition">Home</Link>
            <span className="mx-2">/</span>
            <Link href="/blog" className="hover:text-gray-600 transition">Blog</Link>
            <span className="mx-2">/</span>
            <span className="text-gray-700">{page.title}</span>
          </nav>
          <h1 className="text-3xl font-bold text-gray-900">{page.title}</h1>
          {page.description && (
            <p className="text-gray-500 mt-2 text-base">{page.description}</p>
          )}
          <p className="text-xs text-gray-400 mt-3">
            Published {new Date(page.publishedAt ?? page.createdAt).toLocaleDateString('en-US', {
              year: 'numeric', month: 'long', day: 'numeric',
            })}
          </p>
        </div>
      </div>

      {/* Page blocks */}
      <div className="min-h-screen" style={{ backgroundColor: bgColor }}>
        {rootBlocks.map(block => {
          const data: BlockData = block.jsonData ? JSON.parse(block.jsonData) : {};
          const children = childrenByParent[block.id] ?? [];
          return (
            <div key={block.id}>
              <BlockRenderer
                type={block.type}
                data={data}
                blocks={children.map(c => ({
                  id: c.id,
                  type: c.type,
                  jsonData: c.jsonData,
                }))}
                breadcrumb={breadcrumb}
                posts={posts}
              />
            </div>
          );
        })}
      </div>
    </article>
  );
}
