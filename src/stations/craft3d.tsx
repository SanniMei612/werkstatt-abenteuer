import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { ChoiceItem, ItemId, Level } from '../types';
import type { TaskCtx } from '../ui/StationShell';
import { ChoiceRound } from './choice';
import { makeRawItem, mat, person } from '../three/models';
import { woodTexture, drawWood, drawRoughness } from '../lib/textures';
import { useProfile, useStore } from '../store';
import { ITEMS } from '../data/items';
import { SayButton } from '../ui/common';

// =====================================================================
// Station 7 – Virtuelles Sägen
// =====================================================================

type CutDir = 'push' | 'pull';
const CUT_DIR: Partial<Record<ItemId, CutDir>> = { feinsaege: 'push', japansaege: 'pull' };
const TEETH_Y: Partial<Record<ItemId, number>> = { feinsaege: -0.068, japansaege: -0.05 };
/** Leiste liegt bündig an der rechten Werkbankkante; die Säge steht mittig über der Schnittlinie. */
const LX = 0.25;
const SAW_X = LX + 0.37;

function SawScene({ saw, progress, strokeX, reduced, dust }: { saw: ItemId; progress: number; strokeX: number; reduced: boolean; dust: number }) {
  const color = useStore((s) => s.teacher.modelColors[saw]);
  const sawObj = useMemo(() => makeRawItem(saw, color), [saw, color]);
  const clamp = useMemo(() => makeRawItem('schraubzwinge', useStore.getState().teacher.modelColors.schraubzwinge), []);
  const woodM = useMemo(() => mat('#fff', { map: woodTexture('pine'), rough: 0.7 }), []);
  const sawRef = useRef<THREE.Group>(null);
  const offRef = useRef<THREE.Mesh>(null);
  const dustRef = useRef<THREE.Group>(null);
  const S = 3;
  const cutZ = 0.35;
  const top = 0.2;
  const depth = Math.min(1, progress) * 0.2;
  const parts = useMemo(() => Array.from({ length: 24 }, () => ({ v: new THREE.Vector3(), p: new THREE.Vector3(), life: 0 })), []);
  const lastDust = useRef(dust);

  useFrame((_, dt) => {
    if (sawRef.current) {
      const x = SAW_X + strokeX * 0.22;
      sawRef.current.position.x = THREE.MathUtils.lerp(sawRef.current.position.x, x, 1 - Math.pow(0.0001, dt));
      sawRef.current.position.y = THREE.MathUtils.lerp(sawRef.current.position.y, top - depth - (TEETH_Y[saw] ?? -0.06) * S, 1 - Math.pow(0.001, dt));
    }
    if (offRef.current && progress >= 1) {
      const o = offRef.current;
      if (reduced) { o.position.set(LX, 0.1, cutZ + 0.2 + 0.08); }
      else {
        o.position.z = THREE.MathUtils.lerp(o.position.z, cutZ + 0.45, 0.05);
        o.position.y = THREE.MathUtils.lerp(o.position.y, -0.0, 0.05);
        o.rotation.x = THREE.MathUtils.lerp(o.rotation.x, 0.25, 0.05);
      }
    }
    // Sägemehl
    if (!reduced && dust !== lastDust.current) {
      lastDust.current = dust;
      parts.forEach((pt, i) => {
        if (i % 3 === 0 || pt.life <= 0) {
          pt.p.set(LX + (Math.random() - 0.5) * 0.4, top - depth, cutZ);
          pt.v.set((Math.random() - 0.5) * 0.6, Math.random() * 0.4, (Math.random() - 0.3) * 0.5);
          pt.life = 1;
        }
      });
    }
    if (dustRef.current) {
      dustRef.current.children.forEach((c, i) => {
        const pt = parts[i];
        if (pt.life > 0) {
          pt.life -= dt * 0.9;
          pt.v.y -= dt * 2.2;
          pt.p.addScaledVector(pt.v, dt);
          if (pt.p.y < 0.01) { pt.p.y = 0.01; pt.v.set(0, 0, 0); }
          c.position.copy(pt.p);
          c.visible = true;
        } else c.visible = false;
      });
    }
  });

  return (
    <>
      <hemisphereLight args={['#ffffff', '#a89c8c', 1.3]} />
      <directionalLight position={[2, 4, 3]} intensity={1.7} />
      {/* Werkbank (rechte Kante bei x = 0.45) */}
      <mesh position={[-0.525, -0.06, -0.2]}><boxGeometry args={[1.95, 0.12, 2.6]} /><meshStandardMaterial map={woodTexture('beech')} /></mesh>
      {/* Leiste bündig an der Kante: fest eingespannter Teil und Abschnitt */}
      <mesh position={[LX, 0.1, (-1.3 + cutZ) / 2]} material={woodM}><boxGeometry args={[0.4, 0.2, cutZ + 1.3]} /></mesh>
      <mesh ref={offRef} position={[LX, 0.1, cutZ + 0.175 + 0.003]} material={woodM}><boxGeometry args={[0.4, 0.2, 0.35]} /></mesh>
      {/* Schnittlinie */}
      <mesh position={[LX, top + 0.002, cutZ]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.42, 0.012]} /><meshBasicMaterial color="#d62828" /></mesh>
      <mesh position={[LX + 0.201, 0.1, cutZ]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.012, 0.2]} /><meshBasicMaterial color="#d62828" /></mesh>
      {/* Sägeschlitz */}
      {depth > 0 && <mesh position={[LX, top - depth / 2 + 0.001, cutZ]}><boxGeometry args={[0.402, depth, 0.014]} /><meshStandardMaterial color="#3d2a17" /></mesh>}
      {/* Schraubzwinge: oberer Backen auf der Leiste, unterer unter der Werkbankplatte */}
      <primitive object={clamp} position={[0.52, -0.13 - 0.12 * 1.9 - 0.012, -0.75]} rotation={[0, Math.PI, 0]} scale={[3, 1.9, 3]} />
      <group ref={sawRef} position={[SAW_X, 0.4, cutZ]}>
        <primitive object={sawObj} rotation={[0, Math.PI, 0]} scale={S} />
      </group>
      <group ref={dustRef}>
        {parts.map((_, i) => <mesh key={i} visible={false}><boxGeometry args={[0.012, 0.012, 0.012]} /><meshStandardMaterial color="#e9c995" /></mesh>)}
      </group>
      <OrbitControls enablePan={false} minDistance={1.2} maxDistance={4} target={[0.2, 0.05, 0.0]} maxPolarAngle={1.4} />
    </>
  );
}

function DekuScene({ progress, running, reduced }: { progress: number; running: boolean; reduced: boolean }) {
  const machine = useMemo(() => makeRawItem('dekupiersaege', useStore.getState().teacher.modelColors.dekupiersaege), []);
  const teacher = useMemo(() => person({ shirt: '#16a085', hair: 'short', hairColor: '#333' }), []);
  const student = useMemo(() => person({ shirt: '#e67e22', hair: 'tied', goggles: true, armForward: 0.8 }), []);
  const plyM = useMemo(() => mat('#fff', { map: woodTexture('ply'), rough: 0.7 }), []);
  const blade = useRef<THREE.Group>(null);
  const S = 2.4;
  useFrame(({ clock }) => {
    if (blade.current) blade.current.position.y = running && !reduced ? Math.sin(clock.elapsedTime * 60) * 0.004 : 0;
  });
  const startX = 0.62, endX = 0.28;
  const px = startX - (startX - endX) * Math.min(1, progress) + 0.15;
  return (
    <>
      <hemisphereLight args={['#ffffff', '#a89c8c', 1.3]} />
      <directionalLight position={[2, 4, 3]} intensity={1.7} />
      <mesh position={[0, -0.03, 0]}><boxGeometry args={[2.4, 0.06, 1.4]} /><meshStandardMaterial map={woodTexture('beech')} /></mesh>
      <group ref={blade}><primitive object={machine} scale={S} /></group>
      {/* Sperrholz auf dem Tisch der Maschine */}
      <group position={[px, 0.185 * S + 0.012, 0]}>
        <mesh material={plyM}><boxGeometry args={[0.55, 0.02, 0.5]} /></mesh>
        <mesh position={[-0.12, 0.011, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.36, 0.01]} /><meshBasicMaterial color="#d62828" /></mesh>
      </group>
      <primitive object={teacher} position={[0.5, -0.06, 0.95]} rotation={[0, -0.6, 0]} scale={1.05} />
      <primitive object={student} position={[-0.2, -0.06, 1.0]} rotation={[0, 0.3, 0]} scale={0.95} />
      <OrbitControls enablePan={false} minDistance={1.5} maxDistance={5} target={[0.2, 0.5, 0.2]} />
    </>
  );
}

export function Station7({ ctx }: { ctx: TaskCtx }) {
  const L = ctx.level;
  const reduced = !!useProfile()?.prefs.reducedMotion;
  const [phase, setPhase] = useState<'question' | 'saw' | 'check' | 'deku' | 'stop' | 'clean'>(L === 1 ? 'saw' : 'question');
  const [saw, setSaw] = useState<ItemId>(L === 2 ? 'japansaege' : 'feinsaege');
  const needed = L === 1 ? 8 : 10;
  const [strokes, setStrokes] = useState(0);
  const [strokeX, setStrokeX] = useState(0);
  const [dust, setDust] = useState(0);
  const [tempo, setTempo] = useState<string | null>(null);
  const lastStroke = useRef(0);
  const drag = useRef<{ x: number; acc: number } | null>(null);
  const dir = CUT_DIR[saw] ?? 'push';
  const progress = strokes / needed;
  const totalPhases = L === 3 ? 5 : L === 2 ? 2 : 1;
  const phaseIdx = { question: 0, saw: L === 1 ? 0 : 1, check: 2, deku: 3, stop: 4, clean: 4 }[phase];
  useEffect(() => { ctx.setProgress(phaseIdx, totalPhases); }, [phaseIdx]); // eslint-disable-line

  useEffect(() => {
    if (phase === 'saw') {
      ctx.setPrompt(L === 1
        ? 'Säge die Leiste durch. Tippe auf „Sägen“ oder wische hin und her.'
        : dir === 'pull'
          ? 'Säge die Leiste durch. Die Japansäge schneidet beim Ziehen ➡ (zu dir).'
          : 'Säge die Leiste durch. Die Feinsäge schneidet beim Schieben ⬅ (von dir weg).');
      ctx.setHint(L === 1 ? null : dir === 'pull' ? 'Ziehen ➡ schneidet. Schieben ⬅ bringt die Säge nur zurück. Ruhig und gleichmäßig.' : 'Schieben ⬅ schneidet. Ziehen ➡ bringt die Säge nur zurück. Ruhig und gleichmäßig.');
    }
    if (phase === 'check') ctx.setPrompt('Simulation Dekupiersäge: Was muss erfüllt sein, bevor die Maschine startet? Tippe alles Richtige an.');
    if (phase === 'deku') ctx.setPrompt('Schiebe das Holz langsam an das Sägeblatt. Die Finger bleiben weit weg vom Blatt.');
    if (phase === 'stop') ctx.setPrompt('Fertig gesägt. Was tust du jetzt?');
  }, [phase, dir]); // eslint-disable-line

  const stroke = useCallback((d: CutDir) => {
    if (phase !== 'saw' || strokes >= needed) return;
    const now = Date.now();
    if (now - lastStroke.current < 180) setTempo('Ruhig und gleichmäßig sägen – nicht hetzen.');
    else setTempo(null);
    lastStroke.current = now;
    if (d === dir || L === 1) {
      setDust((x) => x + 1);
      const n = strokes + 1;
      setStrokes(n);
      if (n >= needed) setTimeout(() => ctx.right(
        L === 1 ? 'Super gesägt! Die Leiste ist durch. Die Hände waren weit weg vom Sägeblatt.'
          : `Sauber gesägt! Die ${ITEMS[saw].name} schneidet beim ${dir === 'pull' ? 'Ziehen' : 'Schieben'}. Gleichmäßige Züge machen einen geraden Schnitt.`,
        () => (L === 3 ? setPhase('check') : ctx.finish()),
      ), 400);
    }
  }, [phase, strokes, needed, dir, L, saw, ctx]);

  const buttonStroke = (d: CutDir) => {
    // Säge bewegt sich sichtbar in die Richtung
    setStrokeX(d === 'push' ? -1 : 1);
    stroke(d);
    setTimeout(() => setStrokeX(0), 260);
  };

  const fullStroke = () => {
    setStrokeX(-1);
    setTimeout(() => setStrokeX(1), 220);
    setTimeout(() => setStrokeX(0), 440);
    stroke(dir);
  };

  useEffect(() => {
    if (phase !== 'saw') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') buttonStroke('push');
      if (e.key === 'ArrowRight') buttonStroke('pull');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const onDown = (e: React.PointerEvent) => { drag.current = { x: e.clientX, acc: 0 }; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    d.x = e.clientX;
    setStrokeX((x) => THREE.MathUtils.clamp(x + dx / 90, -1, 1));
    if (Math.sign(dx) !== Math.sign(d.acc) && d.acc !== 0) d.acc = 0;
    d.acc += dx;
    if (Math.abs(d.acc) > 70) { stroke(d.acc < 0 ? 'push' : 'pull'); d.acc = 0; }
  };
  const onUp = () => { drag.current = null; };

  // ---- Fragen vor dem Sägen ----
  const qJapan: ChoiceItem = {
    id: 's7-q2', levels: [2],
    prompt: { 1: '', 2: 'Wann schneidet die Japansäge?', 3: '' },
    visual: { kind: 'item', id: 'japansaege' },
    options: [
      { id: 'zug', text: 'Beim Ziehen (zu mir hin)', visual: { kind: 'emoji', e: '➡️🙋' }, correct: true },
      { id: 'stoss', text: 'Beim Schieben (von mir weg)', visual: { kind: 'emoji', e: '🙋⬅️' }, correct: false, feedback: 'So arbeitet die Feinsäge. Die Japansäge schneidet andersherum.' },
      { id: 'dreh', text: 'Beim Drehen', visual: { kind: 'emoji', e: '🔄' }, correct: false, feedback: 'Eine Säge wird nicht gedreht, sondern hin und her bewegt.' },
    ],
    explain: 'Die Japansäge schneidet beim Ziehen. So bleibt das dünne Blatt gerade.',
  };
  const qSaw: ChoiceItem = {
    id: 's7-q3', levels: [3],
    prompt: { 1: '', 2: '', 3: 'Eine Leiste soll mit einem geraden Schnitt gekürzt werden. Sie ist mit der Schraubzwinge befestigt. Wähle eine geeignete Säge.' },
    options: [
      { id: 'feinsaege', text: 'Feinsäge', visual: { kind: 'item', id: 'feinsaege' }, correct: true },
      { id: 'japansaege', text: 'Japansäge', visual: { kind: 'item', id: 'japansaege' }, correct: true },
      { id: 'laubsaege', text: 'Laubsäge', visual: { kind: 'item', id: 'laubsaege' }, correct: false, feedback: 'Die Laubsäge ist für Kurven in dünnem Holz. Ihr Blatt ist für eine Leiste zu dünn.' },
      { id: 'stichsaege', text: 'Stichsäge', visual: { kind: 'item', id: 'stichsaege' }, correct: false, feedback: 'Für eine Leiste brauchst du keine Maschine.' },
    ],
    explain: 'Feinsäge und Japansäge machen gerade, saubere Schnitte.',
  };

  if (phase === 'question') {
    if (L === 2) return <ChoiceRound item={qJapan} ctx={ctx} onSolved={() => { ctx.newRound(); setPhase('saw'); }} />;
    return <SawPick item={qSaw} ctx={ctx} onPick={(id) => { setSaw(id); ctx.newRound(); setPhase('saw'); }} />;
  }

  if (phase === 'saw') {
    return (
      <div className="craft">
        <div className="craft-canvas" style={{ height: 300 }}>
          <Canvas dpr={[1, 1.75]} camera={{ position: [1.5, 1.2, 1.8], fov: 40 }}>
            <Suspense fallback={null}><SawScene saw={saw} progress={progress} strokeX={strokeX} reduced={reduced} dust={dust} /></Suspense>
          </Canvas>
          <div className="drag-zone" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} aria-hidden>
            <span>↔ hier wischen</span>
          </div>
        </div>
        <div className="saw-info">
          <span className="badge">🗜️ Werkstück ist befestigt</span>
          <span className="badge">✋ Hände weg vom Blatt</span>
          {L > 1 && <span className="badge">{dir === 'pull' ? '➡ schneidet beim Ziehen' : '⬅ schneidet beim Schieben'}</span>}
        </div>
        <div className="progress-bar" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Schnitt-Fortschritt">
          <div style={{ width: `${progress * 100}%` }} />
        </div>
        {tempo && <p className="tempo">🐢 {tempo}</p>}
        <div className="row center">
          {L === 1 ? (
            <button className="btn btn-primary btn-xl" onClick={fullStroke}>🪚 Sägen</button>
          ) : (
            <>
              <button className={`btn btn-xl ${dir === 'push' ? 'btn-primary' : ''}`} onClick={() => buttonStroke('push')}>⬅ Schieben</button>
              <button className={`btn btn-xl ${dir === 'pull' ? 'btn-primary' : ''}`} onClick={() => buttonStroke('pull')}>Ziehen ➡</button>
            </>
          )}
        </div>
      </div>
    );
  }

  if (phase === 'check') return <SafetyChecklist ctx={ctx} onDone={() => { ctx.newRound(); setPhase('deku'); }} />;
  if (phase === 'deku') return <DekuSim ctx={ctx} reduced={reduced} onDone={() => { ctx.newRound(); setPhase('stop'); }} />;
  return <DekuStop ctx={ctx} reduced={reduced} />;
}

function SawPick({ item, ctx, onPick }: { item: ChoiceItem; ctx: TaskCtx; onPick: (id: ItemId) => void }) {
  // Merkt sich die gewählte richtige Säge
  const chosen = useRef<ItemId>('feinsaege');
  const wrapped: ChoiceItem = useMemo(() => ({
    ...item,
    options: item.options.map((o) => ({ ...o })),
  }), [item]);
  return (
    <div onClickCapture={(e) => {
      const btn = (e.target as HTMLElement).closest('button.option') as HTMLButtonElement | null;
      if (btn?.getAttribute('aria-label') === 'Japansäge') chosen.current = 'japansaege';
      if (btn?.getAttribute('aria-label') === 'Feinsäge') chosen.current = 'feinsaege';
    }}>
      <ChoiceRound item={wrapped} ctx={ctx} onSolved={() => onPick(chosen.current)} />
    </div>
  );
}

const CHECKS = [
  { id: 'lehrkraft', t: 'Die Lehrkraft steht direkt neben mir.', ok: true },
  { id: 'einweisung', t: 'Ich hatte eine Einweisung an dieser Maschine.', ok: true },
  { id: 'brille', t: 'Ich trage eine Schutzbrille.', ok: true },
  { id: 'haare', t: 'Haare sind zusammengebunden, Kleidung liegt eng an.', ok: true },
  { id: 'niederhalter', t: 'Das Holz liegt flach auf, der Niederhalter ist eingestellt.', ok: true },
  { id: 'handschuhe', t: 'Ich ziehe dicke Handschuhe an.', ok: false, why: 'Handschuhe können vom Sägeblatt erfasst werden. An der Dekupiersäge keine Handschuhe tragen.' },
  { id: 'allein', t: 'Ich fange schon an – die Lehrkraft kommt gleich.', ok: false, why: 'In Klasse 5/6 startest du die Maschine nur, wenn die Lehrkraft direkt neben dir steht.' },
];

function SafetyChecklist({ ctx, onDone }: { ctx: TaskCtx; onDone: () => void }) {
  const [on, setOn] = useState<string[]>([]);
  const toggle = (c: (typeof CHECKS)[number]) => {
    if (!c.ok) { ctx.wrong(c.why!); return; }
    setOn((o) => (o.includes(c.id) ? o.filter((x) => x !== c.id) : [...o, c.id]));
  };
  const all = CHECKS.filter((c) => c.ok).every((c) => on.includes(c.id));
  return (
    <div className="checklist">
      <div className="sim-banner">⚠️ Simulation. In echt arbeitest du an der Dekupiersäge nur nach Einweisung und wenn die Lehrkraft direkt neben dir steht. Diese App ist keine Erlaubnis.</div>
      {CHECKS.map((c) => (
        <div key={c.id} className="option-wrap">
          <button className={`check-item ${on.includes(c.id) ? 'on' : ''} ${ctx.wrongCount >= 2 && c.ok && !on.includes(c.id) ? 'help-pulse' : ''}`} onClick={() => toggle(c)} aria-pressed={on.includes(c.id)}>
            <span className="box" aria-hidden>{on.includes(c.id) ? '✔' : ''}</span> {c.t}
          </button>
          <SayButton text={c.t} />
        </div>
      ))}
      <button className="btn btn-primary btn-xl" disabled={!all} onClick={() => ctx.right('Alles ist sicher vorbereitet. Die Lehrkraft schaltet mit dir zusammen die Maschine ein.', onDone)}>
        ▶ Weiter zur Simulation
      </button>
    </div>
  );
}

function DekuSim({ ctx, reduced, onDone }: { ctx: TaskCtx; reduced: boolean; onDone: () => void }) {
  const [p, setP] = useState(0);
  const push = () => {
    const n = Math.min(1, p + 0.125);
    setP(n);
    if (n >= 1) ctx.right('Langsam und gleichmäßig geschoben. Die Finger waren weit weg vom Sägeblatt.', onDone);
  };
  return (
    <div className="craft">
      <div className="sim-banner">⚠️ Simulation – Lehrkraft steht direkt neben dir.</div>
      <div className="craft-canvas" style={{ height: 300 }}>
        <Canvas dpr={[1, 1.75]} camera={{ position: [1.6, 1.4, 2.2], fov: 40 }}>
          <Suspense fallback={null}><DekuScene progress={p} running reduced={reduced} /></Suspense>
        </Canvas>
      </div>
      <div className="progress-bar"><div style={{ width: `${p * 100}%` }} /></div>
      <div className="row center"><button className="btn btn-primary btn-xl" onClick={push}>➜ Langsam vorschieben</button></div>
    </div>
  );
}

function DekuStop({ ctx, reduced }: { ctx: TaskCtx; reduced: boolean }) {
  const [state, setState] = useState<'running' | 'stopping' | 'still'>('running');
  const item: ChoiceItem = {
    id: 's7-spaene', levels: [3],
    prompt: { 1: '', 2: '', 3: 'Die Maschine steht still. Wie entfernst du die Späne?' },
    options: [
      { id: 'pinsel', text: 'Mit Pinsel oder Handfeger', visual: { kind: 'item', id: 'handfeger' }, correct: true },
      { id: 'hand', text: 'Mit der Hand', visual: { kind: 'emoji', e: '✋' }, correct: false, feedback: 'Am Sägeblatt kannst du dich auch bei stehender Maschine schneiden.' },
      { id: 'pusten', text: 'Wegpusten', visual: { kind: 'emoji', e: '😮‍💨' }, correct: false, feedback: 'Pusten wirbelt Staub auf – er gelangt in Augen und Lunge.' },
    ],
    explain: 'Erst stillstehen lassen, dann mit Pinsel oder Handfeger reinigen.',
  };
  if (state === 'still') return <ChoiceRound item={item} ctx={ctx} onSolved={ctx.finish} />;
  return (
    <div className="stop-step">
      <div className="sim-banner">⚠️ Simulation</div>
      {state === 'running' && (
        <>
          <p className="big-icon" aria-hidden>⚙️</p>
          <div className="row center">
            <button className="btn btn-xl btn-stop" onClick={() => { setState('stopping'); setTimeout(() => setState('still'), reduced ? 900 : 2200); }}>⏹ Ausschalten</button>
            <button className="btn btn-xl" onClick={() => ctx.wrong('Niemals an die laufende Maschine greifen! Zuerst ausschalten und warten, bis das Blatt stillsteht.')}>✋ Späne sofort wegwischen</button>
          </div>
        </>
      )}
      {state === 'stopping' && <p className="waiting">⏳ Warten, bis das Sägeblatt stillsteht …</p>}
    </div>
  );
}

// =====================================================================
// Station 11 – Schleife das Holz!
// =====================================================================

const NX = 16, NZ = 6;

function useSandTexture() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 768; c.height = 288;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const layers = useMemo(() => {
    const mk = () => { const c = document.createElement('canvas'); c.width = 768; c.height = 288; return [c, c.getContext('2d')!] as const; };
    const [base, b] = mk(); drawWood(b, 768, 288, { base: '#dfb983', dark: '#9e6c38', seed: 5 });
    const [rough, r] = mk(); drawRoughness(r, 768, 288, 1.3, 9);
    const [scr, s] = mk();
    s.strokeStyle = 'rgba(70,40,15,0.35)';
    for (let i = 0; i < 260; i++) { const y = Math.random() * 288, x = Math.random() * 768; s.lineWidth = 0.8; s.beginPath(); s.moveTo(x, y); s.lineTo(x + 30 + Math.random() * 60, y + (Math.random() - 0.5) * 2); s.stroke(); }
    return { base, rough, scr };
  }, []);
  const draw = useCallback((cells: number[]) => {
    const ctx = (tex.image as HTMLCanvasElement).getContext('2d')!;
    ctx.drawImage(layers.base, 0, 0);
    const cw = 768 / NX, ch = 288 / NZ;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
      const v = cells[j * NX + i];
      const roughA = THREE.MathUtils.clamp((v - 0.35) / 0.65, 0, 1);
      const scrA = Math.min(v / 0.35, 1) * (1 - roughA);
      if (scrA > 0.01) { ctx.globalAlpha = scrA; ctx.drawImage(layers.scr, i * cw, j * ch, cw + 1, ch + 1, i * cw, j * ch, cw + 1, ch + 1); }
      if (roughA > 0.01) { ctx.globalAlpha = roughA; ctx.drawImage(layers.rough, i * cw, j * ch, cw + 1, ch + 1, i * cw, j * ch, cw + 1, ch + 1); }
    }
    ctx.globalAlpha = 1;
    tex.needsUpdate = true;
  }, [tex, layers]);
  return { tex, draw };
}

function SandScene({ cells, onSand, blockPos, grit }: { cells: number[]; onSand: (u: number, v: number, du: number, dv: number) => void; blockPos: [number, number] | null; grit: number }) {
  const { tex, draw } = useSandTexture();
  useEffect(() => { draw(cells); }, [cells, draw]);
  const block = useMemo(() => makeRawItem('schleifklotz', useStore.getState().teacher.modelColors.schleifklotz, ), []);
  const last = useRef<{ u: number; v: number } | null>(null);
  const down = useRef(false);
  const W = 2.0, D = 0.75;
  const pos = blockPos ? [(blockPos[0] - 0.5) * W, 0.27, (blockPos[1] - 0.5) * D] : [W * 0.55, 0.27, 0.55];
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    if (!down.current) return;
    e.stopPropagation();
    // Wischen darf auch neben dem Holz beginnen – die Position wird auf das Holz begrenzt.
    const u = THREE.MathUtils.clamp((e.point.x + W / 2) / W, 0, 0.999);
    const v = THREE.MathUtils.clamp((e.point.z + D / 2) / D, 0, 0.999);
    if (last.current) onSand(u, v, u - last.current.u, v - last.current.v);
    else onSand(u, v, 0, 0);
    last.current = { u, v };
  };
  useEffect(() => {
    const up = () => { down.current = false; last.current = null; };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => { window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
  }, []);
  return (
    <>
      <hemisphereLight args={['#ffffff', '#a89c8c', 1.3]} />
      <directionalLight position={[1, 4, 2]} intensity={1.6} />
      <mesh position={[0, -0.1, 0]}><boxGeometry args={[3.2, 0.1, 1.8]} /><meshStandardMaterial map={woodTexture('beech')} /></mesh>
      {/* Holzklotz im Schraubstock */}
      <mesh position={[0, 0.1, 0]}><boxGeometry args={[W, 0.3, D]} /><meshStandardMaterial map={woodTexture('pine')} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[0, 0.06, s * (D / 2 + 0.07)]}><boxGeometry args={[W + 0.3, 0.28, 0.14]} /><meshStandardMaterial color="#b98a5a" /></mesh>)}
      <mesh position={[0, 0.06, D / 2 + 0.3]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.03, 0.03, 0.4]} /><meshStandardMaterial color="#888" metalness={0.6} /></mesh>
      <mesh position={[0, 0.2505, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial map={tex} roughness={0.8} />
      </mesh>
      {/* unsichtbare Fangfläche für Finger/Maus */}
      <mesh
        position={[0, 0.26, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onPointerDown={(e) => { e.stopPropagation(); down.current = true; last.current = null; onMove(e); }}
        onPointerMove={onMove}
      >
        <planeGeometry args={[W + 2.4, D + 2.0]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <group position={pos as [number, number, number]} scale={4}>
        <primitive object={block} />
      </group>
      <mesh position={[pos[0], 0.29, pos[2]]}><boxGeometry args={[0.01, 0.01, 0.01]} /><meshBasicMaterial visible={false} /></mesh>
      {grit > 0 && null}
    </>
  );
}

export function Station11({ ctx }: { ctx: TaskCtx }) {
  const L = ctx.level;
  const [cells, setCells] = useState<number[]>(() => Array(NX * NZ).fill(1));
  const [phase, setPhase] = useState<'choose1' | 'grob' | 'choose2' | 'fein' | 'done'>(L === 1 ? 'grob' : 'choose1');
  const [blockPos, setBlockPos] = useState<[number, number] | null>(null);
  const [crossNote, setCrossNote] = useState(false);
  const crossCount = useRef(0);
  const floor = phase === 'grob' ? 0.35 : 0;
  const grit = phase === 'grob' ? 80 : 180;
  const sanding = phase === 'grob' || phase === 'fein';
  const maxV = Math.max(...cells);
  const avg = cells.reduce((a, b) => a + b, 0) / cells.length;
  const smooth = Math.round((1 - avg) * 100);
  const phaseIdx = { choose1: 0, grob: 0, choose2: 1, fein: 1, done: 2 }[phase];
  useEffect(() => { ctx.setProgress(phaseIdx, 2); }, [phaseIdx]); // eslint-disable-line

  useEffect(() => {
    if (phase === 'grob') ctx.setPrompt(L === 1 ? 'Schleife das Holz. Wische hin und her. Oder tippe auf „Schleifen“.' : 'Schleife mit dem groben Papier. Bewege den Klotz entlang der Linien im Holz ↔.');
    if (phase === 'fein') ctx.setPrompt(L === 1 ? 'Jetzt fein schleifen. Wische weiter.' : 'Jetzt mit dem feinen Papier glatt schleifen – wieder in Faserrichtung ↔.');
  }, [phase]); // eslint-disable-line

  const fired = useRef('');
  const check = useCallback((next: number[]) => {
    const m = Math.max(...next);
    if (fired.current === phase) return;
    if (phase === 'grob' && m <= 0.36) {
      fired.current = 'grob';
      setPhase('choose2');
      ctx.right('Die Splitter sind weg. Man sieht noch feine Kratzer. Jetzt kommt feineres Papier.', () => ctx.newRound());
    }
    if (phase === 'fein' && m <= 0.06) {
      fired.current = 'fein';
      setPhase('done');
      ctx.right('Wunderbar glatt! Fühle mit der Hand: keine Splitter mehr. Erst grob, dann fein – und immer in Faserrichtung.', ctx.finish);
    }
  }, [phase, ctx]);

  const cellsRef = useRef(cells);
  const commit = useCallback((next: number[]) => { cellsRef.current = next; setCells(next); check(next); }, [check]);
  const applyAt = useCallback((u: number, v: number, amount: number) => {
    const next = [...cellsRef.current];
    const ci = Math.floor(u * NX), cj = Math.floor(v * NZ);
    for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 1; j <= cj + 1; j++) {
      if (i < 0 || j < 0 || i >= NX || j >= NZ) continue;
      const k = j * NX + i;
      const fall = 1 / (1 + Math.abs(i - ci) * 0.6 + Math.abs(j - cj));
      next[k] = Math.max(floor, next[k] - amount * fall);
    }
    commit(next);
  }, [floor, commit]);

  const onSand = useCallback((u: number, v: number, du: number, dv: number) => {
    if (!sanding) return;
    setBlockPos([u, v]);
    const along = Math.abs(du) * 2.0, across = Math.abs(dv) * 0.75;
    if (across > along * 1.4 && across > 0.02) {
      crossCount.current++;
      if (crossCount.current > 3) setCrossNote(true);
    } else if (along > 0.01) { crossCount.current = 0; setCrossNote(false); }
    const crossFactor = L === 3 ? 0 : L === 2 ? 0.3 : 1;
    const amount = (along * 1.6 + across * crossFactor) * (phase === 'grob' ? 1 : 0.9);
    if (amount > 0) applyAt(u, v, amount);
  }, [sanding, applyAt, L, phase]);

  // Knopf: automatischer Schleifzug entlang der rauesten Reihe
  const autoStroke = () => {
    if (!sanding) return;
    let worst = 0, wv = -1;
    for (let j = 0; j < NZ; j++) { const s = cellsRef.current.slice(j * NX, j * NX + NX).reduce((a, b) => a + b, 0); if (s > wv) { wv = s; worst = j; } }
    const v = (worst + 0.5) / NZ;
    const next = [...cellsRef.current];
    for (let i = 0; i < NX; i++) for (const j of [worst - 1, worst, worst + 1]) {
      if (j < 0 || j >= NZ) continue;
      const k = j * NX + i;
      next[k] = Math.max(floor, next[k] - (j === worst ? 0.5 : 0.18));
    }
    commit(next);
    let t = 0;
    const id = setInterval(() => { t += 0.2; setBlockPos([Math.min(0.95, 0.05 + t), v]); if (t >= 0.9) clearInterval(id); }, 60);
  };

  const paperChoice = (stage: 1 | 2): ChoiceItem => ({
    id: `s11-p${stage}`, levels: [1, 2, 3],
    prompt: stage === 1
      ? { 1: 'Womit fängst du an?', 2: 'Das Holz ist rau. Mit welchem Papier fängst du an?', 3: 'Wähle die Körnung für den ersten Schleifgang.' }
      : { 1: 'Jetzt das feine Papier!', 2: 'Jetzt soll das Holz glatt werden. Welches Papier nimmst du?', 3: 'Wähle die Körnung für den zweiten Schleifgang.' },
    options: stage === 1
      ? [
        { id: 'p80', text: 'Grob (P80)', visual: { kind: 'paper', grit: 80 }, correct: true },
        { id: 'p180', text: 'Fein (P180)', visual: { kind: 'paper', grit: 180 }, correct: false, feedback: 'Mit feinem Papier dauert es sehr lange. Splitter bekommst du so kaum weg.' },
        { id: 'p240', text: 'Sehr fein (P240)', visual: { kind: 'paper', grit: 240 }, correct: false, feedback: 'Das feinste Papier kommt ganz zum Schluss.' },
      ]
      : [
        { id: 'p180', text: 'Fein (P180)', visual: { kind: 'paper', grit: 180 }, correct: true },
        { id: 'p80', text: 'Noch einmal grob (P80)', visual: { kind: 'paper', grit: 80 }, correct: false, feedback: 'Grobes Papier macht wieder Kratzer. Jetzt kommt feineres Papier.' },
        { id: 'p40', text: 'Sehr grob (P40)', visual: { kind: 'paper', grit: 40 }, correct: false, feedback: 'Sehr grobes Papier macht tiefe Kratzer.' },
      ],
    explain: stage === 1 ? 'Richtig: Erst grob. Grobes Papier nimmt Splitter und Unebenheiten weg.' : 'Richtig: Jetzt fein. Feines Papier macht die Oberfläche glatt.',
  });

  if (phase === 'choose1') return <ChoiceRound item={paperChoice(1)} ctx={ctx} onSolved={() => { ctx.newRound(); setPhase('grob'); }} />;
  if (phase === 'choose2') return <ChoiceRound item={paperChoice(2)} ctx={ctx} onSolved={() => { ctx.newRound(); setPhase('fein'); }} />;

  return (
    <div className="craft">
      <div className="saw-info">
        <span className="badge">{phase === 'grob' ? '🟤 Grobes Papier P80' : '🟡 Feines Papier P180'}</span>
        <span className="badge">↔ Faserrichtung</span>
        <span className="badge">🗜️ Holz ist eingespannt</span>
      </div>
      <div className="craft-canvas" style={{ height: 300 }}>
        <Canvas dpr={[1, 1.75]} camera={{ position: [0, 1.7, 1.55], fov: 42 }}>
          <Suspense fallback={null}><SandScene cells={cells} onSand={onSand} blockPos={blockPos} grit={grit} /></Suspense>
          <OrbitControls enablePan={false} enableRotate={false} minDistance={1.5} maxDistance={3.5} target={[0, 0.1, 0.05]} />
        </Canvas>
      </div>
      {crossNote && <p className="tempo">↔ {L === 3 ? 'Quer zur Faser gibt es Kratzer und es wird nicht glatt. Schleife entlang der Linien!' : 'Tipp: Schleife entlang der Linien im Holz. Das geht besser.'}</p>}
      <div className="progress-bar" role="progressbar" aria-valuenow={smooth} aria-valuemin={0} aria-valuemax={100} aria-label="Wie glatt ist das Holz?">
        <div style={{ width: `${smooth}%`, background: phase === 'grob' ? '#c58b4b' : '#2ecc71' }} />
      </div>
      <p className="tiny center">Glatt: {smooth} % {phase === 'grob' && maxV > 0.36 ? '· Splitter noch da' : ''}</p>
      <div className="row center"><button className="btn btn-primary btn-xl" onClick={autoStroke}>🧽 Schleifen ↔</button></div>
    </div>
  );
}

export type { Level };
