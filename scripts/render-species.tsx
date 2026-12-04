import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import SpeciesPage, {
  SPECIES_PAGES,
  type SpeciesPageKey,
  type SpeciesPageData,
} from "@/components/species/species-page";
import { LocaleProvider } from "@/lib/locale-context";
import { getTranslations } from "@/lib/translations";

const polishSpeciesContent = getTranslations("pl").speciesPages;

export const speciesPages = SPECIES_PAGES.map((species) => ({
  ...species,
  title: polishSpeciesContent[species.key].seoTitle,
  description: polishSpeciesContent[species.key].seoDescription,
}));

export function renderSpecies(speciesKey: SpeciesPageKey, data: SpeciesPageData) {
  const species = SPECIES_PAGES.find((page) => page.key === speciesKey);
  if (!species) throw new Error(`Unknown species page: ${speciesKey}`);

  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[`/${species.path}/`]}>
      <LocaleProvider>
        <SpeciesPage speciesKey={speciesKey} initialData={data} />
      </LocaleProvider>
    </MemoryRouter>,
  );
}
