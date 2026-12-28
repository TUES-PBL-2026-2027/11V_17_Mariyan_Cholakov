/**
 * Where a screen's back button leads. The browser lists only this site's own pages as ones it can
 * go back to, so a player who opened a link to the screen is sent to the fallback instead.
 */
export function backTarget(fallback = '/games'): { href?: string } {
  const hasPageBehind = 'navigation' in window && window.navigation.canGoBack;
  return hasPageBehind ? {} : { href: fallback };
}

/**
 * Leaves a screen for the one it was opened from. Going back rather than on keeps that one from
 * being in the history twice; when something else is behind, it takes this screen's place.
 */
export function returnTo(
  path: string,
  router: { back: () => void; replace: (path: string) => void },
) {
  const { navigation } = window;
  const index = navigation?.currentEntry?.index ?? 0;
  const behind = navigation?.entries()[index - 1]?.url;
  if (behind && new URL(behind).pathname === path) router.back();
  else router.replace(path);
}
