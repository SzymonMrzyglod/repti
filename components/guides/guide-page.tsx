import { GuideDetailPage, type Guide } from "@/components/guides/guide-pages";
import { localizedRichTextPlainText } from "@/components/ui/rich-text";
import Seo from "@/components/seo";
import { compactPageGutterClassName } from "@/components/ui/styles";
import { useLocale } from "@/lib/locale-context";
import { localizedText } from "@/lib/localized";
import { SITE_NAME, absoluteUrl, truncate } from "@/lib/seo";
import { getTranslations } from "@/lib/translations";

export default function GuidePage({
  guide,
  refreshFailed = false,
}: {
  guide: Guide;
  refreshFailed?: boolean;
}) {
  const { locale } = useLocale();
  const translations = getTranslations(locale);
  const guideTitle = localizedText(guide.title, locale);
  const guideDescription =
    truncate(localizedRichTextPlainText(guide.excerpt, locale)) ||
    (locale === "pl" ? "Poradnik hodowcy gadów." : "Reptile breeder's guide.");

  return (
    <>
      <Seo
        title={`${guideTitle} | ${SITE_NAME}`}
        description={guideDescription}
        path={`/guides/${guide._id}/`}
        image={guide.imageUrl}
        type="article"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: guideTitle,
          description: guideDescription,
          image: guide.imageUrl,
          mainEntityOfPage: absoluteUrl(`/guides/${guide._id}/`),
          author: { "@type": "Organization", name: SITE_NAME },
          publisher: { "@type": "Organization", name: SITE_NAME },
        }}
      />
      {refreshFailed && (
        <p
          role="alert"
          className={`mx-auto max-w-[1240px] ${compactPageGutterClassName} text-ink`}
        >
          {translations.guides.snapshotWarning}
        </p>
      )}
      <GuideDetailPage guide={guide} />
    </>
  );
}
