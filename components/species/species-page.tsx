import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import AnimalCard from "@/components/animals/animal-card";
import { GuideCard, type Guide } from "@/components/guides/guide-pages";
import { ContactFormModal } from "@/components/contact/contact-form";
import Seo from "@/components/seo";
import SiteFooter from "@/components/layout/site-footer";
import SiteHeader from "@/components/layout/site-header";
import Eyebrow, { sentenceCaseLabel } from "@/components/ui/eyebrow";
import { outlineButtonClassName } from "@/components/ui/styles";
import { useLocale, type Locale } from "@/lib/locale-context";
import { getTranslations } from "@/lib/translations";
import {
  mapHomeData,
  type HomeData,
  type HomeAnimal,
  type HomeSettings,
} from "@/lib/home-data";
import { localizedText, type Localized } from "@/lib/localized";
import { sanityImageSrcSet } from "@/lib/sanity-image";
import {
  consumeSpeciesPageScrollRestore,
  saveSpeciesPageScrollPosition,
} from "@/lib/species-view-state";
import {
  guidesQuery,
  reptilesQuery,
  sanityClient,
  siteSettingsQuery,
} from "@/lib/sanity";

export const SPECIES_PAGES = [
  {
    key: "geckos",
    path: "crested-geckos",
    latinName: "Correlophus ciliatus",
  },
  {
    key: "cornSnakes",
    path: "corn-snakes",
    latinName: "Pantherophis guttatus",
  },
] as const;

export type SpeciesPageKey = (typeof SPECIES_PAGES)[number]["key"];
export type SpeciesPageData = HomeData & { guides: Guide[] };

function readSpeciesSnapshot(): SpeciesPageData | null {
  if (typeof document === "undefined") return null;
  const snapshot = document.getElementById("species-snapshot");
  if (!snapshot?.textContent) return null;

  try {
    const value: SpeciesPageData = JSON.parse(snapshot.textContent);
    if (
      !value ||
      !Array.isArray(value.reptiles) ||
      !Array.isArray(value.guides) ||
      !value.settings ||
      typeof value.settings !== "object"
    ) {
      throw new Error("Invalid species page snapshot");
    }
    return value;
  } catch (error) {
    console.error("Could not read the prerendered species page snapshot", error);
    return null;
  }
}

function getSpeciesCopy(
  key: SpeciesPageKey,
  locale: Locale,
  settings?: HomeSettings | null,
) {
  const fallback = getTranslations(locale).speciesPages[key];
  const cmsCopy =
    key === "geckos" ? settings?.geckoLandingPage : settings?.cornSnakeLandingPage;
  const text = (value: Localized | undefined, defaultValue: string) =>
    localizedText(value, locale) || defaultValue;

  return {
    ...fallback,
    seoTitle: text(cmsCopy?.seoTitle, fallback.seoTitle),
    seoDescription: text(cmsCopy?.seoDescription, fallback.seoDescription),
    eyebrow: text(cmsCopy?.eyebrow, fallback.eyebrow),
    title: text(cmsCopy?.title, fallback.title),
    introduction: text(cmsCopy?.introduction, fallback.introduction),
    animalsLink: text(cmsCopy?.animalsLink, fallback.animalsLink),
    contactLink: text(cmsCopy?.contactLink, fallback.contactLink),
    approachEyebrow: text(cmsCopy?.approachEyebrow, fallback.approachEyebrow),
    approachText: text(cmsCopy?.approachText, fallback.approachText),
    collectionEyebrow: text(cmsCopy?.collectionEyebrow, fallback.collectionEyebrow),
    collectionTitle: text(cmsCopy?.collectionTitle, fallback.collectionTitle),
    collectionText: text(cmsCopy?.collectionText, fallback.collectionText),
    noAnimals: text(cmsCopy?.noAnimals, fallback.noAnimals),
    guidesTitle: text(cmsCopy?.guidesTitle, fallback.guidesTitle),
    noGuides: text(cmsCopy?.noGuides, fallback.noGuides),
    viewAllGuides: text(cmsCopy?.viewAllGuides, fallback.viewAllGuides),
  };
}

export default function SpeciesPage({
  speciesKey,
  initialData,
}: {
  speciesKey: SpeciesPageKey;
  initialData?: SpeciesPageData;
}) {
  const { locale } = useLocale();
  const species = SPECIES_PAGES.find((page) => page.key === speciesKey);
  if (!species) throw new Error(`Unknown species page: ${speciesKey}`);

  const [data, setData] = useState<SpeciesPageData | null>(
    () => initialData || readSpeciesSnapshot(),
  );
  const [isLoading, setIsLoading] = useState(data === null);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [guidesLoading, setGuidesLoading] = useState(data === null);
  const [guidesRefreshFailed, setGuidesRefreshFailed] = useState(false);
  const [guidesLoadFailed, setGuidesLoadFailed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const dataRef = useRef(data);
  dataRef.current = data;
  const copy = getSpeciesCopy(speciesKey, locale, data?.settings);

  useEffect(() => {
    let isActive = true;
    const hasSnapshot = dataRef.current !== null;
    document.getElementById("species-snapshot")?.remove();
    setRefreshFailed(false);
    setLoadFailed(false);
    setGuidesRefreshFailed(false);
    setGuidesLoadFailed(false);

    Promise.all([
      sanityClient.fetch<HomeData["reptiles"]>(reptilesQuery),
      sanityClient.fetch<HomeData["settings"] | null>(siteSettingsQuery),
    ])
      .then(([reptiles, settings]) => {
        if (!Array.isArray(reptiles)) {
          throw new Error("Invalid CMS response: reptiles must be an array");
        }
        if (isActive) {
          setData((current) => ({
            reptiles,
            settings: settings || {},
            guides: current?.guides || dataRef.current?.guides || [],
          }));
          setIsLoading(false);
        }
      })
      .catch((error: unknown) => {
        console.error("Could not refresh species page content", error);
        if (!isActive) return;
        if (hasSnapshot) setRefreshFailed(true);
        else setLoadFailed(true);
        setIsLoading(false);
      });

    sanityClient
      .fetch<Guide[]>(guidesQuery)
      .then((guides) => {
        if (!Array.isArray(guides)) {
          throw new Error("Invalid CMS response: guides must be an array");
        }
        if (isActive) {
          setData((current) => ({
            reptiles: current?.reptiles || dataRef.current?.reptiles || [],
            settings: current?.settings || dataRef.current?.settings || {},
            guides,
          }));
          setGuidesLoading(false);
        }
      })
      .catch((error: unknown) => {
        console.error("Could not refresh species page guides", error);
        if (!isActive) return;
        if (hasSnapshot) setGuidesRefreshFailed(true);
        else setGuidesLoadFailed(true);
        setGuidesLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [speciesKey]);

  useEffect(() => {
    if (isLoading || guidesLoading) return;

    const scrollY = consumeSpeciesPageScrollRestore(`/${species.path}/`);
    if (scrollY === null) return;

    window.setTimeout(() => {
      if (window.location.pathname !== `/${species.path}/`) return;

      const root = document.documentElement;
      const previousScrollBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo(0, scrollY);
      root.style.scrollBehavior = previousScrollBehavior;
    }, 0);
  }, [guidesLoading, isLoading, species.path]);

  const allAnimals: HomeAnimal[] = data
    ? mapHomeData(data.reptiles, data.settings, locale).animals
    : [];
  const animals = allAnimals.filter(
    (animal) => animal.latin.toLocaleLowerCase() === species.latinName.toLocaleLowerCase(),
  );
  const settings = data?.settings;
  const heroImage =
    speciesKey === "geckos"
      ? settings?.geckoLandingImageUrl
      : settings?.cornSnakeLandingImageUrl;
  const speciesGuides = (data?.guides || [])
    .filter((guide) => guide.speciesLatinName === species.latinName)
    .slice(0, 3);
  const guideSpeciesId = data?.guides.find(
    (guide) =>
      guide.speciesLatinName === species.latinName && guide.speciesId,
  )?.speciesId;
  const speciesPagePath = `/${species.path}/`;
  const guideListParams = new URLSearchParams();
  if (guideSpeciesId) guideListParams.set("species", guideSpeciesId);
  guideListParams.set("returnTo", speciesPagePath);
  const guidesHref = `/guides/?${guideListParams.toString()}`;

  return (
    <>
      <Seo
        title={copy.seoTitle}
        description={copy.seoDescription}
        path={`/${species.path}/`}
      />
      <main className="overflow-x-clip">
        <section
          id="start"
          className="species-hero relative flex min-h-[min(760px,100svh)] flex-col justify-center overflow-hidden bg-forest px-[5.5vw] pt-[150px] pb-[60px] text-ivory max-[700px]:px-[6vw] max-[700px]:pt-[110px] max-[700px]:pb-[48px]"
        >
          {heroImage && (
            <img
              src={heroImage}
              srcSet={sanityImageSrcSet(heroImage, [640, 960, 1280, 1800, 2200])}
              sizes="100vw"
              alt=""
              aria-hidden="true"
              fetchPriority="high"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          )}
          {heroImage && (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(90deg,rgba(10,20,14,0.9),rgba(10,20,14,0.53)_70%,rgba(10,20,14,0.5)),linear-gradient(0deg,rgba(8,14,11,0.7),transparent_60%)]"
            />
          )}
          <SiteHeader
            menuOpen={menuOpen}
            onToggle={() => setMenuOpen((current) => !current)}
            onNavigate={() => setMenuOpen(false)}
            brandName={settings?.brandName}
            logoUrl={settings?.logoUrl}
          />
          <div className="species-hero__content relative z-[1] mx-auto w-full max-w-[1240px]">
            <nav aria-label={locale === "pl" ? "Okruszki nawigacyjne" : "Breadcrumb"}>
              <Link
                to="/"
                className="text-[11px] tracking-[0.16em] text-[#b8c0b2] transition-colors hover:text-gold"
              >
                {locale === "pl" ? "Strona główna" : "Home"}
              </Link>
              <span className="mx-3 text-gold" aria-hidden="true">
                /
              </span>
              <span className="text-[11px] tracking-[0.16em] text-[#b8c0b2]">
                {sentenceCaseLabel(copy.eyebrow)}
              </span>
            </nav>
            <div className="species-hero__copy mt-[58px] max-w-[820px] max-[700px]:mt-[42px]">
              <Eyebrow>{copy.eyebrow}</Eyebrow>
              <h1 className="species-hero__title mt-7 mb-7 text-balance text-[clamp(54px,8vw,112px)] leading-[0.9] tracking-[-0.065em]">
                {copy.title}
              </h1>
              <p className="species-hero__intro max-w-[650px] text-[16px] leading-[1.75] text-[#d0cec3]">
                {copy.introduction}
              </p>
              <div className="species-hero__actions mt-9 flex flex-wrap items-center gap-x-7 gap-y-5 max-[700px]:mt-12">
                <a href="#species-animals" className={outlineButtonClassName}>
                  {copy.animalsLink} <ArrowRight size={16} />
                </a>
                <a
                  href="#species-animals"
                  aria-label={getTranslations(locale).home.scrollToDiscover}
                  className="inline-flex text-ivory/35 transition-colors duration-300 hover:text-gold min-[701px]:hidden motion-reduce:transition-none"
                >
                  <ArrowDown
                    size={18}
                    strokeWidth={1.5}
                    className="motion-safe:animate-bounce"
                    aria-hidden="true"
                  />
                </a>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setContactOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-[12px] uppercase tracking-[0.16em] text-[#d0cec3] transition-colors hover:text-gold"
                >
                  {copy.contactLink} <ArrowUpRight size={15} />
                </button>
                <a
                  href="#species-animals"
                  aria-label={getTranslations(locale).home.scrollToDiscover}
                  className="group relative ml-auto hidden items-center text-ivory/35 drop-shadow-[0_1px_5px_rgba(0,0,0,0.8)] transition-colors duration-300 hover:text-gold motion-reduce:transition-none min-[701px]:inline-flex"
                >
                  <span
                    aria-hidden="true"
                    className="absolute bottom-full left-1/2 mb-1 h-5 w-px bg-gradient-to-b from-transparent to-current"
                  />
                  <ArrowDown
                    size={18}
                    strokeWidth={1.5}
                    className="motion-safe:animate-bounce"
                    aria-hidden="true"
                  />
                </a>
              </div>
            </div>
          </div>
        </section>

        <section
          id="species-animals"
          className="bg-ivory px-[5.5vw] pt-[115px] pb-[85px] text-ink max-[700px]:px-[6vw] max-[700px]:py-20"
        >
          <div className="mx-auto max-w-[1240px]">
            <Eyebrow tone="dark">{copy.collectionEyebrow}</Eyebrow>
            <div className="mt-7 mb-12 flex items-end justify-between gap-8 max-[700px]:mb-9 max-[700px]:block">
              <h2 className="m-0 max-w-[9em] text-balance text-[clamp(42px,5.5vw,74px)] leading-[0.96] tracking-[-0.055em] text-forest">
                {copy.collectionTitle}
              </h2>
              <p className="mb-1 max-w-[440px] text-[15px] leading-[1.7] text-[#73766d] max-[700px]:mt-5">
                {copy.collectionText}
              </p>
            </div>
            {refreshFailed && (
              <p role="alert" className="mb-6 text-[14px] text-[#805b2b]">
                {copy.refreshWarning}
              </p>
            )}
            {loadFailed && (
              <p role="alert" className="mb-6 text-[14px] text-error">
                {copy.loadError}
              </p>
            )}
            {isLoading ? (
              <p className="text-[14px] text-muted">{copy.loadingAnimals}</p>
            ) : loadFailed ? null : (
              animals.length > 0 ? (
                <div className="grid grid-cols-3 gap-[18px] max-[900px]:grid-cols-2 max-[700px]:grid-cols-1">
                  {animals.map((animal) => (
                    <AnimalCard
                      animal={animal}
                      tone="light"
                      key={animal.id}
                      returnTo={speciesPagePath}
                      onNavigate={() =>
                        saveSpeciesPageScrollPosition(
                          speciesPagePath,
                          window.scrollY,
                        )
                      }
                    />
                  ))}
                </div>
              ) : (
                <p className="max-w-[620px] text-[15px] leading-[1.7] text-[#73766d]">
                  {copy.noAnimals}
                </p>
              )
            )}
          </div>
        </section>

        <section
          id="species-guides"
          className="bg-forest px-[5.5vw] pt-[120px] pb-[105px] text-ivory max-[700px]:px-[7vw] max-[700px]:py-20"
        >
          <div className="mx-auto max-w-[1240px]">
            <Eyebrow>{copy.approachEyebrow}</Eyebrow>
            <div className="mt-9 grid grid-cols-[1fr_0.8fr] gap-[9vw] max-[700px]:grid-cols-1 max-[700px]:gap-7">
              <h2 className="m-0 max-w-[9em] text-balance text-[clamp(42px,5.5vw,74px)] leading-[0.96] tracking-[-0.055em]">
                {copy.guidesTitle}
              </h2>
              <div className="pt-2 text-[15px] leading-[1.8] text-[#a7afa0]">
                <p>{copy.approachText}</p>
                <p className="mt-5 font-display text-[20px] italic text-ivory">
                  {species.latinName}
                </p>
              </div>
            </div>

            <div className="mt-[72px] max-[700px]:mt-12">
              {guidesRefreshFailed && (
                <p role="alert" className="mt-8 text-[14px] text-[#d0cec3]">
                  {copy.guidesRefreshWarning}
                </p>
              )}
              {guidesLoadFailed ? (
                <p role="alert" className="mt-8 text-[14px] text-[#ffd0c9]">
                  {copy.guidesLoadError}
                </p>
              ) : guidesLoading ? (
                <p className="mt-8 text-[14px] text-[#a7afa0]">
                  {copy.loadingGuides}
                </p>
              ) : speciesGuides.length > 0 ? (
                <div className="mt-9 grid grid-cols-3 gap-[18px] max-[900px]:grid-cols-2 max-[700px]:grid-cols-1">
                  {speciesGuides.map((guide, index) => (
                    <div
                      className={
                        index === 2
                          ? "max-[900px]:hidden"
                          : index === 1
                            ? "max-[700px]:hidden"
                            : undefined
                      }
                      key={guide._id}
                    >
                      <GuideCard
                        guide={guide}
                        index={index}
                        headingLevel="h3"
                        variant="species"
                        returnTo={`/${species.path}/`}
                        onClick={() =>
                          saveSpeciesPageScrollPosition(
                            `/${species.path}/`,
                            window.scrollY,
                          )
                        }
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-8 max-w-[620px] text-[15px] leading-[1.7] text-[#a7afa0]">
                  {copy.noGuides}
                </p>
              )}
              <Link
                to={guidesHref}
                className={`${outlineButtonClassName} mt-9`}
                onClick={() =>
                  saveSpeciesPageScrollPosition(speciesPagePath, window.scrollY)
                }
              >
                {copy.viewAllGuides} <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>
        </section>
        <ContactFormModal
          open={contactOpen}
          onClose={() => setContactOpen(false)}
        />
        <SiteFooter logoUrl={settings?.logoUrl} />
      </main>
    </>
  );
}
