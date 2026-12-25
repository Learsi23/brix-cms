import { block, type Template, type TemplatePage } from './types';

const INK = '#241C30', PAPER = '#FFFBF5', PLUM = '#6B4560';
const img = (name: string) => `/images/templates/blog/${name}.svg`;
// Keeps long text in a narrow, readable column on wide screens.
const COLUMN = 'max(1.5rem, calc(50% - 22rem))';

const text = (Title: string, Body: string) => block('TextBlock', {
  Title, TitleColor: INK, TitleSize: '1.5rem', Body, BodyColor: '#3F3849', BodySize: '1.125rem', Padding: `1.25rem ${COLUMN}`,
});

const post = (slug: string, title: string, description: string, sections: [string, string][]): TemplatePage => ({
  title, slug, description, pageType: 'blog', ogImage: img(slug), background: PAPER,
  blocks: [
    block('HeroBlock', { Background: img(slug), BackgroundPosition: 'center', OverlayOpacity: '0', Height: 'half-screen' }),
    block('SpacerBlock', { Height: '24px' }),
    ...sections.map(([heading, body]) => text(heading, body)),
    block('SpacerBlock', { Height: '64px' }),
  ],
});

const newsletter = block('NewsletterBlock', {
  heading: 'New posts by email', subtitle: 'One letter when there is something new. No spam.', buttonLabel: 'Subscribe',
  backgroundColor: '#F6E7DC', buttonColor: PLUM,
});

export const blog: Template = {
  siteName: 'Slow Trails',
  colors: { background: PAPER, text: INK, footerBackground: INK, footerText: '#EDE6F0' },
  theme: { palette: [PLUM, '#F2A07B', '#FBD9A5', PAPER, '#2F5D6E', INK], fontFamily: 'Merriweather' },
  pages: [
    {
      title: 'Home', slug: '', description: 'Notes from long walks.', background: PAPER, ogImage: img('hero'),
      blocks: [
        block('HeroBlock', {
          Title: 'Notes from long walks', TitleSize: 'clamp(2.25rem, 6vw, 3.75rem)',
          Subtitle: 'Routes, gear and quiet mornings, at walking speed.',
          Background: img('hero'), BackgroundPosition: 'center', OverlayColor: INK, OverlayOpacity: '0.45', Height: 'half-screen',
          ButtonText: 'Read the blog', ButtonUrl: '/blog', ButtonColor: '#FBD9A5', ButtonTextColor: INK,
        }),
        // PostsJson is empty on purpose: the block then lists the blog pages by itself.
        block('BlogListBlock', { Title: 'Latest posts', PostsJson: '', MaxPosts: '3', Columns: '3', ShowAuthor: 'false', BackgroundColor: PAPER, TextColor: INK, ButtonText: 'Read', ButtonColor: PLUM }),
        newsletter,
      ],
    },
    {
      title: 'Blog', slug: 'blog', description: 'All posts.', background: PAPER, ogImage: img('hero'),
      blocks: [
        block('BlogListBlock', { Title: 'All posts', PostsJson: '', Columns: '2', ShowAuthor: 'false', BackgroundColor: PAPER, TextColor: INK, ButtonText: 'Read', ButtonColor: PLUM }),
        newsletter,
      ],
    },
    {
      title: 'About', slug: 'about', description: 'Who writes here.', background: PAPER,
      blocks: [
        block('SpacerBlock', { Height: '48px' }),
        text('About this blog', 'Slow Trails is a sample blog. Use this page to tell readers who you are, what you write about and how often.\n\nA good about page is short: one photo, three paragraphs and a way to contact you.'),
        block('ContactFormBlock', { Title: 'Say hello', ButtonText: 'Send' }),
      ],
    },
    post('first-light', 'First light on the ridge', 'Why it is worth getting up at four in the morning.', [
      ['The alarm is the hard part', 'The path was dark and the grass was wet. For the first hour I only saw the small circle of my lamp.\n\nThen the sky turned blue, and the hills appeared one after the other.'],
      ['What I brought', 'A warm layer, a thermos and nothing else. The less you carry, the easier it is to stop and look.'],
    ]),
    post('packing-light', 'Packing light for three days', 'The short list that fits in one small backpack.', [
      ['Start with what you wear', 'Lay everything out on the floor. Then put half of it back in the wardrobe.'],
      ['One of each', 'One pot, one spoon, one warm sweater. If something breaks, you will solve it, and you will have a story to tell.'],
    ]),
    post('night-lake', 'A night by the lake', 'Stars, silence and a very small tent.', [
      ['Choosing the spot', 'Look for flat ground, some shelter from the wind and a little distance to the water. Check the local rules first.'],
      ['After sunset', 'Leave the phone in the tent. After twenty minutes your eyes get used to the dark, and the sky fills with stars.'],
    ]),
    post('coast', 'Along the coast', 'An easy path with the sea on one side all day.', [
      ['A walk for everyone', 'There are no big climbs here. The path follows the cliffs, passes a lighthouse and ends on a wide beach.'],
      ['When to go', 'Early autumn is best. The water is still warm and the path is quiet.'],
    ]),
  ],
};
