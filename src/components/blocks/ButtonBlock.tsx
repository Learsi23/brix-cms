import { getFieldValue } from '@/lib/blocks/types';
import type { BlockData } from '@/lib/blocks/types';

// Unified button — replaces ButtonLinkBlock + EmailButtonBlock
// Supports: url, mailto, tel, anchor (#section)
export default function ButtonBlock({ data }: { data: BlockData }) {
  const type = getFieldValue(data, 'Type', 'url');
  const label = getFieldValue(data, 'Label', 'Click here');
  const value = getFieldValue(data, 'Value', '#');
  const subject = getFieldValue(data, 'Subject');
  const body = getFieldValue(data, 'Body');
  const newTab = getFieldValue(data, 'NewTab', 'false') === 'true';
  const bgColor = getFieldValue(data, 'BackgroundColor', '#10b981');
  const hoverColor = getFieldValue(data, 'HoverColor', '#059669');
  const textColor = getFieldValue(data, 'TextColor', '#ffffff');
  const borderRadius = getFieldValue(data, 'BorderRadius', '8px');
  const border = getFieldValue(data, 'Border');
  const width = getFieldValue(data, 'Width', 'auto');
  const padding = getFieldValue(data, 'Padding', '12px 24px');
  const position = getFieldValue(data, 'Position', 'center');

  const alignMap: Record<string, string> = { left: 'flex-start', center: 'center', right: 'flex-end' };

  let href = value;
  if (type === 'mailto') {
    const params = new URLSearchParams();
    if (subject) params.set('subject', subject);
    if (body) params.set('body', body);
    href = `mailto:${value}${params.toString() ? '?' + params.toString() : ''}`;
  } else if (type === 'tel') {
    href = `tel:${value}`;
  } else if (type === 'anchor') {
    href = `#${value}`;
  }

  return (
    <div style={{ display: 'flex', justifyContent: alignMap[position] ?? 'center', margin: '1rem 0' }}>
      <a
        href={href}
        target={type === 'url' && newTab ? '_blank' : undefined}
        rel={type === 'url' && newTab ? 'noopener noreferrer' : undefined}
        style={{
          backgroundColor: bgColor,
          color: textColor,
          borderRadius,
          border: border || undefined,
          width,
          padding,
          display: 'inline-block',
          textAlign: 'center',
          fontWeight: 'bold',
          textDecoration: 'none',
          transition: 'background-color 0.2s',
        }}
        onMouseEnter={e => (e.currentTarget.style.backgroundColor = hoverColor)}
        onMouseLeave={e => (e.currentTarget.style.backgroundColor = bgColor)}
      >
        {label}
      </a>
    </div>
  );
}
