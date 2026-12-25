import { registerBlock } from '../registry';

registerBlock({
  type: 'BlogListBlock',
  name: 'Blog List',
  category: 'Content',
  icon: 'fa-newspaper',
  description: 'Grid of blog post cards. Lists your published Blog pages by itself, newest first.',
  fields: {
    Title: { type: 'string', title: 'Section Title', defaultValue: 'Latest Posts' },
    PostsJson: { type: 'textarea', title: 'Your own list (JSON, optional)', description: 'Leave empty to show your Blog pages.', placeholder: '[{"title":"Post","slug":"post","image":"/img.jpg","excerpt":"...","date":"2024-01-01","author":"John"}]' },
    MaxPosts: { type: 'string', title: 'How many posts', placeholder: 'Empty = all' },
    Columns: {
      type: 'select', title: 'Columns',
      options: [{ value: '2', label: '2 Columns' }, { value: '3', label: '3 Columns' }],
      defaultValue: '3',
    },
    ShowImage: {
      type: 'select', title: 'Show Image',
      options: [{ value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }],
      defaultValue: 'true',
    },
    ShowDate: {
      type: 'select', title: 'Show Date',
      options: [{ value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }],
      defaultValue: 'true',
    },
    ShowAuthor: {
      type: 'select', title: 'Show Author',
      options: [{ value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }],
      defaultValue: 'true',
    },
    BackgroundColor: { type: 'color', title: 'Section Background', defaultValue: '#f9fafb' },
    CardColor: { type: 'color', title: 'Card Background', defaultValue: '#ffffff' },
    TextColor: { type: 'color', title: 'Text Color', defaultValue: '#111827' },
    ButtonText: { type: 'string', title: 'Card Button Text', defaultValue: 'Read More' },
    ButtonColor: { type: 'color', title: 'Button Color', defaultValue: '#3b82f6' },
    UrlPrefix: { type: 'string', title: 'URL Prefix', defaultValue: '/blog' },
  },
});
