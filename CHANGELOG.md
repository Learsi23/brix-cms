# Changelog

## 2.6.0

### New
- **Starter sites**: choose blank, portfolio, restaurant, shop or blog when you create a project
- The old demo pages are gone. A blank site starts with one welcome page
- The **Blog list** block shows your Blog pages by itself, newest first
- Site name in the menu when there is no logo (**Navbar & Footer**)
- "Built with Brix" in the footer can be turned off
- Price and button color in the **Product card** block

### Fixed
- Pages no longer name another address as the original one. Set `NEXT_PUBLIC_BASE_URL` to your own
- The **Product card** block is shown on the site
- The **Gallery** block works in grid and masonry layout
- The **Newsletter** form fits on narrow phones
- **Image + text** shows the picture above the text on phones
- Running `npm run setup` again keeps your menu, footer and theme
- Blog posts are not added to the menu

## 2.5.1

- Added this changelog and a "What's new" section in the README. No code changes.

## 2.5.0

**Important security update. We recommend that everyone upgrades.**

### Security
- Stronger protection for the admin panel, the API, sign-in and file uploads
- The first password and the secret keys are now generated for each site
- Updated Next.js and other dependencies

### New
- **Themes**: change the colors and fonts of the whole site from the admin panel
- **Messages**: read contact form messages and newsletter sign-ups in the admin panel
- **Page history**: restore an earlier version of a page
- **Live preview** in the page editor
- **Chatbot with your own PDFs**: upload documents and the chatbot uses them in its answers
- **AI fill**: let AI write the content of a block
- **New blocks**: blog list, blog post card, site search, breadcrumb and button
- **Public content API** (`/api/content/pages`) for headless sites
- **PostgreSQL** schema, next to the default SQLite one

### Fixed
- Uploaded images appear right away, without restarting the site
- Newsletter sign-ups are saved

### When you upgrade
- Make a backup first
- Everyone has to log in again
- If you still use the original admin password, change it in **Security**
- `SESSION_SECRET` must have at least 32 characters
- Headless sites should read pages from `/api/content/pages`

## 2.4.0 and earlier

See the [published versions on npm](https://www.npmjs.com/package/brix-cms?activeTab=versions).
