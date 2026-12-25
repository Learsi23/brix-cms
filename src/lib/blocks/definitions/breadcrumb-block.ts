import { registerBlock } from '../registry';

registerBlock({
  type: 'BreadcrumbBlock',
  name: 'Breadcrumb',
  category: 'Interactive',
  icon: 'fa-angle-right',
  description: 'Navigation trail showing the current page\'s position in the site hierarchy (Home / Parent / Current).',
  fields: {
    ShowHome: { type: 'bool', title: 'Show Home Link', defaultValue: 'true' },
    HomeLabel: { type: 'string', title: 'Home Label', defaultValue: 'Home' },
    Separator: { type: 'string', title: 'Separator', defaultValue: '/' },
    TextColor: { type: 'color', title: 'Text Color', defaultValue: '#6b7280' },
    LinkColor: { type: 'color', title: 'Link Color', defaultValue: '#374151' },
    ActiveColor: { type: 'color', title: 'Current Page Color', defaultValue: '#111827' },
    BackgroundColor: { type: 'color', title: 'Background Color', defaultValue: 'transparent' },
    FontSize: { type: 'string', title: 'Font Size', placeholder: 'e.g. 0.85rem', defaultValue: '0.85rem' },
  },
});
