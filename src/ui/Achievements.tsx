import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useStore, useProfile, countStars, chips, isEnabled } from '../store';
import { STATIONS, COMPETENCES, LEVEL_INFO } from '../data/stations';
import { fieldOfStation } from '../data/board';
import { AVATARS } from '../data/avatars';
import type { Competence, Level, Profile } from '../types';
import { visitField } from '../game';
import { SayButton } from './common';
import { LevelPicker, SeatPicker } from './Screens';
import Certificate from './Certificate';
import { encodeProgress, progressUrl } from '../lib/progressCode';

const LEVELS: Level[] = [1, 2, 3];

export default function Achievements() {
  const p = useProfile();
  const profiles = useStore((s) => s.profiles);
  const selectProfile = useStore((s) => s.selectProfile);
  const setLevel = useStore((s) => s.setLevel);
  const go = useStore((s) => s.go);
  const [levelOpen, setLevelOpen] = useState(false);
  const list = Object.values(profiles).sort((a, b) => (a.seat ?? 999) - (b.seat ?? 999) || a.created - b.created);

  if (!p) {
    return (
      <div className="screen">
        <header className="screen-head"><button className="btn btn-ghost" onClick={() => go('start')} aria-label="Zurück">⬅</button><h2>Meine Erfolge</h2></header>
        {list.length > 0 ? <FigureSwitch list={list} activeId={null} onPick={selectProfile} /> : (
          <div className="row center"><button className="btn btn-primary btn-xl" onClick={() => go('setup')}>▶ Spielfigur wählen</button></div>
        )}
      </div>
    );
  }

  const a = AVATARS[p.avatar];
  const stars = countStars(p);
  const c = chips(p);
  const doneCount = STATIONS.filter((s) => p.records[s.id]?.done).length;
  const perLevel = (l: Level) => STATIONS.filter((s) => p.records[s.id]?.done && p.records[s.id]!.levels.includes(l)).length;
  const text = `Du hast ${stars} Sterne und ${doneCount} von 15 Stationen geschafft. ` +
    LEVELS.map((l) => `${LEVEL_INFO[l].name}: ${perLevel(l)} Stationen.`).join(' ');
  const comp = (k: Competence) => {
    const st = STATIONS.filter((s) => s.competence === k && isEnabled(s.id));
    return { done: st.filter((s) => p.records[s.id]?.done).length, total: st.length };
  };

  return (
    <div className="screen">
      <header className="screen-head">
        <button className="btn btn-ghost" onClick={() => go(useStore.getState().activeId ? 'game' : 'start')} aria-label="Zurück">⬅</button>
        <h2>Meine Erfolge</h2>
        <SayButton text={text} big />
      </header>

      {list.length > 1 && <FigureSwitch list={list} activeId={p.id} onPick={selectProfile} />}

      <div className="ach-top">
        <span className="avatar-big" style={{ background: a.color }} aria-hidden>{a.emoji}</span>
        <div className="ach-who">
          <strong>{a.name}{p.seat ? ` · Nr. ${p.seat}` : ''}</strong>
          <button className="btn btn-small" onClick={() => setLevelOpen((o) => !o)} aria-expanded={levelOpen}>
            {LEVEL_INFO[p.level].icon} {LEVEL_INFO[p.level].name} · Weg wechseln
          </button>
        </div>
        <div className="ach-stars" title="Sterne"><span aria-hidden>⭐</span> {stars}</div>
        <div className="ach-stars" title="Stationen"><span aria-hidden>🏁</span> {doneCount}/15</div>
        <div className="ach-stars" title="Bonus-Sterne"><span aria-hidden>🌟</span> {p.bonusStars}</div>
      </div>
      {levelOpen && (
        <section className="settings-section">
          <LevelPicker small value={p.level} onPick={(l) => { setLevel(l); setLevelOpen(false); }} />
          <p className="tiny center">Deine Ergebnisse bleiben erhalten. Du kannst geschaffte Stationen auf dem neuen Weg noch einmal spielen.</p>
        </section>
      )}

      <section>
        <h3>Meine Wege</h3>
        <div className="level-progress">
          {LEVELS.map((l) => {
            const n = perLevel(l);
            return (
              <div key={l} className={`lp ${p.level === l ? 'current' : ''}`} style={{ borderColor: LEVEL_INFO[l].color }}>
                <span className="lp-icon" style={{ background: LEVEL_INFO[l].color }} aria-hidden>{LEVEL_INFO[l].icon}</span>
                <strong>{LEVEL_INFO[l].name}</strong>
                <span className="comp-bar"><span style={{ width: `${(n / 15) * 100}%`, background: LEVEL_INFO[l].color }} /></span>
                <span>{n}/15 Stationen</span>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h3>Alle Stationen</h3>
        <div className="station-grid">
          {STATIONS.map((s) => {
            const r = p.records[s.id];
            const done = !!r?.done;
            return (
              <div key={s.id} className={`station-tile ${done ? 'done' : ''} ${!isEnabled(s.id) ? 'off' : ''}`}>
                <span className="st-icon" aria-hidden>{s.icon}</span>
                <span className="st-num">{s.num}</span>
                <span className="st-title">{s.title}</span>
                <span className="st-levels" aria-label={done ? `Geschafft auf: ${r!.levels.map((l) => LEVEL_INFO[l].name).join(', ')}` : 'noch offen'}>
                  {LEVELS.map((l) => (
                    <span key={l} className={`st-lv ${r?.done && r.levels.includes(l) ? 'got' : ''}`} style={{ borderColor: LEVEL_INFO[l].color }} title={LEVEL_INFO[l].name}>{LEVEL_INFO[l].icon}</span>
                  ))}
                  {done && <small>{r!.plays}× gespielt</small>}
                </span>
                {done ? (
                  <button className="btn btn-small" onClick={() => { go('game'); setTimeout(() => visitField(fieldOfStation(s.id).index, true), 50); }}>↺ Nochmal</button>
                ) : <span className="st-open">○ noch offen</span>}
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h3>Werkzeug-Chips</h3>
        <div className="chip-row">
          {c.map((x) => (
            <div key={x.id} className={`chip ${x.earned ? 'earned' : ''}`} aria-label={`${x.name}${x.earned ? ' – verdient' : ' – noch nicht'}`}>
              <span aria-hidden>{x.earned ? x.icon : '🔘'}</span><small>{x.name}</small>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3>Das kann ich schon</h3>
        <div className="comp-list">
          {(Object.keys(COMPETENCES) as Competence[]).map((k) => {
            const { done, total } = comp(k);
            return (
              <div key={k} className="comp">
                <span aria-hidden>{COMPETENCES[k].icon}</span>
                <span className="comp-name">{COMPETENCES[k].name}</span>
                <span className="comp-bar"><span style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></span>
                <span className="comp-num">{done}/{total}</span>
              </div>
            );
          })}
        </div>
      </section>

      {p.certificate && (
        <section>
          <h3>Meine Urkunde</h3>
          <Certificate profile={p} date={p.certificate} />
        </section>
      )}

      <TeacherCode p={p} />
    </div>
  );
}

function FigureSwitch({ list, activeId, onPick }: { list: Profile[]; activeId: string | null; onPick: (id: string) => void }) {
  return (
    <nav className="figure-switch" aria-label="Figur wählen">
      {list.map((q) => {
        const a = AVATARS[q.avatar];
        return (
          <button key={q.id} className={`fig ${q.id === activeId ? 'active' : ''}`} onClick={() => onPick(q.id)} aria-pressed={q.id === activeId} aria-label={`${a.name}${q.seat ? ` Nummer ${q.seat}` : ''}`}>
            <span className="fig-emoji" style={{ background: a.color }} aria-hidden>{a.emoji}</span>
            <small>{q.seat ? `Nr. ${q.seat}` : a.name}</small>
          </button>
        );
      })}
    </nav>
  );
}

/** Lernstand als QR-Code + Code – die Lehrkraft scannt ihn mit ihrem Gerät. */
function TeacherCode({ p }: { p: Profile }) {
  const setSeat = useStore((s) => s.setSeat);
  const [qr, setQr] = useState('');
  const [open, setOpen] = useState(false);
  const code = encodeProgress(p);
  useEffect(() => {
    if (!open || !p.seat) return;
    QRCode.toDataURL(progressUrl(code), { width: 480, margin: 2, errorCorrectionLevel: 'M' }).then(setQr).catch(() => setQr(''));
  }, [open, code, p.seat]);
  return (
    <section className="teacher-code">
      <h3>📲 Lernstand für die Lehrkraft</h3>
      {!open ? (
        <button className="btn btn-primary" onClick={() => setOpen(true)}>Code zeigen</button>
      ) : !p.seat ? (
        <>
          <p>Tippe zuerst auf deine Nummer. Die Nummer sagt dir deine Lehrkraft.</p>
          <SeatPicker onPick={(n) => setSeat(n)} />
        </>
      ) : (
        <div className="code-box">
          {qr && <img src={qr} alt="Lernstand-QR-Code für die Lehrkraft" className="qr" />}
          <p className="code-text" aria-label={`Code: ${code.split('').join(' ')}`}>{code}</p>
          <p className="tiny">Nr. {p.seat} · Stand {new Date().toLocaleDateString('de-DE')}. Die Lehrkraft scannt den Code mit ihrem Gerät. Es werden keine Namen übertragen.</p>
          <button className="btn btn-small btn-ghost" onClick={() => setOpen(false)}>Schließen</button>
        </div>
      )}
    </section>
  );
}
