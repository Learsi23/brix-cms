// prisma/seed.ts - last step of `npm run setup`. Creates the first owner account
// and the starter site. Never touches a site that already has pages.
//
//   npm run setup -- --template restaurant
//
// Without --template it uses BRIX_TEMPLATE (.env), and "blank" if that is empty.
// --force replaces the pages that have the same address as the template's, and
// the menu, footer and theme.
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { templates, templateNames } from './templates';
import type { Template, TemplateBlock, TemplatePage } from './templates/types';

const prisma = new PrismaClient();
const DAY = 24 * 60 * 60 * 1000;

function chooseTemplate(): { name: string; template: Template } {
  const args = process.argv.slice(2);
  const at = args.findIndex(a => a === '--template' || a.startsWith('--template='));
  const fromArgs = at < 0 ? undefined : args[at].includes('=') ? args[at].split('=')[1] : args[at + 1] ?? '';
  const name = fromArgs ?? (process.env.BRIX_TEMPLATE || 'blank');
  if (!Object.hasOwn(templates, name)) {
    throw new Error(`Unknown template "${name}". Choose one of: ${Object.keys(templates).join(', ')}`);
  }
  return { name, template: templates[name as keyof typeof templates] };
}

const toJson = (data: Record<string, string>) =>
  JSON.stringify(Object.fromEntries(Object.entries(data).map(([key, Value]) => [key, { Value }])));

async function createBlocks(pageId: string, blocks: TemplateBlock[], parentId: string | null = null) {
  for (const [sortOrder, { type, data, children }] of blocks.entries()) {
    const { id } = await prisma.block.create({ data: { type, pageId, parentId, sortOrder, jsonData: toJson(data) } });
    if (children) await createBlocks(pageId, children, id);
  }
}

async function createPage(page: TemplatePage, sortOrder: number) {
  const old = await prisma.page.findFirst({ where: { slug: page.slug, parentId: null } });
  const data = {
    title: page.title,
    slug: page.slug,
    description: page.description,
    ogImage: page.ogImage ?? null,
    pageType: page.pageType ?? 'standard',
    isPublished: true,
    // One day apart, so the posts of the blog template have an order.
    publishedAt: new Date(Date.now() - sortOrder * DAY),
    sortOrder,
    jsonData: toJson({ BackgroundColor: page.background ?? '#FFFFFF' }),
  };
  if (old) await prisma.block.deleteMany({ where: { pageId: old.id } });
  const { id } = old
    ? await prisma.page.update({ where: { id: old.id }, data })
    : await prisma.page.create({ data });
  await createBlocks(id, page.blocks);
}

function siteConfig({ siteName, placeholder, colors, pages }: Template) {
  // Listed one by one, so the order stays when more pages are added.
  const menuItems = placeholder ? [] : pages.filter(p => p.pageType !== 'blog').map(p => ({
    customText: p.title, customUrl: p.slug ? '' : '/', isCustomUrl: !p.slug, pageSlug: p.slug,
  }));
  return {
    navbar: {
      siteName, backgroundColor: colors.background, textColor: colors.text,
      logo: '', logoAltText: siteName, logoWidth: '150px', logoLink: '/',
      isSticky: true, hasShadow: false, paddingVertical: 'py-4', menuItems,
    },
    footer: {
      backgroundColor: colors.footerBackground, textColor: colors.footerText,
      logo: '', logoAltText: siteName, logoWidth: '120px', logoPosition: 'left',
      showPagesColumn: !placeholder, pagesColumnTitle: 'Pages', pages: menuItems,
      showSocialMediaColumn: false, socialMediaColumnTitle: 'Follow us', socialMedia: [],
      showCopyrightRow: true, companyName: siteName, companyNumber: '',
      copyrightText: placeholder ? 'All rights reserved.' : 'Sample site: replace the texts and pictures with your own.',
      showBuiltWith: true, showHorizontalLine: !placeholder, paddingVertical: 'py-8', columnsGap: 'gap-8',
    },
  };
}

async function saveConfig(key: string, value: unknown) {
  const json = JSON.stringify(value);
  await prisma.siteConfig.upsert({ where: { key }, update: { value: json }, create: { key, value: json } });
}

async function main() {
  const { name, template } = chooseTemplate();

  // First owner - only when there are no users yet, so re-running the seed never
  // brings back an account that was renamed or removed. The password is random
  // unless ADMIN_PASSWORD is set, and is shown once, below.
  let firstLogin: { email: string; password: string } | null = null;
  if ((await prisma.user.count()) === 0) {
    const email    = process.env.ADMIN_EMAIL || 'admin@brix.com';
    const password = process.env.ADMIN_PASSWORD || randomBytes(12).toString('base64url');
    await prisma.user.create({
      data: { email, password: await bcrypt.hash(password, 10), name: 'Administrator', role: 'owner' },
    });
    firstLogin = { email, password };
  }

  const pageCount = await prisma.page.count();
  if (pageCount === 0 || process.argv.includes('--force')) {
    for (const [i, page] of template.pages.entries()) await createPage(page, i);
    await saveConfig('site', siteConfig(template));
    await saveConfig('theme', template.theme);
    console.log(`✅ Starter site: ${name} (${template.pages.length} ${template.pages.length === 1 ? 'page' : 'pages'})`);
    if (name === 'blank') {
      console.log('   Other starter sites:');
      for (const [key, about] of Object.entries(templateNames)) if (key !== name) console.log(`   · ${key.padEnd(11)}${about.split(' - ')[1]}`);
      console.log('   Try one: npm run seed -- --force --template restaurant');
    }
  } else {
    console.log(`ℹ️  Your site already has ${pageCount} pages. They were left as they are.`);
  }

  console.log('\n🎉 Brix is ready. Start it with: npm run dev');
  if (firstLogin) {
    console.log(`📧 Email:    ${firstLogin.email}`);
    console.log(process.env.ADMIN_PASSWORD
      ? '🔑 Password: the one in ADMIN_PASSWORD'
      : `🔑 Password: ${firstLogin.password}   ← save it now, it is not shown again`);
  } else {
    console.log('🔑 Your existing accounts were left as they are.');
  }
  console.log('🌐 Home:     http://localhost:3000');
  console.log('🔧 Admin:    http://localhost:3000/admin');
}

main()
  .catch(err => { console.error(`❌ ${err instanceof Error ? err.message : err}`); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
