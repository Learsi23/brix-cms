import Link from 'next/link';
import { getFieldValue } from '@/lib/blocks/types';
import type { BlockData } from '@/lib/blocks/types';
import type { BreadcrumbEntry } from '@/lib/page-utils';

export default function BreadcrumbBlock({ data, trail }: { data: BlockData; trail: BreadcrumbEntry[] }) {
  const showHome = getFieldValue(data, 'ShowHome', 'true') === 'true';
  const homeLabel = getFieldValue(data, 'HomeLabel', 'Home');
  const separator = getFieldValue(data, 'Separator', '/');
  const textColor = getFieldValue(data, 'TextColor', '#6b7280');
  const linkColor = getFieldValue(data, 'LinkColor', '#374151');
  const activeColor = getFieldValue(data, 'ActiveColor', '#111827');
  const bgColor = getFieldValue(data, 'BackgroundColor', 'transparent');
  const fontSize = getFieldValue(data, 'FontSize', '0.85rem');

  const items = showHome
    ? [{ title: homeLabel, path: '/' }, ...trail.filter(t => t.path !== '/')]
    : trail;

  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Breadcrumb"
      style={{ backgroundColor: bgColor, padding: '0.75rem 1.5rem', fontSize }}
    >
      <ol style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem', margin: 0, padding: 0, listStyle: 'none' }}>
        {items.map((item, i) => {
          const isLast = i === items.length - 1;
          return (
            <li key={item.path + i} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              {i > 0 && <span style={{ color: textColor }}>{separator}</span>}
              {isLast ? (
                <span style={{ color: activeColor, fontWeight: 600 }}>{item.title}</span>
              ) : (
                <Link href={item.path} style={{ color: linkColor, textDecoration: 'none' }}>
                  {item.title}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
