import AnimalDetail from "@/components/animals/animal-detail";
import Seo from "@/components/seo";
import { compactPageGutterClassName } from "@/components/ui/styles";
import { useLocale } from "@/lib/locale-context";
import type { SanityReptile } from "@/lib/home-data";
import { localizedText } from "@/lib/localized";
import { getTranslations } from "@/lib/translations";
import { SITE_NAME, absoluteUrl, truncate } from "@/lib/seo";

export default function AnimalPage({
  animal,
  refreshFailed = false,
}: {
  animal: SanityReptile;
  refreshFailed?: boolean;
}) {
  const { locale } = useLocale();
  const translations = getTranslations(locale);
  const animalName = localizedText(animal.name, locale).trim();
  const animalMorph = localizedText(animal.morph, locale);
  const animalSpecies = animal.species || "";
  const animalTitle = [animalName, animalMorph].filter(Boolean).join(" — ");
  const animalDescription =
    truncate(localizedText(animal.description, locale)) ||
    [animalName, animalMorph, animalSpecies, animal.latinName]
      .filter(Boolean)
      .join(", ");
  const numericPrice = Number.parseFloat(
    (animal.price || "").replace(/\s/g, "").replace(",", "."),
  );

  return (
    <>
      <Seo
        title={`${animalTitle || SITE_NAME} | ${SITE_NAME}`}
        description={animalDescription}
        path={`/animal/${animal._id}/`}
        image={animal.imageUrl}
        type="product"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: animalTitle,
          description: animalDescription,
          image: animal.imageUrl,
          category: animalSpecies,
          brand: { "@type": "Brand", name: SITE_NAME },
          ...(Number.isFinite(numericPrice) && {
            offers: {
              "@type": "Offer",
              url: absoluteUrl(`/animal/${animal._id}/`),
              price: numericPrice,
              priceCurrency: "PLN",
              availability:
                animal.status === "available"
                  ? "https://schema.org/InStock"
                  : "https://schema.org/OutOfStock",
            },
          }),
        }}
      />
      {refreshFailed && (
        <p
          role="alert"
          className={`fixed inset-x-0 bottom-0 z-[60] m-0 bg-ivory ${compactPageGutterClassName} py-3 text-ink shadow-lg`}
        >
          {translations.animal.snapshotWarning}
        </p>
      )}
      <AnimalDetail animal={animal} />
    </>
  );
}
