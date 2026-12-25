import { block, type Template } from './types';

const SAND = '#FAF6F0', INK = '#2A2723', MUTED = '#5F5850', GREEN = '#3F6153';
const img = (name: string) => `/images/templates/shop/${name}.svg`;

// Brix has no checkout: the button leads to the contact form, where the visitor orders.
const product = (image: string, name: string, price: string, text: string, badge = '') => block('ProductCardBlock', {
  Image: img(image), Name: name, Price: price, CurrencySymbol: '€', Description: text, Badge: badge,
  ButtonText: 'Order', ButtonUrl: '/contact', AccentColor: GREEN,
});

const products = [
  product('mug', 'Moss mug', '24', 'Stoneware, 30 cl. Dishwasher safe.', 'New'),
  product('vase', 'Terra vase', '48', 'Turned by hand. No two are the same.'),
  product('candle', 'Evening candle', '19', 'Soy wax and cedar. Burns for 40 hours.'),
  product('tote', 'Market tote', '22', 'Heavy cotton, printed by hand.'),
  product('notebook', 'Field notebook', '16', '160 blank pages that lie flat.'),
  product('lamp', 'Bedside lamp', '89', 'Oak foot and linen shade.'),
];

export const shop: Template = {
  siteName: 'Fern & Clay',
  colors: { background: SAND, text: INK, footerBackground: '#24403A', footerText: '#E8EFEA' },
  theme: { palette: [GREEN, '#C98263', '#F2E3C2', SAND, '#7F9C8B', INK], fontFamily: 'Poppins' },
  pages: [
    {
      title: 'Home', slug: '', description: 'Handmade things for a calm home.', background: SAND, ogImage: img('hero'),
      blocks: [
        block('HeroBlock', {
          Title: 'Made for calm homes', TitleColor: INK, TitleSize: 'clamp(2.25rem, 5vw, 3rem)',
          Subtitle: 'Small batches and natural materials.', SubtitleColor: MUTED,
          Background: img('hero'), BackgroundColor: '#EFE7DB', BackgroundPosition: 'right center', OverlayColor: '#EFE7DB', OverlayOpacity: '0.35',
          TextAlign: 'left', Height: 'half-screen', ButtonText: 'Shop now', ButtonUrl: '/products', ButtonColor: GREEN,
        }),
        block('GridColumn', { MaxColumns: '3', Gap: 'gap-8', PaddingY: '4rem', Title: 'New this month', TitleColor: INK, TitleSize: '2rem' }, products.slice(0, 3)),
        block('FeatureGridBlock', {
          titleColor: INK, columns: '3', paddingY: '3rem', backgroundColor: '#E6EDE7',
          icon1: 'fa-hand-paper', icon1Color: GREEN, title1: 'Made by hand', description1: 'Every piece comes from a small workshop.',
          icon2: 'fa-leaf', icon2Color: GREEN, title2: 'Natural materials', description2: 'Clay, cotton, oak and soy wax.',
          icon3: 'fa-box', icon3Color: GREEN, title3: 'Plastic-free parcels', description3: 'Packed in paper and cardboard.',
        }),
        block('NewsletterBlock', {
          heading: 'Be first to see new pieces', subtitle: 'One email a month. No spam.', buttonLabel: 'Subscribe',
          backgroundColor: SAND, buttonColor: GREEN,
        }),
      ],
    },
    {
      title: 'Products', slug: 'products', description: 'Mugs, vases, candles and more.', background: SAND, ogImage: img('vase'),
      blocks: [
        block('GridColumn', {
          MaxColumns: '3', Gap: 'gap-8', PaddingY: '4rem', Title: 'All products', TitleColor: INK, TitleSize: '2.5rem',
          Description: 'Found something you like? Press Order and tell us which piece you want.', DescriptionColor: MUTED,
        }, products),
      ],
    },
    {
      title: 'Questions', slug: 'questions', description: 'Orders, delivery and returns.', background: SAND,
      blocks: [
        block('FAQBlock', { title: 'Good to know', titleColor: INK, paddingY: '4rem', iconColor: GREEN }, [
          ['How do I order?', 'Press Order on a product and write to us. We answer with the total price and how to pay.'],
          ['Where do you deliver?', 'Write your delivery countries, prices and times here.'],
          ['Can I return something?', 'Write your return rules here. Check which rules apply in your country.'],
        ].map(([Question, Answer]) => block('AccordionItemBlock', { Question, Answer }))),
      ],
    },
    {
      title: 'Contact', slug: 'contact', description: 'Order or ask a question.', background: SAND,
      blocks: [block('ContactFormBlock', { Title: 'Order or ask a question', ButtonText: 'Send' })],
    },
  ],
};
