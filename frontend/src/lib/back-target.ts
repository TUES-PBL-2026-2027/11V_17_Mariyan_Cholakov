/**
 * Where a screen's back button leads. The browser lists only this site's own pages as ones it can
 * go back to, so a player who opened a link to the screen is sent to the fallback instead.
 */
export function backTarget(fallback = '/games'): { href?: string } {
  const hasPageBehind = 'navigation' in window && window.navigation.canGoBack;
  return hasPageBehind ? {} : { href: fallback };
}
