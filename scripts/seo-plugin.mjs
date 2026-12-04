import fs from "node:fs/promises";
import path from "node:path";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import { reptilesQuery, siteSettingsQuery } from "../lib/home-queries.mjs";

const SITE_URL = "https://o-ty-gadzie.pl";
const SITE_NAME = "O ty gadzie!";
const SANITY_API =
  "https://t5to691s.api.sanity.io/v2026-10-28/data/query/production";

const query = `{
  "settings": ${siteSettingsQuery},
  "homeReptiles": ${reptilesQuery},
  "reptiles": *[_type == "reptile"]{
    _id, name{pl, en}, "species": species->name.pl, "speciesLatinName": species->latinName,
    latinName, morph{pl, en}, sex{pl, en}, weight, status, description{pl, en}, price, featured,
    "image": coalesce(image.asset->url, gallery[0].asset->url),
    "imageUrl": coalesce(image.asset->url + "?auto=format&fit=max&w=1800&q=85", gallery[0].asset->url + "?auto=format&fit=max&w=1800&q=85"),
    "galleryUrls": gallery[]{"url": asset->url + "?auto=format&fit=max&w=1800&q=85"}[].url,
    _updatedAt
  },
  "guides": *[_type == "guide"] | order(order asc, _createdAt desc){
    _id, title{pl, en}, excerpt{pl, en}, "category": categoryRef->name,
    "categoryId": categoryRef._ref, "speciesId": species._ref, "speciesName": species->name,
    "speciesLatinName": species->latinName,
    readingTime, "image": image.asset->url,
    "imageUrl": image.asset->url + "?auto=format&fit=max&w=1200&q=84",
    body[]{..., "assetUrl": asset->url + "?auto=format&fit=max&w=1800&q=85"},
    bodyEn[]{..., "assetUrl": asset->url + "?auto=format&fit=max&w=1800&q=85"},
    _updatedAt
  }
}`;

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const escapeXml = (value) => escapeHtml(value).replace(/'/g, "&apos;");

const plainText = (value) => {
  if (typeof value === "string") return value.trim();
  if (!Array.isArray(value)) return "";

  return value
    .filter((block) => block?._type === "block" && Array.isArray(block.children))
    .map((block) =>
      block.children
        .map((child) => (typeof child?.text === "string" ? child.text : ""))
        .join(""),
    )
    .filter(Boolean)
    .join(" ")
    .trim();
};

const pick = (value) => plainText(value?.pl) || plainText(value?.en);

const truncate = (text, max = 160) => {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
};

async function fetchContent() {
  const response = await fetch(`${SANITY_API}?query=${encodeURIComponent(query)}`);
  if (!response.ok) throw new Error(`[seo] Sanity responded with ${response.status}`);
  const { result } = await response.json();
  if (!Array.isArray(result?.reptiles) || !Array.isArray(result?.homeReptiles) || !Array.isArray(result?.guides)) {
    throw new Error("[seo] Invalid CMS response: reptiles, homepage reptiles and guides must be arrays");
  }
  return result;
}

function withMeta(html, { title, description, url, image }) {
  const replacements = [
    [/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`],
    [
      /<meta name="description" content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeHtml(description)}" />`,
    ],
    [
      /<link rel="canonical" href="[^"]*"\s*\/?>/,
      `<link rel="canonical" href="${url}" />`,
    ],
    [
      /<meta property="og:title" content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escapeHtml(title)}" />`,
    ],
    [
      /<meta property="og:description" content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${escapeHtml(description)}" />`,
    ],
    [
      /<meta property="og:url" content="[^"]*"\s*\/?>/,
      `<meta property="og:url" content="${url}" />`,
    ],
    [
      /<meta name="twitter:title" content="[^"]*"\s*\/?>/,
      `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    ],
    [
      /<meta name="twitter:description" content="[^"]*"\s*\/?>/,
      `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
    ],
  ];

  if (image) {
    replacements.push(
      [
        /<meta property="og:image" content="[^"]*"\s*\/?>/,
        `<meta property="og:image" content="${escapeHtml(image)}" />`,
      ],
      [
        /<meta name="twitter:image" content="[^"]*"\s*\/?>/,
        `<meta name="twitter:image" content="${escapeHtml(image)}" />`,
      ],
    );
  }

  return replacements.reduce(
    (output, [pattern, replacement]) => output.replace(pattern, () => replacement),
    html,
  );
}

async function writePage(outDir, route, html) {
  const directory = path.join(outDir, route);
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(path.join(directory, "index.html"), html);
}

export function withHomeMeta(template, settings) {
  const title = pick(settings?.seoTitle);
  const description = pick(settings?.seoDescription);
  const image = settings?.heroImageUrl;
  const fallbackTitle = template.match(/<title>([\s\S]*?)<\/title>/)?.[1];
  const fallbackDescription = template.match(/<meta name="description" content="([^"]*)"\s*\/?>/)?.[1];
  if (!fallbackTitle || !fallbackDescription) {
    throw new Error("[seo] Cannot render home metadata: template title or description missing");
  }
  const replacements = [
    ...(title ? [
      [/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`],
      [/<meta property="og:title" content="[^"]*"\s*\/?>/, `<meta property="og:title" content="${escapeHtml(title)}" />`],
      [/<meta name="twitter:title" content="[^"]*"\s*\/?>/, `<meta name="twitter:title" content="${escapeHtml(title)}" />`],
    ] : []),
    ...(description ? [
      [/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${escapeHtml(description)}" />`],
      [/<meta property="og:description" content="[^"]*"\s*\/?>/, `<meta property="og:description" content="${escapeHtml(description)}" />`],
      [/<meta name="twitter:description" content="[^"]*"\s*\/?>/, `<meta name="twitter:description" content="${escapeHtml(description)}" />`],
    ] : []),
    ...(image ? [
      [/<meta property="og:image" content="[^"]*"\s*\/?>/, `<meta property="og:image" content="${escapeHtml(image)}" />`],
      [/<meta name="twitter:image" content="[^"]*"\s*\/?>/, `<meta name="twitter:image" content="${escapeHtml(image)}" />`],
    ] : []),
  ];
  return replacements.reduce((html, [pattern, replacement]) => html.replace(pattern, () => replacement), template);
}

export function renderGuidePage(template, guide, renderGuide) {
  const route = `guides/${guide._id}`;
  const title = pick(guide.title) || SITE_NAME;
  const url = `${SITE_URL}/${route}/`;
  const snapshot = JSON.stringify(guide).replace(/</g, "\\u003c");
  const root = '<div id="root"></div>';
  if (!template.includes(root)) {
    throw new Error("[seo] Cannot render guide: root element not found in HTML template");
  }
  return withMeta(template, {
    title: `${title} | ${SITE_NAME}`,
    description: truncate(pick(guide.excerpt)) || "Poradnik hodowcy gadów.",
    url,
    image: guide.image && `${guide.image}?auto=format&fit=max&w=1200&q=84`,
  }).replace(
    root,
    `<div id="root">${renderGuide(guide)}</div>\n    <script id="guide-snapshot" type="application/json">${snapshot}</script>`,
  );
}

export function renderGuidesPage(template, guides, renderGuides) {
  const root = '<div id="root"></div>';
  if (!template.includes(root)) {
    throw new Error("[seo] Cannot render guide list: root element not found in HTML template");
  }
  const snapshot = JSON.stringify(guides).replace(/</g, "\\u003c");
  return withMeta(template, {
    title: `Poradniki o opiece nad gadami | ${SITE_NAME}`,
    description:
      "Poradniki hodowcy: terrarium, żywienie i pierwsze dni gekona orzęsionego oraz węża zbożowego w nowym domu.",
    url: `${SITE_URL}/guides/`,
  }).replace(
    root,
    `<div id="root">${renderGuides(guides)}</div>\n    <script id="guides-snapshot" type="application/json">${snapshot}</script>`,
  );
}

export function renderAnimalPage(template, animal, renderAnimal) {
  const root = '<div id="root"></div>';
  if (!template.includes(root)) {
    throw new Error("[seo] Cannot render animal: root element not found in HTML template");
  }
  const name = pick(animal.name);
  const morph = pick(animal.morph);
  const title = [name, morph].filter(Boolean).join(" — ") || SITE_NAME;
  const description =
    truncate(pick(animal.description)) ||
    [name, morph, animal.species, animal.latinName].filter(Boolean).join(", ");
  const url = `${SITE_URL}/animal/${animal._id}/`;
  const snapshot = JSON.stringify(animal).replace(/</g, "\\u003c");

  return withMeta(template, {
    title: `${title} | ${SITE_NAME}`,
    description,
    url,
    image: animal.image && `${animal.image}?auto=format&fit=max&w=1200&q=84`,
  }).replace(
    root,
    `<div id="root">${renderAnimal(animal)}</div>\n    <script id="animal-snapshot" type="application/json">${snapshot}</script>`,
  );
}

export function renderSpeciesPage(template, species, data, renderSpecies) {
  const root = '<div id="root"></div>';
  if (!template.includes(root)) {
    throw new Error("[seo] Cannot render species page: root element not found in HTML template");
  }
  const cmsCopy =
    species.key === "geckos"
      ? data.settings?.geckoLandingPage
      : data.settings?.cornSnakeLandingPage;
  const url = `${SITE_URL}/${species.path}/`;
  const snapshot = JSON.stringify(data).replace(/</g, "\\u003c");
  return withMeta(template, {
    title: pick(cmsCopy?.seoTitle) || species.title,
    description: pick(cmsCopy?.seoDescription) || species.description,
    url,
  }).replace(
    root,
    `<div id="root">${renderSpecies(species.key, data)}</div>\n    <script id="species-snapshot" type="application/json">${snapshot}</script>`,
  );
}

export function renderSpeciesRedirectPage(template, targetPath) {
  const root = '<div id="root"></div>';
  if (!template.includes(root)) {
    throw new Error("[seo] Cannot render species redirect: root element not found in HTML template");
  }
  if (!targetPath.startsWith("/") || targetPath.startsWith("//")) {
    throw new Error("[seo] Species redirect target must be a site-relative path");
  }

  const target = escapeHtml(targetPath);
  return withMeta(template, {
    title: `Strona przeniesiona | ${SITE_NAME}`,
    url: `${SITE_URL}${targetPath}`,
  })
    .replace(
      /<meta name="robots" content="[^"]*"\s*\/?>/,
      '<meta name="robots" content="noindex, follow" />',
    )
    .replace(
      "</head>",
      `<meta http-equiv="refresh" content="0;url=${target}" />\n</head>`,
    )
    .replace(
      root,
      `<div id="root"><p>Ta strona ma nowy adres. <a href="${target}">Przejdź do nowej strony</a>.</p></div>`,
    );
}

export function renderHomePage(template, data, renderHome, crawlLinks) {
  const root = '<div id="root"></div>';
  if (!template.includes(root)) {
    throw new Error("[seo] Cannot render homepage: root element not found in HTML template");
  }
  const snapshot = JSON.stringify(data).replace(/</g, "\\u003c");
  const noscript = `<noscript>
      <p>Niektóre funkcje strony wymagają JavaScript. Możesz skontaktować się z nami telefonicznie lub przez e-mail w stopce.</p>
      <nav aria-label="Poradniki i zwierzęta">
${crawlLinks.map((link) => `        <a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a>`).join("\n")}
      </nav>
    </noscript>`;
  return withHomeMeta(template, data.settings).replace(
    root,
    `<div id="root">${renderHome(data)}</div>\n    <script id="home-snapshot" type="application/json">${snapshot}</script>\n    ${noscript}`,
  );
}

// Generates route metadata, rendered homepage and guide content, sitemap.xml and robots.txt.
export default function seoPlugin() {
  let outDir = "dist";
  let root = process.cwd();

  return {
    name: "repti-seo",
    apply: "build",
    configResolved(config) {
      root = path.resolve(config.root);
      outDir = path.resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      const template = await fs.readFile(path.join(outDir, "index.html"), "utf8");
      const { reptiles, homeReptiles, guides, settings } = await fetchContent();
      const today = new Date().toISOString().slice(0, 10);

      const urls = [
        { loc: `${SITE_URL}/`, lastmod: today, priority: "1.0" },
        { loc: `${SITE_URL}/guides/`, lastmod: today, priority: "0.7" },
        { loc: `${SITE_URL}/crested-geckos/`, lastmod: today, priority: "0.8" },
        { loc: `${SITE_URL}/corn-snakes/`, lastmod: today, priority: "0.8" },
      ];

      const contactPage = withMeta(template, {
        title: `Kontakt | ${SITE_NAME}`,
        description: "Skontaktuj się z hodowlą O ty gadzie!",
        url: `${SITE_URL}/contact/`,
      }).replace(
        /<meta name="robots" content="[^"]*"\s*\/?>/,
        '<meta name="robots" content="noindex, nofollow" />',
      );
      await writePage(outDir, "contact", contactPage);

      for (const reptile of reptiles) {
        const route = `animal/${reptile._id}`;
        const url = `${SITE_URL}/${route}/`;
        urls.push({ loc: url, lastmod: (reptile._updatedAt || today).slice(0, 10), priority: "0.8" });
      }

      const crawlLinks = [
        {
          href: "/crested-geckos/",
          label: "Hodowla gekonów orzęsionych",
        },
        {
          href: "/corn-snakes/",
          label: "Hodowla węży zbożowych",
        },
        ...reptiles.map((reptile) => ({
          href: `/animal/${reptile._id}/`,
          label: [pick(reptile.name), pick(reptile.morph)].filter(Boolean).join(" — "),
        })),
        ...guides.map((guide) => ({
          href: `/guides/${guide._id}/`,
          label: pick(guide.title),
        })),
      ].filter((link) => link.label);

      {
        const server = await createServer({
          configFile: false,
          root,
          plugins: [react()],
          resolve: { alias: { "@": root } },
          server: { middlewareMode: true },
          appType: "custom",
        });
        try {
          const { renderHome } = await server.ssrLoadModule("/scripts/render-home.tsx");
          const { renderGuides } = await server.ssrLoadModule("/scripts/render-guides.tsx");
          const { renderAnimal } = await server.ssrLoadModule("/scripts/render-animal.tsx");
          const {
            renderSpecies,
            speciesPages,
          } = await server.ssrLoadModule("/scripts/render-species.tsx");
          const listGuides = guides.map((guide) => ({
            _id: guide._id,
            title: guide.title,
            excerpt: guide.excerpt,
            category: guide.category,
            categoryId: guide.categoryId,
            speciesId: guide.speciesId,
            speciesName: guide.speciesName,
            speciesLatinName: guide.speciesLatinName,
            readingTime: guide.readingTime,
            imageUrl: guide.imageUrl,
          }));
          const homeData = { reptiles: homeReptiles, settings: settings || {} };
          const speciesData = { ...homeData, guides };
          await fs.writeFile(
            path.join(outDir, "index.html"),
            renderHomePage(template, homeData, renderHome, crawlLinks),
          );
          await writePage(
            outDir,
            "guides",
            renderGuidesPage(template, listGuides, renderGuides),
          );
          for (const reptile of reptiles) {
            await writePage(
              outDir,
              `animal/${reptile._id}`,
              renderAnimalPage(template, reptile, renderAnimal),
            );
          }
          for (const species of speciesPages) {
            const html = renderSpeciesPage(
              template,
              species,
              speciesData,
              renderSpecies,
            );
            await writePage(outDir, species.path, html);
          }
          await writePage(
            outDir,
            "gekony-orzesione",
            renderSpeciesRedirectPage(template, "/crested-geckos/"),
          );
          await writePage(
            outDir,
            "weze-zbozowe",
            renderSpeciesRedirectPage(template, "/corn-snakes/"),
          );
          const { renderGuide } = await server.ssrLoadModule("/scripts/render-guide.tsx");
          for (const guide of guides) {
            const route = `guides/${guide._id}`;
            const url = `${SITE_URL}/${route}/`;
            const html = renderGuidePage(template, guide, renderGuide);
            await writePage(outDir, route, html);
            urls.push({ loc: url, lastmod: (guide._updatedAt || today).slice(0, 10), priority: "0.6" });
          }
        } finally {
          await server.close();
        }
      }

      const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    ({ loc, lastmod, priority }) =>
      `  <url><loc>${escapeXml(loc)}</loc><lastmod>${lastmod}</lastmod><priority>${priority}</priority></url>`,
  )
  .join("\n")}
</urlset>
`;

      await fs.writeFile(path.join(outDir, "sitemap.xml"), sitemap);
      await fs.writeFile(
        path.join(outDir, "robots.txt"),
        `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
      );
      const notFoundPage = withMeta(template, {
        title: `Nie znaleziono strony | ${SITE_NAME}`,
        description: "Nie znaleziono strony pod tym adresem.",
        url: `${SITE_URL}/404`,
      }).replace(
        /<meta name="robots" content="[^"]*"\s*\/?>/,
        '<meta name="robots" content="noindex, nofollow" />',
      );
      await fs.writeFile(path.join(outDir, "404.html"), notFoundPage);
      console.log(`[seo] sitemap.xml with ${urls.length} URLs`);
    },
  };
}
