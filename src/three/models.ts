import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { ItemId } from '../types';
import { ITEMS } from '../data/items';
import { paperTexture, woodTexture } from '../lib/textures';

// ---------------------------------------------------------------
// Halbrealistische Werkzeugmodelle (Maße ungefähr in Metern).
// Handsägen liegen in der XY-Ebene, Länge entlang X.
// ---------------------------------------------------------------

const matCache = new Map<string, THREE.Material>();
export function mat(color: string, o: { metal?: number; rough?: number; map?: THREE.Texture; opacity?: number; emissive?: string } = {}) {
  const key = `${color}-${o.metal ?? 0}-${o.rough ?? 0.6}-${o.map?.uuid ?? ''}-${o.opacity ?? 1}-${o.emissive ?? ''}`;
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({
      color: o.map ? '#ffffff' : color,
      metalness: o.metal ?? 0,
      roughness: o.rough ?? 0.6,
      map: o.map ?? null,
      transparent: (o.opacity ?? 1) < 1,
      opacity: o.opacity ?? 1,
      emissive: o.emissive ?? '#000000',
      emissiveIntensity: o.emissive ? 0.4 : 0,
    }));
  }
  return matCache.get(key)!;
}

const STEEL = () => mat('#c3ccd3', { metal: 0.75, rough: 0.3 });
const DARK_STEEL = () => mat('#59626b', { metal: 0.6, rough: 0.4 });
const BLACK = () => mat('#26292c', { rough: 0.7 });

export function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
export function rbox(w: number, h: number, d: number, r: number, m: THREE.Material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
export function cyl(rt: number, rb: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, seg = 20) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

/** Sägeblatt mit Zähnen entlang der Unterkante. */
function toothedBlade(len: number, hStart: number, hEnd: number, pitch: number, toothH: number, thick: number, m: THREE.Material, rake: 1 | -1 = 1) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(len, 0);
  s.lineTo(len, -hEnd);
  const n = Math.floor(len / pitch);
  for (let i = n; i > 0; i--) {
    const x0 = (i / n) * len;
    const x1 = ((i - 1) / n) * len;
    const yb = -(hStart + ((hEnd - hStart) * x1) / len);
    const tipX = rake > 0 ? x0 - pitch * 0.15 : x1 + pitch * 0.15;
    s.lineTo(tipX, yb - toothH);
    s.lineTo(x1, yb);
  }
  s.lineTo(0, -hStart);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
  g.translate(0, 0, -thick / 2);
  const mesh = new THREE.Mesh(g, m);
  mesh.castShadow = true;
  return mesh;
}

function centerGroup(g: THREE.Group) {
  const b = new THREE.Box3().setFromObject(g);
  const c = b.getCenter(new THREE.Vector3());
  const wrap = new THREE.Group();
  g.position.sub(c);
  wrap.add(g);
  return wrap;
}

// ---------------- Sägen ----------------

function laubsaege(color: string) {
  // nach dem Foto der Lehrkraft: hoher, oben runder Bügel (schwarz), silberne Spannkloben, roter Griff
  const g = new THREE.Group();
  const frameM = mat(color, { metal: 0.3, rough: 0.35 });
  const path = new THREE.CurvePath<THREE.Vector3>();
  const V = (x: number, y: number) => new THREE.Vector3(x, y, 0);
  const R = 0.17;
  path.add(new THREE.LineCurve3(V(0, 0.03), V(0, 0.42)));
  path.add(new THREE.CubicBezierCurve3(V(0, 0.42), V(0, 0.42 + R * 1.33), V(2 * R, 0.42 + R * 1.33), V(2 * R, 0.42)));
  path.add(new THREE.LineCurve3(V(2 * R, 0.42), V(2 * R, 0.03)));
  const frame = new THREE.Mesh(new THREE.TubeGeometry(path, 100, 0.009, 12, false), frameM);
  frame.castShadow = true;
  g.add(frame);
  // Spannkloben mit Flügelschrauben
  g.add(box(0.03, 0.045, 0.02, STEEL(), 0, 0.012, 0));
  g.add(box(0.03, 0.045, 0.02, STEEL(), 2 * R, 0.012, 0));
  g.add(box(0.008, 0.035, 0.03, STEEL(), -0.022, 0.0, 0));
  g.add(box(0.008, 0.035, 0.03, STEEL(), 2 * R + 0.022, 0.0, 0));
  // sehr dünnes Sägeblatt
  g.add(box(2 * R, 0.004, 0.0015, mat('#3b4045', { metal: 0.6, rough: 0.4 }), R, -0.004, 0));
  // roter Griff in Verlängerung des Blattes
  const handle = cyl(0.017, 0.015, 0.14, mat('#c0392b', { rough: 0.45 }), 2 * R + 0.1, -0.004, 0);
  handle.rotation.z = Math.PI / 2;
  g.add(handle);
  const ferrule = cyl(0.015, 0.015, 0.016, STEEL(), 2 * R + 0.025, -0.004, 0);
  ferrule.rotation.z = Math.PI / 2;
  g.add(ferrule);
  return g;
}

function feinsaege(color: string) {
  // nach dem Foto der Lehrkraft: breites Blatt, silberner Rücken, gerader Buchengriff oben
  const g = new THREE.Group();
  g.add(toothedBlade(0.3, 0.075, 0.075, 0.003, 0.0025, 0.0012, STEEL(), 1));
  g.add(box(0.3, 0.016, 0.008, mat('#d5dade', { metal: 0.8, rough: 0.25 }), 0.15, 0.004, 0));
  // Loch zum Aufhängen
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.004, 16), mat('#f4efe6'));
  hole.rotation.x = Math.PI / 2;
  hole.position.set(0.285, -0.04, 0);
  g.add(hole);
  const wood = mat(color, { map: woodTexture('pine'), rough: 0.5 });
  const ferrule = cyl(0.012, 0.012, 0.012, STEEL(), -0.006, 0.004, 0);
  ferrule.rotation.z = Math.PI / 2;
  g.add(ferrule);
  // gedrechselter Griff (Lathe)
  const pts = [[0, 0], [0.011, 0], [0.012, 0.01], [0.009, 0.025], [0.013, 0.05], [0.017, 0.085], [0.018, 0.11], [0.014, 0.13], [0, 0.135]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const hg = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), wood);
  hg.rotation.z = Math.PI / 2;
  hg.position.set(-0.012, 0.004, 0);
  hg.castShadow = true;
  g.add(hg);
  return g;
}

function japansaege(color: string) {
  const g = new THREE.Group();
  // Blatt wird zur Spitze breiter, sehr feine Zähne
  // nach dem Foto der Lehrkraft: breites Blatt, schwarzer Hals, heller Rattan-Griff
  g.add(toothedBlade(0.24, 0.05, 0.062, 0.0025, 0.0022, 0.0008, STEEL(), -1));
  g.add(box(0.08, 0.014, 0.005, BLACK(), -0.04, -0.008, 0));
  // langer, gerader Griff mit Umwicklung
  const hm = mat(color, { rough: 0.7 });
  const handle = cyl(0.0145, 0.0145, 0.27, hm, -0.215, -0.008, 0);
  handle.rotation.z = Math.PI / 2;
  g.add(handle);
  const ringM = mat(new THREE.Color(color).multiplyScalar(0.86).getStyle(), { rough: 0.8 });
  for (let i = 0; i < 19; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.0148, 0.0018, 6, 18), ringM);
    r.rotation.y = Math.PI / 2;
    r.position.set(-0.335 + i * 0.0135, -0.008, 0);
    g.add(r);
  }
  const cap = cyl(0.015, 0.015, 0.014, mat('#e3c9a8', { rough: 0.6 }), -0.35, -0.008, 0);
  cap.rotation.z = Math.PI / 2;
  g.add(cap);
  return g;
}

function dekupiersaege(color: string) {
  const g = new THREE.Group();
  const body = mat(color, { rough: 0.45 });
  g.add(rbox(0.56, 0.1, 0.28, 0.02, body, 0, 0.05, 0));
  g.add(rbox(0.075, 0.33, 0.1, 0.015, body, -0.23, 0.26, 0));
  g.add(rbox(0.5, 0.055, 0.075, 0.015, body, -0.0, 0.41, 0));
  g.add(rbox(0.06, 0.08, 0.07, 0.012, body, 0.21, 0.4, 0));
  // Arbeitstisch
  g.add(box(0.36, 0.014, 0.3, STEEL(), 0.12, 0.175, 0));
  g.add(box(0.1, 0.07, 0.1, DARK_STEEL(), 0.12, 0.135, 0));
  // senkrechtes Sägeblatt
  g.add(box(0.0025, 0.22, 0.004, mat('#2a2f33', { metal: 0.6 }), 0.21, 0.27, 0));
  // Niederhalter mit Schutz
  g.add(box(0.008, 0.08, 0.008, STEEL(), 0.235, 0.325, 0));
  g.add(box(0.05, 0.006, 0.035, mat('#f4d03f', { rough: 0.4, opacity: 0.85 }), 0.215, 0.205, 0));
  // Motor
  const motor = cyl(0.065, 0.065, 0.12, DARK_STEEL(), -0.15, 0.1, 0.15);
  motor.rotation.x = Math.PI / 2;
  g.add(motor);
  // Schalter: grün/rot
  g.add(box(0.03, 0.03, 0.012, mat('#27ae60'), -0.05, 0.06, 0.145));
  g.add(box(0.03, 0.03, 0.012, mat('#e74c3c'), -0.01, 0.06, 0.145));
  // Warnaufkleber
  g.add(box(0.05, 0.05, 0.002, mat('#f1c40f'), 0.12, 0.05, 0.141));
  return g;
}

function stichsaege(color: string) {
  const g = new THREE.Group();
  const body = mat(color, { rough: 0.45 });
  g.add(rbox(0.21, 0.09, 0.075, 0.025, body, 0, 0.075, 0));
  // Bügelgriff
  g.add(rbox(0.17, 0.032, 0.045, 0.012, BLACK(), -0.01, 0.175, 0));
  g.add(rbox(0.035, 0.07, 0.045, 0.01, BLACK(), -0.08, 0.13, 0));
  g.add(rbox(0.035, 0.07, 0.045, 0.01, body, 0.06, 0.13, 0));
  // Schalter
  g.add(box(0.03, 0.012, 0.02, mat('#e74c3c'), 0.0, 0.155, 0));
  // Fußplatte
  g.add(box(0.23, 0.008, 0.095, STEEL(), 0, 0.026, 0));
  // Sägeblatt nach unten
  g.add(toothedBlade(0.085, 0.012, 0.009, 0.004, 0.003, 0.0015, mat('#2a2f33', { metal: 0.6 }), 1).rotateZ(-Math.PI / 2).translateX(-0.02).translateY(0.085));
  // Kabel
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.105, 0.08, 0), new THREE.Vector3(-0.16, 0.07, 0.0), new THREE.Vector3(-0.22, 0.02, 0.02), new THREE.Vector3(-0.3, 0.005, 0.05),
  ]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.007, 8, false), BLACK());
  g.add(cable);
  return g;
}

// ---------------- Schleifen ----------------

function schleifklotz(color: string, grit = 80) {
  const g = new THREE.Group();
  g.add(rbox(0.12, 0.045, 0.07, 0.008, mat(color, { rough: 0.95 }), 0, 0.03, 0));
  g.add(box(0.122, 0.004, 0.072, mat('#ffffff', { map: paperTexture(grit), rough: 1 }), 0, 0.006, 0));
  return g;
}

function schleifpapier(grit: number) {
  const g = new THREE.Group();
  g.add(box(0.23, 0.002, 0.14, mat('#ffffff', { map: paperTexture(grit), rough: 1 }), 0, 0.001, 0));
  // Rückseite mit Aufdruck-Andeutung
  g.add(box(0.23, 0.0005, 0.14, mat('#f4ecd8'), 0, -0.0005, 0));
  return g;
}

// ---------------- Spannen ----------------

function schraubzwinge(color: string) {
  const g = new THREE.Group();
  g.add(box(0.016, 0.3, 0.007, STEEL(), 0, 0.15, 0));
  g.add(box(0.1, 0.022, 0.024, DARK_STEEL(), 0.05, 0.29, 0));
  g.add(box(0.1, 0.022, 0.024, DARK_STEEL(), 0.05, 0.12, 0));
  g.add(box(0.03, 0.008, 0.03, mat('#333'), 0.09, 0.276, 0));
  g.add(box(0.03, 0.008, 0.03, mat('#333'), 0.09, 0.134, 0));
  g.add(cyl(0.005, 0.005, 0.06, STEEL(), 0.09, 0.09, 0));
  g.add(cyl(0.016, 0.014, 0.09, mat(color, { rough: 0.5 }), 0.09, 0.02, 0));
  return g;
}

function schraubstock(color: string) {
  const g = new THREE.Group();
  const wood = mat('#ffffff', { map: woodTexture('beech'), rough: 0.6 });
  g.add(box(0.28, 0.14, 0.05, wood, 0, 0.07, -0.06));
  g.add(box(0.28, 0.14, 0.05, wood, 0, 0.07, 0.04));
  const sp = cyl(0.012, 0.012, 0.2, mat(color, { metal: 0.6, rough: 0.3 }), 0, 0.07, 0.07);
  sp.rotation.x = Math.PI / 2;
  g.add(sp);
  const t = cyl(0.008, 0.008, 0.2, STEEL(), 0, 0.07, 0.17);
  t.rotation.z = Math.PI / 2;
  g.add(t);
  g.add(box(0.02, 0.02, 0.17, DARK_STEEL(), -0.1, 0.03, -0.01));
  g.add(box(0.02, 0.02, 0.17, DARK_STEEL(), 0.1, 0.03, -0.01));
  return g;
}

// ---------------- Material ----------------

export function holzleiste(len = 0.6) {
  return box(len, 0.03, 0.045, mat('#fff', { map: woodTexture('pine'), rough: 0.7 }));
}
export function sperrholz(w = 0.4, d = 0.3) {
  const g = new THREE.Group();
  g.add(box(w, 0.006, d, mat('#fff', { map: woodTexture('ply'), rough: 0.7 }), 0, 0.003, 0));
  // Schichten an der Kante andeuten
  g.add(box(w + 0.001, 0.0012, d + 0.001, mat('#b88b55'), 0, 0.002, 0));
  return g;
}
export function holzklotz() {
  return box(0.12, 0.07, 0.08, mat('#fff', { map: woodTexture('beech'), rough: 0.75 }), 0, 0.035, 0);
}

// ---------------- Möbel & Schutz ----------------

export function werkbank(withVise = true) {
  const g = new THREE.Group();
  const top = mat('#fff', { map: woodTexture('beech', [2, 1]), rough: 0.55 });
  const frame = mat('#8a6240', { rough: 0.7 });
  g.add(box(2.2, 0.09, 0.85, top, 0, 0.86, 0));
  for (const x of [-1.0, 1.0]) for (const z of [-0.33, 0.33]) g.add(box(0.08, 0.82, 0.08, frame, x, 0.41, z));
  g.add(box(2.0, 0.06, 0.06, frame, 0, 0.2, -0.33));
  g.add(box(2.0, 0.06, 0.06, frame, 0, 0.2, 0.33));
  g.add(box(2.05, 0.03, 0.7, frame, 0, 0.25, 0));
  if (withVise) {
    const v = schraubstock(ITEMS.schraubstock.color);
    v.position.set(-0.8, 0.82, 0.47);
    g.add(v);
  }
  return g;
}

function schutzbrille(color: string) {
  const g = new THREE.Group();
  const lens = mat('#d6eaf8', { opacity: 0.55, rough: 0.1, metal: 0.1 });
  const frameM = mat(color, { rough: 0.4 });
  for (const x of [-0.04, 0.04]) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.035, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2.4), lens);
    l.scale.set(1.15, 0.8, 0.35);
    l.rotation.x = Math.PI / 2;
    l.position.set(x, 0.035, 0);
    g.add(l);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.004, 8, 24), frameM);
    rim.scale.set(1.15, 0.8, 1);
    rim.position.set(x, 0.035, -0.002);
    g.add(rim);
  }
  g.add(box(0.03, 0.008, 0.008, frameM, 0, 0.045, 0));
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.006, 6, 32, Math.PI), mat('#2c3e50'));
  strap.rotation.x = -Math.PI / 2;
  strap.position.set(0, 0.035, -0.005);
  g.add(strap);
  return g;
}

function handfeger(color: string) {
  const g = new THREE.Group();
  g.add(rbox(0.18, 0.035, 0.05, 0.01, mat('#fff', { map: woodTexture('pine') }), 0, 0.055, 0));
  g.add(box(0.17, 0.04, 0.045, mat(color, { rough: 0.95 }), 0, 0.02, 0));
  const h = cyl(0.011, 0.011, 0.16, mat('#fff', { map: woodTexture('pine') }), -0.17, 0.06, 0);
  h.rotation.z = Math.PI / 2;
  g.add(h);
  return g;
}

function laubsaegebrett() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.06); s.lineTo(0.2, -0.06); s.lineTo(0.2, -0.015); s.lineTo(0.13, 0); s.lineTo(0.2, 0.015);
  s.lineTo(0.2, 0.06); s.lineTo(0, 0.06); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false });
  geo.rotateX(Math.PI / 2);
  const m = new THREE.Mesh(geo, mat('#fff', { map: woodTexture('ply') }));
  m.castShadow = true;
  const g = new THREE.Group();
  m.position.set(-0.1, 0.02, 0);
  g.add(m);
  return g;
}

// ---------------- Personen (für Szenen) ----------------

export interface PersonOpts { shirt?: string; hair?: 'short' | 'long' | 'tied'; hairColor?: string; skin?: string; goggles?: boolean; armForward?: number }
export function person(o: PersonOpts = {}) {
  const g = new THREE.Group();
  const skin = mat(o.skin ?? '#f1c27d', { rough: 0.8 });
  const shirt = mat(o.shirt ?? '#3498db', { rough: 0.8 });
  const pants = mat('#34495e', { rough: 0.8 });
  const hair = mat(o.hairColor ?? '#5b3a1e', { rough: 0.9 });
  g.add(rbox(0.14, 0.55, 0.12, 0.05, pants, -0.05, 0.28, 0));
  g.add(rbox(0.14, 0.55, 0.12, 0.05, pants, 0.05, 0.28, 0));
  g.add(rbox(0.32, 0.45, 0.2, 0.08, shirt, 0, 0.78, 0));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 16), skin);
  head.position.set(0, 1.13, 0);
  head.castShadow = true;
  g.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.137, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), hair);
  cap.position.set(0, 1.14, -0.01);
  g.add(cap);
  if (o.hair === 'long') {
    g.add(rbox(0.26, 0.42, 0.08, 0.04, hair, 0, 0.95, -0.1));
  } else if (o.hair === 'tied') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), hair);
    bun.position.set(0, 1.18, -0.15);
    g.add(bun);
  }
  // Augen
  for (const x of [-0.045, 0.045]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), BLACK());
    e.position.set(x, 1.15, 0.12);
    g.add(e);
  }
  if (o.goggles) g.add(box(0.22, 0.05, 0.03, mat('#f1c40f', { opacity: 0.8 }), 0, 1.15, 0.125));
  // Arme
  const fw = o.armForward ?? 0.4;
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.add(rbox(0.09, 0.42, 0.09, 0.04, shirt, 0, -0.2, 0));
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), skin);
    hand.position.set(0, -0.43, 0);
    arm.add(hand);
    arm.position.set(side * 0.2, 0.98, 0);
    arm.rotation.x = -fw * (side === 1 ? 1.6 : 1.2);
    g.add(arm);
  }
  return g;
}

export function bag(color = '#e74c3c') {
  const g = new THREE.Group();
  g.add(rbox(0.36, 0.3, 0.2, 0.05, mat(color), 0, 0.15, 0));
  g.add(rbox(0.24, 0.12, 0.05, 0.03, mat('#c0392b'), 0, 0.12, 0.11));
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.015, 6, 16, Math.PI), mat('#2c3e50'));
  strap.position.set(0, 0.3, 0);
  g.add(strap);
  return g;
}

export function cableOnFloor(points: [number, number][], hitRadius = 0) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0.02, z)));
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.018, 8, false), mat('#111', { rough: 0.6 })));
  if (hitRadius) {
    // unsichtbare, dickere Klickfläche – ein dünnes Kabel ist sonst schwer zu treffen
    const hit = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, hitRadius, 6, false), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    g.add(hit);
  }
  return g;
}

export function dustCloud() {
  const g = new THREE.Group();
  const m = mat('#e8dcc4', { opacity: 0.55, rough: 1 });
  for (let i = 0; i < 14; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.06 + Math.random() * 0.08, 10, 8), m);
    s.position.set((Math.random() - 0.5) * 0.6, Math.random() * 0.5, (Math.random() - 0.5) * 0.4);
    g.add(s);
  }
  return g;
}

// ---------------- Fabrik ----------------

/** Erzeugt ein frisches 3D-Modell für ein Werkzeug/Material (zentriert). */
export function makeItem(id: ItemId, color?: string): THREE.Group {
  const grp = new THREE.Group();
  grp.add(makeRawItem(id, color));
  return centerGroup(grp);
}

/** Wie makeItem, aber im eigenen Koordinatensystem (Blatt-Unterkante bei y≈0 für Handsägen). */
export function makeRawItem(id: ItemId, color?: string): THREE.Object3D {
  const c = color ?? ITEMS[id].color;
  let g: THREE.Object3D;
  switch (id) {
    case 'laubsaege': g = laubsaege(c); break;
    case 'feinsaege': g = feinsaege(c); break;
    case 'japansaege': g = japansaege(c); break;
    case 'dekupiersaege': g = dekupiersaege(c); break;
    case 'stichsaege': g = stichsaege(c); break;
    case 'schleifklotz': g = schleifklotz(c); break;
    case 'schleifpapier_grob': g = schleifpapier(80); break;
    case 'schleifpapier_fein': g = schleifpapier(180); break;
    case 'schraubzwinge': g = schraubzwinge(c); break;
    case 'schraubstock': g = schraubstock(c); break;
    case 'holzleiste': g = holzleiste(); break;
    case 'sperrholz': g = sperrholz(); break;
    case 'holzklotz': g = holzklotz(); break;
    case 'werkbank': g = werkbank(); break;
    case 'schutzbrille': g = schutzbrille(c); break;
    case 'handfeger': g = handfeger(c); break;
    case 'laubsaegebrett': g = laubsaegebrett(); break;
  }
  return g;
}

/** Werkzeuge, die liegend besser erkennbar sind, werden für Bildkarten gedreht. */
export const VIEW_ROT: Partial<Record<ItemId, [number, number, number]>> = {
  japansaege: [0, 0, 0.32],
  dekupiersaege: [0.25, -0.6, 0],
  stichsaege: [0.25, -0.5, 0],
  schleifklotz: [0.6, -0.5, 0],
  schleifpapier_grob: [1.0, 0, 0],
  schleifpapier_fein: [1.0, 0, 0],
  holzleiste: [0.5, -0.4, 0],
  sperrholz: [0.7, -0.4, 0],
  holzklotz: [0.5, -0.6, 0],
  werkbank: [0.35, -0.5, 0],
  schutzbrille: [0.3, -0.3, 0],
  handfeger: [0.5, -0.4, 0],
  laubsaegebrett: [0.8, -0.3, 0],
  schraubstock: [0.4, -0.6, 0],
};
