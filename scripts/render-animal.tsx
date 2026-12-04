import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import AnimalPage from "@/components/animals/animal-page";
import { LocaleProvider } from "@/lib/locale-context";
import type { SanityReptile } from "@/lib/home-data";

export function renderAnimal(animal: SanityReptile) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[`/animal/${animal._id}/`]}>
      <LocaleProvider>
        <AnimalPage animal={animal} />
      </LocaleProvider>
    </MemoryRouter>,
  );
}
