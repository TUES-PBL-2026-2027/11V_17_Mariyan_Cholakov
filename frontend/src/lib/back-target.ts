/**
 * Where a screen's back button leads. The browser lists only this site's own pages as ones it can
 * go back to, so a player who opened a link to the screen is sent to the games instead.
 */
export function backTarget(): { href?: string } {
  const hasPageBehind = 'navigation' in window && window.navigation.canGoBack;
  return hasPageBehind ? {} : { href: '/games' };
}
