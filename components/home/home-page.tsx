import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import AnimalCard from "@/components/animals/animal-card";
import SiteFooter from "@/components/layout/site-footer";
import SiteHeader from "@/components/layout/site-header";
import Eyebrow from "@/components/ui/eyebrow";
import {
  outlineButtonClassName,
  spacedTextLinkClassName,
  textLinkClassName,
} from "@/components/ui/styles";
import { useLocale } from "@/lib/locale-context";
import { getTranslations } from "@/lib/translations";
import { saveHomeViewState } from "@/lib/home-view-state";
import { localizedText, type Localized } from "@/lib/localized";
import { sanityHeroSizes, sanityImageSrcSet } from "@/lib/sanity-image";

type Animal = {
  id: string;
  name: string;
  speciesId?: string;
  species: string;
  latin: string;
  morph: string;
  sex: string;
  weight: string;
  price?: string;
  featured?: boolean;
  status: "available" | "reserved" | "adopted";
  image: string;
};

type SpeciesLandingPageContent = {
  seoTitle?: Localized;
  seoDescription?: Localized;
  eyebrow?: Localized;
  title?: Localized;
  introduction?: Localized;
  animalsLink?: Localized;
  contactLink?: Localized;
  approachEyebrow?: Localized;
  approachTitle?: Localized;
  approachText?: Localized;
  collectionEyebrow?: Localized;
  collectionTitle?: Localized;
  collectionText?: Localized;
  noAnimals?: Localized;
  guidesEyebrow?: Localized;
  guidesTitle?: Localized;
  guidesText?: Localized;
  noGuides?: Localized;
  viewAllGuides?: Localized;
};

type SiteSettings = {
  brandName?: string;
  logoUrl?: string;
  heroImageUrl?: string;
  heroImageAlt?: Localized;
  geckoLandingImageUrl?: string;
  cornSnakeLandingImageUrl?: string;
  geckoLandingPage?: SpeciesLandingPageContent;
  cornSnakeLandingPage?: SpeciesLandingPageContent;
  careImageUrl?: string;
  heroEyebrow?: Localized;
  heroTitle?: Localized;
  heroText?: Localized;
  historyEyebrow?: Localized;
  historyTitle?: Localized;
  historyLead?: Localized;
  historyText?: Localized;
  collectionEyebrow?: Localized;
  collectionTitle?: Localized;
  collectionNote?: Localized;
  careEyebrow?: Localized;
  careTitle?: Localized;
  careText?: Localized;
  seoTitle?: Localized;
  seoDescription?: Localized;
};
type HomePageProps = {
  animals: Animal[];
  settings?: SiteSettings | null;
  initialShowAll?: boolean;
  initialFilter?: string;
};

function SectionNumber({
  number,
  tone = "light",
}: {
  number: string;
  tone?: "light" | "dark";
}) {
  return (
    <span
      className={`font-mono text-[12px] tracking-[0.18em] ${
        tone === "dark" ? "text-muted" : "text-[#e9e4d7]"
      }`}
    >
      {number} <i className="mx-2 not-italic text-gold">/</i> 04
    </span>
  );
}

const sectionNumberPositionClassName =
  "absolute right-[5.5vw] bottom-7 max-[700px]:hidden min-[2000px]:right-[calc((100vw-1680px)/2)]";

export default function HomePage({
  animals,
  settings,
  initialShowAll = false,
  initialFilter = "all",
}: HomePageProps) {
  const { locale } = useLocale();
  const translations = getTranslations(locale);
  const [menuOpen, setMenuOpen] = useState(false);
  const [filter, setFilter] = useState(initialFilter);
  const [showAll, setShowAll] = useState(initialShowAll);

  useEffect(() => {
    saveHomeViewState({ showAll, filter });
  }, [showAll, filter]);

  // Layout effect so the listener is removed in the same commit that leaves the
  // page, before the shorter next page clamps the scroll position to the top.
  useLayoutEffect(() => {
    let frame = 0;
    const saveScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() =>
        saveHomeViewState({ scrollY: window.scrollY }),
      );
    };

    window.addEventListener("scroll", saveScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", saveScroll);
    };
  }, []);
  const species = useMemo(() => {
    const speciesById = new Map<string, string>();

    animals.forEach((animal) => {
      if (animal.speciesId && animal.species) {
        speciesById.set(animal.speciesId, animal.species);
      }
    });

    return Array.from(speciesById, ([id, name]) => ({ id, name }));
  }, [animals]);
  const hasSelectedSpecies = species.some(({ id }) => id === filter);
  useEffect(() => {
    if (filter !== "all" && !hasSelectedSpecies) setFilter("all");
  }, [filter, hasSelectedSpecies]);

  const filteredAnimals = useMemo(
    () =>
      filter === "all" || !hasSelectedSpecies
        ? animals
        : animals.filter((animal) => animal.speciesId === filter),
    [filter, hasSelectedSpecies, animals],
  );
  const visibleAnimals = showAll
    ? filteredAnimals
    : filteredAnimals.slice(0, 3);

  const filterOptions = [
    { value: "all", label: translations.home.allAnimals },
    ...species.map(({ id, name }) => ({ value: id, label: name })),
  ];

  return (
    <main className="overflow-x-clip">
      <section
        className="relative flex min-h-[max(600px,100svh)] flex-col justify-center bg-[#16251c] text-[#f3f1e8] max-[700px]:justify-center"
        id="start"
      >
        <img
          src={settings?.heroImageUrl || "/images/hero-gecko.webp"}
          srcSet={sanityImageSrcSet(settings?.heroImageUrl, [640, 960, 1280, 1800, 2200])}
          sizes={settings?.heroImageUrl ? sanityHeroSizes(settings.heroImageUrl) : undefined}
          alt={settings?.heroImageUrl ? localizedText(settings.heroImageAlt, locale) : translations.home.heroAlt}
          className="absolute inset-0 h-full w-full object-cover object-[center_37%] saturate-[0.82] max-[700px]:object-[62%_center]"
          fetchPriority="high"
          decoding="async"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(10,20,14,0.82),rgba(11,20,14,0.2)_63%,rgba(10,16,12,0.38)),linear-gradient(0deg,rgba(8,14,11,0.65),transparent_42%)]" />
        <SiteHeader
          menuOpen={menuOpen}
          onToggle={() => setMenuOpen((current) => !current)}
          onNavigate={() => setMenuOpen(false)}
          brandName={settings?.brandName}
          logoUrl={settings?.logoUrl}
        />
        <div className="relative z-[1] max-w-[720px] px-[5.5vw] pt-[150px] max-[700px]:flex max-[700px]:flex-1 max-[700px]:flex-col max-[700px]:justify-center pb-[60px] min-[2000px]:max-w-[1120px] max-[900px]:max-w-[650px] max-[700px]:px-[6vw] max-[700px]:pt-[110px] max-[700px]:pb-[48px]">
          <Eyebrow>
            {localizedText(
              settings?.heroEyebrow,
              locale,
              translations.home.heroEyebrow,
            )}
          </Eyebrow>
          <h1 className="mt-[28px] mb-[30px] max-w-[8ch] max-[700px]:mt-[40px] max-[700px]:mb-[40px] text-[clamp(58px,7vw,104px)] leading-[0.86] tracking-[-0.07em] max-[700px]:text-[clamp(64px,21vw,110px)] min-[2000px]:text-[clamp(84px,7vw,132px)]">
            {localizedText(
              settings?.heroTitle,
              locale,
              translations.home.heroTitle,
            )}
          </h1>
          <p className="mb-[35px] max-w-[48ch] max-[700px]:mb-[48px] text-[14px] min-[701px]:text-[16px] leading-[1.7] text-[#d0cec3]">
            {localizedText(
              settings?.heroText,
              locale,
              translations.home.heroText,
            )}
          </p>
          <div className="flex items-center justify-between gap-4">
            <a href="#animals" className={outlineButtonClassName}>
              <span className="max-[700px]:hidden">{translations.home.discoverAnimals}</span>
              <span className="min-[701px]:hidden">{translations.home.discoverAnimalsShort}</span>
              <ArrowRight size={16} />
            </a>
            <a
              href="#philosophy"
              aria-label={translations.home.scrollToDiscover}
              className="inline-flex text-ivory/35 transition-colors duration-300 hover:text-gold min-[701px]:hidden motion-reduce:transition-none"
            >
              <ArrowDown size={18} strokeWidth={1.5} className="motion-safe:animate-bounce" aria-hidden="true" />
            </a>
          </div>
        </div>
        <div className="pointer-events-none absolute right-[5.5vw] bottom-[60px] left-[5.5vw] flex items-end justify-end min-[2000px]:mx-auto min-[2000px]:max-w-[1680px] max-[700px]:hidden">
          <a
            href="#philosophy"
            aria-label={translations.home.scrollToDiscover}
            className="pointer-events-auto group inline-flex flex-col items-center gap-2 text-ivory/35 drop-shadow-[0_1px_5px_rgba(0,0,0,0.8)] transition-colors duration-300 hover:text-gold motion-reduce:transition-none"
          >
            <span
              aria-hidden="true"
              className="h-8 w-px bg-gradient-to-b from-transparent to-current"
            />
            <ArrowDown size={16} strokeWidth={1.5} className="motion-safe:animate-bounce" aria-hidden="true" />
          </a>
        </div>
      </section>

      <section className="relative bg-ivory px-[11vw] pt-[120px] pb-[105px] max-[700px]:px-[7vw] max-[700px]:py-20" id="philosophy">
        <Eyebrow tone="dark">
          {localizedText(
            settings?.historyEyebrow,
            locale,
            translations.home.historyEyebrow,
          )}
        </Eyebrow>
        <div className="mt-[44px] mb-[85px] flex max-w-[1100px] items-start justify-between gap-[7vw] max-[700px]:mt-[35px] max-[700px]:mb-[65px] max-[700px]:flex-col max-[700px]:gap-[35px]">
          <h2 className="m-0 max-w-[8em] text-balance text-[clamp(50px,6vw,82px)] leading-[0.95] tracking-[-0.055em] text-forest">
            {localizedText(
              settings?.historyTitle,
              locale,
              translations.home.historyTitle,
            )}
          </h2>
          <div className="max-w-[390px] pt-[11px] text-[14px] min-[701px]:text-[16px] leading-[1.8] text-[#73766d]">
            <p className="mb-[23px] font-display text-[21px] leading-[1.25] text-ink">
              {localizedText(
                settings?.historyLead,
                locale,
                translations.home.historyLead,
              )}
            </p>
            <p>
              {localizedText(
                settings?.historyText,
                locale,
                translations.home.historyText,
              )}
            </p>
            <a href="#contact" className={`${spacedTextLinkClassName} text-forest`}>
              {translations.home.historyLink} <ArrowUpRight size={15} />
            </a>
          </div>
        </div>
        <span className={sectionNumberPositionClassName}>
          <SectionNumber number="02" tone="dark" />
        </span>
      </section>

      <section
        id="species"
        className="bg-forest px-[11vw] pt-[120px] pb-[105px] text-ivory max-[700px]:px-[7vw] max-[700px]:py-20"
      >
        <div className="mx-auto max-w-[1100px]">
          <Eyebrow>{translations.home.speciesEyebrow}</Eyebrow>
          <h2 className="mt-7 mb-10 max-w-[9em] text-balance text-[clamp(44px,5.5vw,74px)] leading-[0.96] tracking-[-0.055em] text-ivory">
            {translations.home.speciesTitle}
          </h2>
          <div className="grid grid-cols-2 gap-4 max-[700px]:grid-cols-1">
            {[
              {
                path: "/crested-geckos/",
                number: "01",
                image: settings?.geckoLandingImageUrl,
                title: translations.home.geckosTitle,
                description: translations.home.geckosText,
              },
              {
                path: "/corn-snakes/",
                number: "02",
                image: settings?.cornSnakeLandingImageUrl,
                title: translations.home.cornSnakesTitle,
                description: translations.home.cornSnakesText,
              },
            ].map((species) => (
              <Link
                key={species.path}
                to={species.path}
                className="group relative isolate flex min-h-[260px] flex-col justify-between overflow-hidden bg-forest-2 p-8 text-ivory transition-colors duration-300 hover:bg-forest motion-reduce:transition-none max-[700px]:min-h-[230px] max-[700px]:p-6"
              >
                {species.image && (
                  <img
                    src={species.image}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none"
                  />
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-[linear-gradient(90deg,rgba(10,20,14,0.9),rgba(10,20,14,0.5)_75%),linear-gradient(0deg,rgba(8,14,11,0.62),transparent_58%)]"
                />
                <span className="relative z-[1] font-mono text-[12px] tracking-[0.18em] text-[#d0cec3]">
                  {species.number} <i className="mx-2 not-italic text-gold">/</i> 02
                </span>
                <div className="relative z-[1]">
                  <h3 className="mb-3 font-display text-[clamp(28px,3vw,42px)] font-normal leading-tight tracking-[-0.035em]">
                    {species.title}
                  </h3>
                  <p className="mb-6 max-w-[420px] text-[14px] leading-[1.65] text-[#b8c0b2]">
                    {species.description}
                  </p>
                  <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-gold">
                    {translations.home.speciesLink}
                    <ArrowUpRight
                      size={15}
                      className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="relative bg-ivory px-[5.5vw] pt-[115px] pb-[85px] text-ink max-[700px]:px-[6vw] max-[700px]:py-20" id="animals">
        <div className="mb-[68px] flex max-w-[1100px] items-end justify-between gap-x-[clamp(32px,6vw,88px)] max-[700px]:mb-[45px] max-[700px]:block">
          <div>
            <Eyebrow tone="dark">
              {localizedText(
                settings?.collectionEyebrow,
                locale,
                translations.home.collectionEyebrow,
              )}
            </Eyebrow>
            <h2 className="mt-7 mb-0 max-w-[8em] text-balance text-[clamp(50px,6vw,82px)] leading-[0.95] tracking-[-0.055em] text-forest">
              {localizedText(
                settings?.collectionTitle,
                locale,
                translations.home.collectionTitle,
              )}
            </h2>
          </div>
          <p className="mb-1 max-w-[430px] text-[14px] min-[701px]:text-[16px] leading-[1.7] text-[#73766d] max-[700px]:mt-[25px]">
            {localizedText(
              settings?.collectionNote,
              locale,
              translations.home.collectionNote,
            )}
          </p>
        </div>
        <div className="mb-[27px] flex flex-wrap items-center justify-between gap-5 border-b border-[#d7d7ca] pb-[17px] max-[700px]:items-start">
          <div className="flex flex-wrap gap-[25px] max-[700px]:gap-3">
            {filterOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`border-0 bg-transparent p-0 text-[12px] uppercase tracking-[0.1em] text-muted transition-colors duration-200 hover:text-forest motion-reduce:transition-none ${filter === option.value ? "font-bold text-forest" : ""}`}
                onClick={() => {
                  setFilter(option.value);
                }}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-[18px] max-[900px]:grid-cols-2 max-[700px]:grid-cols-1">
          {visibleAnimals.map((animal) => (
            <AnimalCard animal={animal} tone="light" key={animal.id} />
          ))}
        </div>
        <div className="mt-[55px] flex items-center justify-between text-[12px] text-muted">
          <span>
            {String(
              Math.min(visibleAnimals.length, filteredAnimals.length),
            ).padStart(2, "0")}{" "}
            / {String(filteredAnimals.length).padStart(2, "0")}
          </span>
          {filteredAnimals.length > 3 && (
            <button
              type="button"
              className={`${textLinkClassName} mt-0 cursor-pointer border-x-0 border-t-0 bg-transparent text-forest`}
              onClick={() => setShowAll((current) => !current)}
            >
              {showAll ? translations.home.showLess : translations.home.showAll}{" "}
              <ArrowUpRight size={15} />
            </button>
          )}
        </div>
        <span className={sectionNumberPositionClassName}>
          <SectionNumber number="03" tone="dark" />
        </span>
      </section>

      <section className="relative flex min-h-[580px] items-center overflow-hidden bg-forest text-ivory" id="care">
        <img
          src={settings?.careImageUrl || "/images/hero-gecko.webp"}
          srcSet={sanityImageSrcSet(settings?.careImageUrl, [640, 960, 1280, 1800, 2200])}
          sizes={settings?.careImageUrl ? "100vw" : undefined}
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover object-[center_49%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(90deg,rgba(15,34,24,0.94),rgba(15,34,24,0.7))]"
        />
        <div className="relative z-[1] max-w-[820px] px-[11vw] py-20 max-[700px]:px-[7vw]">
          <Eyebrow>
            {localizedText(
              settings?.careEyebrow,
              locale,
              translations.home.careEyebrow,
            )}
          </Eyebrow>
          <h2 className="my-7 max-w-[8em] text-balance text-[clamp(50px,6vw,82px)] leading-[0.95] tracking-[-0.055em]">
            {localizedText(
              settings?.careTitle,
              locale,
              translations.home.careTitle,
            )}
          </h2>
          <p className="mb-[30px] max-w-[350px] text-[14px] min-[701px]:max-w-[560px] min-[701px]:text-[16px] leading-[1.75] text-[#b8c0b2]">
            {localizedText(
              settings?.careText,
              locale,
              translations.home.careText,
            )}
          </p>
          <Link to="/guides/" className={outlineButtonClassName}>
            {translations.home.guidesLink} <ArrowUpRight size={16} />
          </Link>
        </div>
        <span className={`${sectionNumberPositionClassName} z-[1]`}>
          <SectionNumber number="04" />
        </span>
      </section>

      <SiteFooter logoUrl={settings?.logoUrl} />
    </main>
  );
}
