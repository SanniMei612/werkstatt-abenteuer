import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls, Billboard } from '@react-three/drei';
import * as THREE from 'three';
import type { Level } from '../types';
import type { TaskCtx } from '../ui/StationShell';
import { werkbank, makeRawItem, person, bag, cableOnFloor, dustCloud, holzleiste, sperrholz, mat } from '../three/models';
import { floorTexture, iconTexture, signTexture, pegboardTexture } from '../lib/textures';
import { shuffle } from '../lib/random';
import { useProfile } from '../store';
import { SayButton } from '../ui/common';

type HazardId = 'tasche' | 'haare' | 'lose' | 'kaputt' | 'hand' | 'kabel' | 'staub' | 'einweisung';
type SafeId = 'ok-zwinge' | 'ok-person' | 'ok-regal' | 'ok-erstehilfe' | 'ok-haare' | 'ok-feger';

const HAZARDS: Record<HazardId, { name: string; explain: string; q: { t: string; ok: boolean }[] }> = {
  tasche: { name: 'Tasche im Laufweg', explain: 'Die Tasche liegt im Weg. Stolpergefahr! Taschen gehören an den Taschenplatz.', q: [
    { t: 'Wege frei halten: Tasche an den Taschenplatz.', ok: true }, { t: 'Tasche auf die Werkbank stellen.', ok: false }, { t: 'Einfach drübersteigen.', ok: false }] },
  haare: { name: 'Lange, offene Haare', explain: 'Lange Haare müssen zusammengebunden sein. Sonst können sie sich verfangen.', q: [
    { t: 'Haare zusammenbinden, eng anliegende Kleidung.', ok: true }, { t: 'Haare hinter die Ohren streichen reicht.', ok: false }, { t: 'Eine Mütze aufsetzen.', ok: false }] },
  lose: { name: 'Werkstück nicht befestigt', explain: 'Das Holz liegt lose. Es kann rutschen – die Säge kann abrutschen. Mit Schraubzwinge oder Schraubstock festmachen!', q: [
    { t: 'Werkstück mit Schraubzwinge oder Schraubstock sichern.', ok: true }, { t: 'Mit der freien Hand festdrücken.', ok: false }, { t: 'Schneller sägen, dann rutscht nichts.', ok: false }] },
  kaputt: { name: 'Beschädigte Säge', explain: 'Das Sägeblatt ist verbogen und gerissen. Nicht benutzen – der Lehrkraft melden!', q: [
    { t: 'Nicht benutzen, weglegen und der Lehrkraft melden.', ok: true }, { t: 'Vorsichtig weiterbenutzen.', ok: false }, { t: 'Das Blatt selbst geradebiegen.', ok: false }] },
  hand: { name: 'Hand im Sägebereich', explain: 'Die Hand ist direkt vor dem Sägeblatt. Rutscht die Säge ab, ist die Hand verletzt. Hände weg vom Blatt!', q: [
    { t: 'Freie Hand weit weg vom Sägeblatt halten.', ok: true }, { t: 'Die Hand führt das Blatt – das ist genauer.', ok: false }, { t: 'Handschuhe anziehen, dann geht es.', ok: false }] },
  kabel: { name: 'Kabel im Weg', explain: 'Das Kabel liegt quer über dem Weg. Stolpergefahr! Kabel so legen, dass niemand darüber läuft.', q: [
    { t: 'Kabel aus dem Laufweg legen bzw. Lehrkraft Bescheid sagen.', ok: true }, { t: 'Über das Kabel springen.', ok: false }, { t: 'Am Kabel ziehen, bis es gerade liegt.', ok: false }] },
  staub: { name: 'Staub wird aufgewirbelt', explain: 'Hier wird Holzstaub weggepustet. Staub kommt in Augen und Lunge. Mit Handfeger oder Sauger entfernen!', q: [
    { t: 'Staub mit Handfeger oder Sauger entfernen.', ok: true }, { t: 'Kräftiger pusten.', ok: false }, { t: 'Mit dem Ärmel wegwischen.', ok: false }] },
  einweisung: { name: 'Maschine ohne Einweisung', explain: 'Jemand will die Dekupiersäge benutzen – ohne Einweisung und ohne Lehrkraft daneben. Das ist verboten!', q: [
    { t: 'Nur nach Einweisung und wenn die Lehrkraft direkt daneben steht.', ok: true }, { t: 'Ausprobieren ist erlaubt, wenn man vorsichtig ist.', ok: false }, { t: 'Ein Freund erklärt, wie es geht.', ok: false }] },
};

const SAFE: Record<SafeId, string> = {
  'ok-zwinge': 'Hier ist alles sicher: Das Holz ist mit der Schraubzwinge fest eingespannt.',
  'ok-person': 'Hier ist alles sicher: Schutzbrille auf, Haare zusammengebunden.',
  'ok-regal': 'Hier ist alles sicher: Die Sägen hängen ordentlich an der Wand.',
  'ok-erstehilfe': 'Das ist der Erste-Hilfe-Kasten. Gut zu wissen, wo er hängt!',
  'ok-haare': 'Hier ist alles sicher: Die Haare sind zusammengebunden.',
  'ok-feger': 'Hier ist alles sicher: Der Staub wird mit dem Handfeger entfernt.',
};

const LEVEL_SET: Record<Level, HazardId[]> = {
  1: ['tasche', 'haare', 'lose'],
  2: ['tasche', 'haare', 'lose', 'kaputt', 'kabel'],
  3: ['tasche', 'haare', 'lose', 'kaputt', 'hand', 'kabel', 'staub', 'einweisung'],
};

function numTex(n: number) {
  return iconTexture('', '#34495e', '#ffffff', String(n));
}

function Spot({ id, num, showNum, found, pulse, onPick, children, position, radius = 0.6, height = 0.8 }: {
  id: string; num: number; showNum: boolean; found: boolean; pulse: boolean; onPick: (id: string) => void; children: ReactNode;
  position: [number, number, number]; radius?: number; height?: number;
}) {
  const glow = useRef<THREE.Mesh>(null);
  const check = useMemo(() => iconTexture('✔️', '#27ae60'), []);
  const reduced = useProfile()?.prefs.reducedMotion;
  useFrame(({ clock }) => {
    if (glow.current) glow.current.scale.setScalar(reduced ? 1 : 1 + Math.sin(clock.elapsedTime * 4) * 0.12);
  });
  return (
    <group
      position={position}
      onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); onPick(id); }}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = ''; }}
    >
      {children}
      {pulse && !found && (
        <mesh ref={glow} position={[0, height / 2, 0]}>
          <sphereGeometry args={[radius, 20, 14]} />
          <meshBasicMaterial color="#ffd400" transparent opacity={0.33} depthWrite={false} />
        </mesh>
      )}
      {found && (
        <Billboard position={[0, height + 0.5, 0]}>
          <mesh><circleGeometry args={[0.28, 24]} /><meshBasicMaterial map={check} transparent /></mesh>
        </Billboard>
      )}
      {showNum && !found && (
        <Billboard position={[0.35, height + 0.35, 0]}>
          <mesh><circleGeometry args={[0.24, 24]} /><meshBasicMaterial map={numTex(num)} transparent /></mesh>
        </Billboard>
      )}
    </group>
  );
}

function HazardScene({ active, found, pulse, showNum, order, onPick }: {
  active: HazardId[]; found: string[]; pulse: boolean; showNum: boolean; order: string[]; onPick: (id: string) => void;
}) {
  const is = (h: HazardId) => active.includes(h);
  const objs = useMemo(() => {
    const brokenSaw = makeRawItem('feinsaege');
    // verbogenes Blatt
    brokenSaw.children[0].rotation.z = 0.25;
    const crack = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.07, 0.01), mat('#c0392b', { emissive: '#c0392b' }));
    crack.position.set(0.12, -0.03, 0.004);
    crack.rotation.z = 0.5;
    brokenSaw.add(crack);
    return {
      benchA: werkbank(false), benchB: werkbank(false),
      hairPerson: person({ shirt: '#9b59b6', hair: is('haare') ? 'long' : 'tied', hairColor: '#e0a96d', armForward: 0.5 }),
      handPerson: person({ shirt: '#2ecc71', hair: 'short', armForward: is('hand') ? 1.15 : 0.15 }),
      dustPerson: person({ shirt: '#e67e22', hair: 'short', hairColor: '#222', armForward: is('staub') ? 0.2 : 0.6 }),
      okPerson: person({ shirt: '#1abc9c', hair: 'tied', goggles: true, armForward: 0.7 }),
      machinePerson: person({ shirt: '#e74c3c', hair: 'short', armForward: 0.9 }),
      bag: bag(), cable: cableOnFloor([[3.5, -0.6], [2.8, 0.9], [1.4, 1.3], [-0.8, 1.35], [-2.4, 0.6], [-4.2, 0.9]], 0.16),
      dust: dustCloud(), brokenSaw,
      looseBoard: sperrholz(0.7, 0.45), leiste: holzleiste(0.9), leiste2: holzleiste(0.9),
      clamp: makeRawItem('schraubzwinge'), clamp2: makeRawItem('schraubzwinge'),
      japan: makeRawItem('japansaege'), deku: makeRawItem('dekupiersaege'), feger: makeRawItem('handfeger'),
      fein: makeRawItem('feinsaege'), laub: makeRawItem('laubsaege'), fein2: makeRawItem('feinsaege'),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active.join()]);
  const floor = useMemo(() => floorTexture(), []);
  const peg = useMemo(() => pegboardTexture(), []);
  const aid = useMemo(() => signTexture('firstaid'), []);
  const q = useMemo(() => iconTexture('❓', '#e74c3c'), []);
  const n = (id: string) => order.indexOf(id) + 1;
  const sp = (id: string) => ({ id, num: n(id), showNum, found: found.includes(id), pulse: pulse && (active as string[]).includes(id), onPick });

  return (
    <>
      <hemisphereLight args={['#ffffff', '#a89c8c', 1.25]} />
      <directionalLight position={[3, 8, 5]} intensity={1.6} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[10, 8]} /><meshStandardMaterial map={floor} /></mesh>
      <mesh position={[0, 1.5, -3.6]}><planeGeometry args={[10, 3]} /><meshStandardMaterial color="#f3ecdf" /></mesh>
      {/* Laufweg-Markierung */}
      <mesh position={[0, 0.006, 0.9]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[9, 1.3]} /><meshStandardMaterial color="#dfe6e9" /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[0, 0.008, 0.9 + s * 0.65]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[9, 0.06]} /><meshBasicMaterial color="#f1c40f" /></mesh>)}

      {/* Werkbank A mit Person (Haare) und losem Werkstück */}
      <primitive object={objs.benchA} position={[-2.2, 0, -1.7]} />
      <Spot {...sp(is('haare') ? 'haare' : 'ok-haare')} position={[-2.6, 0, -0.95]} height={1.3} radius={0.5}>
        <primitive object={objs.hairPerson} rotation={[0, Math.PI, 0]} />
      </Spot>
      {is('lose') ? (
        <Spot {...sp('lose')} position={[-1.6, 0.92, -1.6]} height={0.2} radius={0.45}>
          <primitive object={objs.looseBoard} rotation={[0, 0.5, 0.05]} />
          <primitive object={objs.fein} position={[0.05, 0.2, 0.05]} rotation={[0, 0.5, 0]} scale={1.2} />
        </Spot>
      ) : (
        <Spot {...sp('ok-zwinge')} position={[-1.6, 0.92, -1.6]} height={0.2} radius={0.45}>
          <primitive object={objs.leiste2} position={[0, 0.02, 0]} />
          <primitive object={objs.clamp2} position={[-0.1, -0.18, 0.1]} scale={1.3} />
        </Spot>
      )}

      {/* Werkbank B mit sicher eingespanntem Holz, ggf. kaputter Säge und Hand */}
      <primitive object={objs.benchB} position={[1.8, 0, -1.7]} />
      <Spot {...sp('ok-zwinge')} position={[1.0, 0.92, -1.6]} height={0.2} radius={0.4}>
        <primitive object={objs.leiste} position={[0, 0.02, 0]} />
        <primitive object={objs.clamp} position={[-0.1, -0.18, 0.1]} scale={1.3} />
      </Spot>
      {is('kaputt') && (
        <Spot {...sp('kaputt')} position={[2.0, 0.93, -1.8]} height={0.15} radius={0.4}>
          <primitive object={objs.brokenSaw} rotation={[-Math.PI / 2, 0, 0.3]} scale={1.6} />
        </Spot>
      )}
      <Spot {...sp(is('hand') ? 'hand' : 'ok-person')} position={[2.6, 0, -0.95]} height={1.3} radius={0.5}>
        <primitive object={objs.handPerson} rotation={[0, Math.PI, 0]} />
        {is('hand') && <primitive object={objs.japan} position={[-0.25, 0.98, -0.6]} rotation={[0, 0.2, Math.PI / 2.2]} scale={1.4} />}
      </Spot>

      {/* Werkzeugwand */}
      <Spot {...sp('ok-regal')} position={[-0.3, 1.4, -3.55]} height={0.4} radius={0.6}>
        <mesh><planeGeometry args={[1.8, 1]} /><meshStandardMaterial map={peg} /></mesh>
        <primitive object={objs.laub} position={[-0.6, -0.35, 0.05]} scale={1.05} />
        {!is('kaputt') && <primitive object={objs.fein2} position={[0.35, 0.1, 0.05]} scale={1.6} />}
      </Spot>
      <Spot {...sp('ok-erstehilfe')} position={[3.6, 1.6, -3.55]} height={0.3} radius={0.4}>
        <mesh><boxGeometry args={[0.6, 0.45, 0.12]} /><meshStandardMaterial color="#fff" /></mesh>
        <mesh position={[0, 0, 0.07]}><planeGeometry args={[0.5, 0.25]} /><meshBasicMaterial map={aid} /></mesh>
      </Spot>

      {/* Laufweg-Gefahren */}
      {is('tasche') && <Spot {...sp('tasche')} position={[0.2, 0, 0.9]} height={0.4} radius={0.45}><primitive object={objs.bag} /></Spot>}
      {is('kabel') && (
        <Spot {...sp('kabel')} position={[0, 0, 0]} height={0.2} radius={0}>
          <primitive object={objs.cable} />
        </Spot>
      )}
      {/* Stichsägen-Tisch, von dem das Kabel kommt */}
      <mesh position={[3.9, 0.4, -0.6]}><boxGeometry args={[0.8, 0.8, 0.8]} /><meshStandardMaterial color="#7f8c8d" /></mesh>

      {/* vorne links: Staub */}
      <mesh position={[-3.3, 0.4, 2.5]}><boxGeometry args={[1.4, 0.8, 0.7]} /><meshStandardMaterial color="#a9744f" /></mesh>
      <Spot {...sp(is('staub') ? 'staub' : 'ok-feger')} position={[-3.3, 0, 3.2]} height={1.3} radius={0.6}>
        <primitive object={objs.dustPerson} rotation={[0, Math.PI, 0]} />
        {is('staub') ? <primitive object={objs.dust} position={[0, 0.95, -0.55]} /> : <primitive object={objs.feger} position={[0.2, 0.85, -0.6]} scale={1.6} />}
      </Spot>

      {/* vorne rechts: sichere Person beim Schleifen */}
      <mesh position={[2.4, 0.4, 2.5]}><boxGeometry args={[1.4, 0.8, 0.7]} /><meshStandardMaterial color="#a9744f" /></mesh>
      <Spot {...sp('ok-person')} position={[2.4, 0, 3.2]} height={1.3} radius={0.5}>
        <primitive object={objs.okPerson} rotation={[0, Math.PI, 0]} />
      </Spot>

      {/* hinten rechts: Dekupiersäge */}
      <mesh position={[4.0, 0.4, -2.6]}><boxGeometry args={[1.1, 0.8, 0.8]} /><meshStandardMaterial color="#7f8c8d" /></mesh>
      <primitive object={objs.deku} position={[4.0, 0.8, -2.6]} scale={1.5} />
      {is('einweisung') && (
        <Spot {...sp('einweisung')} position={[3.9, 0, -1.6]} height={1.3} radius={0.5}>
          <primitive object={objs.machinePerson} rotation={[0, Math.PI, 0]} />
          <Billboard position={[0, 1.65, 0]}><mesh><circleGeometry args={[0.22, 24]} /><meshBasicMaterial map={q} transparent /></mesh></Billboard>
        </Spot>
      )}
      <OrbitControls enablePan={false} minDistance={4} maxDistance={14} maxPolarAngle={1.3} target={[0, 0.4, 0.2]} />
    </>
  );
}

export function Station13({ ctx }: { ctx: TaskCtx }) {
  const L = ctx.level;
  const active = LEVEL_SET[L];
  const [found, setFound] = useState<string[]>([]);
  const [question, setQuestion] = useState<HazardId | null>(null);
  const [qWrong, setQWrong] = useState<number[]>([]);
  const [showNum, setShowNum] = useState(false);
  const reduced = useProfile()?.prefs.reducedMotion;
  const candidates = useMemo(() => {
    const safe: string[] = ['ok-regal', 'ok-erstehilfe', 'ok-zwinge'];
    const map: Record<string, string> = { haare: 'ok-haare', hand: 'ok-person', staub: 'ok-feger' };
    const list: string[] = [...safe, 'ok-person'];
    (['haare', 'lose', 'hand', 'staub'] as HazardId[]).forEach((h) => list.push(active.includes(h) ? h : map[h] ?? ''));
    active.forEach((h) => { if (!list.includes(h)) list.push(h); });
    return shuffle(Array.from(new Set(list.filter(Boolean))));
  }, [active]);
  const qOpts = useMemo(() => (question ? shuffle(HAZARDS[question].q) : []), [question]);

  useEffect(() => {
    ctx.setPrompt(L === 1 ? 'Finde die Gefahren! Tippe darauf.' : L === 2 ? `Finde ${active.length} Gefahren im Werkraum. Tippe darauf.` : `Finde alle ${active.length} Sicherheitsfehler. Nenne zu jedem die richtige Regel.`);
  }, []); // eslint-disable-line
  useEffect(() => { ctx.setProgress(found.length, active.length); }, [found.length]); // eslint-disable-line

  const markFound = (h: HazardId) => {
    const nf = [...found, h];
    setFound(nf);
    const last = nf.length === active.length;
    ctx.right(HAZARDS[h].explain + (last ? ' Du hast alle Gefahren gefunden!' : ` Noch ${active.length - nf.length} ${active.length - nf.length === 1 ? 'Gefahr' : 'Gefahren'}.`), () => {
      if (last) ctx.finish();
    });
  };

  const pick = (id: string) => {
    if (question) return;
    if (found.includes(id)) return;
    if ((active as string[]).includes(id)) {
      const h = id as HazardId;
      if (L === 3) { setQuestion(h); setQWrong([]); ctx.setPrompt(`Gefunden: ${HAZARDS[h].name}. Was ist richtig?`); return; }
      markFound(h);
      return;
    }
    ctx.wrong(SAFE[id as SafeId] ?? 'Hier ist alles in Ordnung. Suche weiter.');
  };

  const answer = (i: number) => {
    if (!question) return;
    if (!qOpts[i].ok) { setQWrong((w) => [...w, i]); ctx.wrong('Das ist nicht sicher. ' + HAZARDS[question].explain); return; }
    const h = question;
    setQuestion(null);
    ctx.setPrompt(`Finde alle ${active.length} Sicherheitsfehler. Nenne zu jedem die richtige Regel.`);
    markFound(h);
  };

  const pulse = ctx.hintVisible || ctx.wrongCount >= 2;
  return (
    <div className="craft">
      <div className="craft-canvas hazard-canvas">
        <Canvas dpr={[1, 1.75]} camera={{ position: [0, 5.2, 6.2], fov: 44 }} aria-label="Werkraum mit Gefahren">
          <Suspense fallback={null}>
            <HazardScene active={active} found={found} pulse={pulse} showNum={showNum} order={candidates} onPick={pick} />
          </Suspense>
        </Canvas>
      </div>
      {question && (
        <div className="hazard-q" role="group" aria-label="Welche Regel passt?">
          {qOpts.map((o, i) => (
            <div key={i} className="option-wrap">
              <button className={`reason ${qWrong.includes(i) ? 'wrongpick' : ''} ${ctx.wrongCount >= 2 && o.ok ? 'help-pulse' : ''}`} disabled={qWrong.includes(i)} onClick={() => answer(i)}>
                <span className="reason-letter">{String.fromCharCode(65 + i)}</span> {o.t}
              </button>
              <SayButton text={o.t} />
            </div>
          ))}
        </div>
      )}
      <div className="row center hazard-tools">
        <span className="badge">⚠️ {found.length} / {active.length} gefunden</span>
        <button className="btn btn-small" onClick={() => setShowNum((s) => !s)} aria-pressed={showNum}>🔢 {showNum ? 'Nummern aus' : 'Mit Nummern wählen'}</button>
        {!reduced && null}
      </div>
      {showNum && (
        <div className="num-pick" aria-label="Stellen auswählen">
          {candidates.map((c, i) => (
            <button key={c} className={`btn btn-small ${found.includes(c) ? 'done' : ''}`} onClick={() => pick(c)} disabled={found.includes(c)}>Stelle {i + 1}</button>
          ))}
        </div>
      )}
    </div>
  );
}
