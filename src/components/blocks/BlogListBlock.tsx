import type { BlockData } from '@/lib/blocks/types';
import { getFieldValue } from '@/lib/blocks/types';
import type { BlogPost } from '@/lib/page-utils';

export default function BlogListBlock({ data, blogPages = [] }: { data: BlockData; blogPages?: BlogPost[] }) {
  const title = getFieldValue(data, 'Title', 'Latest Posts');
  const postsJson = getFieldValue(data, 'PostsJson', '[]');
  const columns = getFieldValue(data, 'Columns', '3');
  const showImage = getFieldValue(data, 'ShowImage', 'true') === 'true';
  const showDate = getFieldValue(data, 'ShowDate', 'true') === 'true';
  const showAuthor = getFieldValue(data, 'ShowAuthor', 'true') === 'true';
  const bgColor = getFieldValue(data, 'BackgroundColor', '#f9fafb');
  const cardColor = getFieldValue(data, 'CardColor', '#ffffff');
  const textColor = getFieldValue(data, 'TextColor', '#111827');
  const btnText = getFieldValue(data, 'ButtonText', 'Read More');
  const btnColor = getFieldValue(data, 'ButtonColor', '#3b82f6');
  const urlPrefix = getFieldValue(data, 'UrlPrefix', '/blog');

  // A list written by hand wins; without one, the site's own blog pages are shown.
  let posts: BlogPost[] = [];
  try {
    const written = JSON.parse(postsJson);
    if (Array.isArray(written)) posts = written;
  } catch { /* not valid JSON: treat it as empty */ }
  if (posts.length === 0) posts = blogPages;
  const maxPosts = parseInt(getFieldValue(data, 'MaxPosts', ''), 10);
  if (maxPosts > 0) posts = posts.slice(0, maxPosts);

  const colClass = columns === '2' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <section style={{ backgroundColor: bgColor }} className="py-12 px-6">
      <div className="max-w-6xl mx-auto">
        {title && (
          <h2 style={{ color: textColor }} className="text-3xl font-bold mb-8 text-center">
            {title}
          </h2>
        )}
        {posts.length === 0 ? (
          <p style={{ color: textColor }} className="text-center opacity-60">
            No posts yet. Create a page of type Blog and publish it.
          </p>
        ) : (
          <div className={`grid ${colClass} gap-6`}>
            {posts.map((post, i) => (
              <a
                key={i}
                href={`${urlPrefix}/${post.slug}`}
                style={{ backgroundColor: cardColor, color: textColor, borderRadius: '12px' }}
                className="flex flex-col overflow-hidden shadow-sm border border-gray-100 hover:shadow-md transition-shadow group"
              >
                {showImage && post.image && (
                  <div className="relative overflow-hidden aspect-video">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={post.image}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                )}
                <div className="flex flex-col flex-1 p-5 gap-3">
                  <h3 className="font-bold text-lg leading-snug">{post.title}</h3>
                  {post.excerpt && (
                    <p className="text-sm opacity-70 leading-relaxed flex-1">{post.excerpt}</p>
                  )}
                  <div className="flex items-center justify-between mt-auto pt-3 border-t border-gray-100">
                    <div className="text-xs opacity-60 flex gap-3">
                      {showDate && post.date && <span>{post.date}</span>}
                      {showAuthor && post.author && <span>{post.author}</span>}
                    </div>
                    <span
                      style={{ backgroundColor: btnColor, color: '#fff' }}
                      className="text-xs font-semibold px-3 py-1 rounded-full"
                    >
                      {btnText}
                    </span>
                  </div>
                </div>
              </a>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
