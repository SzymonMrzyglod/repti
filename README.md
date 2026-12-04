# repti

## Getting Started

Use the Node.js version in `.nvmrc` and pnpm `12.3.4`. On Windows with NVM for Windows, install and activate Node, then install pnpm once:

```powershell
nvm install 24.22.2
nvm use 24.22.2
npm install --global --allow-scripts=pnpm pnpm@12.3.4
```

Install project dependencies and start the Vite development server:

```bash
pnpm install
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173) to view the app.

Create a production build with:

```bash
pnpm build
```

The build fetches published content from Sanity's uncached API and renders the
Polish homepage, the crested gecko and corn snake landing pages, the guide list,
animal profiles, and each guide into HTML, including text, images and links.
Guide and animal detail pages include their Article and Product structured data
in the initial HTML.
The browser starts with the snapshot and fetches the latest content from Sanity;
if the request fails, it keeps the snapshot and displays a warning. Without
JavaScript, interactive controls such as filters, language selection and the
contact form do not work; contact details and guide links remain available.
A build fails if Sanity cannot be reached, rather than deploying an incomplete site.

The homepage and species landing page SEO titles and descriptions are editable
in the CMS. The build includes the published Polish metadata and homepage hero
image in the initial HTML. Publishing changes in the CMS does not rebuild the
site automatically. Run the GitHub Pages deployment workflow after changes to
update HTML snapshots, metadata and the sitemap. The prerendered content is not
a guarantee of indexing or ranking; use Google Search Console's URL inspection
to check how Google sees the deployed page.

Run the guide rendering tests with:

```bash
node --test scripts/guide-render.test.mjs
```

## CMS Studio

The Studio source and schemas are in `studio/`. The hosted Studio uses project `t5to691s` and dataset `production`.

```bash
pnpm cms:dev
pnpm cms:build
pnpm cms:deploy
```

The CMS is available at [o-ty-gadzie-cms-v2.sanity.studio](https://o-ty-gadzie-cms-v2.sanity.studio/).

In **Site settings**, edit the **Strona główna**, **Gekony orzęsione**, and
**Węże zbożowe** tabs separately. The species tabs contain the page copy and
the background image used on that species page and its homepage tile. These
images are separate from animal profile photos; leaving either field empty
keeps that background plain.

Use **Crested gecko landing page copy** and **Corn snake landing page copy**
to edit each species page's Polish and English SEO title and description,
headings, introduction, calls to action, collection and guide section text.
Empty fields keep the existing translated site copy. After publishing CMS
changes, rerun the GitHub Pages deployment workflow to update the prerendered
HTML and SEO metadata.
Keep the breeding approach focused on animal welfare and the breeder's values;
use the guides section for practical care advice to avoid repeating the same
message.

In **Site settings → Hero image**, add Polish and English alt text describing
the selected image. Without it, the image is treated as decorative. For images
inside guides, add alt text for meaningful content or mark them as decorative.
Studio warns when an image description is missing; existing content is not
blocked from publishing. Deploy the Studio after schema changes.
