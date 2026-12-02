export function sanityImageDimensions(url: string) {
  const match = /-(\d+)x(\d+)\.[a-z0-9]+(?:\?|$)/i.exec(url);
  if (!match) return undefined;
  const width = Number(match[1]);
  const height = Number(match[2]);
  return width && height ? { width, height } : undefined;
}

export function sanityHeroSizes(url: string) {
  const dimensions = sanityImageDimensions(url);
  if (!dimensions) return "100vw";
  const aspectRatio = dimensions.width / dimensions.height;
  return `max(100vw, ${Math.ceil(aspectRatio * 100)}svh, ${Math.ceil(aspectRatio * 600)}px)`;
}

export function sanityImageSrcSet(url: string | undefined, widths: number[]) {
  if (!url) return undefined;

  let imageUrl: URL;
  try {
    imageUrl = new URL(url);
  } catch {
    return undefined;
  }
  if (imageUrl.origin !== "https://cdn.sanity.io") return undefined;

  const dimensions = sanityImageDimensions(imageUrl.pathname);
  if (!dimensions) return undefined;

  const originalWidth = dimensions.width;
  const requestedWidth = Number(imageUrl.searchParams.get("w")) || originalWidth;
  const maxWidth = Math.min(originalWidth, requestedWidth);
  const candidates = [...new Set([...widths.filter((width) => width < maxWidth), maxWidth])];

  return candidates
    .map((width) => {
      imageUrl.searchParams.set("w", String(width));
      return `${imageUrl.toString()} ${width}w`;
    })
    .join(", ");
}
