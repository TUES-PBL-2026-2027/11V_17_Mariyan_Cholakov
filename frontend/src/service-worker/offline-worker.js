/*
 * Shows the offline screen for a page that cannot be fetched. It keeps that page and what it is
 * drawn with, and nothing else: no API answer and no screen of a player is ever stored.
 * VERSION is written above this file when the app is built.
 */
/* global VERSION */

const CACHE_PREFIX = 'deuce-offline-';
const CACHE = `${CACHE_PREFIX}${VERSION}`;
const PAGE = '/offline';
const STATIC_PATH = '/_next/static/';
// The page's inline data names some files without the leading "/_next/".
const ASSET_IN_PAGE = /(?:\/_next\/)?static\/(?:chunks|css|media)\/[^"'\\\s)<>]+/g;
const URL_IN_STYLE = /url\(\s*["']?([^"')]+)/g;

async function fetchFresh(path) {
  const response = await fetch(path, { cache: 'reload' });
  if (!response.ok) throw new Error(`Could not fetch ${path}`);
  return response;
}

function assetsOfPage(html) {
  const found = html.match(ASSET_IN_PAGE) ?? [];
  return found.map((path) => (path.startsWith('/') ? path : `/_next/${path}`));
}

async function filesOfStyle(path) {
  const css = await (await fetchFresh(path)).text();
  const base = new URL(path, self.location.origin);
  return Array.from(css.matchAll(URL_IN_STYLE), ([, url]) => new URL(url, base).pathname).filter(
    (file) => file.startsWith(`${STATIC_PATH}media/`),
  );
}

async function precache() {
  const page = await fetchFresh(PAGE);
  const assets = assetsOfPage(await page.clone().text());
  const styles = assets.filter((path) => path.split('?')[0].endsWith('.css'));
  const fonts = await Promise.all(styles.map(filesOfStyle));
  const cache = await caches.open(CACHE);
  await cache.addAll([...new Set([...assets, ...fonts.flat()])]);
  await cache.put(PAGE, page);
}

async function removeOldCaches() {
  const names = await caches.keys();
  const old = names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE);
  await Promise.all(old.map((name) => caches.delete(name)));
}

async function orKept(request) {
  const cache = await caches.open(CACHE);
  return (await cache.match(request, { ignoreVary: true })) ?? Response.error();
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(precache());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(removeOldCaches().then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  // The network comes first and its answer is passed on as it is: online, nothing changes.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => orKept(PAGE)));
  } else if (url.pathname.startsWith(STATIC_PATH)) {
    // The offline screen's own styles, fonts, scripts and picture.
    event.respondWith(fetch(request).catch(() => orKept(request)));
  }
});
