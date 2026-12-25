# Brix CMS

**The open-source, self-hosted block-based CMS.**  
Build pages visually with blocks. Headless REST API. Zero lock-in. Deploy anywhere.

[![CI](https://github.com/Learsi23/brix-cms/actions/workflows/ci.yml/badge.svg)](https://github.com/Learsi23/brix-cms/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![npm](https://img.shields.io/npm/v/brix-cms.svg)](https://www.npmjs.com/package/brix-cms)
[![Next.js](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://typescriptlang.org)
[![Prisma](https://img.shields.io/badge/Prisma-6-teal)](https://prisma.io)

---

## What is Brix?

Brix is a self-hosted CMS with a **visual block-based page builder** and a clean **headless REST API**. Think of it as a lightweight Payload CMS focused on page building — every page is a stack of typed blocks that you drag, drop, and configure.

No vendor lock-in. Your data, your server, your rules.

---

## What's new in 2.6

- **Starter sites** — begin with a portfolio, restaurant, shop or blog
- The blog list fills itself with your Blog pages

## What's new in 2.5

- **Important security update** — we recommend that everyone upgrades
- Site-wide themes, page history and live preview
- Messages page for contact forms and newsletter sign-ups
- Chatbot that answers from your own PDFs, and AI fill for blocks
- New blocks: blog, site search, breadcrumb and button

See the [changelog](https://github.com/Learsi23/brix-cms/blob/main/CHANGELOG.md) for the full list and upgrade notes.

---

## Quick Start

```bash
npx create-brix-app my-site
cd my-site
npm run setup   # secrets + prisma db push + seed
npm run dev
```

Open [http://localhost:3000/admin](http://localhost:3000/admin)  
`npm run setup` creates the owner account `admin@brix.com` with a random password and
prints it once. To choose your own, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env` first.

Locked out? `npx tsx prisma/check-admin.ts you@example.com` sets a new password and turns 2FA off.

### Starter sites

The installer asks which site to start from. To choose without being asked:

```bash
npx create-brix-app my-site --template restaurant
```

| Template | What you get |
|---|---|
| `blank` | One welcome page to replace with your own |
| `portfolio` | Work, about and contact pages |
| `restaurant` | Menu with prices, opening hours and table requests |
| `shop` | A product catalogue. Visitors order by message; there is no online payment |
| `blog` | Posts, about page and newsletter |

Texts and pictures are samples: change them in the admin panel.

Cloned from GitHub? Use `npm run setup -- --template restaurant`.

### Alternative — clone from GitHub

```bash
git clone https://github.com/Learsi23/brix-cms
cd brix-cms
npm install
npm run setup
npm run dev
```

---

## Features

### Visual Block Editor
- **59 pre-built blocks** — Hero, Pricing, Testimonials, Team, Accordion, Tabs, Gallery, Map, Countdown, and more
- **Drag-and-drop reordering** via [@dnd-kit](https://dndkit.com)
- **Nested layouts** — columns and grids hold child blocks with collapsible accordion panels
- **Live preview** — see the page as you build it

### Headless REST API
Every published page and block is accessible via a dedicated, read-only public
API — separate from the authenticated `/api/pages/*` CRUD surface the admin
editor uses. Use Brix as a backend for any frontend.

```http
GET /api/content/pages              → list published pages (metadata only)
GET /api/content/pages/:slug        → a published page with its nested block tree
GET /api/content/pages/:slug/blocks → the same page's blocks as a flat list
```

No authentication is required or checked — these routes only ever return
published content. Works with Next.js, Astro, SvelteKit, React Native, or any
HTTP client.

### AI Chatbot
- **Ollama** — run any local model (llama3, mistral, phi3…), completely free, no API key
- **Gemini** — Google's cloud API (free tier available)
- Floating chat widget or embedded ChatBlock
- Configurable system prompt, model, and provider from the admin panel
- **PDF knowledge base** — upload PDFs from `/admin/chatbot`; the bot retrieves relevant excerpts (via local Ollama embeddings) and cites the source file when it answers from them

### Pages & Publishing
- Create, edit and publish pages with a slug-based URL system
- SEO fields: meta description, OG image
- Page types support (`standard`, `product`, custom)
- Auto-generated `sitemap.xml`

### Media Library
- Upload images, documents and files
- Folder-based organization
- Browse and pick media directly inside the block editor

### Authentication & Security
- Email/password login with HttpOnly session cookie `brix_auth` (7-day expiry)
- **2FA (TOTP)** — required at login once enabled; the QR code is drawn on your server
- Changing a password ends every other session of that account
- Login, chat and contact form are rate limited (in memory, per process — on several instances or serverless, also limit at your proxy)
- Members can always edit pages; Media, Navbar & Footer / Theme, Chatbot, Messages and Backup are granted per member
- HTML written in blocks is sanitized, and uploads are checked by content

### Messages
- Contact form messages and newsletter sign-ups are stored in the database and listed in `/admin/messages`

### Backup & Restore
- Export full JSON database backup from the admin panel
- Restore from a backup file

---

## 59 Block Types

| Category | Blocks |
|----------|--------|
| **Heroes** | HeroBlock |
| **Content** | TextBlock, ImageBlock, VideoBlock, AudioBlock, MarkdownBlock, CodeBlock, FlexibleImageTextBlock, FeatureGridBlock, FeatureListBlock, BrixGridDemoBlock |
| **Layout** | ColumnBlock, FullColumnBlock, GridColumn, IconColumn, IconCardBlock, CardBlock, BannerBlock, SpacerBlock, DividerBlock |
| **Navigation** | MenuBlock, DropdownBlock |
| **Interactive** | AccordionBlock, AccordionItemBlock, TabsBlock, TabItemBlock, CountdownBlock, ContactFormBlock, CookieBannerBlock, FAQBlock, TableBlock, QRCodeBlock, BeforeAfterBlock, OpeningHoursBlock, LottieBlock |
| **Media** | GalleryBlock, MapBlock, LogoStripBlock |
| **AI / Chat** | ChatBlock, FloatingChatBlock |
| **Social Proof** | StatsBlock, TestimonialsBlock, TestimonialItemBlock, TeamBlock, TeamMemberBlock, SocialProofBlock, TimelineBlock, TimelineItemBlock, TrustBadgesBlock |
| **Pricing** | PricingBlock, PricingCardBlock |
| **CTAs** | CTABannerBlock, TextWithButtonBlock, ButtonLinkBlock, EmailButtonBlock, NewsletterBlock |
| **Commerce** | ProductCardBlock, ProductsGalleryBlock, ExistingProductsBlock |

> Need a new block? See [BLOCKS-MANUAL.md](BLOCKS-MANUAL.md) — adding a block = 1 definition file + 1 renderer component.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5 |
| Database | SQLite (dev, default) or PostgreSQL (prod) via Prisma — see [Switching database providers](#switching-database-providers) |
| ORM | Prisma 6 |
| Styling | Tailwind CSS (no UI library — full control) |
| Drag-Drop | @dnd-kit |
| Validation | Zod |

---

## Architecture

```
src/
  app/(admin)/           → Protected admin UI
  app/(public)/          → Public-facing SSR pages
  app/api/               → REST API (pages, blocks, media, auth, backup, config, upload)
  components/blocks/     → 53 block renderer components (.tsx)
  lib/blocks/            → Block registry + 59 type definitions
  lib/db.ts              → Prisma client singleton
prisma/
  schema.prisma          → Page, Block, SiteConfig, User, Media models
  seed.ts                → First admin user + starter site (prisma/templates)
```

**Block registry pattern** — each block is self-describing. A block definition declares its type, label, fields, and defaults. The editor and renderer both use the same definition — no duplication.

---

## Deployment

### Vercel (recommended for Next.js)
```bash
vercel deploy
```
Use PostgreSQL (Neon, Supabase) instead of SQLite in production. Set `DATABASE_URL` in the Vercel dashboard.

### Any Node.js host (Railway, Render, VPS)
```bash
npm run build
npm start
```

---

## Environment Variables

```env
# Required
DATABASE_URL="file:./dev.db"
SESSION_SECRET=""   # generated by `npm run setup`
ENCRYPTION_KEY=""   # generated by `npm run setup`
NEXT_PUBLIC_BASE_URL="http://localhost:3000"
```

On a host without the setup step, generate each with `openssl rand -hex 32`. `ENCRYPTION_KEY` encrypts the Gemini key in the database. `SESSION_SECRET` (at least 32 characters) signs the admin session cookie, so keep it private and stable per environment (rotating it logs everyone out).

---

## Switching Database Providers

Prisma's datasource `provider` (sqlite/postgresql) is a build-time choice baked into the
generated client, not something one schema can switch on an env var at runtime. Brix ships
a SQLite variant (the default, zero-config) and a PostgreSQL variant, and a script to swap
between them:

```bash
# Move to Postgres for production
npm run db:use:postgresql
# then set DATABASE_URL to a postgresql:// connection string in .env, and:
npm run db:push

# Move back to SQLite for local dev
npm run db:use:sqlite
```

The two schema files (`prisma/schema.sqlite.prisma`, `prisma/schema.postgresql.prisma`) are
kept in sync by hand — if you add a model or field, update both.

---

## Roadmap

Features planned or in active development:

- [ ] **Webhook support** (on publish, on form submit)
- [ ] **Plugin system** — installable block packs
- [ ] **i18n / multi-language content**
- [ ] **Role-based team access** (multiple editors)
- [ ] **Scheduled publishing**
- [ ] **GraphQL API**
- [ ] **Official Docker image**

---

## Why Brix?

| Feature | Brix | Payload | Strapi | Sanity |
|---------|------|---------|--------|--------|
| Visual block editor | ✅ | ❌ | ❌ | ✅ |
| Drag-and-drop | ✅ | ❌ | ❌ | ✅ |
| Self-hosted | ✅ | ✅ | ✅ | ❌ |
| SQLite support | ✅ | ❌ | ❌ | ❌ |
| Zero config setup | ✅ | ❌ | ❌ | ❌ |
| AI chatbot built-in | ✅ | ❌ | ❌ | ❌ |
| 2FA (TOTP) | ✅ | ✅ | ✅ | ✅ |
| Free forever | ✅ | ✅ | ✅ | Limited |
| TypeScript | ✅ | ✅ | ✅ | ✅ |
| REST API | ✅ | ✅ | ✅ | ✅ |

---

## Community

Join the conversation:
- [GitHub Issues](https://github.com/Learsi23/brix-cms/issues) — ask questions, report bugs, share your projects

---

## Contributing

PRs welcome. Open an issue first for major features.

1. Fork the repo
2. `git checkout -b feat/my-feature`
3. Commit and open a PR

To add a block:
1. Create `src/lib/blocks/definitions/my-block.ts`
2. Create `src/components/blocks/MyBlock.tsx`
3. Register it in `src/lib/blocks/registry.ts`

See [BLOCKS-MANUAL.md](BLOCKS-MANUAL.md) for the full block development guide.

---

## License

MIT — free forever for personal and commercial use.

---

<p align="center">
  Built with ♥ — Star us on GitHub if you find it useful
</p>
