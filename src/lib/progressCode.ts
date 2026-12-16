// Lernstand-Code: Der Lernstand eines Kindes passt in einen kurzen Code (und QR-Code).
// Enthalten sind NUR: Nummer, Tier, Weg, geschaffte Stationen je Stufe, Bonus-Sterne,
// Urkunde ja/nein und das Datum. Keine Namen, keine Gerätedaten.
// Die Lehrkraft liest den Code auf ihrem eigenen Gerät ein – es läuft nichts über einen Server.

import type { ClassResult, Level, Profile, StationId } from '../types';

const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford-Base32: ohne I, L, O, U
const EPOCH = Date.UTC(2025, 0, 1);
const DAY = 86400000;
const VERSION = 1;

function crc8(bytes: number[]): number {
  let c = 0;
  for (const b of bytes) {
    c ^= b;
    for (let i = 0; i < 8; i++) c = c & 0x80 ? ((c << 1) ^ 0x07) & 0xff : (c << 1) & 0xff;
  }
  return c;
}

function toBase32(bytes: number[]): string {
  let bits = 0, val = 0, out = '';
  for (const b of bytes) {
    val = (val << 8) | b; bits += 8;
    while (bits >= 5) { out += ALPHA[(val >>> (bits - 5)) & 31]; bits -= 5; }
    val &= (1 << bits) - 1;
  }
  if (bits > 0) out += ALPHA[(val << (5 - bits)) & 31];
  return out;
}

function fromBase32(s: string, nBytes: number): number[] | null {
  let bits = 0, val = 0;
  const out: number[] = [];
  for (const ch of s) {
    const v = ALPHA.indexOf(ch);
    if (v < 0) return null;
    val = (val << 5) | v; bits += 5;
    if (bits >= 8) { out.push((val >>> (bits - 8)) & 0xff); bits -= 8; val &= (1 << bits) - 1; }
  }
  return out.length >= nBytes ? out.slice(0, nBytes) : null;
}

export function levelMask(p: Profile, id: StationId): number {
  const r = p.records[id];
  if (!r?.done) return 0;
  return r.levels.reduce((m, l) => m | (1 << (l - 1)), 0) || 1;
}

const STATION_IDS = Array.from({ length: 15 }, (_, i) => `s${i + 1}` as StationId);

export function encodeProgress(p: Profile, now = Date.now()): string {
  const masks = STATION_IDS.map((id) => levelMask(p, id));
  // 15 Stationen × 3 Bit = 45 Bit → 6 Bytes
  let big = 0n;
  masks.forEach((m, i) => { big |= BigInt(m & 7) << BigInt(i * 3); });
  const st: number[] = [];
  for (let i = 0; i < 6; i++) st.push(Number((big >> BigInt(i * 8)) & 0xffn));
  const day = Math.max(0, Math.min(65535, Math.floor((now - EPOCH) / DAY)));
  const bytes = [
    VERSION,
    Math.min(99, p.seat ?? 0),
    ((p.avatar & 63) << 2) | (p.level & 3),
    ...st,
    Math.min(255, p.bonusStars),
    p.certificate ? 1 : 0,
    day >> 8, day & 0xff,
  ];
  bytes.push(crc8(bytes));
  return toBase32(bytes).match(/.{1,4}/g)!.join('-');
}

/** Liest einen Code (mit oder ohne Bindestriche, Groß-/Kleinschreibung egal). */
export function decodeProgress(code: string): ClassResult | null {
  const clean = code.toUpperCase().replace(/^.*LERNSTAND-/, '').replace(/[^0-9A-Z]/g, '')
    .replace(/O/g, '0').replace(/[IL]/g, '1');
  const bytes = fromBase32(clean, 14);
  if (!bytes || bytes[0] !== VERSION) return null;
  if (crc8(bytes.slice(0, 13)) !== bytes[13]) return null;
  let big = 0n;
  for (let i = 0; i < 6; i++) big |= BigInt(bytes[3 + i]) << BigInt(i * 8);
  const stations = Array.from({ length: 15 }, (_, i) => Number((big >> BigInt(i * 3)) & 7n));
  const level = (bytes[2] & 3) as Level;
  if (level < 1) return null;
  return {
    seat: bytes[1],
    avatar: bytes[2] >> 2,
    level,
    stations,
    bonus: bytes[9],
    certificate: bytes[10] === 1,
    date: EPOCH + ((bytes[11] << 8) | bytes[12]) * DAY,
    imported: Date.now(),
  };
}

/** Adresse, unter der die App für die Klasse erreichbar ist (für den QR-Code). */
export function appUrl(): string {
  let inFrame = false;
  try { inFrame = window.top !== window.self; } catch { inFrame = true; }
  // In der claude.ai-Vorschau läuft die Seite in einem Rahmen – dann die freigegebene Adresse nehmen.
  return inFrame ? 'https://claude.ai/artifact/1dovZXMXwujPAy4x1fZH3U' : location.origin + location.pathname;
}

export function progressUrl(code: string): string {
  return `${appUrl()}#lernstand-${code}`;
}
