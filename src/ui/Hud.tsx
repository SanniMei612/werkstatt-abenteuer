import { useEffect, useState } from 'react';
import { useStore, useProfile, countStars, chips, isBlocking, nextOpenStation, levelFor, goalLocked } from '../store';
import { FIELDS } from '../data/board';
import { STATION_BY_ID, LEVEL_INFO, STATIONS } from '../data/stations';
import { ITEMS } from '../data/items';
import { AVATARS } from '../data/avatars';
import type { Level } from '../types';
import { cameraApi } from '../three/World';
import ToolViewer from '../three/ToolViewer';
import { Modal, SayButton } from './common';
import Map2D from './Map2D';
import { speak } from '../lib/speech';
import { IS_DEMO } from '../edition';

// ---------------- Kopfzeile + Steuerung ----------------
export function Hud() {
  const p = useProfile()!;
  const go = useStore((s) => s.go);
  const roll = useStore((s) => s.roll);
  const rolling = useStore((s) => s.rolling);
  const walking = useStore((s) => s.walking);
  const lastRoll = useStore((s) => s.lastRoll);
  const goToNext = useStore((s) => s.goToNext);
  const openTask = useStore((s) => s.openTask);
  const setLevel = useStore((s) => s.setLevel);
  const [map, setMap] = useState(false);
  const [levelMenu, setLevelMenu] = useState(false);
  const a = AVATARS[p.avatar];
  const done = STATIONS.filter((s) => p.records[s.id]?.done).length;
  const here = FIELDS[p.pos];
  const mustDoHere = !!here.station && isBlocking(here.station, p) && !(here.station === 's15' && goalLocked(p));
  const atEnd = p.pos >= FIELDS.length - 1;
  const next = nextOpenStation(p);
  const busy = rolling || walking;
  const is2d = p.prefs.view === '2d';
  const activeTask = useStore((s) => s.activeTask);

  return (
    <>
      <header className="hud-top">
        <div className="hud-player">
          <span className="hud-avatar" style={{ background: a.color }} aria-hidden>{a.emoji}</span>
          <button className="hud-level" onClick={() => setLevelMenu(true)} aria-label={`Weg: ${LEVEL_INFO[p.level].name}. Tippen zum Wechseln.`}>
            {LEVEL_INFO[p.level].icon} <span className="hide-sm">{LEVEL_INFO[p.level].name}</span>
          </button>
        </div>
        {IS_DEMO && <span className="demo-tag" title="Testversion für Lehrkräfte">TEST</span>}
        <div className="hud-stats" aria-label={`${countStars(p)} Sterne, ${done} von 15 Stationen`}>
          <span title="Sterne">⭐ {countStars(p)}</span>
          <span title="Stationen">🏁 {done}/15</span>
          <span title="Werkzeug-Chips" className="hide-xs">{chips(p).filter((c) => c.earned).map((c) => c.icon).join('') || '🔘'}</span>
        </div>
        <nav className="hud-nav">
          <button className="btn btn-icon" onClick={() => setMap(true)} aria-label="Karte">🗺️</button>
          <button className="btn btn-icon" onClick={() => go('achievements')} aria-label="Meine Erfolge">🏆</button>
          <button className="btn btn-icon" onClick={() => go('settings')} aria-label="Einstellungen">⚙️</button>
          <button className="btn btn-icon" onClick={() => go('start')} aria-label="Startbildschirm">🏠</button>
        </nav>
      </header>

      {!is2d && (
        <div className="cam-buttons" aria-label="Kamera">
          <button className="btn btn-icon" onClick={() => cameraApi.rotate(-1)} aria-label="Raum nach links drehen">⟲</button>
          <button className="btn btn-icon" onClick={() => cameraApi.rotate(1)} aria-label="Raum nach rechts drehen">⟳</button>
          <button className="btn btn-icon" onClick={() => cameraApi.zoom(1)} aria-label="Heranzoomen">＋</button>
          <button className="btn btn-icon" onClick={() => cameraApi.zoom(-1)} aria-label="Herauszoomen">－</button>
          <button className="btn btn-icon" onClick={() => cameraApi.reset()} aria-label="Ansicht zurücksetzen">⌂</button>
        </div>
      )}

      <div className="hud-bottom" hidden={!!activeTask}>
        {lastRoll && !rolling && (
          <div className="roll-result" aria-live="polite"><DiceFace n={lastRoll} /> <span className="hide-xs">gewürfelt</span></div>
        )}
        {mustDoHere ? (
          <button className="btn btn-primary btn-xxl" onClick={() => openTask(here.station!)} disabled={busy}>▶ Aufgabe starten</button>
        ) : atEnd && !next ? (
          <button className="btn btn-primary btn-xxl" onClick={() => go('achievements')}>🏆 Alles geschafft!</button>
        ) : atEnd && next ? (
          <button className="btn btn-primary btn-xxl" onClick={goToNext} disabled={busy}>➜ Zur offenen Station {STATION_BY_ID[next].num}</button>
        ) : (
          <button className="btn btn-primary btn-xxl dice-btn" onClick={roll} disabled={busy} aria-label="Würfeln">
            <span className={`dice-emoji ${rolling && !p.prefs.reducedMotion ? 'shake' : ''}`} aria-hidden>🎲</span> Würfeln
          </button>
        )}
        {next && !mustDoHere && !atEnd && (
          <button className="btn btn-xl" onClick={goToNext} disabled={busy}>➜ <span className="hide-xs">Nächste Aufgabe</span> {STATION_BY_ID[next].num}</button>
        )}
      </div>

      {map && (
        <Modal label="Karte" onClose={() => setMap(false)} wide>
          <header className="station-head">
            <h2>🗺️ Karte</h2>
            <button className="btn btn-ghost" onClick={() => setMap(false)} aria-label="Schließen">✖</button>
          </header>
          <p className="tiny">Tippe auf ein Feld mit ✅, um eine Station noch einmal zu spielen. Das gelbe Feld ist deine nächste Aufgabe.</p>
          <Map2D onPicked={() => setMap(false)} />
        </Modal>
      )}

      {levelMenu && (
        <Modal label="Weg wechseln" onClose={() => setLevelMenu(false)}>
          <h2>Weg wechseln</h2>
          <p>Dein Fortschritt bleibt erhalten.</p>
          <div className="level-grid small">
            {([1, 2, 3] as Level[]).map((l) => (
              <button key={l} className={`level-card ${p.level === l ? 'selected' : ''}`} style={{ borderColor: LEVEL_INFO[l].color }} onClick={() => { setLevel(l); setLevelMenu(false); }}>
                <span className="level-icon" style={{ background: LEVEL_INFO[l].color }} aria-hidden>{LEVEL_INFO[l].icon}</span>
                <strong>{LEVEL_INFO[l].name}</strong>
                <small>{LEVEL_INFO[l].desc}</small>
              </button>
            ))}
          </div>
          <button className="btn" onClick={() => setLevelMenu(false)}>Schließen</button>
        </Modal>
      )}
    </>
  );
}

export function DiceFace({ n }: { n: number }) {
  const pips: Record<number, [number, number][]> = {
    1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]],
    5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
  };
  return (
    <svg width={44} height={44} viewBox="0 0 30 30" role="img" aria-label={`${n}`}>
      <rect x={1} y={1} width={28} height={28} rx={6} fill="#fffdf6" stroke="#333" strokeWidth={1.5} />
      {pips[n].map(([x, y], i) => <circle key={i} cx={7 + x * 8} cy={7 + y * 8} r={2.6} fill={n === 1 ? '#c0392b' : '#1d2b36'} />)}
    </svg>
  );
}

// ---------------- Ankunft an einem Feld ----------------
export function ArrivalCard() {
  const arrival = useStore((s) => s.arrival);
  const activeTask = useStore((s) => s.activeTask);
  const walking = useStore((s) => s.walking);
  const openTask = useStore((s) => s.openTask);
  const dismiss = useStore((s) => s.dismissArrival);
  const p = useProfile();
  if (!arrival || activeTask || walking || !p) return null;
  const isBonus = arrival === 'bonus';
  const st = !isBonus && arrival !== 'practice' ? STATION_BY_ID[arrival] : null;
  const done = !!p.records[arrival]?.done;
  const level = levelFor(arrival, p);
  const text = isBonus ? 'Bonusfeld! Willst du eine Extra-Aufgabe machen?' : `Station ${st!.num}: ${st!.title}`;
  return (
    <div className="arrival" role="dialog" aria-label={text}>
      <span className="arrival-icon" aria-hidden>{isBonus ? '⭐' : st!.icon}</span>
      <div className="arrival-text">
        <strong>{isBonus ? 'Bonusfeld' : `Station ${st!.num}`}</strong>
        <span>{isBonus ? 'Extra-Aufgabe für einen Extra-Stern' : st!.title}</span>
        {level !== p.level && <small>Die Lehrkraft hat hier den Weg „{LEVEL_INFO[level].name}“ eingestellt.</small>}
      </div>
      <SayButton text={text} />
      <button className="btn btn-primary btn-xl" onClick={() => openTask(arrival)} autoFocus>{done ? '↺ Nochmal' : '▶ Los geht’s'}</button>
      {(isBonus || done) && <button className="btn btn-ghost" onClick={dismiss}>Weiter</button>}
    </div>
  );
}

// ---------------- Begleiter „Bruno“ ----------------
export function Companion() {
  const msg = useStore((s) => s.companion);
  const say = useStore((s) => s.say);
  const arrival = useStore((s) => s.arrival);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => say(null), 6000);
    return () => clearTimeout(t);
  }, [msg, say]);
  if (!msg || arrival) return null;
  return (
    <div className="companion" role="status">
      <span className="bruno" aria-hidden>🦫</span>
      <div className="bubble"><p>{msg}</p><SayButton text={msg} /></div>
    </div>
  );
}

const TUTORIAL = [
  { t: 'Hallo! Ich bin Bruno, der Werkstatt-Biber. Ich zeige dir den Werkraum.', e: '👋' },
  { t: 'Das ist dein Spielpfad. Auf den Feldern warten Aufgaben: Sägen, Schleifen und Sicherheit.', e: '🪚 ✨ 🛡️' },
  { t: 'Tippe auf „Würfeln“. Deine Figur läuft so viele Felder, wie du gewürfelt hast. Landest du auf einer Aufgabe, machst du sie.', e: '🎲' },
  { t: 'Brauchst du Hilfe? Tippe auf die Glühbirne. Zum Vorlesen tippe auf den Lautsprecher.', e: '💡 🔊' },
  { t: 'Wir üben einmal zusammen!', e: '⭐' },
];

export function Tutorial() {
  const step = useStore((s) => s.tutorialStep);
  const setStep = useStore((s) => s.setTutorial);
  const finish = useStore((s) => s.finishTutorial);
  const openTask = useStore((s) => s.openTask);
  const auto = useProfile()?.prefs.autoRead;
  useEffect(() => { if (step !== null && auto) speak(TUTORIAL[step].t); }, [step, auto]);
  if (step === null) return null;
  const s = TUTORIAL[step];
  const last = step === TUTORIAL.length - 1;
  return (
    <div className="tutorial" role="dialog" aria-label="Einführung">
      <div className="tutorial-card">
        <span className="bruno big" aria-hidden>🦫</span>
        <div className="tut-emoji" aria-hidden>{s.e}</div>
        <p>{s.t}</p>
        <div className="row center">
          <SayButton text={s.t} big />
          <button className="btn btn-primary btn-xl" autoFocus onClick={() => {
            if (last) { finish(); openTask('practice'); } else setStep(step + 1);
          }}>{last ? 'Üben ▶' : 'Weiter ➜'}</button>
        </div>
        <div className="dots">{TUTORIAL.map((_, i) => <span key={i} className={`dot ${i <= step ? 'full' : ''}`} />)}</div>
        <button className="btn btn-ghost btn-small" onClick={finish}>Überspringen</button>
      </div>
    </div>
  );
}

// ---------------- Infokarte beim Antippen eines Gegenstands ----------------
export function InfoCard() {
  const info = useStore((s) => s.infoItem);
  const close = useStore((s) => s.showInfo);
  const p = useProfile();
  if (!info || !p) return null;
  let title = '', text = '', body = null as React.ReactNode;
  if (info === 'regeln') {
    title = 'Werkraum-Regeln';
    const rules = ['Nur mit Erlaubnis und unter Aufsicht in den Werkraum.', 'Wege und Arbeitsplätze frei halten.', 'Lange Haare zusammenbinden, eng anliegende Kleidung.', 'Werkzeug vorher prüfen. Kaputtes Werkzeug der Lehrkraft melden.', 'Werkstück immer fest einspannen.', 'Hände weg vom Sägeblatt.', 'Elektrische Geräte nur nach Einweisung und mit Lehrkraft direkt daneben.', 'Späne erst entfernen, wenn die Maschine steht. Staub nicht pusten.', 'Schutzausrüstung passend zur Arbeit tragen.', 'Werkzeug sicher ablegen und aufräumen.'];
    text = rules.join(' ');
    body = <ol className="rules-list">{rules.map((r) => <li key={r}>{r}</li>)}</ol>;
  } else if (info === 'erstehilfe') {
    title = 'Erste Hilfe';
    text = 'Hier hängt der Erste-Hilfe-Kasten. Wenn sich jemand verletzt: sofort die Lehrkraft holen.';
  } else if (info === 'notausgang') {
    title = 'Notausgang';
    text = 'Das grüne Schild zeigt den Fluchtweg. Der Weg zum Notausgang bleibt immer frei.';
  } else {
    const it = ITEMS[info];
    title = it.name;
    text = p.level === 1 ? it.short : it.desc;
    body = <ToolViewer id={info} height={220} />;
  }
  return (
    <Modal label={title} onClose={() => close(null)}>
      <header className="station-head">
        <h2>{title}</h2>
        <button className="btn btn-ghost" onClick={() => close(null)} aria-label="Schließen">✖</button>
      </header>
      {body}
      <div className="prompt"><SayButton text={`${title}. ${text}`} big /><p>{info === 'regeln' ? 'Diese Regeln gelten im Werkraum:' : text}</p></div>
      <button className="btn btn-primary" onClick={() => close(null)}>OK</button>
    </Modal>
  );
}

export function SessionPause() {
  const over = useStore((s) => s.sessionOver);
  const activeTask = useStore((s) => s.activeTask);
  const go = useStore((s) => s.go);
  const end = useStore((s) => s.endSessionPause);
  if (!over || activeTask) return null;
  return (
    <Modal label="Pause">
      <div className="done-card">
        <div className="done-icon" aria-hidden>🦫☕</div>
        <h2>Super gearbeitet!</h2>
        <p>Die Werkstatt-Zeit für heute ist vorbei. Dein Fortschritt ist gespeichert.</p>
        <SayButton text="Super gearbeitet! Die Werkstatt-Zeit für heute ist vorbei. Dein Fortschritt ist gespeichert." big />
        <button className="btn btn-primary btn-xl" onClick={() => { end(); go('start'); }}>🏠 Zum Start</button>
      </div>
    </Modal>
  );
}
