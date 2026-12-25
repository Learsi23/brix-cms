import { block, type Template } from './types';

const INK = '#16161A', PAPER = '#F7F5F2', MUTED = '#57534E', ACCENT = '#C93A1A';
const img = (name: string) => `/images/templates/portfolio/${name}.svg`;

const project = (n: number, title: string, kind: string, text: string) => block('CardBlock', {
  Image: img(`project-${n}`), ImageHeight: '320px', Badge: kind, BadgeColor: ACCENT,
  Title: title, TitleColor: INK, Description: text, DescriptionColor: MUTED, DescriptionSize: '1rem',
  CardBgColor: '#FFFFFF', BorderRadius: '16px', Padding: '1.25rem',
});

const contact = block('CTABannerBlock', {
  Title: 'Have a project in mind?',
  Subtitle: 'Tell me what you need. I usually answer within two days.',
  BackgroundColor: INK, Btn1Text: 'Get in touch', Btn1Url: '/contact', Btn1BgColor: '#FF5A36', Btn1TextColor: INK,
});

const projects = [
  project(1, 'Halfway Records', 'Branding', 'Logo, record sleeves and posters for a small music label.'),
  project(2, 'Daybook', 'App design', 'A calm planner app that shows one day at a time.'),
  project(3, 'Tessera Festival', 'Pattern', 'A tile system used on tickets, signs and the stage.'),
  project(4, 'Loud Lines', 'Poster', 'A poster series about sound, printed in four colors.'),
];

export const portfolio: Template = {
  siteName: 'Alex Rivera',
  colors: { background: PAPER, text: INK, footerBackground: INK, footerText: '#E7E5E4' },
  theme: { palette: [INK, PAPER, '#FF5A36', '#F7D488', '#2F6F73', '#CFC4E8'], fontFamily: 'Inter' },
  pages: [
    {
      title: 'Home', slug: '', description: 'Selected design work by Alex Rivera.', background: PAPER, ogImage: img('project-3'),
      blocks: [
        block('HeroBlock', {
          Title: 'I design brands and apps people remember.', TitleColor: INK, TitleSize: 'clamp(2.25rem, 6vw, 4rem)',
          Subtitle: 'Alex Rivera, independent designer.', SubtitleColor: MUTED,
          BackgroundColor: PAPER, TextAlign: 'left', Height: 'half-screen',
          ButtonText: 'See my work', ButtonUrl: '/work', ButtonColor: INK,
        }),
        block('GridColumn', { MaxColumns: '2', Gap: 'gap-8', PaddingY: '2rem', Title: 'Selected work', TitleColor: INK, TitleSize: '2rem' }, projects.slice(0, 2)),
        block('GridColumn', {
          MaxColumns: '3', PaddingY: '4rem', Title: 'What I do', TitleColor: INK, TitleSize: '2rem',
        }, [
          ['fas fa-shapes', 'Branding', 'Names, logos and the rules that keep them consistent.'],
          ['fas fa-mobile-alt', 'Product design', 'From first sketch to screens your developers can build.'],
          ['fas fa-pen-nib', 'Illustration', 'Posters, patterns and pictures with a clear idea.'],
        ].map(([icon, title, text]) => block('IconCardBlock', {
          IconPosition: 'left', LeftIconClass: icon, LeftIconColor: ACCENT, LeftIconFaSize: '1.5rem',
          Title: title, TitleColor: INK, Text: text, TextColor: MUTED, TextSize: '1rem',
          BackgroundColor: '#FFFFFF', BorderRadius: '16px',
        }))),
        contact,
      ],
    },
    {
      title: 'Work', slug: 'work', description: 'Branding, apps and posters.', background: PAPER, ogImage: img('project-1'),
      blocks: [
        block('GridColumn', {
          MaxColumns: '2', Gap: 'gap-8', PaddingY: '4rem', Title: 'Work', TitleColor: INK, TitleSize: '3rem',
          Description: 'A few projects I am proud of.', DescriptionColor: MUTED,
        }, projects),
        contact,
      ],
    },
    {
      title: 'About', slug: 'about', description: 'Who I am and how I work.', background: PAPER, ogImage: img('portrait'),
      blocks: [
        block('FlexibleImageTextBlock', {
          Image: img('portrait'), Layout: 'image-left', Gap: 'gap-12', PaddingVertical: 'py-16',
          ImageBorderRadius: 'rounded-xl', ImageShadow: 'shadow-none',
          Title: 'Hi, I am Alex', TitleColor: INK, TitleSize: 'text-4xl',
          SubTitle: 'Independent designer', SubTitleColor: ACCENT,
          Text: 'I help small teams look and feel like themselves. I work alone, so you always talk to the person doing the work.\n\nI like clear ideas, few colors and projects where we can meet in person at least once.',
          TextColor: MUTED, TextSize: 'text-lg',
        }),
        block('TimelineBlock', { Title: 'How a project goes', TitleColor: INK, ConnectorColor: ACCENT }, [
          ['Talk', 'We meet and I ask a lot of questions. You get a fixed price.'],
          ['Sketch', 'I show two or three directions and we choose one together.'],
          ['Deliver', 'You get all the files, and a short guide on how to use them.'],
        ].map(([title, text], i) => block('TimelineItemBlock', {
          StepLabel: `Step ${i + 1}`, Icon: ['fas fa-comments', 'fas fa-pencil', 'fas fa-box-open'][i], Title: title, Description: text, AccentColor: ACCENT,
        }))),
        contact,
      ],
    },
    {
      title: 'Contact', slug: 'contact', description: 'Tell me about your project.', background: PAPER,
      blocks: [block('ContactFormBlock', { Title: 'Tell me about your project', ButtonText: 'Send' })],
    },
  ],
};
