import { useEffect, useMemo, useState } from 'react';
import type { BankId, ChoiceItem, ChoiceOption, Level, SawId, Visual as VisualT } from '../types';
import type { TaskCtx } from '../ui/StationShell';
import { SayButton, Visual } from '../ui/common';
import { shuffle } from '../lib/random';
import { bankItems } from '../store';
import { ITEMS, SAWS } from '../data/items';
import ToolViewer from '../three/ToolViewer';

/** Antwortmöglichkeiten je nach Stufe: 2 / 3 / bis zu 4. Immer mindestens eine richtige. */
export function optionsFor(item: ChoiceItem, level: Level): ChoiceOption[] {
  const correct = item.options.filter((o) => o.correct);
  const wrong = item.options.filter((o) => !o.correct);
  let list: ChoiceOption[];
  if (level === 1) list = [correct[0], ...wrong.slice(0, 1)];
  else if (level === 2) list = [correct[0], ...wrong.slice(0, 2)];
  else list = [...correct, ...wrong].slice(0, 4);
  return shuffle(list.filter(Boolean));
}

export function ChoiceRound({ item, ctx, onSolved, zoomable = false, showItemVisual = true, extraTop }: {
  item: ChoiceItem;
  ctx: TaskCtx;
  onSolved: () => void;
  zoomable?: boolean;
  showItemVisual?: boolean;
  extraTop?: React.ReactNode;
}) {
  const level = ctx.level;
  const options = useMemo(() => optionsFor(item, level), [item.id, level]); // eslint-disable-line
  const [picked, setPicked] = useState<string[]>([]);
  const [stage, setStage] = useState<'choose' | 'reason'>('choose');
  const [zoom, setZoom] = useState(false);
  const reasonOpts = useMemo(() => (item.reason ? shuffle(item.reason.options) : []), [item.id]); // eslint-disable-line
  const [reasonPicked, setReasonPicked] = useState<number[]>([]);

  useEffect(() => {
    setPicked([]); setStage('choose'); setReasonPicked([]);
    ctx.setPrompt(item.prompt[level]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  const choose = (o: ChoiceOption) => {
    if (picked.includes(o.id)) return;
    if (!o.correct) {
      setPicked((p) => [...p, o.id]);
      ctx.wrong(o.feedback ?? item.explain);
      return;
    }
    if (level === 3 && item.reason) {
      ctx.right(o.text + ' passt. Jetzt begründe deine Wahl.', () => {
        setStage('reason');
        ctx.setPrompt(item.reason!.prompt);
      });
      return;
    }
    ctx.right(item.explain, onSolved);
  };

  const chooseReason = (i: number) => {
    const r = reasonOpts[i];
    if (!r.correct) { setReasonPicked((p) => [...p, i]); ctx.wrong('Diese Begründung passt nicht. ' + item.explain); return; }
    ctx.right(item.explain, onSolved);
  };

  const help = ctx.wrongCount >= 2;

  if (stage === 'reason' && item.reason) {
    return (
      <div className="choice">
        <div className="reason-list">
          {reasonOpts.map((r, i) => (
            <button key={i} className={`reason ${reasonPicked.includes(i) ? 'wrongpick' : ''} ${help && r.correct ? 'help-pulse' : ''}`} disabled={reasonPicked.includes(i)} onClick={() => chooseReason(i)}>
              <span className="reason-letter" aria-hidden>{String.fromCharCode(65 + i)}</span>
              <span>{r.text}</span>
              <SayButton text={r.text} />
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="choice">
      {extraTop}
      {showItemVisual && item.visual && (
        <div className="choice-scene">
          {item.visual.kind === 'item' && level > 1 ? <ToolViewer id={item.visual.id} height={200} /> : <Visual v={item.visual} size={level === 1 ? 130 : 110} />}
        </div>
      )}
      {zoomable && (
        <button className="btn btn-small lupe-btn" onClick={() => setZoom((z) => !z)} aria-pressed={zoom}>🔍 {zoom ? 'Lupe aus' : 'Lupe: vergrößern'}</button>
      )}
      <div className={`options n${options.length} level-${level} ${zoom ? 'zoomed' : ''}`}>
        {options.map((o) => {
          const wrongPicked = picked.includes(o.id);
          return (
            <div key={o.id} className="option-wrap">
              <button
                className={`option ${wrongPicked ? 'wrongpick' : ''} ${help && o.correct && level === 1 ? 'help-pulse' : ''}`}
                onClick={() => choose(o)}
                disabled={wrongPicked}
                aria-label={o.text}
              >
                {o.visual && <span className="option-visual"><Visual v={o.visual} size={zoom ? 200 : level === 1 ? 130 : 100} /></span>}
                <span className={`option-text ${level === 1 && o.visual ? 'small' : ''}`}>{o.text}</span>
                {wrongPicked && <span className="x-mark" aria-hidden>✗</span>}
              </button>
              <SayButton text={o.text} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Mehrere Runden aus einer Aufgabenbank. */
function BankStation({ ctx, bank, counts }: { ctx: TaskCtx; bank: BankId | BankId[]; counts: Record<Level, number> }) {
  const items = useMemo(() => {
    const banks = Array.isArray(bank) ? bank : [bank];
    const all = banks.flatMap((b) => bankItems(b, ctx.level));
    return shuffle(all).slice(0, counts[ctx.level]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [round, setRound] = useState(0);
  useEffect(() => { ctx.setProgress(round, items.length); }, [round, items.length]); // eslint-disable-line
  if (!items.length) {
    return (
      <div className="empty-bank">
        <p>Für diese Stufe sind gerade keine Aufgaben aktiv.</p>
        <button className="btn btn-primary btn-xl" onClick={ctx.finish}>Weiter ➜</button>
      </div>
    );
  }
  const next = () => {
    if (round + 1 >= items.length) ctx.finish();
    else { ctx.newRound(); setRound(round + 1); }
  };
  return <ChoiceRound key={items[round].id} item={items[round]} ctx={ctx} onSolved={next} />;
}

export const Station3 = ({ ctx }: { ctx: TaskCtx }) => <BankStation ctx={ctx} bank="s3" counts={{ 1: 2, 2: 3, 3: 4 }} />;
export const Station10 = ({ ctx }: { ctx: TaskCtx }) => <BankStation ctx={ctx} bank="s10" counts={{ 1: 3, 2: 3, 3: 4 }} />;
export const Station14 = ({ ctx }: { ctx: TaskCtx }) => <BankStation ctx={ctx} bank="s14" counts={{ 1: 4, 2: 5, 3: 6 }} />;
export const BonusStation = ({ ctx }: { ctx: TaskCtx }) => <BankStation ctx={ctx} bank={['s3', 's10', 's14']} counts={{ 1: 2, 2: 2, 3: 3 }} />;

// ---------------- Station 1: Welche Säge ist das? ----------------

const SAW_REASON: Record<SawId, { prompt: string; correct: string; wrong: string[] }> = {
  laubsaege: { prompt: 'Woran erkennst du die Laubsäge?', correct: 'Am großen Bügel und dem sehr dünnen Blatt.', wrong: ['Am Metallrücken auf dem Blatt.', 'Am Motor und dem Kabel.'] },
  feinsaege: { prompt: 'Woran erkennst du die Feinsäge?', correct: 'Am Metallrücken, der das Blatt steif macht.', wrong: ['Am großen Bügel.', 'Am langen, umwickelten Griff.'] },
  japansaege: { prompt: 'Woran erkennst du die Japansäge?', correct: 'Am langen, geraden Griff und dem dünnen Blatt ohne Rücken.', wrong: ['Am großen Bügel.', 'Am Tisch, auf dem sie steht.'] },
  dekupiersaege: { prompt: 'Woran erkennst du die Dekupiersäge?', correct: 'Sie steht auf dem Tisch, das Blatt geht senkrecht auf und ab.', wrong: ['Man hält sie in einer Hand.', 'Sie hat einen Metallrücken.'] },
  stichsaege: { prompt: 'Woran erkennst du die Stichsäge?', correct: 'Elektrisches Handgerät mit Griff oben und Blatt nach unten.', wrong: ['Sie steht fest auf dem Tisch.', 'Sie hat einen großen Bügel.'] },
};

function sawItem(saw: SawId, level: Level, mode: 'match' | 'name' | 'identify'): ChoiceItem {
  const others = shuffle(SAWS.filter((s) => s !== saw));
  const name = ITEMS[saw].name;
  const pictureOpts = (ids: SawId[]) => ids.map((id) => ({ id, text: ITEMS[id].name, visual: { kind: 'item', id } as VisualT, correct: id === saw, feedback: `Das ist die ${ITEMS[id].name}. ${ITEMS[id].short}` }));
  const r = SAW_REASON[saw];
  return {
    id: `s1-${saw}-${mode}`,
    levels: [level],
    prompt: mode === 'match'
      ? { 1: 'Welches Bild ist gleich?', 2: 'Welches Bild ist gleich?', 3: 'Welches Bild ist gleich?' }
      : mode === 'name'
        ? { 1: `Tippe auf die ${name}.`, 2: `Tippe auf die ${name}.`, 3: `Tippe auf die ${name}.` }
        : { 1: 'Welche Säge ist das?', 2: 'Welche Säge ist das?', 3: 'Welche Säge ist das? Wähle den richtigen Namen.' },
    visual: mode === 'name' ? undefined : { kind: 'item', id: saw },
    options: mode === 'identify'
      ? [saw, ...others].map((id) => ({ id, text: ITEMS[id].name, correct: id === saw, feedback: `Schau genau: ${SAW_REASON[saw].correct}` }))
      : pictureOpts([saw, ...others]),
    explain: `Das ist die ${name}. ${level === 1 ? ITEMS[saw].short : ITEMS[saw].desc}`,
    reason: { prompt: r.prompt, options: [{ text: r.correct, correct: true }, ...r.wrong.map((t) => ({ text: t, correct: false }))] },
  };
}

export function Station1({ ctx }: { ctx: TaskCtx }) {
  const rounds = useMemo(() => {
    const l = ctx.level;
    if (l === 1) return [sawItem('laubsaege', 1, 'match'), sawItem('feinsaege', 1, 'name'), sawItem('laubsaege', 1, 'name')];
    if (l === 2) return shuffle(['laubsaege', 'feinsaege', 'japansaege', 'dekupiersaege'] as SawId[]).map((s) => sawItem(s, 2, 'identify'));
    return shuffle([...SAWS]).map((s) => sawItem(s, 3, 'identify'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [round, setRound] = useState(0);
  useEffect(() => { ctx.setProgress(round, rounds.length); }, [round]); // eslint-disable-line
  const item = rounds[round];
  const next = () => { if (round + 1 >= rounds.length) ctx.finish(); else { ctx.newRound(); setRound(round + 1); } };
  const big = item.visual?.kind === 'item' ? (
    <div className="choice-scene"><ToolViewer id={item.visual.id} height={ctx.level === 1 ? 240 : 230} label="Gesuchtes Werkzeug" /></div>
  ) : null;
  return <ChoiceRound key={item.id} item={item} ctx={ctx} onSolved={next} showItemVisual={false} extraTop={big} />;
}

// ---------------- Station 9: Rau oder glatt? ----------------

export function Station9({ ctx }: { ctx: TaskCtx }) {
  const rounds = useMemo<ChoiceItem[]>(() => {
    const S = (variant: 'rough' | 'medium' | 'smooth'): VisualT => ({ kind: 'surface', variant });
    const smooth: ChoiceItem = {
      id: 's9-glatt', levels: [1, 2, 3],
      prompt: { 1: 'Tippe auf das glatte Holz.', 2: 'Welches Holz ist fertig geschliffen und glatt?', 3: 'Welche Oberfläche ist fertig geschliffen?' },
      options: [
        { id: 'smooth', text: 'glatt', visual: S('smooth'), correct: true },
        { id: 'rough', text: 'rau', visual: S('rough'), correct: false, feedback: 'Hier stehen Fasern und Splitter ab. Das Holz ist rau.' },
        { id: 'medium', text: 'etwas rau', visual: S('medium'), correct: false, feedback: 'Hier sieht man noch Kratzer. Das Holz braucht noch feines Schleifpapier.' },
      ],
      explain: 'Glattes Holz hat keine Splitter und keine abstehenden Fasern.',
      reason: { prompt: 'Woran erkennst du glattes Holz?', options: [
        { text: 'Keine Splitter, keine Kratzer, die Maserung ist gleichmäßig.', correct: true },
        { text: 'Es ist dunkler.', correct: false },
        { text: 'Es hat viele kleine Fasern.', correct: false },
      ] },
    };
    const rough: ChoiceItem = {
      id: 's9-rau', levels: [1, 2, 3],
      prompt: { 1: 'Tippe auf das raue Holz.', 2: 'Welches Holz ist noch ganz rau?', 3: 'Welche Oberfläche muss zuerst mit grobem Schleifpapier bearbeitet werden?' },
      options: [
        { id: 'rough', text: 'rau', visual: S('rough'), correct: true },
        { id: 'smooth', text: 'glatt', visual: S('smooth'), correct: false, feedback: 'Dieses Holz ist schon glatt.' },
        { id: 'medium', text: 'etwas rau', visual: S('medium'), correct: false, feedback: 'Das ist schon grob geschliffen. Es gibt ein raueres Holz.' },
      ],
      explain: 'Raues Holz hat Splitter und Fasern. Hier fängst du mit grobem Schleifpapier an.',
      reason: { prompt: 'Warum beginnst du hier mit grobem Papier?', options: [
        { text: 'Grobes Papier entfernt Splitter und Unebenheiten schnell.', correct: true },
        { text: 'Grobes Papier macht das Holz sofort ganz glatt.', correct: false },
        { text: 'Feines Papier geht hier kaputt.', correct: false },
      ] },
    };
    const medium: ChoiceItem = {
      id: 's9-mittel', levels: [2, 3],
      prompt: { 1: '', 2: 'Dieses Holz wurde grob geschliffen. Welches ist es?', 3: 'Welche Oberfläche wurde grob geschliffen und braucht jetzt feines Papier?' },
      options: [
        { id: 'medium', text: 'grob geschliffen', visual: S('medium'), correct: true },
        { id: 'rough', text: 'rau', visual: S('rough'), correct: false, feedback: 'Dieses Holz ist noch gar nicht geschliffen.' },
        { id: 'smooth', text: 'glatt', visual: S('smooth'), correct: false, feedback: 'Dieses Holz ist schon fein geschliffen.' },
      ],
      explain: 'Nach dem groben Schleifen sieht man noch feine Kratzer. Jetzt kommt das feine Papier.',
    };
    return ctx.level === 1 ? [smooth, rough, smooth] : ctx.level === 2 ? [rough, medium, smooth] : shuffle([rough, medium, smooth]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [round, setRound] = useState(0);
  useEffect(() => { ctx.setProgress(round, rounds.length); }, [round]); // eslint-disable-line
  const next = () => { if (round + 1 >= rounds.length) ctx.finish(); else { ctx.newRound(); setRound(round + 1); } };
  return <ChoiceRound key={round} item={rounds[round]} ctx={ctx} onSolved={next} zoomable />;
}
