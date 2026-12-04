import { defineArrayMember, defineField, defineType } from "sanity";
import LocalizedRichTextInput from "../LocalizedRichTextInput";

const localizedString = defineType({
  name: "localizedString",
  title: "Localized string",
  type: "object",
  fields: [
    defineField({ name: "pl", title: "Polish", type: "string" }),
    defineField({ name: "en", title: "English", type: "string" }),
  ],
});

const localizedText = defineType({
  name: "localizedText",
  title: "Localized text",
  type: "object",
  fields: [
    defineField({ name: "pl", title: "Polish", type: "text" }),
    defineField({ name: "en", title: "English", type: "text" }),
  ],
});

const speciesLandingPageContent = defineType({
  name: "speciesLandingPageContent",
  title: "Species landing page content",
  type: "object",
  fields: [
    defineField({
      name: "seoTitle",
      title: "SEO title",
      type: "localizedString",
      description: "Use the species name and target region near the beginning.",
    }),
    defineField({
      name: "seoDescription",
      title: "SEO description",
      type: "localizedText",
    }),
    defineField({
      name: "eyebrow",
      title: "Eyebrow",
      type: "localizedString",
    }),
    defineField({
      name: "title",
      title: "Main heading (H1)",
      type: "localizedString",
    }),
    defineField({
      name: "introduction",
      title: "Introduction",
      type: "localizedText",
    }),
    defineField({
      name: "animalsLink",
      title: "Link to animal collection",
      type: "localizedString",
    }),
    defineField({
      name: "approachEyebrow",
      title: "Breeding approach eyebrow",
      type: "localizedString",
    }),
    defineField({
      name: "approachText",
      title: "Breeding approach text",
      type: "localizedText",
      description:
        "Focus on breeding values and animal welfare. Keep care and preparation advice for the guides section.",
    }),
    defineField({
      name: "collectionEyebrow",
      title: "Animal collection eyebrow",
      type: "localizedString",
    }),
    defineField({
      name: "collectionTitle",
      title: "Animal collection heading",
      type: "localizedString",
    }),
    defineField({
      name: "collectionText",
      title: "Animal collection text",
      type: "localizedText",
    }),
    defineField({
      name: "noAnimals",
      title: "Empty animal collection message",
      type: "localizedText",
    }),
    defineField({
      name: "guidesTitle",
      title: "Guides heading",
      type: "localizedString",
    }),
    defineField({
      name: "noGuides",
      title: "Empty guides message",
      type: "localizedText",
    }),
    defineField({
      name: "viewAllGuides",
      title: "View all guides link",
      type: "localizedString",
    }),
  ],
});

const species = defineType({
  name: "species",
  title: "Species",
  type: "document",
  fields: [
    defineField({ name: "name", title: "Name", type: "localizedString" }),
    defineField({ name: "latinName", title: "Latin name", type: "string" }),
  ],
  preview: {
    select: { title: "name.pl", subtitle: "latinName" },
  },
});

const guideCategory = defineType({
  name: "guideCategory",
  title: "Guide category",
  type: "document",
  fields: [
    defineField({ name: "name", title: "Name", type: "localizedString" }),
  ],
  preview: {
    select: { title: "name.pl", subtitle: "name.en" },
  },
});

const guideBodyMembers = [
  defineArrayMember({
    type: "block",
    styles: [
      { title: "Paragraph", value: "normal" },
      { title: "Heading 2", value: "h2" },
      { title: "Heading 3", value: "h3" },
      { title: "Heading 4", value: "h4" },
      { title: "Quote", value: "blockquote" },
    ],
    lists: [
      { title: "Bullet", value: "bullet" },
      { title: "Numbered", value: "number" },
    ],
    marks: {
      decorators: [
        { title: "Bold", value: "strong" },
        { title: "Italic", value: "em" },
        { title: "Underline", value: "underline" },
        { title: "Code", value: "code" },
      ],
      annotations: [
        defineArrayMember({
          type: "object",
          name: "link",
          title: "Link",
          fields: [
            defineField({
              name: "href",
              title: "URL",
              type: "url",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "openInNewTab",
              title: "Open in new tab",
              type: "boolean",
              initialValue: false,
            }),
          ],
        }),
      ],
    },
  }),
  defineArrayMember({
    type: "image",
    title: "Image",
    description:
      "Zdjęcia w treści: preferowany poziomy kadr 4:3 lub 3:2; dla zdjęcia pełnej szerokości przygotuj co najmniej 1600 px szerokości. Kadr pozostaje naturalny, bez przycinania.",
    options: { hotspot: true },
    fields: [
      defineField({
        name: "alt",
        title: "Alt text",
        type: "string",
        description: "Describe the information in the image. Leave empty only for decorative images.",
        validation: (rule) => rule.custom((value, context) => {
          const parent = context.parent as { decorative?: boolean } | undefined;
          return parent?.decorative || value?.trim() ? true : "Add alt text or mark the image as decorative.";
        }).warning(),
      }),
      defineField({
        name: "decorative",
        title: "Decorative image",
        type: "boolean",
        description: "Use for images that do not add information to the text.",
        initialValue: false,
      }),
      defineField({
        name: "layout",
        title: "Placement",
        type: "string",
        initialValue: "full",
        options: {
          layout: "radio",
          list: [
            { title: "Full width", value: "full" },
            { title: "Half width, left", value: "left" },
            { title: "Half width, right", value: "right" },
          ],
        },
      }),
    ],
  }),
];

const localizedRichText = defineType({
  name: "localizedRichText",
  title: "Localized rich text",
  type: "object",
  components: { input: LocalizedRichTextInput },
  fields: [
    defineField({
      name: "pl",
      title: "Polish",
      type: "array",
      of: guideBodyMembers,
    }),
    defineField({
      name: "en",
      title: "English",
      type: "array",
      of: guideBodyMembers,
    }),
  ],
});

const reptile = defineType({
  name: "reptile",
  title: "Reptile",
  type: "document",
  fields: [
    defineField({ name: "name", title: "Name", type: "localizedString" }),
    defineField({
      name: "species",
      title: "Species",
      type: "reference",
      to: [{ type: "species" }],
    }),
    defineField({
      name: "latinName",
      title: "Latin name override",
      type: "string",
    }),
    defineField({ name: "morph", title: "Morph", type: "localizedString" }),
    defineField({ name: "sex", title: "Sex", type: "localizedString" }),
    defineField({ name: "weight", title: "Weight", type: "string" }),
    defineField({
      name: "status",
      title: "Status",
      type: "string",
      options: {
        list: [
          { title: "Available", value: "available" },
          { title: "Reserved", value: "reserved" },
          { title: "Adopted", value: "adopted" },
        ],
      },
    }),
    defineField({
      name: "description",
      title: "Description",
      type: "localizedText",
    }),
    defineField({ name: "price", title: "Price", type: "string" }),
    defineField({ name: "featured", title: "Featured", type: "boolean" }),
    defineField({
      name: "image",
      title: "Cover image",
      type: "image",
      description:
        "Zdjęcie okładkowe i galeria są wyświetlane w kadrze 4:3. Przygotuj zdjęcia poziome, najlepiej co najmniej 1200 × 900 px; zwierzę umieść centralnie, bo krawędzie mogą zostać przycięte.",
    }),
    defineField({
      name: "gallery",
      title: "Photo gallery",
      type: "array",
      of: [{ type: "image", options: { hotspot: true } }],
      description:
        "Preferowany poziomy kadr 4:3 (co najmniej 1200 × 900 px). Zdjęcia są przycinane do proporcji 4:3, więc zostaw margines wokół zwierzęcia.",
    }),
    defineField({ name: "order", title: "Order", type: "number" }),
  ],
  preview: {
    select: {
      title: "name.pl",
      subtitle: "species.name.pl",
      media: "image",
    },
  },
});

const guide = defineType({
  name: "guide",
  title: "Guide",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "localizedString",
      description:
        "Po opublikowaniu lub zmianie poradnika uruchom GitHub Actions → Deploy Vite site to GitHub Pages → Run workflow na gałęzi main. Build generuje statyczną stronę i aktualizuje plik sitemap.xml.",
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      options: { source: "title.pl" },
    }),
    defineField({ name: "excerpt", title: "Excerpt", type: "localizedRichText" }),
    defineField({
      name: "categoryRef",
      title: "Category",
      type: "reference",
      to: [{ type: "guideCategory" }],
    }),
    defineField({
      name: "species",
      title: "Species",
      type: "reference",
      to: [{ type: "species" }],
    }),
    defineField({ name: "readingTime", title: "Reading time", type: "string" }),
    defineField({
      name: "body",
      title: "Body",
      type: "array",
      description:
        "Wpisz i sformatuj tu poradnik. Dodawaj linki z paska narzędzi, a zdjęcia wstawiaj jako bloki między akapitami. Po publikacji lub zmianie uruchom workflow opisany przy polu Title.",
      of: guideBodyMembers,
    }),
    defineField({
      name: "bodyEn",
      title: "Body (English)",
      type: "array",
      description:
        "Write and format the English guide here. Add links from the text toolbar and insert images as blocks between paragraphs.",
      of: guideBodyMembers,
    }),
    defineField({
      name: "image",
      title: "Image",
      type: "image",
      description:
        "Okładka poradnika: preferowany kadr pionowy 4:5 (np. 1200 × 1500 px). Karty przycinają zdjęcie zależnie od ekranu, więc główny obiekt umieść centralnie.",
    }),
    defineField({ name: "order", title: "Order", type: "number" }),
  ],
  preview: {
    select: {
      title: "title.pl",
      subtitle: "categoryRef.name.pl",
      media: "image",
    },
    prepare({ title, subtitle, media }) {
      return {
        title,
        subtitle,
        media,
      };
    },
  },
});

const siteSettings = defineType({
  name: "siteSettings",
  title: "Site settings",
  type: "document",
  groups: [
    { name: "home", title: "Strona główna", default: true },
    { name: "geckos", title: "Gekony orzęsione" },
    { name: "cornSnakes", title: "Węże zbożowe" },
  ],
  fields: [
    defineField({
      name: "brandName",
      title: "Brand name",
      type: "string",
      group: "home",
    }),
    defineField({
      name: "logo",
      title: "Logo",
      type: "image",
      group: "home",
      description:
        "Preferowany plik kwadratowy 1:1, np. 512 × 512 px; najlepiej PNG z przezroczystym tłem lub SVG.",
    }),
    defineField({
      name: "heroEyebrow",
      title: "Hero eyebrow",
      type: "localizedString",
      group: "home",
    }),
    defineField({
      name: "heroTitle",
      title: "Hero title",
      type: "localizedString",
      group: "home",
    }),
    defineField({
      name: "heroText",
      title: "Hero text",
      type: "localizedText",
      group: "home",
    }),
    defineField({
      name: "heroImage",
      title: "Hero image",
      type: "image",
      group: "home",
      description:
        "Tło na całą szerokość ekranu: poziomy kadr 16:9 lub szerszy, najlepiej co najmniej 2200 × 1240 px. Tekst leży po lewej, więc zostaw tam spokojne miejsce; ważny obiekt trzymaj blisko środka lub po prawej. Na telefonie kadr jest mocno przycinany.",
      fields: [
        defineField({
          name: "alt",
          title: "Alt text",
          type: "localizedString",
          description: "Describe the image in Polish and English. Without a description it is treated as decorative.",
          validation: (rule) => rule.custom((value) => {
            if (!value || typeof value !== "object") return "Add alt text in Polish and English.";
            const alt = value as { pl?: string; en?: string };
            return alt.pl?.trim() && alt.en?.trim() ? true : "Add alt text in Polish and English.";
          }).warning(),
        }),
      ],
    }),
    defineField({
      name: "geckoLandingImage",
      title: "Crested gecko page and home tile background",
      type: "image",
      group: "geckos",
      description:
        "Tło strony gekonów i kafelka na stronie głównej. Preferowany poziomy kadr 16:9 (co najmniej 2200 × 1240 px); zostaw spokojniejsze miejsce po lewej pod tekst, a ważny obiekt umieść centralnie lub po prawej. Zdjęcie jest przycinane zależnie od ekranu.",
    }),
    defineField({
      name: "cornSnakeLandingImage",
      title: "Corn snake page and home tile background",
      type: "image",
      group: "cornSnakes",
      description:
        "Tło strony węży i kafelka na stronie głównej. Preferowany poziomy kadr 16:9 (co najmniej 2200 × 1240 px); zostaw spokojniejsze miejsce po lewej pod tekst, a ważny obiekt umieść centralnie lub po prawej. Zdjęcie jest przycinane zależnie od ekranu.",
    }),
    defineField({
      name: "geckoLandingPage",
      title: "Crested gecko landing page copy",
      type: "speciesLandingPageContent",
      group: "geckos",
    }),
    defineField({
      name: "cornSnakeLandingPage",
      title: "Corn snake landing page copy",
      type: "speciesLandingPageContent",
      group: "cornSnakes",
    }),
    defineField({
      name: "historyEyebrow",
      title: "History eyebrow",
      type: "localizedString",
      group: "home",
    }),
    defineField({
      name: "historyTitle",
      title: "History title",
      type: "localizedString",
      group: "home",
    }),
    defineField({
      name: "historyLead",
      title: "History lead",
      type: "localizedText",
      group: "home",
    }),
    defineField({
      name: "historyText",
      title: "History text",
      type: "localizedText",
      group: "home",
    }),
    defineField({
      name: "collectionEyebrow",
      title: "Collection eyebrow",
      type: "localizedString",
      group: "home",
    }),
    defineField({
      name: "collectionTitle",
      title: "Collection title",
      type: "localizedString",
      group: "home",
    }),
    defineField({
      name: "collectionNote",
      title: "Collection note",
      type: "localizedText",
      group: "home",
    }),
    defineField({
      name: "careEyebrow",
      title: "Care eyebrow",
      type: "localizedString",
      group: "home",
    }),
    defineField({
      name: "careTitle",
      title: "Care title",
      type: "localizedString",
      group: "home",
    }),
    defineField({
      name: "careText",
      title: "Care text",
      type: "localizedText",
      group: "home",
    }),
    defineField({
      name: "careImage",
      title: "Care section image",
      type: "image",
      group: "home",
      description:
        "Szerokie tło sekcji opieki: poziomy kadr 16:9 lub 2:1, najlepiej co najmniej 2200 × 1240 px. Tekst zakrywa lewą część zdjęcia, więc główny obiekt umieść centralnie lub po prawej.",
    }),
    defineField({
      name: "seoTitle",
      title: "SEO title",
      type: "localizedString",
      group: "home",
    }),
    defineField({
      name: "seoDescription",
      title: "SEO description",
      type: "localizedText",
      group: "home",
    }),
  ],
});

export const schemaTypes = [
  localizedString,
  localizedText,
  speciesLandingPageContent,
  localizedRichText,
  species,
  guideCategory,
  reptile,
  guide,
  siteSettings,
];
