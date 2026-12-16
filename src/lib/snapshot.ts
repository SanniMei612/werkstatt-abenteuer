import * as THREE from 'three';
import type { ItemId } from '../types';
import { makeItem, VIEW_ROT } from '../three/models';

// Ein einziger, unsichtbarer Renderer erzeugt Bildkarten der 3D-Modelle.
// So brauchen Antwortkarten keine eigenen 3D-Fenster (schont iPads).

let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
const cache = new Map<string, string>();

function init() {
  const canvas = document.createElement('canvas');
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(360, 270, false);
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#b0a090', 1.6));
  const d = new THREE.DirectionalLight('#ffffff', 1.8);
  d.position.set(1, 2, 3);
  scene.add(d);
  camera = new THREE.PerspectiveCamera(30, 360 / 270, 0.01, 50);
}

export function snapshot(id: ItemId, color?: string): string {
  const key = `${id}-${color ?? ''}`;
  if (cache.has(key)) return cache.get(key)!;
  try {
    if (!renderer) init();
    const obj = makeItem(id, color);
    const rot = VIEW_ROT[id];
    if (rot) obj.rotation.set(...rot);
    scene.add(obj);
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const fit = Math.max(size.x / camera.aspect, size.y, size.z * 0.6);
    const dist = (fit / 2 / Math.tan((camera.fov * Math.PI) / 360)) * 1.18;
    camera.position.set(center.x, center.y + size.y * 0.05, center.z + dist + size.z / 2);
    camera.lookAt(center);
    renderer!.render(scene, camera);
    const url = renderer!.domElement.toDataURL('image/png');
    scene.remove(obj);
    cache.set(key, url);
    return url;
  } catch {
    return '';
  }
}

export function clearSnapshots() {
  cache.clear();
}
