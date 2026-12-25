import type { BlockData } from '@/lib/blocks/types';
import { getFieldValue } from '@/lib/blocks/types';

export default function BlogPostCardBlock({ data }: { data: BlockData }) {
  const title = getFieldValue(data, 'Title', '');
  const excerpt = getFieldValue(data, 'Excerpt', '');
  const image = getFieldValue(data, 'Image', '');
  const date = getFieldValue(data, 'Date', '');
  const author = getFieldValue(data, 'Author', '');
  const authorImage = getFieldValue(data, 'AuthorImage', '');
  const category = getFieldValue(data, 'Category', '');
  const readTime = getFieldValue(data, 'ReadTime', '5 min read');
  const url = getFieldValue(data, 'Url', '#');
  const bgColor = getFieldValue(data, 'BackgroundColor', '#ffffff');
  const textColor = getFieldValue(data, 'TextColor', '#111827');
  const categoryColor = getFieldValue(data, 'CategoryColor', '#3b82f6');

  return (
    <article
      style={{ backgroundColor: bgColor, color: textColor, borderRadius: '12px' }}
      className="flex flex-col overflow-hidden shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
    >
      {image && (
        <a href={url} className="block relative overflow-hidden aspect-video group">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          {category && (
            <span
              style={{ backgroundColor: categoryColor, color: '#fff' }}
              className="absolute top-3 left-3 text-xs font-semibold px-3 py-1 rounded-full"
            >
              {category}
            </span>
          )}
        </a>
      )}
      <div className="flex flex-col flex-1 p-5 gap-3">
        {!image && category && (
          <span
            style={{ backgroundColor: categoryColor, color: '#fff' }}
            className="self-start text-xs font-semibold px-3 py-1 rounded-full"
          >
            {category}
          </span>
        )}
        {title && (
          <a href={url}>
            <h3 className="font-bold text-xl leading-snug hover:opacity-80 transition-opacity">
              {title}
            </h3>
          </a>
        )}
        {excerpt && (
          <p className="text-sm opacity-70 leading-relaxed flex-1">{excerpt}</p>
        )}
        <div className="flex items-center gap-3 mt-auto pt-3 border-t border-gray-100">
          {authorImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={authorImage}
              alt={author}
              className="w-8 h-8 rounded-full object-cover flex-shrink-0"
            />
          ) : author ? (
            <div
              style={{ backgroundColor: categoryColor, color: '#fff' }}
              className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
            >
              {author.charAt(0).toUpperCase()}
            </div>
          ) : null}
          <div className="flex flex-col text-xs opacity-70">
            {author && <span className="font-medium">{author}</span>}
            <div className="flex gap-2">
              {date && <span>{date}</span>}
              {readTime && <span>· {readTime}</span>}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
