import { block, type Template } from './types';

const CREAM = '#FBF6EC', OLIVE = '#38432A', INK = '#2B2A22', MUTED = '#5C584A', TERRA = '#B04A24';
const img = (name: string) => `/images/templates/restaurant/${name}.svg`;

const menuTable = (caption: string, rows: string) => block('TableBlock', {
  caption, tableData: `Dish | What is in it | Price\n${rows}`,
  style: 'minimal', headerBackground: CREAM, headerColor: MUTED, cellColor: INK,
  rowBackground: CREAM, rowAlternateBackground: CREAM, borderColor: '#E2D8C0', cellPadding: '14px',
});

const visit = block('CTABannerBlock', {
  Title: 'Hungry?', Subtitle: 'Write to us to book a table. We confirm by email.',
  BackgroundColor: TERRA, Btn1Text: 'Book a table', Btn1Url: '/contact', Btn1TextColor: INK, PaddingY: '4rem',
});

export const restaurant: Template = {
  siteName: 'Casa Limón',
  colors: { background: CREAM, text: INK, footerBackground: OLIVE, footerText: '#F1E9D6' },
  theme: { palette: [OLIVE, TERRA, '#F2C230', CREAM, '#6E8443', INK], fontFamily: 'Playfair Display' },
  pages: [
    {
      title: 'Home', slug: '', description: 'Mediterranean food by the sea.', background: CREAM, ogImage: img('hero'),
      blocks: [
        block('HeroBlock', {
          Title: 'Sun, sea and lemon', TitleSize: 'clamp(2.25rem, 6vw, 4rem)',
          Subtitle: 'We cook what the market has today.', SubtitleColor: '#F1E9D6',
          Background: img('hero'), BackgroundColor: OLIVE, BackgroundPosition: 'center', OverlayColor: '#1E2616', OverlayOpacity: '0.45',
          TextAlign: 'left', Height: 'half-screen', ButtonText: 'See the menu', ButtonUrl: '/menu', ButtonColor: '#F2C230', ButtonTextColor: INK,
        }),
        block('GridColumn', {
          MaxColumns: '3', Gap: 'gap-8', PaddingY: '4rem', Title: 'Favourites', TitleColor: INK, TitleSize: '2.25rem', HeaderTextAlign: 'center',
        }, [
          ['pasta', 'Pasta al pomodoro', '€14', 'Fresh pasta, slow tomatoes and basil.'],
          ['fish', 'Grilled sea bream', '€21', 'Whole fish with lemon and herbs.'],
          ['tart', 'Lemon tart', '€8', 'Our grandmother’s recipe, with meringue.'],
        ].map(([image, title, price, text]) => block('CardBlock', {
          Image: img(image), ImageHeight: '240px', Title: title, TitleColor: INK, Badge: price, BadgeColor: TERRA, BadgeSize: '1.1rem',
          Description: text, DescriptionColor: MUTED, DescriptionSize: '1rem', CardBgColor: '#FFFFFF', BorderRadius: '16px', Padding: '1.25rem',
        }))),
        block('FlexibleImageTextBlock', {
          Image: img('room'), Layout: 'image-right', Gap: 'gap-12', BackgroundColor: '#F1E9D6', PaddingVertical: 'py-16',
          ImageBorderRadius: 'rounded-xl', ImageShadow: 'shadow-none',
          Title: 'Three windows and nine tables', TitleColor: INK, TitleSize: 'text-4xl',
          Text: 'We opened Casa Limón because we missed long lunches. Come early for a table by the window, and stay as long as you like.',
          TextColor: MUTED, TextSize: 'text-lg',
        }),
        block('OpeningHoursBlock', {
          title: 'Opening hours',
          mondayOpen: '', mondayClose: '', tuesdayOpen: '12:00', tuesdayClose: '22:00', wednesdayOpen: '12:00', wednesdayClose: '22:00',
          thursdayOpen: '12:00', thursdayClose: '22:00', fridayOpen: '12:00', fridayClose: '23:00', saturdayOpen: '12:00', saturdayClose: '23:00',
          sundayOpen: '12:00', sundayClose: '17:00',
        }),
        block('SpacerBlock', { Height: '32px' }),
        visit,
      ],
    },
    {
      title: 'Menu', slug: 'menu', description: 'Starters, mains and desserts.', background: CREAM, ogImage: img('pasta'),
      blocks: [
        block('TextBlock', {
          Title: 'Menu', TitleColor: INK, TitleSize: '3rem', TitleAlignment: 'center',
          Subtitle: 'Do you have an allergy? Tell us and we will help you choose.', SubtitleColor: MUTED, SubtitleAlignment: 'center',
          Padding: '4rem 1.5rem 1.5rem',
        }),
        menuTable('Starters', 'Olives and bread | Marinated olives, sourdough, olive oil | €6\nBurrata | Tomato, peach, basil | €11\nFried calamari | Lemon mayonnaise | €12'),
        menuTable('Mains', 'Pasta al pomodoro | Fresh pasta, tomato, basil | €14\nGrilled sea bream | Lemon, herbs, potatoes | €21\nStuffed aubergine | Lentils, almonds, yoghurt | €16'),
        menuTable('Desserts', 'Lemon tart | Lemon cream, meringue | €8\nOlive oil cake | Orange, whipped cream | €7'),
        block('SpacerBlock', { Height: '48px' }),
        visit,
      ],
    },
    {
      title: 'Contact', slug: 'contact', description: 'Book a table or ask us anything.', background: CREAM,
      blocks: [
        block('ContactFormBlock', { Title: 'Book a table', ButtonText: 'Send request' }),
        block('TextBlock', {
          Body: 'Write the day, the time and how many you are.\nHarbour Street 1, Your City', BodyColor: MUTED, BodyAlignment: 'center', Padding: '0 1.5rem 4rem',
        }),
      ],
    },
  ],
};
