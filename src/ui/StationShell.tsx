import { useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { useStore, useProfile, levelFor, chips } from '../store';
import { STATION_BY_ID, LEVEL_INFO } from '../data/stations';
import type { Level, StationId, TaskId } from '../types';
import { speak, stopSpeaking } from '../lib/speech';
import { Modal, SayButton, StarBurst } from './common';

export interface TaskCtx {
  level: Level;
  /** Fehlversuche in der aktuellen Teilaufgabe – ab 2 gibt es Zusatzhilfe. */
  wrongCount: number;
  wrong: (explain: string) => void;
  right: (explain: string, then: () => void) => void;
  finish: () => void;
  setPrompt: (text: string) => void;
  setProgress: (cur: number, total: number) => void;
  setHint: (text: string | null) => void;
  newRound: () => void;
  openHint: () => void;
  hintVisible: boolean;
}

export type StationComponent = ComponentType<{ ctx: TaskCtx; replay: boolean }>;

type Feedback = { kind: 'right' | 'wrong'; text: string; then?: () => void } | null;

export default function StationShell({ id, Component, title, icon, baseHint }: {
  id: TaskId;
  Component: StationComponent;
  title: string;
  icon: string;
  baseHint: string;
}) {
  const p = useProfile()!;
  const closeTask = useStore((s) => s.closeTask);
  const completeTask = useStore((s) => s.completeTask);
  const level = levelFor(id, p);
  const replay = !!p.records[id]?.done;
  const [prompt, setPrompt] = useState('');
  const [progress, setProgressState] = useState<[number, number]>([0, 0]);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [wrongCount, setWrongCount] = useState(0);
  const [hintVisible, setHintVisible] = useState(false);
  const [extraHint, setExtraHint] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [chipBefore] = useState(() => chips(p).filter((c) => c.earned).map((c) => c.id));
  const stats = useRef({ wrong: 0, hints: 0 });
  const autoRead = p.prefs.autoRead;
  const st = id.startsWith('s') ? STATION_BY_ID[id as StationId] : null;
  const isFind = id === 's2';

  useEffect(() => { if (autoRead && prompt) { const t = setTimeout(() => speak(prompt), 200); return () => clearTimeout(t); } }, [prompt, autoRead]);
  useEffect(() => () => stopSpeaking(), []);

  const openHint = useCallback(() => { setHintVisible(true); stats.current.hints++; }, []);

  const ctx: TaskCtx = useMemo(() => ({
    level,
    wrongCount,
    hintVisible,
    wrong: (text) => {
      stats.current.wrong++;
      setWrongCount((w) => w + 1);
      setFeedback({ kind: 'wrong', text });
      if (autoRead) speak(`Noch nicht. ${text}`);
    },
    right: (text, then) => {
      setFeedback({ kind: 'right', text, then });
      if (autoRead) speak(`Richtig! ${text}`);
    },
    finish: () => {
      if (id !== 'practice') completeTask(id, { ...stats.current, level });
      setDone(true);
    },
    setPrompt,
    setProgress: (c, t) => setProgressState([c, t]),
    setHint: setExtraHint,
    newRound: () => { setWrongCount(0); setHintVisible(false); },
    openHint,
  }), [level, wrongCount, hintVisible, autoRead, id, completeTask, openHint]);

  const hintText = extraHint ?? baseHint;
  const closeFeedback = () => {
    const f = feedback;
    setFeedback(null);
    stopSpeaking();
    if (f?.kind === 'right') { setWrongCount(0); setHintVisible(false); f.then?.(); }
    else if (wrongCount >= 2 && !hintVisible) openHint();
  };

  if (done) {
    const newChips = chips(useStore.getState().profiles[p.id]).filter((c) => c.earned && !chipBefore.includes(c.id));
    return (
      <Modal label="Station geschafft">
        <div className="done-card">
          <StarBurst />
          <div className="done-icon" aria-hidden>{id === 'practice' ? '👍' : '⭐'}</div>
          <h2>{id === 'practice' ? 'Super! So geht es.' : replay ? 'Toll geübt!' : 'Geschafft!'}</h2>
          {id !== 'practice' && <p>{replay ? 'Du hast die Station noch einmal geschafft.' : 'Du bekommst einen Stern.'}</p>}
          {newChips.map((c) => (
            <p key={c.id} className="chip-new"><span aria-hidden>{c.icon}</span> Neuer {c.name}!</p>
          ))}
          <SayButton text={id === 'practice' ? 'Super! So geht es.' : 'Geschafft! Du bekommst einen Stern.'} big />
          <button className="btn btn-primary btn-xl" onClick={closeTask} autoFocus>Weiter ➜</button>
        </div>
      </Modal>
    );
  }

  const body = (
    <>
      <header className="station-head">
        <div className="station-title">
          <span className="station-icon" aria-hidden>{icon}</span>
          <div>
            {st && <div className="station-num">Station {st.num} · <span style={{ color: LEVEL_INFO[level].color }}>{LEVEL_INFO[level].icon} {LEVEL_INFO[level].name}</span></div>}
            <h2>{title}</h2>
          </div>
        </div>
        <div className="station-tools">
          {progress[1] > 1 && (
            <div className="dots" aria-label={`Aufgabe ${Math.min(progress[0] + 1, progress[1])} von ${progress[1]}`}>
              {Array.from({ length: progress[1] }).map((_, i) => <span key={i} className={i < progress[0] ? 'dot full' : i === progress[0] ? 'dot cur' : 'dot'} />)}
            </div>
          )}
          <button className="btn btn-hint" onClick={openHint} aria-label="Hilfe anzeigen">💡 <span className="hide-sm">Hilfe</span></button>
          <button className="btn btn-ghost" onClick={closeTask} aria-label="Später weitermachen. Dein Fortschritt bleibt.">✖ <span className="hide-sm">Später</span></button>
        </div>
      </header>
      {prompt && (
        <div className={`prompt level-${level}`}>
          <SayButton text={prompt} big />
          <p>{prompt}</p>
        </div>
      )}
      {hintVisible && (
        <div className="hint-card" role="note">
          <span aria-hidden className="hint-bulb">💡</span>
          <p>{hintText}</p>
          <SayButton text={hintText} />
          <button className="btn btn-small" onClick={() => setHintVisible(false)} aria-label="Hilfe schließen">OK</button>
        </div>
      )}
      <div className="station-body">
        <Component ctx={ctx} replay={replay} />
      </div>
      {feedback && (
        <div className={`feedback ${feedback.kind}`} role="alert">
          <div className="feedback-card">
            {feedback.kind === 'right' && <StarBurst />}
            <div className="feedback-icon" aria-hidden>{feedback.kind === 'right' ? '👍' : '🤔'}</div>
            <h3>{feedback.kind === 'right' ? 'Richtig!' : 'Noch nicht. Schau noch einmal.'}</h3>
            <p>{feedback.text}</p>
            <div className="row">
              <SayButton text={feedback.text} />
              <button className="btn btn-primary btn-xl" onClick={closeFeedback} autoFocus>
                {feedback.kind === 'right' ? 'Weiter ➜' : 'Nochmal ↺'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  if (isFind) return <div className="find-shell">{body}</div>;
  return <Modal label={title} wide>{body}</Modal>;
}
