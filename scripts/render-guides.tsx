import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { GuidesPage, type Guide } from "@/components/guides/guide-pages";
import { LocaleProvider } from "@/lib/locale-context";

export function renderGuides(guides: Guide[]) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={["/guides/"]}>
      <LocaleProvider>
        <GuidesPage guides={guides} />
      </LocaleProvider>
    </MemoryRouter>,
  );
}
