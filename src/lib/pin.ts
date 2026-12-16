import { PIN_LOCK_KEY } from '../edition';
// PIN-Schutz für den Lehrkraft-Bereich.
// Die PIN wird nur als gesalzener Hash gespeichert, nie im Klartext.
// Nach Fehlversuchen gibt es eine Wartezeit (Schutz gegen Durchprobieren).
// Hinweis: In einer reinen Browser-App ist das eine Zugangssperre für Kinder,
// kein Schutz gegen jemanden, der die Browser-Entwicklerwerkzeuge bedienen kann.

const enc = new TextEncoder();

/** Ersatz, falls crypto.subtle fehlt (nur bei Aufruf über http ohne s). */
function fallbackHash(text: string): string {
  let h1 = 0x811c9dc5, h2 = 0x1b873593;
  for (let r = 0; r < 2000; r++) {
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 16777619);
      h2 = Math.imul(h2 ^ (c + r), 2246822507);
    }
  }
  return 'f' + (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return fallbackHash(salt + ':' + pin);
  const key = await subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 100000, hash: 'SHA-256' }, key, 256);
  return Array.from(new Uint8Array(bits)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function newSalt(): string {
  const a = new Uint8Array(16);
  if (typeof globalThis.crypto?.getRandomValues === 'function') globalThis.crypto.getRandomValues(a);
  else for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
  return Array.from(a).map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ---- Wartezeit nach Fehlversuchen (überlebt auch ein Neuladen) ----
const LOCK_KEY = PIN_LOCK_KEY;
interface LockState { fails: number; until: number }

function readLock(): LockState {
  try { return JSON.parse(localStorage.getItem(LOCK_KEY) ?? '') as LockState; } catch { return { fails: 0, until: 0 }; }
}
function writeLock(s: LockState) {
  try { localStorage.setItem(LOCK_KEY, JSON.stringify(s)); } catch { /* ignorieren */ }
}

/** Sekunden, die noch gewartet werden muss (0 = Eingabe erlaubt). */
export function lockRemaining(): number {
  const s = readLock();
  return Math.max(0, Math.ceil(((s.until || 0) - Date.now()) / 1000));
}

export function registerFail(): number {
  const s = readLock();
  const fails = (s.fails || 0) + 1;
  // ab dem 3. Fehlversuch: 30 s, 60 s, 120 s … bis max. 15 Minuten
  const wait = fails >= 3 ? Math.min(900, 30 * 2 ** (fails - 3)) : 0;
  writeLock({ fails, until: Date.now() + wait * 1000 });
  return wait;
}

export function registerSuccess() {
  writeLock({ fails: 0, until: 0 });
}
