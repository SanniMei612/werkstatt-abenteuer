import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ItemId, Level, SawId, Visual as VisualT, ChoiceItem } from '../types';
import type { TaskCtx } from '../ui/StationShell';
import { ItemImage, SayButton, Visual, useTapDrag } from '../ui/common';
import { ChoiceRound } from './choice';
import { shuffle } from '../lib/random';
import { useStore } from '../store';
import { ITEMS } from '../data/items';

// ======================= Station 2: Finde die Säge! =======================

export function Station2({ ctx }: { ctx: TaskCtx }) {
  const setFind = useStore((s) => s.setFind);
  const rounds = useMemo<{ target: SawId; choices: SawId[] }[]>(() => {
    const hand: SawId[] = ['laubsaege', 'feinsaege', 'japansaege'];
    if (ctx.level === 1) return [
      { target: 'laubsaege', choices: ['laubsaege', 'feinsaege'] },
      { target: 'feinsaege', choices: ['feinsaege', 'japansaege'] },
    ];
    if (ctx.level === 2) return shuffle(hand).map((t) => ({ target: t, choices: hand }));
    const all: SawId[] = ['laubsaege', 'feinsaege', 'japansaege', 'dekupiersaege', 'stichsaege'];
    return shuffle(['japansaege', 'dekupiersaege', 'laubsaege', 'stichsaege'] as SawId[]).map((t) => ({ target: t, choices: all }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [round, setRound] = useState(0);
  const r = rounds[round];
  const showHint = ctx.hintVisible || ctx.wrongCount >= 2;

  const next = useCallback(() => {
    if (round + 1 >= rounds.length) ctx.finish();
    else { ctx.newRound(); setRound(round + 1); }
  }, [round, rounds.length, ctx]);

  const handle = useCallback((id: ItemId) => {
    if (id === r.target) {
      const extra = ITEMS[id].electric ? ' Sie ist elektrisch: nur benutzen, wenn die Lehrkraft direkt neben dir steht.' : '';
      ctx.right(`Das ist die ${ITEMS[id].name}. ${ITEMS[id].short}${extra}`, next);
    } else {
      ctx.wrong(ITEMS[id].category === 'saege'
        ? `Das ist die ${ITEMS[id].name}. Gesucht ist die ${ITEMS[r.target].name}.`
        : `Das ist ${ITEMS[id].name === 'Werkbank' ? 'die' : 'ein Gegenstand:'} ${ITEMS[id].name}. Gesucht ist eine Säge: die ${ITEMS[r.target].name}.`);
    }
  }, [r, ctx, next]);

  useEffect(() => {
    ctx.setProgress(round, rounds.length);
    ctx.setPrompt(ctx.level === 3 ? `Finde die ${ITEMS[r.target].name} im Werkraum!` : `Finde die ${ITEMS[r.target].name}!`);
    ctx.setHint(ctx.level === 3 && ITEMS[r.target].electric ? 'Elektrische Sägen stehen an eigenen Arbeitsplätzen mit gelb-schwarzer Bodenmarkierung. Die richtige leuchtet jetzt.' : null);
  }, [round]); // eslint-disable-line

  useEffect(() => {
    setFind({ target: r.target, choices: r.choices, showHint }, handle);
  }, [r, showHint, handle, setFind]);
  useEffect(() => () => setFind(null, null), [setFind]);

  return (
    <div className="find-panel">
      <p className="find-tip">👆 Tippe im Werkraum auf die Säge. Du kannst den Raum drehen.</p>
      <div className="find-alt" aria-label="Oder hier auswählen">
        <span className="find-alt-label">Oder hier tippen:</span>
        {shuffleStable(r.choices, round).map((id) => (
          <button key={id} className="find-choice" onClick={() => handle(id)} aria-label={ITEMS[id].name}>
            <ItemImage id={id} size={48} showPlaceholderNote={false} />
            {ctx.level > 1 && <span>{ITEMS[id].name}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

const stableCache = new Map<string, unknown[]>();
function shuffleStable<T>(arr: T[], key: number): T[] {
  const k = arr.join(',') + key;
  if (!stableCache.has(k)) stableCache.set(k, shuffle(arr));
  return stableCache.get(k) as T[];
}

// ======================= Station 4: Sägen vergleichen =======================

interface Prop { t: string; icon: string; ans: 'a' | 'b' | 'beide' }
interface Pair { a: SawId; b: SawId; props: Prop[] }

const PAIRS: Record<Level, Pair[]> = {
  1: [
    { a: 'laubsaege', b: 'feinsaege', props: [{ t: 'Welche Säge hat einen großen Bügel?', icon: '⌒', ans: 'a' }] },
    { a: 'feinsaege', b: 'japansaege', props: [{ t: 'Welche Säge hat einen langen, geraden Griff?', icon: '➖', ans: 'b' }] },
    { a: 'laubsaege', b: 'feinsaege', props: [{ t: 'Welche Säge sägt Kurven?', icon: '〰️', ans: 'a' }] },
  ],
  2: [
    { a: 'laubsaege', b: 'feinsaege', props: [
      { t: 'hat einen großen Bügel', icon: '⌒', ans: 'a' },
      { t: 'hat einen Metallrücken', icon: '▬', ans: 'b' },
      { t: 'sägt Kurven in dünnem Holz', icon: '〰️', ans: 'a' },
    ] },
    { a: 'japansaege', b: 'feinsaege', props: [
      { t: 'sägt beim Ziehen', icon: '⬅️', ans: 'a' },
      { t: 'sägt beim Schieben', icon: '➡️', ans: 'b' },
      { t: 'hat einen langen, geraden Griff', icon: '➖', ans: 'a' },
    ] },
  ],
  3: [
    { a: 'japansaege', b: 'feinsaege', props: [
      { t: 'schneidet auf Zug', icon: '⬅️', ans: 'a' },
      { t: 'schneidet auf Stoß', icon: '➡️', ans: 'b' },
      { t: 'Metallrücken versteift das Blatt', icon: '▬', ans: 'b' },
      { t: 'geeignet für gerade, saubere Schnitte', icon: '📏', ans: 'beide' },
    ] },
    { a: 'dekupiersaege', b: 'laubsaege', props: [
      { t: 'elektrisch – nur mit Lehrkraft direkt daneben', icon: '⚡', ans: 'a' },
      { t: 'wird mit der Hand auf und ab bewegt', icon: '✋', ans: 'b' },
      { t: 'sägt Kurven und Formen in dünnem Holz', icon: '〰️', ans: 'beide' },
      { t: 'Werkstück liegt flach auf einem Tisch', icon: '🟫', ans: 'a' },
    ] },
    { a: 'stichsaege', b: 'dekupiersaege', props: [
      { t: 'wird in der Hand geführt', icon: '✋', ans: 'a' },
      { t: 'steht fest auf dem Tisch', icon: '🟫', ans: 'b' },
      { t: 'nur nach Einweisung und mit Lehrkraft daneben', icon: '👩‍🏫', ans: 'beide' },
      { t: 'gut für dickere Platten', icon: '🧱', ans: 'a' },
    ] },
  ],
};

export function Station4({ ctx }: { ctx: TaskCtx }) {
  const pairs = PAIRS[ctx.level];
  const [round, setRound] = useState(0);
  const pair = pairs[round];
  const next = () => { if (round + 1 >= pairs.length) ctx.finish(); else { ctx.newRound(); setRound(round + 1); } };
  useEffect(() => { ctx.setProgress(round, pairs.length); }, [round]); // eslint-disable-line

  if (ctx.level === 1) {
    const p = pair.props[0];
    const item: ChoiceItem = {
      id: `s4-${round}`, levels: [1], prompt: { 1: p.t, 2: p.t, 3: p.t },
      options: [pair.a, pair.b].map((id) => ({ id, text: ITEMS[id].name, visual: { kind: 'item', id } as VisualT, correct: (p.ans === 'a' ? pair.a : pair.b) === id })),
      explain: `${ITEMS[p.ans === 'a' ? pair.a : pair.b].name}: ${ITEMS[p.ans === 'a' ? pair.a : pair.b].short}`,
    };
    return <ChoiceRound key={item.id} item={item} ctx={ctx} onSolved={next} />;
  }
  return <Assign key={round} pair={pair} ctx={ctx} onDone={next} />;
}

function Assign({ pair, ctx, onDone }: { pair: Pair; ctx: TaskCtx; onDone: () => void }) {
  const props = useMemo(() => shuffle(pair.props), [pair]);
  const [placed, setPlaced] = useState<Record<string, 'a' | 'b' | 'beide'>>({});
  const [sel, setSel] = useState<string | null>(null);
  const hasBoth = pair.props.some((p) => p.ans === 'beide');
  useEffect(() => {
    ctx.setPrompt(hasBoth ? 'Ordne die Eigenschaften zu. Manche passen zu beiden Sägen.' : 'Ordne jede Eigenschaft der richtigen Säge zu.');
  }, []); // eslint-disable-line

  const assign = (t: string, target: 'a' | 'b' | 'beide') => {
    const p = props.find((x) => x.t === t);
    if (!p || placed[t]) return;
    setSel(null);
    if (p.ans !== target) {
      const name = (k: 'a' | 'b' | 'beide') => (k === 'beide' ? 'beide Sägen' : ITEMS[k === 'a' ? pair.a : pair.b].name);
      ctx.wrong(`„${p.t}“ passt zu: ${name(p.ans)}. Schau dir die Sägen noch einmal genau an.`);
      return;
    }
    const np = { ...placed, [t]: target };
    setPlaced(np);
    if (Object.keys(np).length === props.length) {
      ctx.right('Alle Eigenschaften sind richtig zugeordnet.', onDone);
    }
  };
  const { start, ghost } = useTapDrag((dragId, dropId) => assign(dragId, dropId as 'a' | 'b' | 'beide'));
  const help = ctx.wrongCount >= 2;
  const columns: ('a' | 'b' | 'beide')[] = hasBoth ? ['a', 'beide', 'b'] : ['a', 'b'];

  return (
    <div className="assign">
      <div className="prop-pool">
        {props.filter((p) => !placed[p.t]).map((p) => (
          <button
            key={p.t}
            className={`prop-card ${sel === p.t ? 'selected' : ''}`}
            onClick={() => setSel(sel === p.t ? null : p.t)}
            onPointerDown={start(p.t, <span className="prop-card">{p.icon} {p.t}</span>)}
            aria-pressed={sel === p.t}
          >
            <span className="prop-icon" aria-hidden>{p.icon}</span> {p.t}
            <SayButton text={p.t} />
          </button>
        ))}
        {Object.keys(placed).length < props.length && <p className="tiny">Tippe auf eine Karte und dann auf die Säge. Oder ziehe die Karte.</p>}
      </div>
      <div className={`assign-cols cols-${columns.length}`}>
        {columns.map((c) => {
          const id = c === 'a' ? pair.a : c === 'b' ? pair.b : null;
          const sp = sel ? props.find((p) => p.t === sel) : null;
          return (
            <button key={c} data-drop={c} className={`assign-col ${sel ? 'armed' : ''} ${help && sp?.ans === c ? 'help-pulse' : ''}`} onClick={() => sel && assign(sel, c)} aria-label={id ? ITEMS[id].name : 'Beide Sägen'}>
              {id ? <ItemImage id={id} size={90} /> : <span className="both" aria-hidden>🤝</span>}
              <strong>{id ? ITEMS[id].name : 'beide'}</strong>
              <ul>{props.filter((p) => placed[p.t] === c).map((p) => <li key={p.t}>✔ {p.t}</li>)}</ul>
            </button>
          );
        })}
      </div>
      {ghost}
    </div>
  );
}

// ======================= Station 5: Das Werkzeugregal =======================

export function Station5({ ctx }: { ctx: TaskCtx }) {
  const tools = useMemo<ItemId[]>(() => (
    ctx.level === 1 ? ['laubsaege', 'feinsaege'] : ctx.level === 2 ? ['laubsaege', 'feinsaege', 'japansaege'] : ['laubsaege', 'feinsaege', 'japansaege', 'schraubzwinge', 'schleifklotz']
  ), [ctx.level]);
  const slots = useMemo(() => shuffle(tools), [tools]);
  const pile = useMemo(() => shuffle(tools), [tools]);
  const [placed, setPlaced] = useState<ItemId[]>([]);
  const [sel, setSel] = useState<ItemId | null>(null);
  useEffect(() => {
    ctx.setPrompt(ctx.level === 1 ? 'Räume die Sägen ins Regal. Gleiches Bild zu gleichem Bild.' : ctx.level === 2 ? 'Räume die Werkzeuge an den richtigen Platz.' : 'Sortiere die Werkzeuge an ihre Plätze. Lies die Namen.');
  }, []); // eslint-disable-line

  const put = (tool: ItemId, slot: ItemId) => {
    setSel(null);
    if (placed.includes(tool)) return;
    if (tool !== slot) {
      ctx.wrong(`Das ist ${ITEMS[tool].category === 'saege' ? 'die' : 'der/die'} ${ITEMS[tool].name}. Dieser Platz ist für: ${ITEMS[slot].name}.`);
      return;
    }
    const np = [...placed, tool];
    setPlaced(np);
    if (np.length === tools.length) ctx.right('Alles hängt ordentlich an seinem Platz. Ordnung ist auch Sicherheit: So findest du alles und niemand verletzt sich.', ctx.finish);
  };
  const { start, ghost } = useTapDrag((d, s) => put(d as ItemId, s as ItemId));
  const help = ctx.wrongCount >= 2;

  return (
    <div className="shelf-task">
      <div className="shelf" role="group" aria-label="Werkzeugregal">
        {slots.map((s) => {
          const filled = placed.includes(s);
          return (
            <button key={s} data-drop={s} className={`slot ${filled ? 'filled' : ''} ${sel ? 'armed' : ''} ${help && sel === s ? 'help-pulse' : ''}`} onClick={() => sel && put(sel, s)} aria-label={`Platz für ${ITEMS[s].name}`}>
              {filled ? <ItemImage id={s} size={70} /> : ctx.level < 3 ? <span className="silhouette"><ItemImage id={s} size={70} mode="3d" /></span> : <span className="slot-empty" aria-hidden>?</span>}
              {(ctx.level > 1 || filled) && <span className="slot-label">{ITEMS[s].name}</span>}
            </button>
          );
        })}
      </div>
      <div className="pile" aria-label="Werkzeuge auf dem Tisch">
        {pile.filter((t) => !placed.includes(t)).map((t, i) => (
          <button
            key={t}
            className={`pile-item ${sel === t ? 'selected' : ''}`}
            style={{ transform: `rotate(${(i % 2 ? 1 : -1) * (4 + i * 3)}deg)` }}
            onClick={() => setSel(sel === t ? null : t)}
            onPointerDown={start(t, <ItemImage id={t} size={60} />)}
            aria-pressed={sel === t}
            aria-label={ctx.level === 3 ? 'Werkzeug' : ITEMS[t].name}
          >
            <ItemImage id={t} size={80} />
          </button>
        ))}
      </div>
      <p className="tiny center">Werkzeug antippen, dann den Platz antippen – oder ziehen.</p>
      {ghost}
    </div>
  );
}

// ======================= Station 6: Arbeitsplatz vorbereiten =======================

const CLUTTER = [
  { id: 'tasche', e: '🎒', t: 'Tasche' },
  { id: 'flasche', e: '🥤', t: 'Trinkflasche' },
  { id: 'jacke', e: '🧥', t: 'Jacke' },
  { id: 'handy', e: '📱', t: 'Handy' },
];

export function Station6({ ctx }: { ctx: TaskCtx }) {
  const L = ctx.level;
  const [step, setStep] = useState(0);
  const [clutter, setClutter] = useState(() => CLUTTER.slice(0, L === 1 ? 2 : L === 2 ? 3 : 4).map((c) => c.id));
  const [wood, setWood] = useState<ItemId | null>(null);
  const [clampTurns, setClampTurns] = useState(-1);
  const [fix, setFix] = useState<ItemId | null>(null);
  const [saw, setSaw] = useState<ItemId | null>(null);
  const steps = ['Werkbank frei räumen', 'Werkstück wählen', 'Werkstück sichern', 'Säge wählen'];
  useEffect(() => { ctx.setProgress(step, 4); }, [step]); // eslint-disable-line

  const advance = () => { ctx.newRound(); setStep((s) => s + 1); };

  useEffect(() => {
    if (step === 0) ctx.setPrompt(L === 1 ? 'Räume die Werkbank frei. Tippe auf die Sachen.' : 'Schritt 1: Räume alles weg, was du zum Sägen nicht brauchst.');
    if (step === 2 && clampTurns >= 0) ctx.setPrompt(L === 1 ? 'Dreh fest. Tippe 3-mal.' : 'Drehe die Spindel fest: Tippe dreimal auf den Knopf.');
  }, [step, clampTurns]); // eslint-disable-line

  const removeClutter = (id: string) => {
    const n = clutter.filter((c) => c !== id);
    setClutter(n);
    if (!n.length) ctx.right('Die Werkbank ist frei. Jetzt hast du Platz zum Arbeiten.', advance);
  };

  const woodItem: ChoiceItem = {
    id: 's6-wood', levels: [1, 2, 3],
    prompt: { 1: 'Du willst eine Leiste kürzen. Welches Holz?', 2: 'Schritt 2: Du willst eine Leiste gerade kürzen. Welches Werkstück nimmst du?', 3: 'Schritt 2: Auftrag – eine Leiste auf 20 cm kürzen. Welches Werkstück legst du bereit?' },
    options: [
      { id: 'holzleiste', text: 'Holzleiste', visual: { kind: 'item', id: 'holzleiste' }, correct: true },
      { id: 'sperrholz', text: 'Sperrholzplatte', visual: { kind: 'item', id: 'sperrholz' }, correct: false, feedback: 'Das ist eine dünne Platte, keine Leiste.' },
      { id: 'holzklotz', text: 'Holzklotz', visual: { kind: 'item', id: 'holzklotz' }, correct: false, feedback: 'Das ist ein kurzer Klotz, keine lange Leiste.' },
    ],
    explain: 'Richtig, die Holzleiste. Vorher misst du und zeichnest die Schnittlinie an.',
  };
  const fixItem: ChoiceItem = {
    id: 's6-fix', levels: [1, 2, 3],
    prompt: { 1: 'Wie hältst du das Holz fest?', 2: 'Schritt 3: Wie sicherst du das Werkstück?', 3: 'Schritt 3: Wie sicherst du das Werkstück? Wähle eine sichere Möglichkeit.' },
    options: [
      { id: 'schraubzwinge', text: 'Mit der Schraubzwinge', visual: { kind: 'item', id: 'schraubzwinge' }, correct: true },
      { id: 'hand', text: 'Mit der Hand festhalten', visual: { kind: 'emoji', e: '✋🪵' }, correct: false, feedback: 'Mit der Hand rutscht das Holz – und die Hand ist zu nah am Sägeblatt.' },
      { id: 'freund', text: 'Ein Freund hält es fest', visual: { kind: 'emoji', e: '🧒✋' }, correct: false, feedback: 'Dann ist die Hand deines Freundes in Gefahr.' },
      { id: 'schraubstock', text: 'Im Schraubstock', visual: { kind: 'item', id: 'schraubstock' }, correct: true },
    ],
    explain: 'Das Werkstück muss fest sein. Dann wackelt nichts und deine Hände bleiben weg vom Blatt.',
  };
  const sawItem: ChoiceItem = {
    id: 's6-saw', levels: [1, 2, 3],
    prompt: { 1: 'Welche Säge für den geraden Schnitt?', 2: 'Schritt 4: Welche Säge passt für den geraden Schnitt an der Leiste?', 3: 'Schritt 4: Wähle eine geeignete Säge für den geraden Schnitt.' },
    options: [
      { id: 'feinsaege', text: 'Feinsäge', visual: { kind: 'item', id: 'feinsaege' }, correct: true },
      { id: 'laubsaege', text: 'Laubsäge', visual: { kind: 'item', id: 'laubsaege' }, correct: false, feedback: 'Die Laubsäge ist für Kurven in dünnem Holz.' },
      { id: 'dekupiersaege', text: 'Dekupiersäge', visual: { kind: 'item', id: 'dekupiersaege' }, correct: false, feedback: 'Für eine Leiste brauchst du keine Maschine.' },
      { id: 'japansaege', text: 'Japansäge', visual: { kind: 'item', id: 'japansaege' }, correct: true },
    ],
    explain: 'Die Feinsäge (oder die Japansäge) macht einen geraden, sauberen Schnitt. Vor dem Benutzen prüfst du: Ist die Säge heil? Dein Arbeitsplatz ist jetzt bereit: frei, Werkstück fest, passende Säge.',
  };

  return (
    <div className="prepare">
      <ol className="steps-bar" aria-label="Arbeitsschritte">
        {steps.map((s, i) => <li key={s} className={i < step ? 'done' : i === step ? 'cur' : ''}><span>{i < step ? '✔' : i + 1}</span> {L > 1 || i === step ? s : ''}</li>)}
      </ol>
      <div className="bench-2d" aria-label="Werkbank">
        <div className="bench-top">
          {step === 0 && clutter.map((id) => {
            const c = CLUTTER.find((x) => x.id === id)!;
            return (
              <button key={id} className={`clutter ${ctx.wrongCount >= 2 ? 'help-pulse' : ''}`} onClick={() => removeClutter(id)} aria-label={`${c.t} wegräumen`}>
                <span aria-hidden>{c.e}</span><small>{c.t}</small>
              </button>
            );
          })}
          {wood && <span className="bench-item"><ItemImage id={wood} size={60} /></span>}
          {fix && <span className="bench-item"><ItemImage id={fix} size={60} />{fix === 'schraubzwinge' && clampTurns >= 0 && <small>{clampTurns >= 3 ? 'fest ✔' : `${clampTurns}/3`}</small>}</span>}
          {saw && <span className="bench-item"><ItemImage id={saw} size={60} /></span>}
        </div>
        {step === 0 && <div className="tray" aria-label="Ablage">🗄️ Ablage</div>}
      </div>

      {step === 1 && <ChoiceRound item={woodItem} ctx={ctx} onSolved={() => { setWood('holzleiste'); advance(); }} />}
      {step === 2 && clampTurns < 0 && (
        <ChoiceRound item={fixItem} ctx={ctx} onSolved={() => {
          setFix('schraubzwinge'); setClampTurns(0); ctx.newRound();
        }} />
      )}
      {step === 2 && clampTurns >= 0 && (
        <div className="clamp-turn">
          <button className="btn btn-primary btn-xl big-turn" onClick={() => {
            const n = clampTurns + 1;
            setClampTurns(n);
            if (n >= 3) ctx.right('Die Leiste ist fest eingespannt. Rüttle kurz: Nichts wackelt.', advance);
          }} aria-label="Zwinge festdrehen">🔩 Festdrehen ↻ ({Math.min(clampTurns, 3)}/3)</button>
        </div>
      )}
      {step === 3 && <ChoiceRound item={sawItem} ctx={ctx} onSolved={() => { setSaw('feinsaege'); ctx.finish(); }} />}
    </div>
  );
}

// ======================= Stationen 8 und 12: Reihenfolge =======================

interface Card { id: string; t: string; v: VisualT }

const SAW_STEPS: Card[] = [
  { id: 'messen', t: 'Messen und anzeichnen', v: { kind: 'emoji', e: '📏✏️' } },
  { id: 'fest', t: 'Werkstück sicher befestigen', v: { kind: 'item', id: 'schraubzwinge' } },
  { id: 'wahl', t: 'Geeignete Säge auswählen', v: { kind: 'item', id: 'feinsaege' } },
  { id: 'saegen', t: 'Sägen', v: { kind: 'pic', id: 'hand-safe' } },
  { id: 'kanten', t: 'Kanten nachbearbeiten', v: { kind: 'item', id: 'schleifklotz' } },
];
const SAW_WRONG: Card = { id: 'hand', t: 'Werkstück mit der Hand festhalten', v: { kind: 'emoji', e: '✋🪵' } };

const SAND_STEPS: Card[] = [
  { id: 'fest', t: 'Holz sicher befestigen', v: { kind: 'item', id: 'schraubstock' } },
  { id: 'grob', t: 'Grob schleifen', v: { kind: 'paper', grit: 80 } },
  { id: 'fein', t: 'Fein schleifen', v: { kind: 'paper', grit: 180 } },
  { id: 'kontrolle', t: 'Oberfläche kontrollieren', v: { kind: 'emoji', e: '👀✋' } },
  { id: 'reinigen', t: 'Arbeitsplatz sachgerecht reinigen', v: { kind: 'item', id: 'handfeger' } },
];
const SAND_WRONG: Card = { id: 'pusten', t: 'Staub wegpusten', v: { kind: 'emoji', e: '😮‍💨' } };

const WHY: Record<string, string> = {
  messen: 'Zuerst misst du und zeichnest an. Sonst weißt du nicht, wo du sägen musst.',
  fest: 'Das Werkstück muss fest sein, bevor du arbeitest.',
  wahl: 'Erst wenn das Holz fest ist, wählst du die passende Säge.',
  saegen: 'Gesägt wird erst, wenn alles vorbereitet ist.',
  kanten: 'Zum Schluss werden die Kanten geglättet.',
  grob: 'Zuerst grob schleifen: Das nimmt viel Holz weg.',
  fein: 'Nach dem groben kommt das feine Schleifpapier.',
  kontrolle: 'Danach schaust und fühlst du: Ist alles glatt?',
  reinigen: 'Am Ende räumst du auf und entfernst den Staub mit dem Handfeger.',
};

export const Station8 = ({ ctx }: { ctx: TaskCtx }) => <Sequence ctx={ctx} steps={SAW_STEPS} wrongCard={SAW_WRONG} wrongWhy="Ein Werkstück wird nie mit der Hand festgehalten. Es wird mit Schraubzwinge oder Schraubstock befestigt." />;
export const Station12 = ({ ctx }: { ctx: TaskCtx }) => <Sequence ctx={ctx} steps={SAND_STEPS} wrongCard={SAND_WRONG} wrongWhy="Staub wird nicht weggepustet. Er kommt sonst in Augen und Lunge. Nimm Handfeger oder Sauger." />;

function Sequence({ ctx, steps, wrongCard, wrongWhy }: { ctx: TaskCtx; steps: Card[]; wrongCard: Card; wrongWhy: string }) {
  const L = ctx.level;
  const cards = useMemo(() => shuffle(L === 3 ? [...steps, wrongCard] : steps), [L, steps, wrongCard]);
  const [placed, setPlaced] = useState<string[]>([]);
  const [binned, setBinned] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const nextIdx = placed.length;
  const done = placed.length === steps.length && (L < 3 || binned);

  useEffect(() => {
    if (L === 1) ctx.setPrompt(nextIdx === 0 ? 'Was kommt zuerst?' : 'Was kommt dann?');
    else if (L === 2) ctx.setPrompt('Bringe die Karten in die richtige Reihenfolge. Tippe die Karten nacheinander an.');
    else ctx.setPrompt('Ordne die Arbeitsschritte. Ein Schritt ist nicht sicher – lege ihn in die Kiste „Gehört nicht dazu“.');
    ctx.setProgress(Math.min(nextIdx, steps.length), steps.length);
  }, [nextIdx]); // eslint-disable-line

  useEffect(() => {
    if (done) ctx.right('Die Reihenfolge stimmt: ' + steps.map((s) => s.t).join(' → ') + '.', ctx.finish);
  }, [done]); // eslint-disable-line

  const place = (id: string, target: string) => {
    setSel(null);
    if (target === 'bin') {
      if (id === wrongCard.id) { setBinned(true); return; }
      ctx.wrong('Dieser Schritt gehört dazu. ' + (WHY[id] ?? ''));
      return;
    }
    if (id === wrongCard.id) { ctx.wrong(wrongWhy); return; }
    const want = steps[nextIdx];
    if (!want) return;
    if (id !== want.id) {
      ctx.wrong(`Noch nicht. ${WHY[want.id]}`);
      return;
    }
    ctx.newRound();
    setPlaced((p) => [...p, id]);
  };
  const { start, ghost } = useTapDrag((d, t) => place(d, t));
  const help = ctx.wrongCount >= 2;

  // Stufe 1: nur zwei Karten zur Auswahl, ein Schritt nach dem anderen
  let pool: Card[] = cards.filter((c) => !placed.includes(c.id) && !(binned && c.id === wrongCard.id));
  if (L === 1) {
    const want = steps[nextIdx];
    if (want) {
      const other = steps.slice(nextIdx + 1)[0];
      pool = other ? (nextIdx % 2 ? [other, want] : [want, other]) : [want];
    } else pool = [];
  }

  return (
    <div className="sequence">
      <ol className="seq-slots">
        {steps.map((s, i) => {
          const c = placed[i] ? steps.find((x) => x.id === placed[i])! : null;
          return (
            <li key={i} data-drop={`slot${i}`} className={`seq-slot ${c ? 'filled' : ''} ${i === nextIdx ? 'next' : ''}`} onClick={() => sel && i === nextIdx && place(sel, `slot${i}`)}>
              <span className="seq-num">{i + 1}</span>
              {c && <><span className="seq-vis"><Visual v={c.v} size={46} /></span><span className="seq-t">{L > 1 || true ? c.t : ''}</span></>}
            </li>
          );
        })}
      </ol>
      <div className={`seq-pool level-${L}`}>
        {pool.map((c) => (
          <div key={c.id} className="option-wrap">
            <button
              className={`seq-card ${sel === c.id ? 'selected' : ''} ${help && c.id === steps[nextIdx]?.id ? 'help-pulse' : ''}`}
              onClick={() => (L === 3 ? setSel(sel === c.id ? null : c.id) : place(c.id, `slot${nextIdx}`))}
              onPointerDown={L === 3 ? start(c.id, <span className="seq-card">{c.t}</span>) : undefined}
              aria-label={c.t}
            >
              <span className="seq-vis"><Visual v={c.v} size={L === 1 ? 90 : 64} /></span>
              <span>{c.t}</span>
            </button>
            <SayButton text={c.t} />
          </div>
        ))}
      </div>
      {L === 3 && (
        <div className="seq-actions">
          <button className="btn" disabled={!sel} onClick={() => sel && place(sel, `slot${nextIdx}`)}>➜ Als Schritt {nextIdx + 1} legen</button>
          <button data-drop="bin" className={`bin ${binned ? 'filled' : ''}`} onClick={() => sel && place(sel, 'bin')}>
            🗑️ Gehört nicht dazu {binned && `✔ (${wrongCard.t})`}
          </button>
        </div>
      )}
      {ghost}
    </div>
  );
}

// ======================= Übungsaufgabe =======================

export function Practice({ ctx }: { ctx: TaskCtx }) {
  useEffect(() => { ctx.setPrompt('Übung: Tippe auf den Stern!'); }, []); // eslint-disable-line
  return (
    <div className="practice">
      <button className="practice-star" onClick={() => ctx.right('Genau so geht es: Du tippst auf die richtige Antwort.', ctx.finish)} aria-label="Stern">⭐</button>
      <p className="tiny center">Brauchst du Hilfe? Tippe oben auf 💡. Vorlesen: 🔊</p>
    </div>
  );
}
