import { useEffect, useMemo, useState } from 'react';
import type { ChoiceItem, Level, Visual as VisualT } from '../types';
import type { TaskCtx } from '../ui/StationShell';
import { ChoiceRound } from './choice';
import { SayButton, Visual } from '../ui/common';
import { shuffle } from '../lib/random';
import { useProfile } from '../store';
import Certificate from '../ui/Certificate';

interface CheckOpt { id: string; t: string; v?: VisualT; ok: boolean; why?: string; minLevel?: Level }

/** Mehrfachauswahl: alle sicheren/richtigen Punkte antippen. Unsichere Punkte werden nie akzeptiert. */
function MultiCheck({ ctx, prompt, opts, explain, onDone }: { ctx: TaskCtx; prompt: string; opts: CheckOpt[]; explain: string; onDone: () => void }) {
  const list = useMemo(() => shuffle(opts.filter((o) => (o.minLevel ?? 1) <= ctx.level)), [opts, ctx.level]);
  const [on, setOn] = useState<string[]>([]);
  useEffect(() => { ctx.setPrompt(prompt); }, [prompt]); // eslint-disable-line
  const toggle = (o: CheckOpt) => {
    if (!o.ok) { ctx.wrong(o.why ?? 'Das ist nicht sicher.'); return; }
    setOn((x) => (x.includes(o.id) ? x.filter((y) => y !== o.id) : [...x, o.id]));
  };
  const all = list.filter((o) => o.ok).every((o) => on.includes(o.id));
  return (
    <div className="checklist">
      {list.map((o) => (
        <div key={o.id} className="option-wrap">
          <button className={`check-item ${on.includes(o.id) ? 'on' : ''} ${ctx.wrongCount >= 2 && o.ok && !on.includes(o.id) ? 'help-pulse' : ''}`} onClick={() => toggle(o)} aria-pressed={on.includes(o.id)}>
            <span className="box" aria-hidden>{on.includes(o.id) ? '✔' : ''}</span>
            {o.v && <span className="check-vis"><Visual v={o.v} size={ctx.level === 1 ? 60 : 44} /></span>}
            <span>{o.t}</span>
          </button>
          <SayButton text={o.t} />
        </div>
      ))}
      <button className="btn btn-primary btn-xl" disabled={!all} onClick={() => ctx.right(explain, onDone)}>✔ Fertig geprüft</button>
    </div>
  );
}

export function Station15({ ctx }: { ctx: TaskCtx }) {
  const L = ctx.level;
  const p = useProfile()!;
  const [step, setStep] = useState(0);
  const [cert, setCert] = useState(false);
  const total = 6;
  useEffect(() => { ctx.setProgress(Math.min(step, total - 1), total); }, [step]); // eslint-disable-line
  const next = () => { ctx.newRound(); setStep((s) => s + 1); };

  const items: Record<string, ChoiceItem> = {
    holz: {
      id: 'f-holz', levels: [1, 2, 3],
      prompt: { 1: 'Mission: Ein Holzanhänger. Welches Holz?', 2: 'Mission: Du stellst einen Holzanhänger mit runden Formen her. Welches Holz nimmst du?', 3: 'Mission Holzanhänger (z. B. ein Fisch mit runden Formen): Welches Material ist geeignet?' },
      visual: { kind: 'pic', id: 'cut-fine' },
      options: [
        { id: 'sperrholz', text: 'Dünnes Sperrholz', visual: { kind: 'item', id: 'sperrholz' }, correct: true },
        { id: 'holzklotz', text: 'Dicker Holzklotz', visual: { kind: 'item', id: 'holzklotz' }, correct: false, feedback: 'Der Klotz ist zu dick für einen leichten Anhänger mit feinen Formen.' },
        { id: 'holzleiste', text: 'Holzleiste', visual: { kind: 'item', id: 'holzleiste' }, correct: false, feedback: 'Die Leiste ist zu schmal für die Form.' },
      ],
      explain: 'Dünnes Sperrholz ist leicht und lässt sich gut in Formen sägen.',
    },
    werkzeug: {
      id: 'f-werkzeug', levels: [1, 2, 3],
      prompt: { 1: 'Welche Säge für die runde Form?', 2: 'Mit welcher Säge sägst du die runde Form aus?', 3: 'Wähle ein geeignetes Werkzeug für die runde Form und begründe.' },
      options: [
        { id: 'laubsaege', text: 'Laubsäge', visual: { kind: 'item', id: 'laubsaege' }, correct: true },
        { id: 'feinsaege', text: 'Feinsäge', visual: { kind: 'item', id: 'feinsaege' }, correct: false, feedback: 'Die Feinsäge sägt nur gerade.' },
        { id: 'japansaege', text: 'Japansäge', visual: { kind: 'item', id: 'japansaege' }, correct: false, feedback: 'Die Japansäge sägt gerade Schnitte.' },
        { id: 'dekupiersaege', text: 'Dekupiersäge – nur mit Lehrkraft direkt daneben', visual: { kind: 'item', id: 'dekupiersaege' }, correct: true },
      ],
      explain: 'Die Laubsäge sägt Kurven in dünnem Holz. (Die Dekupiersäge kann das auch – aber nur nach Einweisung und mit der Lehrkraft direkt neben dir.)',
      reason: { prompt: 'Warum passt dieses Werkzeug?', options: [
        { text: 'Das sehr dünne Sägeblatt kann enge Kurven in dünnem Holz sägen.', correct: true },
        { text: 'Es hat einen Metallrücken für gerade Schnitte.', correct: false },
        { text: 'Es ist das schnellste Werkzeug.', correct: false },
      ] },
    },
    saegen: {
      id: 'f-saegen', levels: [1, 2, 3],
      prompt: { 1: 'Welches Bild ist sicher?', 2: 'Welches Bild zeigt sicheres Sägen?', 3: 'Welcher Sägevorgang ist sicher und fachgerecht?' },
      options: [
        { id: 'safe', text: 'Hand weit weg, ruhig sägen', visual: { kind: 'pic', id: 'hand-safe' }, correct: true },
        { id: 'unsafe', text: 'Hand direkt am Sägeblatt', visual: { kind: 'pic', id: 'hand-unsafe' }, correct: false, feedback: 'Die Hand ist zu nah am Sägeblatt!' },
        { id: 'fast', text: 'Schnell und mit viel Druck sägen', visual: { kind: 'emoji', e: '💨🪚' }, correct: false, feedback: 'Mit viel Druck bricht das dünne Blatt und die Säge rutscht ab.' },
      ],
      explain: 'Ruhig und gleichmäßig sägen. Die Laubsäge senkrecht halten. Die Finger bleiben weg vom Blatt.',
      reason: { prompt: 'Was ist beim Sägen mit der Laubsäge wichtig?', options: [
        { text: 'Säge senkrecht halten, ruhig auf und ab, Finger weg vom Blatt.', correct: true },
        { text: 'Möglichst fest drücken, damit es schneller geht.', correct: false },
        { text: 'Das Werkstück in der Luft halten.', correct: false },
      ] },
    },
    schleifen: {
      id: 'f-schleifen', levels: [1, 2, 3],
      prompt: { 1: 'Wie schleifst du?', 2: 'In welcher Reihenfolge schleifst du die Kanten?', 3: 'Welche Schleifreihenfolge ist richtig?' },
      options: [
        { id: 'gf', text: 'Erst grob, dann fein', visual: { kind: 'pic', id: 'grob-fein' }, correct: true },
        { id: 'fg', text: 'Erst fein, dann grob', visual: { kind: 'pic', id: 'fein-grob' }, correct: false, feedback: 'Grobes Papier am Ende macht wieder Kratzer.' },
        { id: 'g', text: 'Nur grob', visual: { kind: 'pic', id: 'nur-grob' }, correct: false, feedback: 'Nur grob bleibt die Oberfläche zerkratzt.' },
      ],
      explain: 'Erst grob, dann fein – und in Faserrichtung schleifen.',
    },
  };

  if (cert) {
    return (
      <div className="final-cert">
        <Certificate profile={p} date={p.certificate ?? Date.now()} />
        <button className="btn btn-primary btn-xl" onClick={ctx.finish}>⭐ Mission abschließen</button>
      </div>
    );
  }

  const mission = (
    <div className="mission-bar" aria-hidden>
      {['🪵', '🪚', '🗜️', '🪚', '✨', '✅'].map((e, i) => <span key={i} className={i < step ? 'done' : i === step ? 'cur' : ''}>{e}</span>)}
    </div>
  );

  return (
    <div className="final">
      {mission}
      {step === 0 && <ChoiceRound item={items.holz} ctx={ctx} onSolved={next} />}
      {step === 1 && <ChoiceRound item={items.werkzeug} ctx={ctx} onSolved={next} />}
      {step === 2 && (
        L === 1 ? (
          <ChoiceRound item={{
            id: 'f-platz', levels: [1], prompt: { 1: 'Ist das Brett fest?', 2: '', 3: '' },
            options: [
              { id: 'fest', text: 'Fest mit Zwinge', visual: { kind: 'pic', id: 'board-clamped' }, correct: true },
              { id: 'lose', text: 'Liegt lose', visual: { kind: 'pic', id: 'board-loose' }, correct: false, feedback: 'Lose rutscht es weg. Mach es mit der Zwinge fest.' },
            ],
            explain: 'Das Laubsägebrett wird mit der Schraubzwinge an der Werkbank festgemacht.',
          }} ctx={ctx} onSolved={next} />
        ) : (
          <MultiCheck ctx={ctx} onDone={next}
            prompt="Bereite den Arbeitsplatz sicher vor. Tippe alles an, was du tust."
            explain="Der Arbeitsplatz ist sicher: frei, Brett fest, Säge geprüft."
            opts={[
              { id: 'brett', t: 'Laubsägebrett mit Schraubzwinge an der Werkbank festmachen', v: { kind: 'item', id: 'laubsaegebrett' }, ok: true },
              { id: 'frei', t: 'Werkbank aufräumen', v: { kind: 'emoji', e: '🧹' }, ok: true },
              { id: 'pruefen', t: 'Säge prüfen: Blatt heil und straff gespannt', v: { kind: 'item', id: 'laubsaege' }, ok: true },
              { id: 'schal', t: 'Schal umlassen, es ist kalt', v: { kind: 'emoji', e: '🧣' }, ok: false, why: 'Schals und weite Kleidung können hängen bleiben. Kleidung soll eng anliegen.' },
              { id: 'luft', t: 'Das Holz frei in der Luft halten', v: { kind: 'emoji', e: '✋🪵' }, ok: false, why: 'Das Holz liegt beim Sägen auf dem Laubsägebrett auf.', minLevel: 3 },
            ]}
          />
        )
      )}
      {step === 3 && <ChoiceRound item={items.saegen} ctx={ctx} onSolved={next} />}
      {step === 4 && <ChoiceRound item={items.schleifen} ctx={ctx} onSolved={next} />}
      {step === 5 && (
        <MultiCheck ctx={ctx} onDone={() => setCert(true)}
          prompt={L === 1 ? 'Prüfe: Ist alles fertig?' : 'Kontrolliere dein Werkstück und den Arbeitsplatz. Tippe alles an, was stimmt.'}
          explain="Super! Dein Anhänger ist fertig und der Arbeitsplatz ist sauber."
          opts={[
            { id: 'kanten', t: 'Kanten sind glatt', v: { kind: 'surface', variant: 'smooth' }, ok: true },
            { id: 'weg', t: 'Werkzeug ist weggeräumt', v: { kind: 'emoji', e: '🧰' }, ok: true },
            { id: 'staub', t: 'Staub mit Handfeger entfernt', v: { kind: 'item', id: 'handfeger' }, ok: true },
            { id: 'pusten', t: 'Staub weggepustet', v: { kind: 'emoji', e: '😮‍💨' }, ok: false, why: 'Pusten wirbelt Staub auf. Nimm Handfeger oder Sauger.', minLevel: 2 },
            { id: 'liegen', t: 'Säge liegt noch auf der Werkbank', v: { kind: 'emoji', e: '🪚' }, ok: false, why: 'Werkzeug wird nach der Arbeit sicher weggeräumt.', minLevel: 3 },
          ]}
        />
      )}
    </div>
  );
}
