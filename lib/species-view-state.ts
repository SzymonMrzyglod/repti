const scrollPositionPrefix = "species-page-scroll-position:";
const restorePendingKey = "species-page-scroll-restore";

function scrollPositionKey(path: string) {
  return `${scrollPositionPrefix}${path}`;
}

export function saveSpeciesPageScrollPosition(path: string, scrollY: number) {
  try {
    sessionStorage.setItem(scrollPositionKey(path), String(scrollY));
    sessionStorage.setItem(restorePendingKey, path);
  } catch {
    // Scroll restoration is best-effort when session storage is unavailable.
  }
}

export function clearSpeciesPageScrollRestore() {
  try {
    const path = sessionStorage.getItem(restorePendingKey);
    if (path) sessionStorage.removeItem(scrollPositionKey(path));
    sessionStorage.removeItem(restorePendingKey);
  } catch {
    // Scroll restoration is best-effort when session storage is unavailable.
  }
}

export function consumeSpeciesPageScrollRestore(path: string) {
  try {
    if (sessionStorage.getItem(restorePendingKey) !== path) return null;

    sessionStorage.removeItem(restorePendingKey);
    const positionKey = scrollPositionKey(path);
    const scrollY = Number(sessionStorage.getItem(positionKey));
    sessionStorage.removeItem(positionKey);
    return Number.isFinite(scrollY) && scrollY >= 0 ? scrollY : null;
  } catch {
    return null;
  }
}
