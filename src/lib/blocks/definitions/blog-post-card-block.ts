import { registerBlock } from '../registry';

registerBlock({
  type: 'BlogPostCardBlock',
  name: 'Blog Post Card',
  category: 'Content',
  icon: 'fa-newspaper',
  description: 'Single blog post card with image, category badge, title, excerpt, and author footer.',
  fields: {
    Title: { type: 'string', title: 'Post Title' },
    Excerpt: { type: 'string', title: 'Excerpt' },
    Image: { type: 'image', title: 'Featured Image' },
    Date: { type: 'string', title: 'Date', placeholder: '2024-01-15' },
    Author: { type: 'string', title: 'Author Name' },
    AuthorImage: { type: 'image', title: 'Author Avatar' },
    Category: { type: 'string', title: 'Category' },
    ReadTime: { type: 'string', title: 'Read Time', defaultValue: '5 min read' },
    Url: { type: 'url', title: 'Post URL' },
    BackgroundColor: { type: 'color', title: 'Card Background', defaultValue: '#ffffff' },
    TextColor: { type: 'color', title: 'Text Color', defaultValue: '#111827' },
    CategoryColor: { type: 'color', title: 'Category Badge Color', defaultValue: '#3b82f6' },
  },
});
