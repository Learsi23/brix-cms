import { registerBlock } from '../registry';

registerBlock({
  type: 'SearchBlock',
  name: 'Site Search',
  category: 'Interactive',
  icon: 'fa-search',
  description: 'Live search box over your published pages — type to see matching results with a link.',
  fields: {
    Placeholder: { type: 'string', title: 'Placeholder', defaultValue: 'Search…' },
    NoResultsText: { type: 'string', title: 'No Results Text', defaultValue: 'No results found.' },
    BackgroundColor: { type: 'color', title: 'Section Background', defaultValue: 'transparent' },
    InputBackgroundColor: { type: 'color', title: 'Input Background', defaultValue: '#ffffff' },
    TextColor: { type: 'color', title: 'Text Color', defaultValue: '#111827' },
    AccentColor: { type: 'color', title: 'Accent Color', defaultValue: '#10b981' },
    MaxWidth: { type: 'string', title: 'Max Width', placeholder: 'e.g. 500px', defaultValue: '500px' },
  },
});
