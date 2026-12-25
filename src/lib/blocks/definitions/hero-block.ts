import { registerBlock } from '../registry';

// Field names/keys here must match the getFieldValue(data, 'X') calls in
// components/blocks/HeroBlock.tsx exactly (PascalCase) — the editor form and the
// renderer read the same jsonData, so a mismatch means edits silently do nothing.
registerBlock({
  type: 'HeroBlock',
  name: 'Hero Section',
  category: 'Content',
  icon: 'fa-bullhorn',
  description: 'Full-page main banner with background image, title, subtitle, overlay and CTA button.',
  fields: {
    Title: { type: 'string', title: 'Title', placeholder: 'Write the title' },
    TitleColor: { type: 'color', title: 'Title Color', defaultValue: '#ffffff' },
    TitleSize: { type: 'string', title: 'Title Size', placeholder: 'e.g. 3.5rem or 64px', defaultValue: '3.5rem' },
    Subtitle: { type: 'string', title: 'Subtitle' },
    SubtitleColor: { type: 'color', title: 'Subtitle Color', defaultValue: '#e2e8f0' },
    SubtitleSize: { type: 'string', title: 'Subtitle Size', placeholder: 'e.g. 1.2rem or 20px', defaultValue: '1.2rem' },
    Description: { type: 'textarea', title: 'Description', placeholder: 'Optional extra line below the subtitle' },
    Background: { type: 'image', title: 'Background Image' },
    BackgroundColor: { type: 'color', title: 'Background Color', defaultValue: '#0f172a' },
    BackgroundSize: {
      type: 'select', title: 'Background Size',
      options: [{ value: 'cover', label: 'Cover' }, { value: 'contain', label: 'Contain' }, { value: 'auto', label: 'Auto' }],
      defaultValue: 'cover',
    },
    BackgroundPosition: { type: 'string', title: 'Background Position', placeholder: 'e.g. top center', defaultValue: 'top center' },
    OverlayColor: { type: 'color', title: 'Overlay Color', defaultValue: '#000000' },
    OverlayOpacity: { type: 'string', title: 'Overlay Opacity (0-1)', placeholder: 'e.g. 0.45', defaultValue: '0.45' },
    Height: {
      type: 'select', title: 'Height',
      options: [
        { value: 'compact', label: 'Compact' },
        { value: 'half-screen', label: 'Half screen' },
        { value: 'full-screen', label: 'Full screen' },
      ],
      defaultValue: 'half-screen',
    },
    TextAlign: {
      type: 'select', title: 'Text Alignment',
      options: [{ value: 'left', label: 'Left' }, { value: 'center', label: 'Center' }, { value: 'right', label: 'Right' }],
      defaultValue: 'center',
    },
    ButtonText: { type: 'string', title: 'Button Text' },
    ButtonUrl: { type: 'url', title: 'Button URL', defaultValue: '#' },
    ButtonColor: { type: 'color', title: 'Button Color', defaultValue: '#3b82f6' },
    ButtonTextColor: { type: 'color', title: 'Button Text Color', defaultValue: '#ffffff' },
  },
});
