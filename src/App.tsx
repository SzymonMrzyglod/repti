import {
  useLayoutEffect,
  useState,
  useEffect,
  useRef,
} from "react";
import {
  Navigate,
  Link,
  Route,
  Routes,
  useLocation,
  useParams,
  useSearchParams,
} from "react-router-dom";
import AnimalPage from "@/components/animals/animal-page";
import ContactForm from "@/components/contact/contact-form";
import LoadingState from "@/components/layout/loading-state";
import LoadError from "@/components/layout/load-error";
import NotFoundPage from "@/components/layout/not-found-page";
import Seo from "@/components/seo";
import {
  GuidesPage,
  type Guide,
} from "@/components/guides/guide-pages";
import GuidePage from "@/components/guides/guide-page";
import HomePage from "@/components/home/home-page";
import SpeciesPage from "@/components/species/species-page";
import {
  pageShellClassName,
  spacedTextLinkClassName,
} from "@/components/ui/styles";
import { useLocale } from "@/lib/locale-context";
import { localizedText } from "@/lib/localized";
import { mapHomeData, type HomeData, type HomeSettings, type SanityReptile } from "@/lib/home-data";
import {
  guideByIdQuery,
  guidesQuery,
  reptileByIdQuery,
  reptilesQuery,
  sanityClient,
  siteSettingsQuery,
} from "@/lib/sanity";
import { getTranslations } from "@/lib/translations";
import { DEFAULT_OG_IMAGE, SITE_NAME } from "@/lib/seo";
import { getHomeViewState } from "@/lib/home-view-state";
import {
  clearGuidesListScrollRestore,
  requestGuidesListScrollRestore,
} from "@/lib/guides-view-state";
import { clearSpeciesPageScrollRestore } from "@/lib/species-view-state";

function readGuidesSnapshot(): Guide[] | null {
  const snapshot = document.getElementById("guides-snapshot");
  if (!snapshot?.textContent) return null;

  try {
    const value: unknown = JSON.parse(snapshot.textContent);
    if (!Array.isArray(value)) throw new Error("Invalid guides snapshot");
    return value as Guide[];
  } catch (error) {
    console.error("Could not read the prerendered guides snapshot", error);
    return null;
  }
}

function readAnimalSnapshot(expectedId?: string): SanityReptile | null {
  const snapshot = document.getElementById("animal-snapshot");
  if (!snapshot?.textContent) return null;

  try {
    const value: unknown = JSON.parse(snapshot.textContent);
    if (
      !value ||
      typeof value !== "object" ||
      !("_id" in value) ||
      typeof value._id !== "string"
    ) {
      throw new Error("Invalid animal snapshot");
    }
    return expectedId && value._id !== expectedId
      ? null
      : (value as SanityReptile);
  } catch (error) {
    console.error("Could not read the prerendered animal snapshot", error);
    return null;
  }
}

function HomeRoute() {
  const { locale } = useLocale();
  const location = useLocation();
  const translations = getTranslations(locale);
  const [savedView] = useState(getHomeViewState);
  const [data, setData] = useState<HomeData | null>(() => {
    const snapshot = document.getElementById("home-snapshot");
    if (!snapshot?.textContent) return null;
    try {
      const value: HomeData = JSON.parse(snapshot.textContent);
      if (!value || !Array.isArray(value.reptiles) || !value.settings || typeof value.settings !== "object") {
        throw new Error("Invalid homepage snapshot");
      }
      return value;
    } catch (error) {
      console.error("Could not read the prerendered homepage snapshot", error);
      return null;
    }
  });
  const [hasError, setHasError] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);

  useLayoutEffect(() => {
    if (!data) return;
    const hashTarget = location.hash
      ? document.getElementById(decodeURIComponent(location.hash.slice(1)))
      : null;
    if (!savedView && !hashTarget) return;

    const root = document.documentElement;
    const previousScrollBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";

    try {
      if (hashTarget) {
        hashTarget.scrollIntoView();
      } else if (savedView) {
        window.scrollTo(0, savedView.scrollY);
      }
    } finally {
      root.style.scrollBehavior = previousScrollBehavior;
    }
    // Restore only once, when the home page content first appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  useEffect(() => {
    let isActive = true;
    document.getElementById("home-snapshot")?.remove();
    const hasSnapshot = data !== null;

    Promise.all([
      sanityClient.fetch<SanityReptile[]>(reptilesQuery),
      sanityClient.fetch<HomeSettings | null>(siteSettingsQuery),
    ])
      .then(([reptiles, settings]) => {
        if (isActive) {
          setData({ reptiles, settings: settings || {} });
        }
      })
      .catch((error: unknown) => {
        console.error("Could not refresh homepage content", error);
        if (isActive) {
          if (hasSnapshot) setRefreshFailed(true);
          else setHasError(true);
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  if (hasError) {
    return <main className="mx-auto max-w-[1240px] px-[5vw] py-8">{translations.home.loadError}</main>;
  }

  if (!data) return <LoadingState />;

  return (
    <>
      <Seo
        title={
          localizedText(data.settings?.seoTitle, locale) ||
          (locale === "pl"
            ? "Gekony orzęsione i węże zbożowe — hodowla Śląsk | O ty gadzie!"
            : "O ty gadzie! — Passionate gecko and snake breeder")
        }
        description={
          localizedText(data.settings?.seoDescription, locale) ||
          (locale === "pl"
            ? "Hodowla gekonów orzęsionych i węży zbożowych w Jastrzębiu-Zdroju na Śląsku. Poznaj nasze zwierzęta, poradniki i wsparcie dla przyszłych opiekunów."
            : "O ty gadzie! — responsible breeding of crested geckos and corn snakes in Jastrzębie-Zdrój, Poland. Healthy animals, reliable care knowledge and support.")
        }
        path="/"
        image={data.settings?.heroImageUrl || DEFAULT_OG_IMAGE}
      />
      {refreshFailed && (
        <p role="alert" className="fixed inset-x-0 bottom-0 z-[60] m-0 bg-ivory px-[5vw] py-3 text-ink shadow-lg">
          {translations.home.snapshotWarning}
        </p>
      )}
      <HomePage
        {...mapHomeData(data.reptiles, data.settings, locale)}
        initialShowAll={savedView?.showAll}
        initialFilter={savedView?.filter}
      />
    </>
  );
}

function GuidesRoute() {
  const { locale } = useLocale();
  const [snapshotGuides] = useState(readGuidesSnapshot);
  const [guides, setGuides] = useState<Guide[]>(snapshotGuides ?? []);
  const [isLoading, setIsLoading] = useState(snapshotGuides === null);
  const [hasError, setHasError] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);

  useEffect(() => {
    let isActive = true;
    document.getElementById("guides-snapshot")?.remove();

    sanityClient
      .fetch<Guide[]>(guidesQuery)
      .then((result) => {
        if (isActive) {
          setGuides(result);
          setIsLoading(false);
          setRefreshFailed(false);
        }
      })
      .catch((error: unknown) => {
        console.error("Could not refresh guide list", error);
        if (isActive) {
          if (snapshotGuides) {
            setRefreshFailed(true);
          } else {
            setHasError(true);
            setIsLoading(false);
          }
        }
      });

    return () => {
      isActive = false;
    };
  }, [snapshotGuides]);

  if (isLoading) return <LoadingState />;
  if (hasError) return <LoadError />;

  return (
    <>
      <Seo
        title={
          locale === "pl"
            ? `Poradniki o opiece nad gadami | ${SITE_NAME}`
            : `Reptile care guides | ${SITE_NAME}`
        }
        description={
          locale === "pl"
            ? "Poradniki hodowcy: terrarium, żywienie i pierwsze dni gekona orzęsionego oraz węża zbożowego w nowym domu."
            : "Breeder's guides: terrarium setup, feeding and the first days of a crested gecko or corn snake in a new home."
        }
        path="/guides/"
      />
      <GuidesPage guides={guides} refreshFailed={refreshFailed} />
    </>
  );
}

function AnimalRoute() {
  const { name } = useParams();
  const [snapshotAnimal] = useState<SanityReptile | null>(() =>
    readAnimalSnapshot(name),
  );
  const [animal, setAnimal] = useState<SanityReptile | null>(snapshotAnimal);
  const [status, setStatus] = useState<
    "loading" | "ready" | "not-found" | "error"
  >(() => (snapshotAnimal ? "ready" : "loading"));
  const [refreshFailed, setRefreshFailed] = useState(false);

  useEffect(() => {
    if (!name) return;

    let isActive = true;
    document.getElementById("animal-snapshot")?.remove();
    const hasSnapshot = snapshotAnimal?._id === name;
    if (hasSnapshot) {
      setAnimal(snapshotAnimal);
      setStatus("ready");
    } else {
      setAnimal(null);
      setStatus("loading");
    }
    setRefreshFailed(false);

    sanityClient
      .fetch<SanityReptile | null>(reptileByIdQuery, { id: name })
      .then((result) => {
        if (!isActive) return;
        setAnimal(result);
        setStatus(result ? "ready" : "not-found");
      })
      .catch((error: unknown) => {
        console.error("Could not refresh animal profile", error);
        if (!isActive) return;
        if (hasSnapshot) setRefreshFailed(true);
        else setStatus("error");
      });

    return () => {
      isActive = false;
    };
  }, [name, snapshotAnimal]);

  if (status === "not-found") return <NotFoundPage />;
  if (status === "error") return <LoadError />;
  if (!animal) return <LoadingState />;

  return <AnimalPage animal={animal} refreshFailed={refreshFailed} />;
}

function ContactRoute() {
  const [searchParams] = useSearchParams();
  const animalId = searchParams.get("animalId");
  const { locale } = useLocale();
  const [animal, setAnimal] = useState<SanityReptile | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(animalId));
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!animalId) {
      setAnimal(null);
      setHasError(false);
      setIsLoading(false);
      return;
    }

    let isActive = true;
    setIsLoading(true);
    setHasError(false);

    sanityClient
      .fetch<SanityReptile | null>(reptileByIdQuery, { id: animalId })
      .then((result) => {
        if (isActive) {
          setAnimal(result);
          setHasError(!result);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (isActive) {
          setHasError(true);
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [animalId]);

  if (isLoading) return <LoadingState />;

  if (hasError) {
    const contactTranslations = getTranslations(locale).contact;

    return (
      <main className={`${pageShellClassName} pb-20 max-[760px]:pt-[18px] max-[760px]:pb-12`}>
        <p>{contactTranslations.loadError}</p>
        <Link className={`${spacedTextLinkClassName} text-forest`} to="/">
          {contactTranslations.backToCollection}
        </Link>
      </main>
    );
  }

  return (
    <>
      <Seo
        title={`${getTranslations(locale).contact.title} | ${SITE_NAME}`}
        description={getTranslations(locale).contact.introduction}
        path="/contact/"
        noindex
      />
      <ContactForm animal={animal ?? undefined} />
    </>
  );
}

function GuideRoute() {
  const { id } = useParams();
  const { locale } = useLocale();
  const [guide, setGuide] = useState<Guide | null>(() => {
    const snapshot = document.getElementById("guide-snapshot");
    if (!snapshot?.textContent) return null;
    try {
      const value: Guide = JSON.parse(snapshot.textContent);
      return value?._id === id ? value : null;
    } catch (error) {
      console.error("Could not read the prerendered guide snapshot", error);
      return null;
    }
  });
  const [status, setStatus] = useState<
    "loading" | "ready" | "not-found" | "error"
  >(guide ? "ready" : "loading");
  const [refreshFailed, setRefreshFailed] = useState(false);

  useEffect(() => {
    if (!id) return;

    let isActive = true;
    document.getElementById("guide-snapshot")?.remove();
    const hasSnapshot = guide?._id === id;
    if (!hasSnapshot) {
      setGuide(null);
      setStatus("loading");
    }
    setRefreshFailed(false);

    sanityClient
      .fetch<Guide | null>(guideByIdQuery, { id })
      .then((result) => {
        if (!isActive) return;
        setGuide(result);
        setStatus(result ? "ready" : "not-found");
      })
      .catch(() => {
        if (isActive) {
          if (hasSnapshot) setRefreshFailed(true);
          else setStatus("error");
        }
      });

    return () => {
      isActive = false;
    };
  }, [id]);

  if (status === "not-found") return <NotFoundPage />;
  if (status === "error") return <LoadError />;
  if (status !== "ready" || !guide || guide._id !== id) return <LoadingState />;

  return <GuidePage guide={guide} refreshFailed={refreshFailed} />;
}

export default function App() {
  const { pathname, search } = useLocation();
  const previousLocation = useRef({ pathname, search });

  useLayoutEffect(() => {
    const { pathname: previousPath, search: previousSearch } =
      previousLocation.current;
    if (previousPath === pathname) {
      previousLocation.current = { pathname, search };
      return;
    }
    previousLocation.current = { pathname, search };

    const currentRoute = pathname.replace(/\/+$/, "");
    const previousRoute = previousPath.replace(/\/+$/, "");
    const currentReturnRoute = new URLSearchParams(search)
      .get("returnTo")
      ?.replace(/\/+$/, "");
    const previousReturnRoute = new URLSearchParams(previousSearch)
      .get("returnTo")
      ?.replace(/\/+$/, "");
    const isSpeciesRoute =
      currentRoute === "/crested-geckos" || currentRoute === "/corn-snakes";
    const wasSpeciesRoute =
      previousRoute === "/crested-geckos" || previousRoute === "/corn-snakes";
    const isAnimalRoute = currentRoute.startsWith("/animal/");
    const wasAnimalRoute = previousRoute.startsWith("/animal/");
    const isGuidesListRoute = currentRoute === "/guides";
    const wasGuidesListRoute = previousRoute === "/guides";
    const isGuideDetailRoute =
      currentRoute.startsWith("/guides/") && currentRoute !== "/guides";
    const wasGuideDetailRoute =
      previousRoute.startsWith("/guides/") && previousRoute !== "/guides";
    const leavingSpeciesForGuidesList =
      wasSpeciesRoute &&
      isGuidesListRoute &&
      currentReturnRoute === previousRoute;
    const returningFromGuidesListToSpecies =
      wasGuidesListRoute &&
      isSpeciesRoute &&
      previousReturnRoute === currentRoute;
    const leavingSpeciesForAnimal =
      wasSpeciesRoute &&
      isAnimalRoute &&
      currentReturnRoute === previousRoute;
    const returningFromAnimalToSpecies =
      wasAnimalRoute &&
      isSpeciesRoute &&
      previousReturnRoute === currentRoute;

    if (
      !(
        (wasSpeciesRoute && isGuideDetailRoute) ||
        (wasGuideDetailRoute && isSpeciesRoute) ||
        leavingSpeciesForGuidesList ||
        returningFromGuidesListToSpecies ||
        leavingSpeciesForAnimal ||
        returningFromAnimalToSpecies
      )
    ) {
      clearSpeciesPageScrollRestore();
    }

    if (currentRoute === "/guides" && previousRoute.startsWith("/guides/")) {
      requestGuidesListScrollRestore();
      return;
    }

    if (
      currentRoute !== "/guides" &&
      !currentRoute.startsWith("/guides/") &&
      !isSpeciesRoute &&
      !isAnimalRoute
    ) {
      return;
    }
    clearGuidesListScrollRestore();

    const root = document.documentElement;
    const previousScrollBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previousScrollBehavior;
  }, [pathname]);

  return (
    <Routes>
      <Route path="/" element={<HomeRoute />} />
      <Route
        path="/gekony-orzesione"
        element={<Navigate to="/crested-geckos/" replace />}
      />
      <Route
        path="/weze-zbozowe"
        element={<Navigate to="/corn-snakes/" replace />}
      />
      <Route
        path="/crested-geckos"
        element={<SpeciesPage speciesKey="geckos" />}
      />
      <Route
        path="/corn-snakes"
        element={<SpeciesPage speciesKey="cornSnakes" />}
      />
      <Route path="/guides" element={<GuidesRoute />} />
      <Route path="/guides/:id" element={<GuideRoute />} />
      <Route path="/animal/:name" element={<AnimalRoute />} />
      <Route path="/contact" element={<ContactRoute />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
