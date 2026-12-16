import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls, Billboard } from '@react-three/drei';
import * as THREE from 'three';
import { useStore, useProfile, nextOpenStation, isEnabled } from '../store';
import { FIELDS, fieldOfStation } from '../data/board';
import { FIELD_INFO, STATION_BY_ID } from '../data/stations';
import { AVATARS, ITEM_POS } from '../data/avatars';
import type { ItemId } from '../types';
import { makeItem, werkbank, mat, box, holzleiste, sperrholz, holzklotz } from './models';
import {
  floorTexture, wallTexture, pegboardTexture, iconTexture, signTexture, diceFaceTexture, arrowTexture, paperTexture, woodTexture,
} from '../lib/textures';

// --------- Kamera-Steuerung (auch über Knöpfe bedienbar) ---------
export const cameraApi = {
  rotate: (_dir: number) => {},
  zoom: (_dir: number) => {},
  reset: () => {},
};

function CameraRig({ autoRotate }: { autoRotate: boolean }) {
  const controls = useRef<any>(null);
  const { camera } = useThree();
  const displayPos = useStore((s) => s.displayPos);
  const findTask = useStore((s) => s.findTask);
  const target = useRef(new THREE.Vector3());

  useEffect(() => {
    cameraApi.rotate = (dir) => {
      const c = controls.current;
      if (!c) return;
      const off = camera.position.clone().sub(c.target);
      off.applyAxisAngle(new THREE.Vector3(0, 1, 0), dir * 0.5);
      camera.position.copy(c.target).add(off);
      c.update();
    };
    cameraApi.zoom = (dir) => {
      const c = controls.current;
      if (!c) return;
      const off = camera.position.clone().sub(c.target);
      const len = THREE.MathUtils.clamp(off.length() * (dir > 0 ? 0.8 : 1.25), 5, 30);
      off.setLength(len);
      camera.position.copy(c.target).add(off);
      c.update();
    };
    cameraApi.reset = () => {
      const c = controls.current;
      if (!c) return;
      camera.position.copy(c.target).add(new THREE.Vector3(7, 10, 10));
      c.update();
    };
  }, [camera]);

  useFrame((_, dt) => {
    const c = controls.current;
    if (!c) return;
    let want: THREE.Vector3;
    let wantDist: number | null = null;
    if (findTask) {
      const machines = findTask.choices.some((id) => id === 'dekupiersaege' || id === 'stichsaege');
      want = machines ? new THREE.Vector3(1, 1, -3.5) : new THREE.Vector3(-4.6, 1.6, -6.2);
      wantDist = machines ? 15 : 7.5;
    } else {
      const f = FIELDS[displayPos] ?? FIELDS[0];
      want = new THREE.Vector3(f.x * 0.75, 0.5, f.z * 0.75 - 0.5);
    }
    const k = 1 - Math.pow(0.04, dt);
    const delta = want.clone().sub(c.target).multiplyScalar(k);
    c.target.add(delta);
    camera.position.add(delta);
    if (wantDist) {
      const off = camera.position.clone().sub(c.target);
      const len = THREE.MathUtils.lerp(off.length(), wantDist, k);
      // beim Suchen die Werkzeugwand von vorne zeigen
      const dir = off.normalize().lerp(new THREE.Vector3(0.15, 0.55, 0.82).normalize(), k).normalize();
      camera.position.copy(c.target).add(dir.multiplyScalar(len));
    }
    c.update();
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableDamping
      minDistance={5}
      maxDistance={30}
      minPolarAngle={0.3}
      maxPolarAngle={1.25}
      autoRotate={autoRotate}
      autoRotateSpeed={0.35}
    />
  );
}

// --------- anklickbare Gegenstände ---------
function Clickable({ id, children, position, rotation, scale = 1 }: {
  id: ItemId | 'regeln' | 'erstehilfe' | 'notausgang';
  children: ReactNode;
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}) {
  const clickItem = useStore((s) => s.clickItem);
  const showInfo = useStore((s) => s.showInfo);
  const findTask = useStore((s) => s.findTask);
  const reduced = useProfile()?.prefs.reducedMotion;
  const [hover, setHover] = useState(false);
  const glow = useRef<THREE.Mesh>(null);
  const highlight = !!findTask?.showHint && findTask.target === id;

  useFrame(({ clock }) => {
    if (glow.current) {
      const s = reduced ? 1 : 1 + Math.sin(clock.elapsedTime * 3) * 0.08;
      glow.current.scale.setScalar(s);
    }
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (id === 'regeln' || id === 'erstehilfe' || id === 'notausgang') {
      if (!useStore.getState().findTask && !useStore.getState().activeTask) showInfo(id);
      return;
    }
    clickItem(id);
  };

  return (
    <group
      position={position}
      rotation={rotation}
      onClick={onClick}
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}
    >
      <group scale={scale * (hover ? 1.04 : 1)}>{children}</group>
      {highlight && (
        <mesh ref={glow}>
          <sphereGeometry args={[0.75 * scale, 24, 16]} />
          <meshBasicMaterial color="#ffe14d" transparent opacity={0.35} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

function Item({ id, color }: { id: ItemId; color?: string }) {
  const custom = useStore((s) => s.teacher.modelColors[id]);
  const obj = useMemo(() => makeItem(id, custom ?? color), [id, custom, color]);
  return <primitive object={obj} />;
}

// --------- Raum ---------
function Room() {
  const floor = useMemo(() => floorTexture(), []);
  const wall = useMemo(() => wallTexture(), []);
  const W = 20, D = 14, H = 3.2;
  const wallMat = <meshStandardMaterial map={wall} roughness={0.95} />;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial map={floor} roughness={0.85} />
      </mesh>
      {/* Wände: nur von innen sichtbar, damit die Kamera immer hineinschauen kann */}
      <mesh position={[0, H / 2, -D / 2]} receiveShadow><planeGeometry args={[W, H]} />{wallMat}</mesh>
      <mesh position={[-W / 2, H / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow><planeGeometry args={[D, H]} />{wallMat}</mesh>
      <mesh position={[W / 2, H / 2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow><planeGeometry args={[D, H]} />{wallMat}</mesh>
      <mesh position={[0, H / 2, D / 2]} rotation={[0, Math.PI, 0]}><planeGeometry args={[W, H]} />{wallMat}</mesh>
      {/* Sockelleisten */}
      <mesh position={[0, 0.06, -D / 2 + 0.02]}><boxGeometry args={[W, 0.12, 0.04]} /><meshStandardMaterial color="#6d5843" /></mesh>
      <mesh position={[-W / 2 + 0.02, 0.06, 0]}><boxGeometry args={[0.04, 0.12, D]} /><meshStandardMaterial color="#6d5843" /></mesh>
      <mesh position={[W / 2 - 0.02, 0.06, 0]}><boxGeometry args={[0.04, 0.12, D]} /><meshStandardMaterial color="#6d5843" /></mesh>
      {/* Fenster */}
      {[5.6, 8.2].map((x) => (
        <group key={x} position={[x, 2.0, -D / 2 + 0.03]}>
          <mesh><boxGeometry args={[2.2, 1.4, 0.04]} /><meshStandardMaterial color="#ffffff" /></mesh>
          <mesh position={[0, 0, 0.03]}><planeGeometry args={[2.0, 1.2]} /><meshStandardMaterial color="#bfe3f7" emissive="#bfe3f7" emissiveIntensity={0.35} /></mesh>
          <mesh position={[0, 0, 0.04]}><boxGeometry args={[0.05, 1.2, 0.02]} /><meshStandardMaterial color="#ffffff" /></mesh>
        </group>
      ))}
    </group>
  );
}

function ToolWall() {
  const peg = useMemo(() => pegboardTexture(), []);
  return (
    <group>
      <mesh position={[-4.5, 1.75, -6.96]} receiveShadow>
        <boxGeometry args={[6.2, 1.7, 0.04]} />
        <meshStandardMaterial map={peg} roughness={0.8} />
      </mesh>
      {/* Schild */}
      <mesh position={[-4.5, 2.75, -6.94]}>
        <planeGeometry args={[1.6, 0.3]} />
        <meshBasicMaterial map={useMemo(() => iconLabel('Werkzeugwand'), [])} />
      </mesh>
      <Clickable id="laubsaege" position={ITEM_POS.laubsaege} scale={1.75}><Item id="laubsaege" /></Clickable>
      <Clickable id="feinsaege" position={ITEM_POS.feinsaege} scale={2.6}><Item id="feinsaege" /></Clickable>
      <Clickable id="japansaege" position={ITEM_POS.japansaege} scale={2.4}><Item id="japansaege" /></Clickable>
      <Clickable id="schraubzwinge" position={ITEM_POS.schraubzwinge} scale={2.2}><Item id="schraubzwinge" /></Clickable>
      <Clickable id="schraubzwinge" position={[-1.75, 1.8, -6.85]} scale={2.2}><Item id="schraubzwinge" /></Clickable>
      {/* Unterschrank */}
      <mesh position={[-4.5, 0.45, -6.65]} castShadow receiveShadow>
        <boxGeometry args={[6.2, 0.9, 0.6]} />
        <meshStandardMaterial color="#5b7f95" roughness={0.6} />
      </mesh>
      <mesh position={[-4.5, 0.92, -6.65]}><boxGeometry args={[6.3, 0.04, 0.66]} /><meshStandardMaterial map={woodTexture('beech')} /></mesh>
      {[-7, -5.5, -4, -2.5].map((x) => (
        <mesh key={x} position={[x + 0.75, 0.45, -6.34]}><boxGeometry args={[1.4, 0.8, 0.02]} /><meshStandardMaterial color="#6c93ab" /></mesh>
      ))}
      <Clickable id="schleifklotz" position={[-6.2, 1.0, -6.6]} scale={2}><Item id="schleifklotz" /></Clickable>
      <Clickable id="schutzbrille" position={[-2.4, 1.0, -6.6]} scale={2}><Item id="schutzbrille" /></Clickable>
    </group>
  );
}

const labelCache = new Map<string, THREE.Texture>();
function iconLabel(text: string, bg = '#2f6f4f') {
  if (labelCache.has(text + bg)) return labelCache.get(text + bg)!;
  const c = document.createElement('canvas');
  c.width = 512; c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 54px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 50);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  labelCache.set(text + bg, t);
  return t;
}

function Benches() {
  const bench1 = useMemo(() => werkbank(), []);
  const bench2 = useMemo(() => werkbank(), []);
  const leiste = useMemo(() => holzleiste(0.9), []);
  const ply = useMemo(() => sperrholz(0.6, 0.4), []);
  return (
    <group>
      <Clickable id="werkbank" position={[-4.1, 0, -0.6]}><primitive object={bench1} /></Clickable>
      <primitive object={leiste} position={[-3.7, 0.93, -0.5]} />
      <Clickable id="schraubzwinge" position={[-3.5, 0.75, -0.18]} scale={1.3}><Item id="schraubzwinge" /></Clickable>
      <Clickable id="holzleiste" position={[-4.6, 0.95, -0.75]} rotation={[0, 0.3, 0]}><primitive object={useMemo(() => holzleiste(0.5), [])} /></Clickable>

      <Clickable id="werkbank" position={[0.2, 0, -0.6]}><primitive object={bench2} /></Clickable>
      <Clickable id="sperrholz" position={[0.5, 0.91, -0.6]}><primitive object={ply} /></Clickable>
      <Clickable id="laubsaegebrett" position={[-0.5, 0.95, -0.35]} scale={1.5}><Item id="laubsaegebrett" /></Clickable>
      <Clickable id="holzklotz" position={[0.9, 0.93, -0.9]} scale={1.4}><primitive object={useMemo(() => holzklotz(), [])} /></Clickable>
    </group>
  );
}

function Machines() {
  return (
    <group>
      {/* Dekupiersäge auf eigenem Tisch, mit gelb-schwarzer Bodenmarkierung */}
      <mesh position={[5.8, 0.4, -5.8]} castShadow receiveShadow><boxGeometry args={[1.3, 0.8, 0.8]} /><meshStandardMaterial color="#7f8c8d" /></mesh>
      <mesh position={[5.8, 0.82, -5.8]}><boxGeometry args={[1.4, 0.05, 0.9]} /><meshStandardMaterial map={woodTexture('beech')} /></mesh>
      <Clickable id="dekupiersaege" position={[5.8, 1.15, -5.8]} scale={1.6}><Item id="dekupiersaege" /></Clickable>
      <SafetyZone x={5.8} z={-5.4} w={2.4} d={2.2} />
      <MachineSign position={[5.8, 2.35, -6.95]} />
      {/* Stichsäge an der rechten Wand */}
      <group position={[9.0, 0, -3.0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow><boxGeometry args={[1.8, 0.84, 0.8]} /><meshStandardMaterial color="#8a6240" /></mesh>
        <mesh position={[0, 0.86, 0]}><boxGeometry args={[1.9, 0.06, 0.9]} /><meshStandardMaterial map={woodTexture('beech')} /></mesh>
        <primitive object={useMemo(() => { const s = sperrholz(0.7, 0.5); return s; }, [])} position={[0.2, 0.9, 0]} />
      </group>
      <Clickable id="stichsaege" position={[9.0, 1.1, -3.0]} rotation={[0, -Math.PI / 2, 0]} scale={1.6}><Item id="stichsaege" /></Clickable>
      <SafetyZone x={8.6} z={-3.0} w={2.4} d={2.4} />
      <MachineSign position={[9.95, 2.2, -3.0]} rotation={[0, -Math.PI / 2, 0]} />
    </group>
  );
}

function SafetyZone({ x, z, w, d }: { x: number; z: number; w: number; d: number }) {
  const t = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#f1c40f'; ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#222';
    for (let i = -64; i < 128; i += 32) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 16, 0); ctx.lineTo(i + 80, 64); ctx.lineTo(i + 64, 64); ctx.fill(); }
    const tx = new THREE.CanvasTexture(c);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.repeat.set(20, 1);
    return tx;
  }, []);
  const s = 0.12;
  return (
    <group position={[x, 0.006, z]}>
      {[[0, -d / 2, w, s], [0, d / 2, w, s], [-w / 2, 0, s, d], [w / 2, 0, s, d]].map(([px, pz, sw, sd], i) => (
        <mesh key={i} position={[px, 0, pz]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[sw, sd]} />
          <meshBasicMaterial map={t} />
        </mesh>
      ))}
    </group>
  );
}

function MachineSign(props: { position: [number, number, number]; rotation?: [number, number, number] }) {
  const t = useMemo(() => iconTexture('👩‍🏫', '#f39c12', '#ffffff'), []);
  return (
    <group {...props}>
      <mesh><circleGeometry args={[0.32, 32]} /><meshBasicMaterial map={t} transparent /></mesh>
    </group>
  );
}

function SandingStation() {
  return (
    <group>
      <primitive object={useMemo(() => werkbank(false), [])} position={[4.3, 0, 2.2]} scale={[0.75, 1, 1]} />
      <Clickable id="schleifklotz" position={ITEM_POS.schleifklotz} scale={2}><Item id="schleifklotz" /></Clickable>
      <Clickable id="schleifpapier_grob" position={[3.6, 0.92, 2.0]} scale={2}><Item id="schleifpapier_grob" /></Clickable>
      <Clickable id="schleifpapier_fein" position={[4.9, 0.92, 2.0]} scale={2}><Item id="schleifpapier_fein" /></Clickable>
      <Clickable id="holzklotz" position={[4.3, 0.95, 2.4]} scale={1.6}><primitive object={useMemo(() => holzklotz(), [])} /></Clickable>
      <Clickable id="handfeger" position={[5.2, 0.92, 2.5]} scale={1.8}><Item id="handfeger" /></Clickable>
      {/* Absauger */}
      <mesh position={[5.6, 0.35, 2.9]} castShadow><cylinderGeometry args={[0.28, 0.28, 0.7, 20]} /><meshStandardMaterial color="#c0392b" /></mesh>
      <mesh position={[5.6, 0.75, 2.9]}><cylinderGeometry args={[0.2, 0.28, 0.1, 20]} /><meshStandardMaterial color="#2c3e50" /></mesh>
      <mesh position={[4.3, 2.4, -6.94]}><planeGeometry args={[0.01, 0.01]} /><meshBasicMaterial /></mesh>
    </group>
  );
}

function SafetyArea() {
  const rules = useMemo(() => signTexture('rules'), []);
  const ppe = useMemo(() => signTexture('ppe'), []);
  const exit = useMemo(() => signTexture('exit'), []);
  const aid = useMemo(() => signTexture('firstaid'), []);
  const arrows = useMemo(() => arrowTexture(), []);
  return (
    <group>
      {/* Regeltafel */}
      <Clickable id="regeln" position={[-9.93, 1.75, 0.6]} rotation={[0, Math.PI / 2, 0]}>
        <mesh><planeGeometry args={[2.6, 1.73]} /><meshStandardMaterial map={rules} /></mesh>
      </Clickable>
      {/* Regal mit Schutzausrüstung */}
      <group position={[-9.6, 0, -3.6]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 1.0, 0]} castShadow><boxGeometry args={[1.8, 2.0, 0.5]} /><meshStandardMaterial color="#d0d3d4" /></mesh>
        {[0.45, 1.05, 1.65].map((y) => <mesh key={y} position={[0, y, 0.05]}><boxGeometry args={[1.7, 0.04, 0.45]} /><meshStandardMaterial color="#f8f9f9" /></mesh>)}
        <mesh position={[0, 2.25, 0]}><planeGeometry args={[1.6, 0.8]} /><meshBasicMaterial map={ppe} /></mesh>
        <mesh position={[-0.45, 0.62, 0.12]}><torusGeometry args={[0.12, 0.04, 8, 16, Math.PI]} /><meshStandardMaterial color="#e74c3c" /></mesh>
        <mesh position={[0.45, 0.62, 0.12]}><torusGeometry args={[0.12, 0.04, 8, 16, Math.PI]} /><meshStandardMaterial color="#e74c3c" /></mesh>
        {[-0.55, 0, 0.55].map((x) => <mesh key={x} position={[x, 1.33, 0.12]}><boxGeometry args={[0.35, 0.5, 0.03]} /><meshStandardMaterial color="#2471a3" /></mesh>)}
      </group>
      <Clickable id="schutzbrille" position={[-9.5, 1.72, -3.6]} rotation={[0, Math.PI / 2, 0]} scale={2.2}><Item id="schutzbrille" /></Clickable>
      {/* Eingangstür */}
      <mesh position={[-9.96, 1.1, 5.2]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.2, 2.2]} /><meshStandardMaterial color="#8e5b34" /></mesh>
      <mesh position={[-9.94, 2.45, 5.2]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.4, 0.26]} /><meshBasicMaterial map={useMemo(() => iconLabel('Eingang', '#555'), [])} /></mesh>
      {/* Notausgang + Fluchtweg */}
      <Clickable id="notausgang" position={[9.96, 1.1, 5.5]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh><planeGeometry args={[1.2, 2.2]} /><meshStandardMaterial color="#cfd8dc" /></mesh>
        <mesh position={[0, 1.4, 0.01]}><planeGeometry args={[1.0, 0.5]} /><meshBasicMaterial map={exit} /></mesh>
      </Clickable>
      <mesh position={[1.8, 0.007, 6.35]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[15.6, 0.36]} /><meshBasicMaterial map={arrows} /></mesh>
      {/* Erste Hilfe */}
      <Clickable id="erstehilfe" position={[9.9, 1.5, 3.0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh castShadow><boxGeometry args={[0.8, 0.6, 0.18]} /><meshStandardMaterial color="#ffffff" /></mesh>
        <mesh position={[0, 0, 0.1]}><planeGeometry args={[0.7, 0.35]} /><meshBasicMaterial map={aid} /></mesh>
        <mesh position={[0, 0.55, 0]}><planeGeometry args={[0.9, 0.2]} /><meshBasicMaterial map={useMemo(() => iconLabel('Erste Hilfe', '#138a4c'), [])} /></mesh>
      </Clickable>
    </group>
  );
}

function MaterialArea() {
  const leisten = useMemo(() => Array.from({ length: 6 }, () => holzleiste(2.0)), []);
  return (
    <group>
      {/* Holzregal mit Leisten und Platten */}
      <mesh position={[-0.1, 1.2, -6.85]}><boxGeometry args={[1.8, 2.4, 0.2]} /><meshStandardMaterial color="#7b5a3a" /></mesh>
      {leisten.map((l, i) => (
        <primitive key={i} object={l} position={[-0.75 + i * 0.12, 1.05, -6.6]} rotation={[0.05, 0, Math.PI / 2 - 0.05]} />
      ))}
      <Clickable id="holzleiste" position={[-0.15, 1.05, -6.55]} rotation={[0.05, 0, Math.PI / 2 - 0.05]}><primitive object={useMemo(() => holzleiste(2.0), [])} /></Clickable>
      <Clickable id="sperrholz" position={[0.45, 0.7, -6.55]} rotation={[Math.PI / 2 - 0.1, 0, 0]}><primitive object={useMemo(() => sperrholz(0.9, 1.3), [])} /></Clickable>
      {/* Materialschrank */}
      <group position={[2.6, 0, -6.6]}>
        <mesh position={[0, 1.0, 0]} castShadow><boxGeometry args={[1.6, 2.0, 0.6]} /><meshStandardMaterial color="#a9744f" /></mesh>
        <mesh position={[-0.4, 1.0, 0.31]}><boxGeometry args={[0.76, 1.9, 0.02]} /><meshStandardMaterial color="#b98560" /></mesh>
        <mesh position={[0.4, 1.0, 0.31]}><boxGeometry args={[0.76, 1.9, 0.02]} /><meshStandardMaterial color="#b98560" /></mesh>
        <mesh position={[0, 2.2, 0.31]}><planeGeometry args={[1.2, 0.3]} /><meshBasicMaterial map={useMemo(() => iconLabel('Material', '#6d4c2f'), [])} /></mesh>
      </group>
    </group>
  );
}

// --------- Spielpfad ---------
function Board() {
  const p = useProfile();
  const reduced = p?.prefs.reducedMotion;
  const next = p ? nextOpenStation(p) : null;
  const nextIdx = next ? fieldOfStation(next).index : -1;
  const ring = useRef<THREE.Mesh>(null);
  const check = useMemo(() => iconTexture('✔️', '#27ae60'), []);
  useFrame(({ clock }) => {
    if (ring.current) {
      const s = reduced ? 1 : 1 + Math.sin(clock.elapsedTime * 2.5) * 0.08;
      ring.current.scale.set(s, s, s);
    }
  });
  const pathMat = useMemo(() => mat('#f7e9c8', { rough: 0.9 }), []);
  return (
    <group>
      {FIELDS.slice(1).map((f, i) => {
        const a = FIELDS[i];
        const dx = f.x - a.x, dz = f.z - a.z;
        const len = Math.hypot(dx, dz);
        return (
          <mesh key={`p${i}`} position={[(a.x + f.x) / 2, 0.012, (a.z + f.z) / 2]} rotation={[-Math.PI / 2, 0, -Math.atan2(dz, dx)]} receiveShadow material={pathMat}>
            <planeGeometry args={[len, 0.5]} />
          </mesh>
        );
      })}
      {FIELDS.map((f) => {
        const info = FIELD_INFO[f.type];
        const st = f.station ? STATION_BY_ID[f.station] : null;
        const done = f.station ? !!p?.records[f.station]?.done : f.bonus ? false : false;
        const disabled = f.station ? !isEnabled(f.station) : false;
        const tex = iconTexture(st?.icon && f.type !== 'ziel' ? info.icon : info.icon, disabled ? '#95a5a6' : info.color, '#ffffff', st ? String(st.num) : f.type === 'start' ? 'Start' : undefined);
        return (
          <group key={f.index} position={[f.x, 0, f.z]}>
            <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.68, 0.72, 0.1, 6]} />
              <meshStandardMaterial color={disabled ? '#bdc3c7' : info.color} roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.103, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.52, 32]} />
              <meshBasicMaterial map={tex} />
            </mesh>
            {done && (
              <Billboard position={[0.5, 0.55, 0.3]}>
                <mesh><circleGeometry args={[0.2, 24]} /><meshBasicMaterial map={check} transparent /></mesh>
              </Billboard>
            )}
            {f.index === nextIdx && (
              <mesh ref={ring} position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.8, 0.95, 40]} />
                <meshBasicMaterial color="#ffd400" transparent opacity={0.9} />
              </mesh>
            )}
            {f.type === 'ziel' && (
              <group position={[0.55, 0, -0.45]}>
                <mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.025, 0.025, 1.6]} /><meshStandardMaterial color="#7f8c8d" metalness={0.6} /></mesh>
                <mesh position={[0.25, 1.4, 0]}><boxGeometry args={[0.5, 0.32, 0.02]} /><meshStandardMaterial color="#c0392b" /></mesh>
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
}

// --------- Spielfigur ---------
function Figure() {
  const p = useProfile();
  const displayPos = useStore((s) => s.displayPos);
  const ref = useRef<THREE.Group>(null);
  const seg = useRef({ from: new THREE.Vector3(), to: new THREE.Vector3(), t: 1 });
  const avatar = AVATARS[p?.avatar ?? 0];
  const reduced = p?.prefs.reducedMotion;
  const badge = useMemo(() => iconTexture(avatar.emoji, '#ffffff', avatar.color), [avatar]);
  const geo = useMemo(() => {
    const pts = [
      [0, 0], [0.34, 0], [0.34, 0.06], [0.26, 0.12], [0.18, 0.3], [0.14, 0.55], [0.2, 0.62], [0.12, 0.68], [0, 0.7],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 32);
  }, []);

  useEffect(() => {
    const f = FIELDS[displayPos];
    const s = seg.current;
    if (!ref.current) return;
    s.from.copy(ref.current.position).setY(0);
    s.to.set(f.x + 0.0, 0, f.z + 0.0);
    s.t = reduced ? 1 : 0;
    if (reduced) ref.current.position.copy(s.to);
  }, [displayPos, reduced]);

  useEffect(() => {
    // Startposition ohne Animation setzen
    const f = FIELDS[displayPos];
    ref.current?.position.set(f.x, 0, f.z);
    seg.current.to.set(f.x, 0, f.z);
    seg.current.t = 1;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const s = seg.current;
    if (s.t < 1) {
      s.t = Math.min(1, s.t + dt * 2.4);
      const e = s.t < 0.5 ? 2 * s.t * s.t : 1 - Math.pow(-2 * s.t + 2, 2) / 2;
      g.position.lerpVectors(s.from, s.to, e);
      g.position.y = Math.sin(s.t * Math.PI) * 0.45 + 0.1;
    } else {
      g.position.y = 0.1;
    }
  });

  return (
    <group ref={ref}>
      <mesh geometry={geo} castShadow scale={1.25}>
        <meshStandardMaterial color={avatar.color} roughness={0.35} metalness={0.1} />
      </mesh>
      <mesh position={[0, 1.0, 0]} castShadow>
        <sphereGeometry args={[0.2, 24, 16]} />
        <meshStandardMaterial color={avatar.color} roughness={0.35} />
      </mesh>
      <Billboard position={[0, 1.65, 0]}>
        <mesh><circleGeometry args={[0.36, 32]} /><meshBasicMaterial map={badge} transparent /></mesh>
      </Billboard>
    </group>
  );
}

// --------- Würfel ---------
const FACE_ROT: Record<number, [number, number, number]> = {
  1: [0, 0, 0], 6: [Math.PI, 0, 0], 2: [-Math.PI / 2, 0, 0], 5: [Math.PI / 2, 0, 0], 3: [0, 0, Math.PI / 2], 4: [0, 0, -Math.PI / 2],
};
function Dice() {
  const rolling = useStore((s) => s.rolling);
  const value = useStore((s) => s.dice);
  const displayPos = useStore((s) => s.displayPos);
  const roll = useStore((s) => s.roll);
  const reduced = useProfile()?.prefs.reducedMotion;
  const ref = useRef<THREE.Group>(null);
  const mats = useMemo(() => [3, 4, 1, 6, 2, 5].map((n) => new THREE.MeshStandardMaterial({ map: diceFaceTexture(n), roughness: 0.4 })), []);
  const f = FIELDS[displayPos];
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const wantPos = new THREE.Vector3(f.x + 1.1, rolling ? 1.2 : 0.3, f.z + 0.9);
    g.position.lerp(wantPos, 1 - Math.pow(0.01, dt));
    if (rolling && !reduced) {
      g.rotation.x += dt * 9; g.rotation.y += dt * 7; g.rotation.z += dt * 5;
    } else {
      const r = FACE_ROT[value];
      const k = 1 - Math.pow(0.0005, dt);
      g.rotation.x = THREE.MathUtils.lerp(g.rotation.x % (Math.PI * 2), r[0], k);
      g.rotation.y = THREE.MathUtils.lerp(g.rotation.y % (Math.PI * 2), r[1], k);
      g.rotation.z = THREE.MathUtils.lerp(g.rotation.z % (Math.PI * 2), r[2], k);
    }
  });
  return (
    <group ref={ref} onClick={(e) => { e.stopPropagation(); roll(); }}>
      <mesh material={mats} castShadow>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
      </mesh>
    </group>
  );
}

function Lights() {
  return (
    <>
      <hemisphereLight args={['#fffaf0', '#8d7b68', 1.1]} />
      <directionalLight
        position={[6, 14, 8]}
        intensity={1.8}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0005}
      />
      <ambientLight intensity={0.25} />
    </>
  );
}

export default function World({ paused, autoRotate }: { paused: boolean; autoRotate: boolean }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      frameloop={paused ? 'never' : 'always'}
      camera={{ position: [-1, 11, 15], fov: 42, near: 0.1, far: 120 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onPointerMissed={() => { document.body.style.cursor = ''; }}
      aria-label="3D-Werkraum mit Spielpfad"
    >
      <color attach="background" args={['#e9e2d4']} />
      <Suspense fallback={null}>
        <Lights />
        <Room />
        <ToolWall />
        <MaterialArea />
        <Benches />
        <Machines />
        <SandingStation />
        <SafetyArea />
        <Board />
        <Figure />
        <Dice />
        <CameraRig autoRotate={autoRotate} />
      </Suspense>
    </Canvas>
  );
}

export { box, paperTexture };
