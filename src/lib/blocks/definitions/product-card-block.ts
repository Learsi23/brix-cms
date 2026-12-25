import { registerBlock } from '../registry';

registerBlock({
  type: 'ProductCardBlock',
  name: 'Product Card',
  category: 'Commerce',
  icon: 'fa-cart-shopping',
  description: 'Single product card with image gallery, sizes, colors, stock, rating, and add-to-cart. Can link to an existing product by ID or be defined manually.',
  // The first 11 names must match the getFieldValue(data, 'X') keys read in
  // components/blocks/ProductCardBlock.tsx exactly (PascalCase) — they were
  // previously camelCase, so editing this block through the form did nothing.
  // ButtonUrl was missing outright (no way to set the card's link at all).
  fieldsArray: [
    { name: 'ProductId', type: 'text', title: 'Product ID (from catalogue)', placeholder: 'Leave blank to define manually' },
    { name: 'Name', type: 'text', title: 'Product Name', placeholder: 'e.g. Blue T-Shirt' },
    { name: 'Description', type: 'richtext', title: 'Short Description' },
    { name: 'Price', type: 'text', title: 'Price', placeholder: 'e.g. 29.99' },
    { name: 'OriginalPrice', type: 'text', title: 'Original Price (crossed-out)', placeholder: 'e.g. 49.99' },
    { name: 'CurrencySymbol', type: 'text', title: 'Currency Symbol', defaultValue: '$' },
    { name: 'Image', type: 'image', title: 'Main Image' },
    { name: 'Badge', type: 'text', title: 'Badge Label (e.g. "Sale")', placeholder: 'New, Sale, Hot' },
    { name: 'ButtonText', type: 'text', title: 'Button Text', defaultValue: 'View Details' },
    { name: 'ButtonUrl', type: 'url', title: 'Button URL', placeholder: '/products/blue-t-shirt' },
    { name: 'AccentColor', type: 'color', title: 'Price and Button Color', defaultValue: '#2563eb' },
    { name: 'BackgroundColor', type: 'color', title: 'Card Background Color', defaultValue: '#ffffff' },
    // Not yet rendered by ProductCardBlock.tsx (kept for forward-compat with a
    // richer card / product detail view) — safe to leave blank.
    { name: 'longDescription', type: 'richtext', title: 'Full Description (HTML/Markdown)' },
    { name: 'stock', type: 'text', title: 'Stock Count', defaultValue: '999' },
    { name: 'imagesJson', type: 'richtext', title: 'Extra Images (JSON array)', placeholder: '["url1","url2"]' },
    { name: 'category', type: 'text', title: 'Category' },
    { name: 'tags', type: 'text', title: 'Tags (comma-separated)' },
    { name: 'sizes', type: 'text', title: 'Sizes (comma-separated)', placeholder: 'S, M, L, XL' },
    { name: 'colors', type: 'text', title: 'Colors (comma-separated)', placeholder: 'Red, Blue, Green' },
    { name: 'rating', type: 'text', title: 'Rating (0–5)', placeholder: '4.5' },
    { name: 'reviewCount', type: 'text', title: 'Review Count', placeholder: '128' },
    { name: 'showStock', type: 'select', title: 'Show Stock', options: [{ label: 'Yes', value: 'true' }, { label: 'No', value: 'false' }], defaultValue: 'true' },
    { name: 'showRating', type: 'select', title: 'Show Star Rating', options: [{ label: 'No', value: 'false' }, { label: 'Yes', value: 'true' }], defaultValue: 'false' },
    { name: 'isRestaurant', type: 'select', title: 'Restaurant Mode (redirect to /checkout)', options: [{ label: 'No', value: 'false' }, { label: 'Yes', value: 'true' }], defaultValue: 'false' },
  ],
});