import { Suspense, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { ItemId } from '../types';
import { makeItem, VIEW_ROT } from './models';
import { useStore, useProfile } from '../store';
import { ITEMS } from '../data/items';
import { BUILTIN_PHOTOS } from '../data/photos';

function Model({ id, spin }: { id: ItemId; spin: boolean }) {
  const color = useStore((s) => s.teacher.modelColors[id]);
  const obj = useMemo(() => {
    const o = makeItem(id, color);
    const r = VIEW_ROT[id];
    if (r) o.rotation.set(r[0] * 0.5, r[1], r[2]);
    const b = new THREE.Box3().setFromObject(o);
    const s = b.getSize(new THREE.Vector3());
    const scale = 1.6 / Math.max(s.x, s.y, s.z);
    const g = new THREE.Group();
    o.scale.setScalar(scale);
    g.add(o);
    return g;
  }, [id, color]);
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (spin && ref.current) ref.current.rotation.y += dt * 0.35; });
  return <group ref={ref}><primitive object={obj} /></group>;
}

/** Große, drehbare 3D-Ansicht eines Werkzeugs – mit Umschalter zum Foto. */
export default function ToolViewer({ id, height = 260, allowPhoto = true, label }: { id: ItemId; height?: number; allowPhoto?: boolean; label?: string }) {
  const reduced = useProfile()?.prefs.reducedMotion;
  const prefVisual = useProfile()?.prefs.visual ?? '3d';
  const uploaded = useStore((s) => s.photos.find((p) => p.itemId === id));
  const photo = uploaded ?? (BUILTIN_PHOTOS[id] ? { url: BUILTIN_PHOTOS[id]! } : undefined);
  const [mode, setMode] = useState<'3d' | 'foto'>(BUILTIN_PHOTOS[id] ? 'foto' : prefVisual);
  const [zoom, setZoom] = useState(1);
  const showPhoto = mode === 'foto';
  return (
    <div className="viewer" style={{ height }}>
      {showPhoto && !photo && (
        <span className="viewer-note" title="Die Lehrkraft kann im Lehrkraft-Bereich ein Foto hochladen.">📷 Platzhalter: noch kein Foto – hier das 3D-Modell</span>
      )}
      {showPhoto && photo ? (
        <img src={photo.url} alt={`Foto: ${label ?? ITEMS[id].name}`} className="viewer-photo" style={{ transform: `scale(${zoom})` }} />
      ) : (
        <Canvas dpr={[1, 1.75]} camera={{ position: [0, 0.35, 2.6 / zoom], fov: 38 }} aria-label={label ?? '3D-Modell'} key={zoom}>
          <hemisphereLight args={['#ffffff', '#a89c8c', 1.4]} />
          <directionalLight position={[2, 3, 4]} intensity={1.8} />
          <Suspense fallback={null}><Model id={id} spin={!reduced} /></Suspense>
          <OrbitControls enablePan={false} enableZoom minDistance={0.8} maxDistance={5} />
        </Canvas>
      )}
      <div className="viewer-tools">
        <button className="btn btn-small" onClick={() => setZoom((z) => Math.min(2.2, z + 0.3))} aria-label="Vergrößern">＋</button>
        <button className="btn btn-small" onClick={() => setZoom((z) => Math.max(0.7, z - 0.3))} aria-label="Verkleinern">－</button>
        {allowPhoto && (
          <button className="btn btn-small" onClick={() => setMode(showPhoto ? '3d' : 'foto')} aria-label={showPhoto ? 'Zum 3D-Modell wechseln' : 'Zum Foto wechseln'}>
            {showPhoto ? '🧊 3D' : '📷 Foto'}
          </button>
        )}
      </div>
    </div>
  );
}
