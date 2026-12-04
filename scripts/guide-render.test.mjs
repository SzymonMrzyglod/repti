import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import {
  renderAnimalPage,
  renderGuidePage,
  renderGuidesPage,
  renderHomePage,
  renderSpeciesPage,
  renderSpeciesRedirectPage,
  withHomeMeta,
} from "./seo-plugin.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const template = `<html><head><title>Old</title>
<meta name="description" content="Old" />
<link rel="canonical" href="https://example.com/" />
</head><body><div id="root"></div></body></html>`;
const guide = {
  _id: "guide-test",
  title: { pl: "Gekon & poradnik", en: "Gecko guide" },
  excerpt: { pl: "Wprowadzenie" },
  body: [
    { _key: "heading", _type: "block", style: "h2", children: [
      { _key: "heading-text", _type: "span", text: "Jak dbać?", marks: [] },
    ] },
    { _key: "paragraph", _type: "block", style: "normal", markDefs: [
      { _key: "link", _type: "link", href: "https://example.com/", openInNewTab: true },
    ], children: [
      { _key: "text", _type: "span", text: "Tekst ", marks: [] },
      { _key: "linked", _type: "span", text: "z linkiem", marks: ["link", "strong"] },
      { _key: "unsafe", _type: "span", text: "</script><script>alert(1)</script>", marks: [] },
    ] },
    { _key: "item", _type: "block", listItem: "bullet", level: 1, children: [
      { _key: "item-text", _type: "span", text: "Lista", marks: [] },
    ] },
    { _key: "image", _type: "image", assetUrl: "https://example.com/gecko.jpg", alt: "Gekon", layout: "left" },
  ],
};

let server;
let renderGuide;
let renderGuides;
let renderAnimal;
let renderHome;
let renderSpecies;
let sanityImageSrcSet;
let sanityHeroSizes;
let speciesViewState;
before(async () => {
  server = await createServer({
    configFile: false,
    root,
    plugins: [react()],
    resolve: { alias: { "@": root } },
    server: { middlewareMode: true },
    appType: "custom",
  });
  ({ renderGuide } = await server.ssrLoadModule("/scripts/render-guide.tsx"));
  ({ renderGuides } = await server.ssrLoadModule("/scripts/render-guides.tsx"));
  ({ renderAnimal } = await server.ssrLoadModule("/scripts/render-animal.tsx"));
  ({ renderHome } = await server.ssrLoadModule("/scripts/render-home.tsx"));
  ({ renderSpecies } = await server.ssrLoadModule("/scripts/render-species.tsx"));
  ({ sanityImageSrcSet, sanityHeroSizes } = await server.ssrLoadModule("/lib/sanity-image.ts"));
  speciesViewState = await server.ssrLoadModule("/lib/species-view-state.ts");
});
after(async () => {
  await server?.close();
});

test("guide HTML contains the actual formatted article and safe snapshot", () => {
  const html = renderGuidePage(template, guide, renderGuide);
  assert.match(html, /<title>Gekon &amp; poradnik \| O ty gadzie!<\/title>/);
  assert.match(html, /rel="canonical" href="https:\/\/o-ty-gadzie\.pl\/guides\/guide-test\/"/);
  const [article] = html.match(/<article[\s\S]*?<\/article>/) || [];
  assert.ok(article);
  assert.match(article, /<h1[^>]*>Gekon &amp; poradnik<\/h1>/);
  assert.match(article, /<h3[^>]*>Jak dbać\?<\/h3>/);
  assert.match(article, /<strong>z linkiem<\/strong>/);
  assert.match(article, /href="https:\/\/example\.com\/"/);
  assert.match(article, /<li[^>]*>Lista<\/li>/);
  assert.match(article, /<img[^>]*alt="Gekon"/);
  assert.match(article, /&lt;\/script&gt;/);
  const structuredData = html.match(
    /<script id="page-jsonld" type="application\/ld\+json">([\s\S]*?)<\/script>/,
  );
  assert.ok(structuredData);
  assert.equal(JSON.parse(structuredData[1])["@type"], "Article");
  const snapshot = html.match(/<script id="guide-snapshot" type="application\/json">([\s\S]*?)<\/script>/);
  assert.ok(snapshot);
  assert.deepEqual(JSON.parse(snapshot[1]), guide);
  assert.doesNotMatch(snapshot[1], /<\/script>/i);
});

test("guide list is server-rendered with a compact hydration snapshot", () => {
  const guides = [
    {
      _id: "guide-list-test",
      title: { pl: "Wskazówki dla gekona" },
      excerpt: { pl: "Jak przygotować terrarium." },
      speciesId: "gecko-species",
      speciesName: { pl: "Gekon orzęsiony" },
      imageUrl: "https://example.com/gecko-guide.jpg",
    },
  ];
  const html = renderGuidesPage(template, guides, renderGuides);
  const [page] = html.split('<script id="guides-snapshot"');
  assert.match(page, /<h1[^>]*>Poradniki dla/);
  assert.match(page, /Wskazówki dla gekona/);
  assert.match(page, /Jak przygotować terrarium\./);
  const snapshot = html.match(
    /<script id="guides-snapshot" type="application\/json">([\s\S]*?)<\/script>/,
  );
  assert.ok(snapshot);
  assert.deepEqual(JSON.parse(snapshot[1]), guides);
});

test("animal profile is server-rendered with Product structured data", () => {
  const animal = {
    _id: "animal-test",
    name: { pl: "Gekon testowy" },
    species: "Gekon orzęsiony",
    speciesLatinName: "Correlophus ciliatus",
    latinName: "Correlophus ciliatus",
    morph: { pl: "Lilly White" },
    sex: { pl: "Samiec" },
    weight: "10g",
    status: "available",
    description: { pl: "Opis gekona." },
    price: "250 zł",
    imageUrl: "https://example.com/gecko.jpg?auto=format&fit=max&w=1800&q=85",
    galleryUrls: ["https://example.com/gecko-gallery.jpg"],
  };
  const html = renderAnimalPage(template, animal, renderAnimal);
  const [page] = html.split('<script id="animal-snapshot"');
  assert.match(page, /<h1[^>]*>Gekon testowy<\/h1>/);
  assert.match(page, /<meta name="description" content="Opis gekona\."/);
  const structuredData = html.match(
    /<script id="page-jsonld" type="application\/ld\+json">([\s\S]*?)<\/script>/,
  );
  assert.ok(structuredData);
  const product = JSON.parse(structuredData[1]);
  assert.equal(product["@type"], "Product");
  assert.equal(product.offers.price, 250);
  const snapshot = html.match(
    /<script id="animal-snapshot" type="application\/json">([\s\S]*?)<\/script>/,
  );
  assert.ok(snapshot);
  assert.equal(JSON.parse(snapshot[1])._id, animal._id);
});

test("guide detail returns to its originating species page", () => {
  const speciesDetail = renderGuide(guide, "?returnTo=%2Fcrested-geckos%2F");
  const speciesHeader = speciesDetail.match(/<header[\s\S]*?<\/header>/)?.[0];
  assert.ok(speciesHeader);
  assert.match(speciesHeader, /href="\/crested-geckos\/"/);
  assert.match(speciesHeader, /Wróć do strony gatunku/);

  const legacySpeciesDetail = renderGuide(
    guide,
    "?returnTo=%2Fgekony-orzesione%2F",
  );
  const legacySpeciesHeader = legacySpeciesDetail.match(/<header[\s\S]*?<\/header>/)?.[0];
  assert.ok(legacySpeciesHeader);
  assert.match(legacySpeciesHeader, /href="\/crested-geckos\/"/);

  const filteredListDetail = renderGuide(guide, "?species=snake-species");
  const filteredListHeader = filteredListDetail.match(/<header[\s\S]*?<\/header>/)?.[0];
  assert.ok(filteredListHeader);
  assert.match(filteredListHeader, /href="\/guides\/\?species=snake-species"/);

  const unsafeReturnDetail = renderGuide(
    guide,
    "?returnTo=https%3A%2F%2Fexample.com",
  );
  const unsafeReturnHeader = unsafeReturnDetail.match(/<header[\s\S]*?<\/header>/)?.[0];
  assert.ok(unsafeReturnHeader);
  assert.match(unsafeReturnHeader, /href="\/guides\/"/);
  assert.doesNotMatch(unsafeReturnHeader, /href="https:\/\/example\.com"/);
});

test("species page scroll restoration is one-time and route-specific", () => {
  const originalDescriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    "sessionStorage",
  );
  const values = new Map();
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, String(value)),
      removeItem: (key) => values.delete(key),
    },
  });

  try {
    speciesViewState.saveSpeciesPageScrollPosition("/crested-geckos/", 840);
    assert.equal(
      speciesViewState.consumeSpeciesPageScrollRestore("/corn-snakes/"),
      null,
    );
    assert.equal(
      speciesViewState.consumeSpeciesPageScrollRestore("/crested-geckos/"),
      840,
    );
    assert.equal(
      speciesViewState.consumeSpeciesPageScrollRestore("/crested-geckos/"),
      null,
    );

    speciesViewState.saveSpeciesPageScrollPosition("/corn-snakes/", 460);
    speciesViewState.clearSpeciesPageScrollRestore();
    assert.equal(
      speciesViewState.consumeSpeciesPageScrollRestore("/corn-snakes/"),
      null,
    );
  } finally {
    if (originalDescriptor) {
      Object.defineProperty(globalThis, "sessionStorage", originalDescriptor);
    } else {
      delete globalThis.sessionStorage;
    }
  }
});

test("legacy species URLs immediately redirect to their English canonical URLs", () => {
  const redirectTemplate = template.replace(
    "</head>",
    '<meta name="robots" content="index, follow" /></head>',
  );
  const html = renderSpeciesRedirectPage(
    redirectTemplate,
    "/crested-geckos/",
  );
  assert.match(html, /http-equiv="refresh" content="0;url=\/crested-geckos\/"/);
  assert.match(html, /rel="canonical" href="https:\/\/o-ty-gadzie\.pl\/crested-geckos\/"/);
  assert.match(html, /name="robots" content="noindex, follow"/);
  assert.match(html, /href="\/crested-geckos\/">Przejdź do nowej strony/);
  assert.throws(
    () => renderSpeciesRedirectPage(redirectTemplate, "https://example.com/"),
    /site-relative path/,
  );
});

test("missing root element fails the build instead of publishing an empty guide", () => {
  assert.throws(() => renderGuidePage("<html></html>", guide, renderGuide), /root element not found/);
});

test("species landing pages render distinct content, animal links and SEO metadata", () => {
  const speciesTemplate = template.replace(
    "</head>",
    `<meta property="og:title" content="Old" />
<meta property="og:description" content="Old" />
<meta property="og:url" content="https://example.com/" />
<meta name="twitter:title" content="Old" />
<meta name="twitter:description" content="Old" /></head>`,
  );
  const data = {
    settings: {
      geckoLandingImageUrl: "https://example.com/gecko-background.jpg",
      cornSnakeLandingImageUrl: "https://example.com/snake-background.jpg",
    },
    reptiles: [
      {
        _id: "gecko-test",
        name: { pl: "Gekon testowy", en: "Test gecko" },
        speciesLatinName: "Correlophus ciliatus",
        speciesName: { pl: "Gekon orzęsiony", en: "Crested gecko" },
        morph: { pl: "Lilly White", en: "Lilly White" },
        sex: { pl: "Samiec", en: "Male" },
        weight: "10g",
        status: "available",
        imageUrl: "https://example.com/gecko.jpg",
      },
    ],
    guides: [
      ...[1, 2, 3, 4].map((number) => ({
        _id: `gecko-guide-${number}`,
        title: { pl: `Poradnik gekona ${number}` },
        speciesId: "gecko-species",
        speciesName: { pl: "Gekon orzęsiony" },
        speciesLatinName: "Correlophus ciliatus",
      })),
      {
        _id: "snake-guide-1",
        title: { pl: "Poradnik węża zbożowego" },
        speciesId: "snake-species",
        speciesName: { pl: "Wąż zbożowy" },
        speciesLatinName: "Pantherophis guttatus",
      },
    ],
  };
  const speciesPages = [
    {
      key: "geckos",
      path: "crested-geckos",
      title: "Hodowla gekonów orzęsionych na Śląsku | O ty gadzie!",
      description: "Hodowla gekonów w Jastrzębiu-Zdroju.",
    },
    {
      key: "cornSnakes",
      path: "corn-snakes",
      title: "Hodowla węży zbożowych na Śląsku | O ty gadzie!",
      description: "Hodowla węży w Jastrzębiu-Zdroju.",
    },
  ];

  const geckoHtml = renderSpeciesPage(
    speciesTemplate,
    speciesPages[0],
    data,
    renderSpecies,
  );
  assert.match(geckoHtml, /<title>Hodowla gekonów orzęsionych na Śląsku \| O ty gadzie!<\/title>/);
  assert.match(geckoHtml, /rel="canonical" href="https:\/\/o-ty-gadzie\.pl\/crested-geckos\/"/);
  assert.match(geckoHtml, /<h1[^>]*>Gekony orzęsione — hodowla z troską na Śląsku<\/h1>/);
  assert.doesNotMatch(geckoHtml, /Zapytaj o hodowlę|Ask about our breeding/);
  assert.doesNotMatch(geckoHtml, /href="\/contact\/"/);
  assert.match(geckoHtml, /<h2[^>]*>Poradniki o gekonie orzęsionym\.<\/h2>/);
  assert.doesNotMatch(
    geckoHtml,
    /Dobrostan jest najważniejszy|Poradniki gatunkowe|Praktyczne wskazówki dotyczące terrarium/,
  );
  assert.match(geckoHtml, /<img[^>]*src="https:\/\/example\.com\/gecko-background\.jpg"[^>]*aria-hidden="true"/);
  assert.match(
    geckoHtml,
    /href="\/animal\/gecko-test\/\?returnTo=%2Fcrested-geckos%2F"/,
  );
  const geckoPage = geckoHtml.split('<script id="species-snapshot"')[0];
  assert.match(geckoPage, /Gekony orzęsione · Jastrzębie-Zdrój/);
  assert.match(geckoPage, /Nasze gekony/);
  assert.match(geckoPage, /<section id="species-animals" class="bg-ivory/);
  assert.match(geckoPage, /<section id="species-guides" class="bg-forest/);
  assert.match(geckoPage, /<h3[^>]*>Poradnik gekona 1<\/h3>/);
  assert.match(geckoPage, /<h3[^>]*>Poradnik gekona 2<\/h3>/);
  assert.match(geckoPage, /<h3[^>]*>Poradnik gekona 3<\/h3>/);
  assert.doesNotMatch(geckoPage, /Poradnik gekona 4/);
  assert.doesNotMatch(geckoPage, /Poradnik węża zbożowego/);
  assert.match(
    geckoPage,
    /href="\/guides\/gecko-guide-1\/\?returnTo=%2Fcrested-geckos%2F"/,
  );
  assert.equal((geckoPage.match(/<h3[^>]*>Poradnik gekona \d+<\/h3>/g) || []).length, 3);
  assert.match(
    geckoPage,
    /href="\/guides\/\?species=gecko-species&amp;returnTo=%2Fcrested-geckos%2F"[^>]*>Zobacz wszystkie poradniki/,
  );

  const snakeHtml = renderSpeciesPage(
    speciesTemplate,
    speciesPages[1],
    data,
    renderSpecies,
  );
  assert.match(snakeHtml, /<title>Hodowla węży zbożowych na Śląsku \| O ty gadzie!<\/title>/);
  assert.match(snakeHtml, /rel="canonical" href="https:\/\/o-ty-gadzie\.pl\/corn-snakes\/"/);
  assert.match(snakeHtml, /<h1[^>]*>Węże zbożowe — hodowla na Śląsku<\/h1>/);
  assert.doesNotMatch(snakeHtml, /Zapytaj o hodowlę|Ask about our breeding/);
  assert.doesNotMatch(snakeHtml, /href="\/contact\/"/);
  assert.match(snakeHtml, /<h2[^>]*>Poradniki o wężu zbożowym\.<\/h2>/);
  assert.doesNotMatch(
    snakeHtml,
    /Odpowiedzialna hodowla zaczyna się od potrzeb węża|Poradniki gatunkowe|Praktyczne wskazówki dotyczące terrarium/,
  );
  assert.match(snakeHtml, /<img[^>]*src="https:\/\/example\.com\/snake-background\.jpg"[^>]*aria-hidden="true"/);
  assert.match(snakeHtml, /Nie ma teraz profili węży zbożowych/);
  const snakePage = snakeHtml.split('<script id="species-snapshot"')[0];
  assert.match(snakePage, /<h3[^>]*>Poradnik węża zbożowego<\/h3>/);
  assert.doesNotMatch(snakePage, /Poradnik gekona/);
  assert.match(
    snakePage,
    /href="\/guides\/\?species=snake-species&amp;returnTo=%2Fcorn-snakes%2F"[^>]*>Zobacz wszystkie poradniki/,
  );
  assert.doesNotMatch(
    snakeHtml.split('<script id="species-snapshot"')[0],
    /<img[^>]*src="https:\/\/example\.com\/gecko-background\.jpg"[^>]*aria-hidden="true"/,
  );
  assert.match(snakeHtml, /id="species-snapshot" type="application\/json"/);

  const editableData = {
    ...data,
    settings: {
      ...data.settings,
      geckoLandingPage: {
        seoTitle: { pl: "Tytuł SEO z CMS" },
        seoDescription: { pl: "Opis SEO z CMS & Jastrzębie-Zdrój" },
        eyebrow: { pl: "GEKONY ORZĘSIONE · JASTRZĘBIE-ZDRÓJ" },
        collectionEyebrow: { pl: "NASZE GEKONY" },
        title: { pl: "Nagłówek z CMS" },
        introduction: { pl: "Wprowadzenie z CMS." },
        approachText: { pl: "Podejście hodowlane z CMS." },
        guidesTitle: { pl: "Poradniki z CMS" },
      },
    },
  };
  const editableHtml = renderSpeciesPage(
    speciesTemplate,
    speciesPages[0],
    editableData,
    renderSpecies,
  );
  assert.match(editableHtml, /<title>Tytuł SEO z CMS<\/title>/);
  assert.match(editableHtml, /name="description" content="Opis SEO z CMS &amp; Jastrzębie-Zdrój"/);
  assert.match(editableHtml, /<h1[^>]*>Nagłówek z CMS<\/h1>/);
  assert.match(editableHtml, /Gekony orzęsione · Jastrzębie-Zdrój/);
  assert.match(editableHtml, /Nasze gekony/);
  assert.doesNotMatch(editableHtml, /Poradniki gatunkowe|PORADNIKI GATUNKOWE/);
  const editablePage = editableHtml.split('<script id="species-snapshot"')[0];
  assert.doesNotMatch(editablePage, /GEKONY ORZĘSIONE · JASTRZĘBIE-ZDRÓJ/);
  assert.match(editableHtml, /Wprowadzenie z CMS\./);
  assert.match(editableHtml, /Podejście hodowlane z CMS\./);
  assert.match(editableHtml, /<h2[^>]*>Poradniki z CMS<\/h2>/);
});

test("homepage metadata uses published CMS values and escapes HTML", () => {
  const homeTemplate = template.replace("</head>", `<meta property="og:title" content="Old" />
<meta property="og:description" content="Old" />
<meta property="og:image" content="old.jpg" />
<meta name="twitter:title" content="Old" />
<meta name="twitter:description" content="Old" />
<meta name="twitter:image" content="old.jpg" /></head>`);
  const html = withHomeMeta(homeTemplate, {
    seoTitle: { pl: "Gekony & węże" },
    seoDescription: { pl: "Hodowla na Śląsku" },
    heroImageUrl: "https://cdn.sanity.io/image.jpg?w=2200&q=84",
  });
  assert.match(html, /<title>Gekony &amp; węże<\/title>/);
  assert.match(html, /property="og:title" content="Gekony &amp; węże"/);
  assert.match(html, /name="twitter:title" content="Gekony &amp; węże"/);
  assert.match(html, /name="description" content="Hodowla na Śląsku"/);
  assert.match(html, /property="og:description" content="Hodowla na Śląsku"/);
  assert.match(html, /name="twitter:description" content="Hodowla na Śląsku"/);
  assert.match(html, /property="og:image" content="https:\/\/cdn\.sanity\.io\/image\.jpg\?w=2200&amp;q=84"/);
  assert.match(html, /name="twitter:image" content="https:\/\/cdn\.sanity\.io\/image\.jpg\?w=2200&amp;q=84"/);
  assert.equal(withHomeMeta(homeTemplate, null), homeTemplate);
});

test("responsive Sanity variants preserve parameters and never exceed the source width", () => {
  const srcSet = sanityImageSrcSet(
    "https://cdn.sanity.io/images/project/production/abc-800x600.jpg?auto=format&fit=max&w=1800&q=85",
    [480, 800, 1200, 1800],
  );
  assert.equal(srcSet, [
    "https://cdn.sanity.io/images/project/production/abc-800x600.jpg?auto=format&fit=max&w=480&q=85 480w",
    "https://cdn.sanity.io/images/project/production/abc-800x600.jpg?auto=format&fit=max&w=800&q=85 800w",
  ].join(", "));
  assert.equal(sanityImageSrcSet("/images/hero-gecko.webp", [480, 800]), undefined);
  assert.equal(sanityImageSrcSet("https://example.com/image.jpg", [480, 800]), undefined);
  assert.equal(sanityHeroSizes("https://cdn.sanity.io/images/p/d/abc-2000x1000.jpg"), "max(100vw, 200svh, 1200px)");
  assert.equal(sanityHeroSizes("https://example.com/image.jpg"), "100vw");
});

test("homepage uses localized CMS alt text without misdescribing missing alt text", () => {
  const image = "https://cdn.sanity.io/images/project/production/abc-2000x1000.jpg?auto=format&fit=max&w=2200&q=84";
  const render = (settings) => renderHomePage(template, { settings, reptiles: [] }, renderHome, []);
  const html = render({ heroImageUrl: image, heroImageAlt: { pl: "Wąż na gałęzi" }, careImageUrl: image });
  assert.match(html, /<img[^>]*srcSet="[^"]*w=640[^"]*"[^>]*alt="Wąż na gałęzi"/);
  assert.match(html, /<img[^>]*alt=""[^>]*aria-hidden="true"[^>]*loading="lazy"/);
  assert.match(render({ heroImageUrl: image }), /<img[^>]*alt=""/);
  assert.match(render({}), /<img[^>]*alt="Gekon orzęsiony na gałęzi w tropikalnym terrarium"/);
});

test("decorative guide images are hidden while informative ones retain alt text", () => {
  const imageUrl = "https://cdn.sanity.io/images/project/production/abc-1200x800.jpg?auto=format&fit=max&w=1800&q=85";
  const html = renderGuidePage(template, {
    ...guide,
    body: [
      { _key: "informative", _type: "image", assetUrl: imageUrl, alt: "Gekon" },
      { _key: "decorative", _type: "image", assetUrl: imageUrl, alt: "Unused caption", decorative: true },
    ],
  }, renderGuide);
  assert.match(html, /<img[^>]*width="1200"[^>]*height="800"[^>]*alt="Gekon"/);
  assert.match(html, /<img[^>]*alt=""/);
  assert.doesNotMatch(html, /<figcaption[^>]*>Unused caption<\/figcaption>/);
});

test("homepage renders CMS content, animal links and a safe snapshot", () => {
  const data = {
    settings: {
      heroTitle: { pl: "Nasza hodowla" },
      heroText: { pl: "Gekony orzęsione i węże zbożowe" },
      historyText: { pl: "Jastrzębie-Zdrój </script><script>alert(1)</script>" },
      seoTitle: { pl: "Hodowla na Śląsku" },
      geckoLandingImageUrl: "https://example.com/gecko-background.jpg",
      cornSnakeLandingImageUrl: "https://example.com/snake-background.jpg",
    },
    reptiles: [{
      _id: "animal-test",
      name: { pl: "Gekon testowy" },
      speciesId: "species-test",
      speciesName: { pl: "Gekon orzęsiony" },
      speciesLatinName: "Correlophus ciliatus",
      morph: { pl: "Harlequin" },
      status: "available",
      imageUrl: "https://example.com/gecko.jpg",
    }],
  };
  const html = renderHomePage(template, data, renderHome, [
    { href: "/guides/test/", label: "Poradnik gekona" },
  ]);
  assert.match(html, /<title>Hodowla na Śląsku<\/title>/);
  assert.match(html, /<h1[^>]*>Nasza hodowla<\/h1>/);
  assert.match(html, /Gekony orzęsione i węże zbożowe/);
  assert.match(html, /Jastrzębie-Zdrój &lt;\/script&gt;/);
  assert.match(html, /href="\/crested-geckos\/"/);
  assert.match(html, /href="\/corn-snakes\/"/);
  assert.match(
    html,
    /<img src="https:\/\/example\.com\/gecko-background\.jpg" alt="" aria-hidden="true" loading="lazy" decoding="async"/,
  );
  assert.match(
    html,
    /<img src="https:\/\/example\.com\/snake-background\.jpg" alt="" aria-hidden="true" loading="lazy" decoding="async"/,
  );
  assert.doesNotMatch(
    html,
    /<img src="https:\/\/example\.com\/gecko\.jpg" alt="" aria-hidden="true" loading="lazy" decoding="async"/,
  );
  assert.match(html, /href="\/animal\/animal-test\/"/);
  assert.match(html, /href="\/guides\/test\/">Poradnik gekona/);
  const snapshot = html.match(/<script id="home-snapshot" type="application\/json">([\s\S]*?)<\/script>/);
  assert.ok(snapshot);
  assert.deepEqual(JSON.parse(snapshot[1]), data);
  assert.doesNotMatch(snapshot[1], /<\/script>/i);
  assert.throws(() => renderHomePage("<html></html>", data, renderHome, []), /root element not found/);
});
