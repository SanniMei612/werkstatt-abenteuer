// Fotos werden ausschließlich lokal im Browser (IndexedDB) gespeichert.
import type { ItemId, PhotoEntry } from '../types';
import { PHOTO_DB } from '../edition';

const DB = PHOTO_DB;
const STORE = 'photos';

interface Row { id: string; itemId: ItemId | 'none'; name: string; blob: Blob; created: number }

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const r = fn(t.objectStore(STORE));
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

const urls = new Map<string, string>();
const toEntry = (r: Row): PhotoEntry => {
  if (!urls.has(r.id)) urls.set(r.id, URL.createObjectURL(r.blob));
  return { id: r.id, itemId: r.itemId, name: r.name, url: urls.get(r.id)!, created: r.created };
};

export async function loadPhotos(): Promise<PhotoEntry[]> {
  try {
    const rows = await tx<Row[]>('readonly', (s) => s.getAll() as IDBRequest<Row[]>);
    return rows.sort((a, b) => a.created - b.created).map(toEntry);
  } catch {
    return [];
  }
}

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif'];
const MAX_BYTES = 25 * 1024 * 1024;

/**
 * Bild neu zeichnen und als JPEG speichern (max. 1200 px).
 * Dabei gehen ALLE Zusatzdaten verloren (EXIF, GPS-Standort, Kamera, Datum) –
 * und es wird nur echter Bildinhalt gespeichert, kein eingeschleuster Code.
 */
async function sanitize(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  if (bmp.width < 2 || bmp.height < 2 || bmp.width * bmp.height > 60_000_000) throw new Error('size');
  const scale = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('encode'))), 'image/jpeg', 0.85));
}

/** Gibt eine Fehlermeldung zurück oder null bei Erfolg. */
export async function addPhoto(file: File, itemId: ItemId | 'none'): Promise<string | null> {
  if (!ALLOWED.includes(file.type)) return `„${file.name}“ ist kein unterstütztes Foto (JPG, PNG, WebP, HEIC).`;
  if (file.size > MAX_BYTES) return `„${file.name}“ ist zu groß (max. 25 MB).`;
  let blob: Blob;
  try {
    blob = await sanitize(file);
  } catch {
    return `„${file.name}“ konnte nicht als Bild gelesen werden.`;
  }
  const name = file.name.replace(/[^\p{L}\p{N} ._()-]/gu, '_').slice(0, 80);
  const row: Row = { id: Math.random().toString(36).slice(2), itemId, name, blob, created: Date.now() };
  await tx('readwrite', (s) => s.put(row));
  return null;
}

export async function updatePhoto(id: string, itemId: ItemId | 'none'): Promise<void> {
  const row = await tx<Row>('readonly', (s) => s.get(id) as IDBRequest<Row>);
  if (row) await tx('readwrite', (s) => s.put({ ...row, itemId }));
}

export async function deletePhoto(id: string): Promise<void> {
  await tx('readwrite', (s) => s.delete(id));
  const u = urls.get(id);
  if (u) URL.revokeObjectURL(u);
  urls.delete(id);
}

/** Mittlere Farbe aus der Bildmitte – damit kann das 3D-Modell an das Foto angepasst werden. */
export async function averageColor(url: string): Promise<string> {
  const img = new Image();
  img.src = url;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = 40; c.height = 40;
  const ctx = c.getContext('2d')!;
  const w = img.width, h = img.height;
  ctx.drawImage(img, w * 0.1, h * 0.1, w * 0.8, h * 0.8, 0, 0, 40, 40);
  const d = ctx.getImageData(0, 0, 40, 40).data;
  // Farbige Pixel (Griff, Bügel, Gehäuse) bevorzugen – heller/grauer Hintergrund zählt nur, wenn nichts anderes da ist.
  let r = 0, g = 0, b = 0, n = 0, R = 0, G = 0, B = 0, N = 0;
  for (let i = 0; i < d.length; i += 4) {
    const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
    if (mx - mn > 45) { R += d[i]; G += d[i + 1]; B += d[i + 2]; N++; }
    const lum = d[i] + d[i + 1] + d[i + 2];
    if (lum > 690 || lum < 30) continue;
    r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
  }
  if (N > 20) { r = R; g = G; b = B; n = N; }
  if (!n) return '#888888';
  const hex = (v: number) => Math.round(v / n).toString(16).padStart(2, '0');
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}
