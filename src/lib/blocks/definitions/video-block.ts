import { registerBlock } from '../registry';

registerBlock({
  type: 'VideoBlock',
  name: 'Video',
  category: 'Media',
  icon: 'fa-play-circle',
  description: 'Embedded YouTube or Vimeo video. Only requires the public URL of the video.',
  // Names here must match the getFieldValue(data, 'X') keys read in
  // components/blocks/VideoBlock.tsx exactly (PascalCase) — they were previously
  // camelCase, so editing this block through the form did nothing at all.
  fieldsArray: [
    { name: 'VideoUrl', type: 'url', title: 'YouTube or Vimeo URL', placeholder: 'https://www.youtube.com/watch?v=...' },
    { name: 'AspectRatio', type: 'text', title: 'Aspect Ratio', placeholder: '16/9 | 4/3 | 1/1', defaultValue: '16/9' },
    { name: 'MaxWidth', type: 'text', title: 'Max Width', placeholder: 'e.g. 900px, 100%', defaultValue: '900px' },
    { name: 'Title', type: 'text', title: 'Title (above video)' },
    { name: 'TitleColor', type: 'color', title: 'Title Color', defaultValue: '#111827' },
    { name: 'Subtitle', type: 'text', title: 'Subtitle / Description' },
    { name: 'SubtitleColor', type: 'color', title: 'Subtitle Color', defaultValue: '#6b7280' },
    { name: 'TextAlign', type: 'select', title: 'Text Alignment', options: [{ label: 'Left', value: 'left' }, { label: 'Center', value: 'center' }, { label: 'Right', value: 'right' }], defaultValue: 'center' },
    { name: 'BackgroundColor', type: 'color', title: 'Section Background', defaultValue: 'transparent' },
    { name: 'PaddingY', type: 'text', title: 'Vertical Padding', defaultValue: '2rem' },
  ],
});
