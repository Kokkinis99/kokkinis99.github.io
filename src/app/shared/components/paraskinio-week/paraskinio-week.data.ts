/**
 * This week's popular shows on paraskinio, read from its public Firestore over REST:
 * `popular/week` lists the shows (a Cloud Function updates it daily), then one
 * batchGet reads their titles, photos and venues. Public read rules, public web key.
 */

export interface WeekShow {
  title: string;
  venue: string | null;
  url: string;
  image: string;
  width: number;
  height: number;
}

const PROJECT = 'projects/avlaia/databases/(default)/documents';
const API = `https://firestore.googleapis.com/v1/${PROJECT}`;
const KEY = 'AIzaSyD3R_iJru6uijtgPgeFA8ElxJaJ9J_d6Ys';
const BUCKET = 'avlaia.firebasestorage.app';
const SITE = 'https://paraskinio.app';
const MAX_SHOWS = 5;
const PHOTO_WAIT = 3000;  // ms at most to wait for the photos before showing the shows anyway

// Firestore REST wraps every value in its type: { stringValue: … }, { mapValue: { fields } }.
type Value = Record<string, any>;
const str = (v?: Value): string | null => v?.['stringValue'] ?? null;
const num = (v?: Value): number => Number(v?.['integerValue'] ?? v?.['doubleValue'] ?? 0);
const list = (v?: Value): Value[] => v?.['arrayValue']?.['values'] ?? [];
const fields = (v?: Value): Record<string, Value> => v?.['mapValue']?.['fields'] ?? {};

const photoUrl = (path: string) =>
  `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/${encodeURIComponent(path)}?alt=media`;

let pending: Promise<WeekShow[]> | null = null;
/** Kept so the decoded photos stay in memory until the hand shows them. */
const photos: HTMLImageElement[] = [];

/**
 * Loads once per page, photos included, so the tickets never show grey boxes; a failure
 * clears the cache so the next open tries again.
 */
export function loadWeekShows(): Promise<WeekShow[]> {
  pending ??= fetchWeek()
    .then(async (shows) => {
      await Promise.race([
        Promise.all(shows.map((s) => decodePhoto(s.image))),
        new Promise((resolve) => setTimeout(resolve, PHOTO_WAIT)),
      ]);
      return shows;
    })
    .catch((error) => {
      pending = null;
      throw error;
    });
  return pending;
}

/** Starts the load once the page has settled, before anyone hovers the word. */
export function preloadWeekShows(): void {
  // A fixed beat after load, not an idle callback: Firefox can hold those back for seconds.
  const start = () => setTimeout(() => void loadWeekShows().catch(() => undefined), 500);
  if (document.readyState === 'complete') start();
  else addEventListener('load', start, { once: true });
}

/** A photo that fails still resolves: the ticket just shows its grey background. */
function decodePhoto(src: string): Promise<void> {
  const img = new Image();
  img.src = src;
  photos.push(img);
  return img.decode().catch(() => undefined);
}

async function fetchWeek(): Promise<WeekShow[]> {
  const week = await getJson(`${API}/popular/week?key=${KEY}`);
  const ids = list(week.fields?.shows)
    .map((s) => str(fields(s)['productionId']))
    .filter((id): id is string => !!id);
  if (!ids.length) return [];

  const found = await getJson(`${API}:batchGet?key=${KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      documents: ids.map((id) => `${PROJECT}/productions/${id}`),
      mask: { fieldPaths: ['title', 'slug', 'photos', 'runs'] },
    }),
  });

  const byName = new Map<string, Record<string, Value>>();
  for (const entry of found as Value[]) {
    if (entry['found']) byName.set(entry['found'].name, entry['found'].fields ?? {});
  }

  const shows: WeekShow[] = [];
  for (const id of ids) {
    const f = byName.get(`${PROJECT}/productions/${id}`);
    const title = str(f?.['title']);
    const photo = fields(list(f?.['photos'])[0]);
    const path = str(photo['thumb']) ?? str(photo['path']);
    // A show without a picture has nothing to put on the card: paraskinio leaves those out too.
    if (!f || !title || !path) continue;
    const runs = list(f['runs']);
    shows.push({
      title,
      venue: str(fields(runs[runs.length - 1])['venueName']),
      url: `${SITE}/p/${str(f['slug']) ?? id}`,
      image: photoUrl(path),
      width: num(photo['w']) || 16,
      height: num(photo['h']) || 9,
    });
    if (shows.length === MAX_SHOWS) break;
  }
  return shows;
}

async function getJson(url: string, init?: RequestInit): Promise<any> {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(`paraskinio: ${response.status}`);
  return response.json();
}
