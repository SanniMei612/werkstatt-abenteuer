import * as THREE from 'three';

// Alle Oberflächen werden im Browser gezeichnet – keine externen Bilddateien nötig.

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!] as const;
};

const cache = new Map<string, THREE.Texture>();
const urlCache = new Map<string, string>();

function tex(key: string, make: () => HTMLCanvasElement, repeat?: [number, number]) {
  if (cache.has(key)) return cache.get(key)!;
  const t = new THREE.CanvasTexture(make());
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  cache.set(key, t);
  return t;
}

// ---------------- Holz ----------------

export interface WoodOpts { base: string; dark: string; seed?: number; w?: number; h?: number; rough?: number }

/** Zeichnet Holzmaserung (Fasern laufen waagerecht). rough 0..1 = Fasern, Splitter, Kratzer. */
export function drawWood(ctx: CanvasRenderingContext2D, w: number, h: number, o: WoodOpts) {
  const r = rng(o.seed ?? 7);
  ctx.fillStyle = o.base;
  ctx.fillRect(0, 0, w, h);
  // Jahresringe als wellige Linien
  const lines = Math.round(h / 7);
  for (let i = 0; i < lines; i++) {
    const y0 = (i / lines) * h + r() * 6;
    ctx.strokeStyle = o.dark;
    ctx.globalAlpha = 0.12 + r() * 0.22;
    ctx.lineWidth = 0.8 + r() * 2.2;
    ctx.beginPath();
    const amp = 2 + r() * 5, freq = 0.004 + r() * 0.01, ph = r() * 6;
    for (let x = 0; x <= w; x += 6) {
      const y = y0 + Math.sin(x * freq + ph) * amp + Math.sin(x * freq * 3.1 + ph) * amp * 0.3;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // Äste
  for (let k = 0; k < 2; k++) {
    if (r() < 0.5) continue;
    const kx = r() * w, ky = r() * h;
    for (let ring = 6; ring > 0; ring--) {
      ctx.globalAlpha = 0.12;
      ctx.fillStyle = o.dark;
      ctx.beginPath();
      ctx.ellipse(kx, ky, ring * 3.2, ring * 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  if (o.rough) drawRoughness(ctx, w, h, o.rough, o.seed ?? 7);
}

export function drawRoughness(ctx: CanvasRenderingContext2D, w: number, h: number, rough: number, seed = 3) {
  const r = rng(seed * 31 + 5);
  const n = Math.round(rough * w * h * 0.004);
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h;
    const len = 4 + r() * 16 * rough;
    const ang = (r() - 0.5) * 0.9; // Fasern stehen schräg ab
    ctx.strokeStyle = r() < 0.5 ? 'rgba(255,245,225,0.75)' : 'rgba(80,50,20,0.55)';
    ctx.lineWidth = 0.7 + r() * 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  // Splitter / Ausrisse
  const splinters = Math.round(rough * rough * 18);
  for (let i = 0; i < splinters; i++) {
    const x = r() * w, y = r() * h;
    ctx.fillStyle = 'rgba(60,35,10,0.55)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 10 + r() * 18, y + (r() - 0.5) * 4);
    ctx.lineTo(x + 4, y + 3 + r() * 3);
    ctx.closePath();
    ctx.fill();
  }
  // Körnung / Flecken
  const dots = Math.round(rough * w * h * 0.01);
  for (let i = 0; i < dots; i++) {
    ctx.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.18)';
    ctx.fillRect(r() * w, r() * h, 1.5, 1.5);
  }
}

export const woodTexture = (key: 'pine' | 'beech' | 'ply' | 'dark' = 'pine', repeat?: [number, number]) =>
  tex(`wood-${key}-${repeat?.join('x') ?? ''}`, () => {
    const [c, ctx] = canvas(512, 256);
    const col = {
      pine: { base: '#e2bf8a', dark: '#a8763e' },
      beech: { base: '#d6a873', dark: '#9b6a3a' },
      ply: { base: '#ecd3a8', dark: '#b88b55' },
      dark: { base: '#8a5a33', dark: '#4e2f16' },
    }[key];
    drawWood(ctx, 512, 256, { ...col, seed: key.length * 13 });
    return c;
  }, repeat);

/** Oberflächen für Station 9 (Rau oder glatt?) als Bild-URL. */
export function surfaceURL(variant: 'rough' | 'medium' | 'smooth', size = 360) {
  const key = `surf-${variant}-${size}`;
  if (urlCache.has(key)) return urlCache.get(key)!;
  const [c, ctx] = canvas(size, Math.round(size * 0.66));
  drawWood(ctx, c.width, c.height, { base: '#dfb983', dark: '#9e6c38', seed: 11, rough: variant === 'rough' ? 1 : variant === 'medium' ? 0.35 : 0 });
  if (variant === 'smooth') {
    const g = ctx.createLinearGradient(0, 0, c.width, c.height);
    g.addColorStop(0, 'rgba(255,255,255,0.0)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.22)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, c.width, c.height);
  }
  const url = c.toDataURL('image/jpeg', 0.9);
  urlCache.set(key, url);
  return url;
}

// ---------------- Schleifpapier ----------------

export function drawPaper(ctx: CanvasRenderingContext2D, w: number, h: number, grit: number, label = true) {
  const r = rng(grit);
  ctx.fillStyle = grit <= 80 ? '#7b4f2c' : grit <= 120 ? '#9a6b3f' : '#c89f6c';
  ctx.fillRect(0, 0, w, h);
  const size = Math.max(0.8, 220 / grit); // grob = große Körner
  const n = Math.round((w * h) / (size * size * 2.2));
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, s = size * (0.5 + r());
    const l = 40 + r() * 50;
    ctx.fillStyle = `hsl(25, 30%, ${l}%)`;
    ctx.beginPath();
    ctx.arc(x, y, s / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (label) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    const fh = Math.round(h * 0.2);
    ctx.fillRect(w * 0.08, h * 0.72, w * 0.84, fh);
    ctx.fillStyle = '#222';
    ctx.font = `bold ${Math.round(fh * 0.75)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`P${grit}`, w / 2, h * 0.72 + fh / 2);
  }
}

export function paperURL(grit: number) {
  const key = `paper-${grit}`;
  if (urlCache.has(key)) return urlCache.get(key)!;
  const [c, ctx] = canvas(300, 220);
  drawPaper(ctx, 300, 220, grit);
  const url = c.toDataURL('image/jpeg', 0.9);
  urlCache.set(key, url);
  return url;
}

export const paperTexture = (grit: number) =>
  tex(`paper-${grit}`, () => { const [c, ctx] = canvas(256, 256); drawPaper(ctx, 256, 256, grit, false); return c; });

// ---------------- Raum ----------------

export const floorTexture = () =>
  tex('floor', () => {
    const [c, ctx] = canvas(512, 512);
    ctx.fillStyle = '#cfd3cf';
    ctx.fillRect(0, 0, 512, 512);
    const r = rng(42);
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.08)';
      ctx.fillRect(r() * 512, r() * 512, 3, 3);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.10)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 512; i += 128) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
    return c;
  }, [5, 3.5]);

export const pegboardTexture = () =>
  tex('peg', () => {
    const [c, ctx] = canvas(512, 256);
    ctx.fillStyle = '#d9c4a0';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = 'rgba(70,50,30,0.55)';
    for (let x = 8; x < 512; x += 16) for (let y = 8; y < 256; y += 16) {
      ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    return c;
  }, [3, 1]);

export const wallTexture = () =>
  tex('wall', () => {
    const [c, ctx] = canvas(256, 256);
    ctx.fillStyle = '#f3ecdf';
    ctx.fillRect(0, 0, 256, 256);
    const r = rng(9);
    for (let i = 0; i < 1500; i++) {
      ctx.fillStyle = 'rgba(0,0,0,0.025)';
      ctx.fillRect(r() * 256, r() * 256, 2, 2);
    }
    return c;
  }, [6, 2]);

/** Rundes Symbol mit Emoji für Spielfelder und Abzeichen. */
export function iconTexture(emoji: string, bg: string, ring = '#ffffff', label?: string) {
  return tex(`icon-${emoji}-${bg}-${ring}-${label ?? ''}`, () => {
    const [c, ctx] = canvas(256, 256);
    ctx.fillStyle = ring;
    ctx.beginPath(); ctx.arc(128, 128, 124, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(128, 128, 110, 0, Math.PI * 2); ctx.fill();
    ctx.font = '120px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, 128, label ? 116 : 136);
    if (label) {
      ctx.font = 'bold 40px system-ui, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 6;
      ctx.strokeText(label, 128, 205);
      ctx.fillText(label, 128, 205);
    }
    return c;
  });
}

export function signTexture(kind: 'rules' | 'exit' | 'firstaid' | 'ppe' | 'material') {
  return tex(`sign-${kind}`, () => {
    if (kind === 'rules') {
      const [c, ctx] = canvas(768, 512);
      ctx.fillStyle = '#24543d'; ctx.fillRect(0, 0, 768, 512);
      ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 24; ctx.strokeRect(0, 0, 768, 512);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 52px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Werkraum-Regeln', 384, 80);
      const rules = [
        ['👩‍🏫', 'Nur mit Lehrkraft'], ['🎒', 'Wege frei'], ['👱‍♀️', 'Haare zusammen'],
        ['🗜️', 'Holz festmachen'], ['✋', 'Hände weg vom Blatt'], ['🧹', 'Aufräumen'],
      ];
      rules.forEach(([e, t], i) => {
        const x = 140 + (i % 3) * 245, y = 190 + Math.floor(i / 3) * 170;
        ctx.font = '72px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
        ctx.fillText(e, x, y);
        ctx.font = 'bold 30px system-ui, sans-serif';
        ctx.fillText(t, x, y + 60);
      });
      return c;
    }
    const [c, ctx] = canvas(512, 256);
    if (kind === 'exit') {
      ctx.fillStyle = '#138a4c'; ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = '#fff';
      // Laufende Figur (vereinfacht) + Pfeil + Tür
      ctx.fillRect(330, 40, 120, 176); ctx.fillStyle = '#138a4c'; ctx.fillRect(345, 55, 90, 161);
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(250, 70, 24, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 22; ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(240, 105); ctx.lineTo(220, 165); ctx.lineTo(260, 215); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(220, 165); ctx.lineTo(180, 215); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(190, 120); ctx.lineTo(240, 110); ctx.lineTo(290, 140); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(40, 128); ctx.lineTo(140, 128); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(110, 95); ctx.lineTo(145, 128); ctx.lineTo(110, 161); ctx.stroke();
    } else if (kind === 'firstaid') {
      ctx.fillStyle = '#138a4c'; ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = '#fff';
      ctx.fillRect(206, 38, 100, 180); ctx.fillRect(166, 78, 180, 100);
    } else if (kind === 'ppe') {
      ctx.fillStyle = '#1f5fa8'; ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 44px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Schutzausrüstung', 256, 80);
      ctx.font = '90px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      ctx.fillText('🥽 🎧 😷', 256, 190);
    } else {
      ctx.fillStyle = '#6d4c2f'; ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 60px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Material', 256, 150);
    }
    return c;
  });
}

export function diceFaceTexture(n: number) {
  return tex(`dice-${n}`, () => {
    const [c, ctx] = canvas(128, 128);
    ctx.fillStyle = '#fffdf6'; ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = n === 1 ? '#c0392b' : '#1d2b36';
    const p = (x: number, y: number) => { ctx.beginPath(); ctx.arc(x, y, n === 1 ? 17 : 12, 0, Math.PI * 2); ctx.fill(); };
    const L = 34, M = 64, R = 94;
    const map: Record<number, [number, number][]> = {
      1: [[M, M]], 2: [[L, L], [R, R]], 3: [[L, L], [M, M], [R, R]], 4: [[L, L], [R, L], [L, R], [R, R]],
      5: [[L, L], [R, L], [M, M], [L, R], [R, R]], 6: [[L, L], [R, L], [L, M], [R, M], [L, R], [R, R]],
    };
    map[n].forEach(([x, y]) => p(x, y));
    return c;
  });
}

export function arrowTexture() {
  return tex('arrow', () => {
    const [c, ctx] = canvas(256, 64);
    ctx.fillStyle = '#18a558'; ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#fff';
    for (let x = 20; x < 256; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 14); ctx.lineTo(x + 26, 32); ctx.lineTo(x, 50); ctx.lineTo(x + 10, 32); ctx.closePath(); ctx.fill();
    }
    return c;
  }, [6, 1]);
}

/** Kennzeichnung: „Platzhalter – noch kein Foto“ */
export function placeholderURL(name: string) {
  const key = `ph-${name}`;
  if (urlCache.has(key)) return urlCache.get(key)!;
  const [c, ctx] = canvas(320, 240);
  ctx.fillStyle = '#f2f2f2'; ctx.fillRect(0, 0, 320, 240);
  ctx.setLineDash([10, 8]); ctx.strokeStyle = '#999'; ctx.lineWidth = 4; ctx.strokeRect(8, 8, 304, 224);
  ctx.fillStyle = '#666'; ctx.textAlign = 'center';
  ctx.font = '54px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.fillText('📷', 160, 90);
  ctx.font = 'bold 22px system-ui, sans-serif'; ctx.fillText('Platzhalter', 160, 140);
  ctx.font = '18px system-ui, sans-serif'; ctx.fillText(`Noch kein Foto: ${name}`, 160, 172);
  const url = c.toDataURL();
  urlCache.set(key, url);
  return url;
}
