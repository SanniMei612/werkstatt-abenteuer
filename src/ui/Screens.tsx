import { useState } from 'react';
import { useStore, useProfile, countStars } from '../store';
import { AVATARS } from '../data/avatars';
import { LEVEL_INFO, STATIONS } from '../data/stations';
import type { Level } from '../types';
import { SayButton, Toggle, useAutoRead } from './common';
import { IS_DEMO, DEFAULT_PIN } from '../edition';
import { DemoBanner, DemoQuickAccess } from './Demo';

// ---------------- Startbildschirm ----------------
export function StartScreen() {
  const go = useStore((s) => s.go);
  const profiles = useStore((s) => s.profiles);
  const hasProfiles = Object.keys(profiles).length > 0;
  const text = 'Werkstatt-Abenteuer! Werde zum Säge- und Schleifprofi!';
  const [quick, setQuick] = useState(false);
  return (
    <div className="start">
      {quick && <DemoQuickAccess onClose={() => setQuick(false)} />}
      <div className="start-card">
        {IS_DEMO && <DemoBanner />}
        <div className="start-logo" aria-hidden>🪚✨🛡️</div>
        <h1>Werkstatt-Abenteuer!</h1>
        <p className="subtitle">Werde zum Säge- und Schleifprofi!</p>
        <SayButton text={text} big />
        <nav className="start-buttons">
          <button className="btn btn-primary btn-xxl" onClick={() => go('setup')}><span aria-hidden>▶️</span> Spielen</button>
          <button className="btn btn-xxl" onClick={() => go(hasProfiles ? 'achievements' : 'setup')}><span aria-hidden>⭐</span> Meine Erfolge</button>
          <button className="btn btn-xxl" onClick={() => go('settings')}><span aria-hidden>⚙️</span> Einstellungen</button>
          {IS_DEMO && <button className="btn btn-xxl demo-btn" onClick={() => setQuick(true)}><span aria-hidden>🧪</span> Stationen direkt ausprobieren</button>}
          {IS_DEMO && <button className="btn btn-xl" onClick={() => go('teacher')}><span aria-hidden>👩‍🏫</span> Lehrkraft-Bereich ansehen (PIN {DEFAULT_PIN})</button>}
        </nav>
      </div>
      <button className="teacher-link" onClick={() => go('teacher')} aria-label="Lehrkraft-Bereich">🔒 Lehrkraft</button>
    </div>
  );
}

// ---------------- Figur, Nummer und Weg wählen ----------------

export function LevelPicker({ value, onPick, small = false }: { value: Level | null; onPick: (l: Level) => void; small?: boolean }) {
  return (
    <div className={`level-grid ${small ? 'small' : ''}`}>
      {([1, 2, 3] as Level[]).map((l) => {
        const info = LEVEL_INFO[l];
        return (
          <button key={l} className={`level-card ${value === l ? 'selected' : ''}`} style={{ borderColor: info.color }} onClick={() => onPick(l)} aria-pressed={value === l}>
            <span className="level-icon" style={{ background: info.color }} aria-hidden>{info.icon}</span>
            <strong>{info.name}</strong>
            <span className="level-stars" aria-hidden>{'🔧'.repeat(l)}</span>
            <small>{info.desc}</small>
            {!small && <SayButton text={`${info.name}. ${info.desc}`} />}
          </button>
        );
      })}
    </div>
  );
}

/** Zahlenfeld 1–40 zum Antippen – die Nummer gibt die Lehrkraft vor. */
export function SeatPicker({ value, onPick, onSkip }: { value?: number; onPick: (n: number) => void; onSkip?: () => void }) {
  return (
    <div className="seat-picker">
      <div className="seat-grid">
        {Array.from({ length: 40 }, (_, i) => i + 1).map((n) => (
          <button key={n} className={`seat ${value === n ? 'selected' : ''}`} onClick={() => onPick(n)} aria-pressed={value === n}>{n}</button>
        ))}
      </div>
      {onSkip && <button className="btn btn-ghost" onClick={onSkip}>Ich weiß meine Nummer nicht – später</button>}
    </div>
  );
}

export function SetupScreen() {
  const profiles = useStore((s) => s.profiles);
  const createProfile = useStore((s) => s.createProfile);
  const selectProfile = useStore((s) => s.selectProfile);
  const setLevelStore = useStore((s) => s.setLevel);
  const setSeat = useStore((s) => s.setSeat);
  const go = useStore((s) => s.go);
  const list = Object.values(profiles).sort((a, b) => (a.seat ?? 999) - (b.seat ?? 999) || b.created - a.created);
  const [mode, setMode] = useState<'pick' | 'continue' | 'new'>(list.length ? 'pick' : 'new');
  const [chosen, setChosen] = useState<string | null>(null);
  const [avatar, setAvatar] = useState<number | null>(null);
  const [seat, setSeatLocal] = useState<number | undefined>(undefined);
  const [seatDone, setSeatDone] = useState(false);
  const [level, setLevel] = useState<Level | null>(null);
  const cp = chosen ? profiles[chosen] : null;
  const prompt = mode === 'pick' ? 'Wer spielt? Tippe auf deine Figur.'
    : mode === 'continue' ? 'Welchen Weg möchtest du heute gehen? Du kannst ihn wechseln. Deine Sterne bleiben.'
    : avatar === null ? 'Wähle deine Spielfigur.' : !seatDone ? 'Tippe auf deine Nummer. Die Nummer sagt dir deine Lehrkraft.' : 'Wähle deinen Weg.';
  useAutoRead(prompt, [mode, avatar, seatDone]);

  if (mode === 'pick') {
    return (
      <div className="screen">
        <header className="screen-head">
          <button className="btn btn-ghost" onClick={() => go('start')} aria-label="Zurück">⬅</button>
          <h2>Wer spielt?</h2>
          <SayButton text={prompt} big />
        </header>
        <div className="avatar-grid">
          {list.map((p) => {
            const a = AVATARS[p.avatar];
            const done = STATIONS.filter((s) => p.records[s.id]?.done).length;
            return (
              <button key={p.id} className="avatar-card" style={{ borderColor: a.color }} onClick={() => { setChosen(p.id); setLevel(p.level); setMode('continue'); }}>
                {p.seat && <span className="seat-badge" aria-label={`Nummer ${p.seat}`}>{p.seat}</span>}
                <span className="avatar-big" style={{ background: a.color }} aria-hidden>{a.emoji}</span>
                <span className="avatar-name">{a.name}</span>
                <span className="avatar-meta">⭐ {countStars(p)} · {done}/15 · {LEVEL_INFO[p.level].icon}</span>
              </button>
            );
          })}
          <button className="avatar-card new" onClick={() => { setAvatar(null); setSeatDone(false); setSeatLocal(undefined); setLevel(null); setMode('new'); }}>
            <span className="avatar-big" aria-hidden>➕</span>
            <span className="avatar-name">Neue Figur</span>
          </button>
        </div>
      </div>
    );
  }

  if (mode === 'continue' && cp) {
    const a = AVATARS[cp.avatar];
    return (
      <div className="screen">
        <header className="screen-head">
          <button className="btn btn-ghost" onClick={() => setMode('pick')} aria-label="Zurück">⬅</button>
          <span className="avatar-big small" style={{ background: a.color }} aria-hidden>{a.emoji}</span>
          <h2>Hallo {a.name}{cp.seat ? ` (Nr. ${cp.seat})` : ''}! Welcher Weg heute?</h2>
          <SayButton text={prompt} big />
        </header>
        <LevelPicker value={level} onPick={setLevel} />
        <p className="tiny center">Du kannst den Weg wechseln. Deine Sterne und geschafften Stationen bleiben erhalten.</p>
        {!cp.seat && (
          <details className="seat-later">
            <summary>Nummer eintragen (von der Lehrkraft)</summary>
            <SeatPicker value={seat} onPick={setSeatLocal} />
          </details>
        )}
        <div className="row center">
          <button className="btn btn-primary btn-xxl" disabled={!level} onClick={() => {
            selectProfile(cp.id);
            if (level && level !== cp.level) setLevelStore(level);
            if (seat && !cp.seat) setSeat(seat);
            go('game');
          }}>Los geht's! ▶</button>
        </div>
      </div>
    );
  }

  const used = new Set(list.map((p) => p.avatar));
  const back = () => {
    if (avatar !== null && seatDone) { setSeatDone(false); return; }
    if (avatar !== null) { setAvatar(null); return; }
    if (list.length) setMode('pick'); else go('start');
  };
  return (
    <div className="screen">
      <header className="screen-head">
        <button className="btn btn-ghost" onClick={back} aria-label="Zurück">⬅</button>
        <h2>{avatar === null ? 'Wähle deine Spielfigur' : !seatDone ? 'Deine Nummer' : 'Wähle deinen Weg'}</h2>
        <SayButton text={prompt} big />
      </header>
      {avatar === null ? (
        <div className="avatar-grid">
          {AVATARS.map((a, i) => (
            <button key={i} className="avatar-card" style={{ borderColor: a.color }} onClick={() => setAvatar(i)} aria-label={a.name}>
              <span className="avatar-big" style={{ background: a.color }} aria-hidden>{a.emoji}</span>
              <span className="avatar-name">{a.name}{used.has(i) ? ' ·' : ''}</span>
            </button>
          ))}
        </div>
      ) : !seatDone ? (
        <SeatPicker value={seat} onPick={(n) => { setSeatLocal(n); setSeatDone(true); }} onSkip={() => { setSeatLocal(undefined); setSeatDone(true); }} />
      ) : (
        <>
          <LevelPicker value={level} onPick={setLevel} />
          <p className="tiny center">Du kannst den Weg jederzeit wechseln. Dein Fortschritt bleibt.</p>
          <div className="row center">
            <button className="btn btn-primary btn-xxl" disabled={!level} onClick={() => { createProfile(avatar, level!, seat); go('game'); }}>Los geht's! ▶</button>
          </div>
        </>
      )}
    </div>
  );
}

// ---------------- Einstellungen (für die Schülerin / den Schüler) ----------------
export function SettingsScreen() {
  const p = useProfile();
  const go = useStore((s) => s.go);
  const setPrefs = useStore((s) => s.setPrefs);
  const setLevel = useStore((s) => s.setLevel);
  const back = () => go(p && useStore.getState().screen === 'settings' && useStore.getState().activeId ? 'game' : 'start');
  if (!p) {
    return (
      <div className="screen">
        <header className="screen-head"><button className="btn btn-ghost" onClick={() => go('start')} aria-label="Zurück">⬅</button><h2>Einstellungen</h2></header>
        <p className="center">Wähle zuerst eine Spielfigur. Dann kannst du alles einstellen.</p>
        <div className="row center"><button className="btn btn-primary btn-xl" onClick={() => go('setup')}>▶ Spielfigur wählen</button></div>
      </div>
    );
  }
  return (
    <div className="screen">
      <header className="screen-head">
        <button className="btn btn-ghost" onClick={back} aria-label="Zurück">⬅</button>
        <h2>Einstellungen</h2>
      </header>
      <section className="settings-section">
        <h3>Mein Weg</h3>
        <div className="level-grid small">
          {([1, 2, 3] as Level[]).map((l) => (
            <button key={l} className={`level-card ${p.level === l ? 'selected' : ''}`} style={{ borderColor: LEVEL_INFO[l].color }} onClick={() => setLevel(l)} aria-pressed={p.level === l}>
              <span className="level-icon" style={{ background: LEVEL_INFO[l].color }} aria-hidden>{LEVEL_INFO[l].icon}</span>
              <strong>{LEVEL_INFO[l].name}</strong>
            </button>
          ))}
        </div>
      </section>
      <section className="settings-section toggles">
        <h3>Hilfen</h3>
        <Toggle icon="🔊" label="Automatisch vorlesen" checked={p.prefs.autoRead} onChange={(v) => setPrefs({ autoRead: v })} />
        <Toggle icon="🌓" label="Starker Kontrast" checked={p.prefs.highContrast} onChange={(v) => setPrefs({ highContrast: v })} />
        <Toggle icon="🐢" label="Weniger Bewegung" checked={p.prefs.reducedMotion} onChange={(v) => setPrefs({ reducedMotion: v })} />
        <Toggle icon="🔠" label="Große Schrift" checked={p.prefs.bigText} onChange={(v) => setPrefs({ bigText: v })} />
        <Toggle icon="🗺️" label="Einfacher 2D-Spielplan statt 3D" checked={p.prefs.view === '2d'} onChange={(v) => setPrefs({ view: v ? '2d' : '3d' })} />
        <Toggle icon="📷" label="Fotos statt 3D-Bilder zeigen" checked={p.prefs.visual === 'foto'} onChange={(v) => setPrefs({ visual: v ? 'foto' : '3d' })} />
      </section>
      <div className="row center">
        <button className="btn" onClick={() => go('setup')}>👤 Andere Spielfigur</button>
        <button className="btn btn-primary btn-xl" onClick={() => go('game')}>▶ Weiterspielen</button>
      </div>
    </div>
  );
}
