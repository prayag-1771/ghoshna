/** Keeps a place on this device, so that it opens and plays without the internet. public/sw.js serves what is kept. */
import { LINES } from "../voice/lines.ts";
import type { SavedPlace } from "./places.ts";

const NAME = "ghoshna";
const BUILT = "/_next/static/";
const ANY = { ignoreSearch: true, ignoreVary: true };

const pagesOf = ({ id }: SavedPlace) => ["/places", ...["", "/lines", "/desk", "/edit"].map((tab) => `/places/${id}${tab}`)];
/** Every line in the languages of this place, because a blocked gate can call for any of them. */
const recordingsOf = ({ tongues }: SavedPlace) => Object.values(LINES).flatMap((line) => tongues.flatMap((t) => line.in[t.code]?.file ?? []));

/**
 * The built files that a page, a script or a style sheet names. Which folder they are in depends on the server.
 * Style sheets name them starting from where they are themselves.
 */
export const named = (text: string, from: string) =>
  [...text.matchAll(/(static|\.\.)(\/(?:[\w-]+\/)*(?:chunks|media)\/[\w.~-]+\.(?:js|css|woff2|svg))/g)].map(([, start, rest]) =>
    start === "static" ? `/_next/static${rest}` : new URL(`..${rest}`, `http://here${from}`).pathname,
  );

async function get(path: string) {
  const answer = await fetch(path);
  if (!answer.ok || answer.redirected) throw new Error(`${path} could not be loaded.`);
  return answer;
}

/** A built file and all the files it names. Its name changes with its content, so a file that is there is the right one. */
async function keepBuilt(cache: Cache, path: string, reached: Set<string>): Promise<void> {
  if (reached.has(path)) return;
  reached.add(path);
  let file = await cache.match(path, ANY);
  if (!file) {
    file = await get(path);
    await cache.put(path, file.clone());
  }
  if (/\.(js|css)$/.test(path)) await Promise.all(named(await file.text(), path).map((p) => keepBuilt(cache, p, reached)));
}

/** The page itself goes in last, so a page that is there has everything it needs. */
async function keepPage(cache: Cache, path: string, reached: Set<string>) {
  const page = await get(path);
  const files = named(await page.clone().text(), path);
  // Better not kept than kept without its buttons working.
  if (!files.length) throw new Error(`${path} names no files.`);
  await Promise.all(files.map((p) => keepBuilt(cache, p, reached)));
  await cache.put(path, page);
}

async function keepAll(place: SavedPlace) {
  await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const cache = await caches.open(NAME);
  const there = (await cache.keys()).map((request) => new URL(request.url).pathname);
  // Places kept earlier are renewed along with this one, because files that no page needs any more are removed at the end.
  const pages = new Set([...pagesOf(place), ...there.filter((p) => p.startsWith("/places"))]);
  const reached = new Set<string>();
  await Promise.all([
    ...[...pages].map((p) => keepPage(cache, p, reached)),
    ...recordingsOf(place).filter((p) => !there.includes(p)).map(async (p) => cache.put(p, await get(p))),
  ]);
  await Promise.all(there.filter((p) => p.startsWith(BUILT) && !reached.has(p)).map((p) => cache.delete(p, ANY)));
}

const running = new Map<string, Promise<void>>();
export function keep(place: SavedPlace) {
  const now = running.get(place.id) ?? keepAll(place).finally(() => running.delete(place.id));
  running.set(place.id, now);
  return now;
}

/** `kept`: it would open and play right now without the internet. `current`: and it would be the version on the screen. */
export async function isKept(place: SavedPlace) {
  const cache = await caches.open(NAME);
  const has = async (paths: string[]) => (await Promise.all(paths.map((p) => cache.match(p, ANY)))).every(Boolean);
  const scripts = [...document.querySelectorAll<HTMLScriptElement>("script[src]")].map((s) => new URL(s.src).pathname);
  return { kept: await has([...pagesOf(place), ...recordingsOf(place)]), current: await has(scripts.filter((p) => p.startsWith(BUILT))) };
}

/** Private windows and very old browsers can't keep pages. */
export const canKeep = () => "serviceWorker" in navigator && "caches" in window;
