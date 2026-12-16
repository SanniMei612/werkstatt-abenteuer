import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useStore, bankItems, countStars } from '../store';
import { STATIONS, COMPETENCES, LEVEL_INFO } from '../data/stations';
import { BANKS, BANK_NAMES } from '../data/banks';
import { AVATARS } from '../data/avatars';
import type { BankId, ChoiceItem, ChoiceOption, ClassResult, Competence, Level, Profile } from '../types';
import PhotoManager from './PhotoManager';
import { IS_DEMO, DEFAULT_PIN } from '../edition';
import { sampleClass } from './Demo';
import { decodeProgress } from '../lib/progressCode';
import { hashPin, newSalt, lockRemaining, registerFail, registerSuccess } from '../lib/pin';

type Tab = 'klasse' | 'zugang' | 'stand' | 'stationen' | 'aufgaben' | 'fotos' | 'einstellungen';

export default function Teacher() {
  const unlocked = useStore((s) => s.teacherUnlocked);
  const unlock = useStore((s) => s.unlockTeacher);
  const t = useStore((s) => s.teacher);
  const update = useStore((s) => s.updateTeacher);
  const go = useStore((s) => s.go);
  const [entry, setEntry] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(lockRemaining());
  const pending = useStore((s) => s.pendingImport);
  const [tab, setTab] = useState<Tab>('klasse');
  const pinLen = t.pinHash ? t.pinLen ?? 4 : t.pin.length;
  const isDefault = !IS_DEMO && !t.pinHash && t.pin === DEFAULT_PIN;

  // Wartezeit herunterzählen
  useEffect(() => {
    if (wait <= 0) return;
    const id = setInterval(() => setWait(lockRemaining()), 500);
    return () => clearInterval(id);
  }, [wait]);

  // Beim Verlassen der App (anderes Programm, Bildschirm aus) wird der Bereich gesperrt.
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden') unlock(false); };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [unlock]);

  if (!unlocked) {
    const check = async (v: string) => {
      setBusy(true);
      let ok = false;
      if (t.pinHash && t.pinSalt) ok = (await hashPin(v, t.pinSalt)) === t.pinHash;
      else ok = v === t.pin;
      setBusy(false);
      setEntry('');
      if (ok) {
        registerSuccess();
        setErr('');
        // alte Klartext-PIN in einen Hash umwandeln
        if (!t.pinHash) {
          const salt = newSalt();
          const h = await hashPin(v, salt);
          update((tt) => ({ ...tt, pin: '', pinHash: h, pinSalt: salt, pinLen: v.length, pinIsDefault: !IS_DEMO && v === DEFAULT_PIN }));
        }
        unlock(true);
      } else {
        const w = registerFail();
        setWait(w);
        setErr(w ? `Falsche PIN. Bitte ${w} Sekunden warten.` : 'Falsche PIN. Bitte noch einmal.');
      }
    };
    const press = (d: string) => {
      if (busy || wait > 0) return;
      const v = (entry + d).slice(0, 8);
      setEntry(v);
      setErr('');
      if (v.length >= pinLen) void check(v);
    };
    return (
      <div className="screen teacher-lock">
        <header className="screen-head"><button className="btn btn-ghost" onClick={() => go('start')} aria-label="Zurück">⬅</button><h2>🔒 Lehrkraft-Bereich</h2></header>
        {pending && <p className="note">📲 Ein Lernstand wurde empfangen. Nach der PIN wird er in Ihre Klassenübersicht übernommen.</p>}
        <p>Bitte PIN eingeben.{isDefault ? ' (Voreinstellung: 1234 – bitte gleich ändern.)' : IS_DEMO ? ` (Testversion: ${DEFAULT_PIN})` : ''}</p>
        <div className="pin-dots" aria-live="polite">{Array.from({ length: pinLen }).map((_, i) => <span key={i} className={i < entry.length ? 'full' : ''} />)}</div>
        {err && <p className="error" role="alert">{err}</p>}
        {wait > 0 && <p className="error">⏳ Noch {wait} s</p>}
        <div className="keypad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) => k === '' ? <span key={i} /> : (
            <button key={i} className="btn btn-xl" disabled={busy || wait > 0} onClick={() => (k === '⌫' ? setEntry(entry.slice(0, -1)) : press(k))} aria-label={k === '⌫' ? 'Löschen' : k}>{k}</button>
          ))}
        </div>
      </div>
    );
  }

  const defaultWarn = t.pinIsDefault || isDefault;
  return (
    <div className="screen teacher">
      <header className="screen-head">
        <button className="btn btn-ghost" onClick={() => { unlock(false); go('start'); }} aria-label="Abmelden und zurück">⬅</button>
        <h2>Lehrkraft-Bereich</h2>
        <button className="btn btn-small" onClick={() => { unlock(false); go('start'); }}>🔒 Abmelden</button>
      </header>
      <nav className="tabs" role="tablist">
        {([['klasse', '👩‍🏫 Klassenübersicht'], ['zugang', '📱 Klassen-Zugang'], ['stand', '📊 Dieses Gerät'], ['stationen', '🧩 Stationen'], ['aufgaben', '✏️ Aufgaben'], ['fotos', '📷 Fotos'], ['einstellungen', '⚙️ Einstellungen']] as [Tab, string][]).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`tab ${tab === k ? 'active' : ''}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </nav>
      {defaultWarn && tab !== 'einstellungen' && (
        <p className="note warn">⚠️ Es ist noch die Standard-PIN 1234 eingestellt. Kinder könnten sie erraten. <button className="btn btn-small" onClick={() => setTab('einstellungen')}>Jetzt ändern</button></p>
      )}
      {tab === 'klasse' && <ClassOverview />}
      {tab === 'zugang' && <ClassAccess />}
      {tab === 'stand' && <Progress />}
      {tab === 'stationen' && <Stations />}
      {tab === 'aufgaben' && <BankEditor />}
      {tab === 'fotos' && <PhotoManager />}
      {tab === 'einstellungen' && <TeacherSettings />}
    </div>
  );
}

// ---------------- Lernstand ----------------
function Progress() {
  const profiles = useStore((s) => s.profiles);
  const reset = useStore((s) => s.resetProgress);
  const del = useStore((s) => s.deleteProfile);
  const list = Object.values(profiles).sort((a, b) => a.created - b.created);
  const [open, setOpen] = useState<string | null>(null);

  const exportCSV = () => {
    const head = ['Figur', 'Stufe', 'Sterne', ...STATIONS.map((s) => `S${s.num}`), ...Object.keys(COMPETENCES)];
    const rows = list.map((p) => [
      AVATARS[p.avatar].name, LEVEL_INFO[p.level].name, countStars(p),
      ...STATIONS.map((s) => { const r = p.records[s.id]; return r?.done ? `ja (Stufe ${r.levels.join('/')}; Fehlv. ${r.wrong}; Hilfen ${r.hints})` : 'offen'; }),
      ...(Object.keys(COMPETENCES) as Competence[]).map((k) => { const st = STATIONS.filter((s) => s.competence === k); return `${st.filter((s) => p.records[s.id]?.done).length}/${st.length}`; }),
    ]);
    const cell = (v: unknown) => {
      let x = String(v);
      if (/^[=+\-@\t\r]/.test(x)) x = "'" + x; // keine Formeln in Excel ausführen (CSV-Injection)
      return `"${x.replace(/"/g, '""')}"`;
    };
    const csv = [head, ...rows].map((r) => r.map(cell).join(';')).join('\n');
    download(`werkstatt-lernstand-${new Date().toISOString().slice(0, 10)}.csv`, '﻿' + csv, 'text/csv');
  };

  return (
    <div className="teacher-panel">
      <p className="note">Alle Lernstände sind nur auf diesem Gerät gespeichert. Es gibt keine Namen und keine Cloud-Speicherung. Die Figuren dienen als Pseudonym.</p>
      <div className="row">
        <button className="btn" onClick={exportCSV} disabled={!list.length}>⬇️ Übersicht als CSV</button>
        <button className="btn" onClick={() => window.print()} disabled={!list.length}>🖨️ Drucken</button>
        <button className="btn btn-danger" disabled={!list.length} onClick={() => confirm('Lernfortschritt ALLER Figuren auf diesem Gerät zurücksetzen?') && reset()}>↺ Alle zurücksetzen</button>
      </div>
      {!list.length && <p>Noch keine Spielfiguren auf diesem Gerät.</p>}
      <table className="progress-table">
        <thead>
          <tr><th>Figur</th><th>Stufe</th><th>⭐</th>{STATIONS.map((s) => <th key={s.id} title={s.title}>{s.num}</th>)}<th /></tr>
        </thead>
        <tbody>
          {list.map((p) => (
            <tr key={p.id}>
              <td><button className="linklike" onClick={() => setOpen(open === p.id ? null : p.id)}>{AVATARS[p.avatar].emoji} {AVATARS[p.avatar].name}</button></td>
              <td>{LEVEL_INFO[p.level].icon}</td>
              <td>{countStars(p)}</td>
              {STATIONS.map((s) => {
                const r = p.records[s.id];
                return <td key={s.id} className={r?.done ? 'ok' : ''} title={r ? `Gespielt: ${r.plays}× · Fehlversuche: ${r.wrong} · Hilfen: ${r.hints} · Stufen: ${r.levels.join(', ')}` : 'offen'}>{r?.done ? '✔' : '·'}</td>;
              })}
              <td className="nowrap">
                <button className="btn btn-small" onClick={() => confirm('Fortschritt dieser Figur zurücksetzen?') && reset(p.id)} aria-label="Zurücksetzen">↺</button>
                <button className="btn btn-small btn-ghost" onClick={() => confirm('Figur mit allen Daten löschen?') && del(p.id)} aria-label="Löschen">🗑️</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {open && profiles[open] && <ProfileDetail p={profiles[open]} />}
    </div>
  );
}

function ProfileDetail({ p }: { p: Profile }) {
  return (
    <div className="detail">
      <h4>{AVATARS[p.avatar].emoji} {AVATARS[p.avatar].name} – Kompetenzen</h4>
      <div className="comp-list">
        {(Object.keys(COMPETENCES) as Competence[]).map((k) => {
          const st = STATIONS.filter((s) => s.competence === k);
          const d = st.filter((s) => p.records[s.id]?.done).length;
          return (
            <div key={k} className="comp">
              <span>{COMPETENCES[k].icon}</span><span className="comp-name">{COMPETENCES[k].name}</span>
              <span className="comp-bar"><span style={{ width: `${(d / st.length) * 100}%` }} /></span><span className="comp-num">{d}/{st.length}</span>
            </div>
          );
        })}
      </div>
      <ul className="tiny">
        {STATIONS.filter((s) => p.records[s.id]).map((s) => {
          const r = p.records[s.id]!;
          return <li key={s.id}>Station {s.num} ({s.goal}): {r.plays}× gespielt, Fehlversuche {r.wrong}, Hilfen {r.hints}, Stufe(n) {r.levels.join('/')}, zuletzt {r.lastPlayed ? new Date(r.lastPlayed).toLocaleDateString('de-DE') : '–'}</li>;
        })}
      </ul>
    </div>
  );
}

// ---------------- Stationen aktivieren / Stufe festlegen ----------------
function Stations() {
  const cfg = useStore((s) => s.teacher.stations);
  const update = useStore((s) => s.updateTeacher);
  const set = (id: string, patch: { enabled?: boolean; level?: Level | undefined }) => update((t) => ({
    ...t, stations: { ...t.stations, [id]: { enabled: t.stations[id as keyof typeof t.stations]?.enabled ?? true, ...t.stations[id as keyof typeof t.stations], ...patch } },
  }));
  return (
    <div className="teacher-panel">
      <p className="note">Deaktivierte Stationen werden im Spielpfad grau und übersprungen. Eine feste Stufe gilt für alle Figuren – unabhängig vom gewählten Weg.</p>
      <table className="progress-table">
        <thead><tr><th>Nr.</th><th>Station</th><th>Lernziel</th><th>Aktiv</th><th>Stufe</th></tr></thead>
        <tbody>
          {STATIONS.map((s) => {
            const c = cfg[s.id];
            return (
              <tr key={s.id}>
                <td>{s.icon} {s.num}</td>
                <td>{s.title}</td>
                <td className="tiny">{s.goal}</td>
                <td><input type="checkbox" checked={c?.enabled !== false} onChange={(e) => set(s.id, { enabled: e.target.checked })} aria-label={`Station ${s.num} aktiv`} /></td>
                <td>
                  <select value={c?.level ?? ''} onChange={(e) => set(s.id, { level: e.target.value ? (Number(e.target.value) as Level) : undefined })} aria-label={`Stufe Station ${s.num}`}>
                    <option value="">wie gewählt</option>
                    <option value="1">1 – Entdecker</option>
                    <option value="2">2 – Handwerker</option>
                    <option value="3">3 – Werkstatt-Profi</option>
                  </select>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ---------------- Aufgaben-Editor ----------------
const emptyItem = (bank: BankId): ChoiceItem => ({
  id: `custom-${bank}-${Math.random().toString(36).slice(2, 8)}`,
  levels: [1, 2, 3],
  prompt: { 1: '', 2: '', 3: '' },
  options: [
    { id: 'a', text: '', correct: true, visual: { kind: 'emoji', e: '✅' } },
    { id: 'b', text: '', correct: false, visual: { kind: 'emoji', e: '⛔' } },
    { id: 'c', text: '', correct: false, visual: { kind: 'emoji', e: '❓' } },
  ],
  explain: '',
  custom: true,
});

function BankEditor() {
  const t = useStore((s) => s.teacher);
  const update = useStore((s) => s.updateTeacher);
  const [bank, setBank] = useState<BankId>('s14');
  const [edit, setEdit] = useState<ChoiceItem | null>(null);
  const items = bankItems(bank).concat(BANKS[bank].filter((it) => t.disabledItems.includes(it.id)).map((it) => t.editedItems[it.id] ?? it))
    .concat((t.customItems[bank] ?? []).filter((it) => t.disabledItems.includes(it.id)));
  const unique = Array.from(new Map(items.map((i) => [i.id, i])).values());

  const toggle = (id: string) => update((tt) => ({ ...tt, disabledItems: tt.disabledItems.includes(id) ? tt.disabledItems.filter((x) => x !== id) : [...tt.disabledItems, id] }));
  const save = (it: ChoiceItem) => {
    update((tt) => {
      if (it.custom) {
        const list = tt.customItems[bank] ?? [];
        const exists = list.some((x) => x.id === it.id);
        return { ...tt, customItems: { ...tt.customItems, [bank]: exists ? list.map((x) => (x.id === it.id ? it : x)) : [...list, it] } };
      }
      return { ...tt, editedItems: { ...tt.editedItems, [it.id]: it } };
    });
    setEdit(null);
  };
  const remove = (it: ChoiceItem) => {
    if (it.custom) update((tt) => ({ ...tt, customItems: { ...tt.customItems, [bank]: (tt.customItems[bank] ?? []).filter((x) => x.id !== it.id) } }));
    else update((tt) => { const e = { ...tt.editedItems }; delete e[it.id]; return { ...tt, editedItems: e }; });
  };

  if (edit) return <ItemForm item={edit} bank={bank} onSave={save} onCancel={() => setEdit(null)} />;

  return (
    <div className="teacher-panel">
      <div className="row">
        <label className="field"><span>Aufgabenbereich</span>
          <select value={bank} onChange={(e) => setBank(e.target.value as BankId)}>
            {(Object.keys(BANK_NAMES) as BankId[]).map((b) => <option key={b} value={b}>{BANK_NAMES[b]}</option>)}
          </select>
        </label>
        <button className="btn btn-primary" onClick={() => setEdit(emptyItem(bank))}>➕ Neue Aufgabe</button>
      </div>
      <p className="note">Diese Aufgaben erscheinen in der Station und auf den Bonusfeldern. Die Stationen 1, 2, 4–9, 11–13 und 15 sind interaktive Handlungsaufgaben; dort lassen sich Stufe und Aktivierung unter „Stationen“ steuern.</p>
      <ul className="item-list">
        {unique.map((it) => {
          const off = t.disabledItems.includes(it.id);
          return (
            <li key={it.id} className={off ? 'off' : ''}>
              <div>
                <strong>{it.prompt[2] || it.prompt[1] || it.prompt[3]}</strong>
                <small> · Stufen {it.levels.join(', ')} · {it.options.length} Antworten{it.custom ? ' · eigene Aufgabe' : t.editedItems[it.id] ? ' · bearbeitet' : ''}</small>
              </div>
              <div className="nowrap">
                <label className="tiny"><input type="checkbox" checked={!off} onChange={() => toggle(it.id)} /> aktiv</label>
                <button className="btn btn-small" onClick={() => setEdit(JSON.parse(JSON.stringify(it)))}>✏️</button>
                {(it.custom || t.editedItems[it.id]) && <button className="btn btn-small btn-ghost" onClick={() => confirm(it.custom ? 'Aufgabe löschen?' : 'Änderungen verwerfen?') && remove(it)} aria-label={it.custom ? 'Löschen' : 'Original wiederherstellen'}>{it.custom ? '🗑️' : '↺'}</button>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ItemForm({ item, bank, onSave, onCancel }: { item: ChoiceItem; bank: BankId; onSave: (i: ChoiceItem) => void; onCancel: () => void }) {
  const [it, setIt] = useState<ChoiceItem>(item);
  const setOpt = (i: number, patch: Partial<ChoiceOption>) => setIt({ ...it, options: it.options.map((o, k) => (k === i ? { ...o, ...patch } : o)) });
  const correct = it.options.filter((o) => o.correct && o.text.trim()).length;
  const wrong = it.options.filter((o) => !o.correct && o.text.trim()).length;
  const valid = correct >= 1 && wrong >= 1 && it.prompt[1].trim() && it.prompt[2].trim() && it.prompt[3].trim() && it.levels.length > 0;
  return (
    <div className="teacher-panel item-form">
      <h3>{item.custom ? 'Aufgabe' : 'Vorgegebene Aufgabe'} bearbeiten – {BANK_NAMES[bank]}</h3>
      {bank === 's14' && <p className="note warn">Sicherheitsaufgaben: Markieren Sie <strong>nur sichere Handlungen</strong> als „richtig“. Die Aufgabe gilt erst als gelöst, wenn eine sichere Antwort gewählt wurde.</p>}
      {([1, 2, 3] as Level[]).map((l) => (
        <label key={l} className="field">
          <span>Arbeitsauftrag Stufe {l} ({LEVEL_INFO[l].name}){l === 1 ? ' – sehr kurz' : ''}</span>
          <input value={it.prompt[l]} onChange={(e) => setIt({ ...it, prompt: { ...it.prompt, [l]: e.target.value } })} maxLength={200} />
        </label>
      ))}
      <fieldset className="field">
        <legend>Erscheint auf Stufe</legend>
        {([1, 2, 3] as Level[]).map((l) => (
          <label key={l} className="inline"><input type="checkbox" checked={it.levels.includes(l)} onChange={(e) => setIt({ ...it, levels: e.target.checked ? [...it.levels, l].sort() as Level[] : it.levels.filter((x) => x !== l) })} /> {LEVEL_INFO[l].name}</label>
        ))}
      </fieldset>
      <p className="tiny">Stufe 1 zeigt die erste richtige und die erste falsche Antwort, Stufe 2 drei Antworten, Stufe 3 bis zu vier.</p>
      {it.options.map((o, i) => (
        <div key={i} className="opt-row">
          <input className="emoji-in" value={o.visual?.kind === 'emoji' ? o.visual.e : ''} onChange={(e) => setOpt(i, { visual: { kind: 'emoji', e: e.target.value } })} aria-label="Symbol (Emoji)" placeholder="🙂" maxLength={8} disabled={!!o.visual && o.visual.kind !== 'emoji'} />
          <input value={o.text} onChange={(e) => setOpt(i, { text: e.target.value })} placeholder={`Antwort ${i + 1}`} aria-label={`Antwort ${i + 1}`} />
          <label className="inline"><input type="checkbox" checked={o.correct} onChange={(e) => setOpt(i, { correct: e.target.checked })} /> richtig{bank === 's14' ? ' (sicher)' : ''}</label>
          <input value={o.feedback ?? ''} onChange={(e) => setOpt(i, { feedback: e.target.value })} placeholder="Rückmeldung, wenn gewählt (optional)" aria-label="Rückmeldung" />
          {it.options.length > 2 && <button className="btn btn-small btn-ghost" onClick={() => setIt({ ...it, options: it.options.filter((_, k) => k !== i) })} aria-label="Antwort entfernen">✖</button>}
        </div>
      ))}
      {it.options.length < 4 && <button className="btn btn-small" onClick={() => setIt({ ...it, options: [...it.options, { id: Math.random().toString(36).slice(2, 6), text: '', correct: false, visual: { kind: 'emoji', e: '❓' } }] })}>➕ Antwort</button>}
      <label className="field"><span>Erklärung nach der Lösung</span>
        <textarea value={it.explain} onChange={(e) => setIt({ ...it, explain: e.target.value })} rows={2} maxLength={400} />
      </label>
      {!valid && <p className="error">Bitte alle drei Arbeitsaufträge ausfüllen, mindestens eine richtige und eine falsche Antwort angeben.</p>}
      <div className="row">
        <button className="btn" onClick={onCancel}>Abbrechen</button>
        <button className="btn btn-primary" disabled={!valid} onClick={() => onSave({ ...it, options: it.options.filter((o) => o.text.trim()) })}>💾 Speichern</button>
      </div>
    </div>
  );
}

// ---------------- Klassenübersicht (eingelesene Lernstand-Codes) ----------------
const LV_SHORT: Record<number, string> = { 1: 'E', 2: 'H', 3: 'P' };
function maskText(m: number) {
  return [1, 2, 3].filter((l) => m & (1 << (l - 1))).map((l) => LV_SHORT[l]).join('');
}

function ClassOverview() {
  const results = useStore((s) => s.teacher.classResults ?? []);
  const add = useStore((s) => s.addClassResult);
  const remove = useStore((s) => s.removeClassResult);
  const pending = useStore((s) => s.pendingImport);
  const setPending = useStore((s) => s.setPendingImport);
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const importCode = (raw: string) => {
    const r = decodeProgress(raw);
    if (!r) { setMsg({ ok: false, text: 'Dieser Code ist nicht gültig. Bitte genau abschreiben (Tippfehler werden erkannt).' }); return; }
    if (!r.seat) { setMsg({ ok: false, text: 'Im Code fehlt die Nummer des Kindes. Bitte am Schüler-iPad unter „Meine Erfolge“ die Nummer eintragen.' }); return; }
    const res = add(r);
    const who = `Nr. ${r.seat} (${AVATARS[r.avatar]?.name ?? 'Figur'})`;
    setMsg(res === 'aelter'
      ? { ok: false, text: `${who}: Dieser Code ist älter als der gespeicherte Stand – nicht übernommen.` }
      : { ok: true, text: `${who} ${res === 'neu' ? 'hinzugefügt' : 'aktualisiert'}: ${r.stations.filter(Boolean).length}/15 Stationen.` });
    setCode('');
  };

  useEffect(() => {
    if (pending) { importCode(pending); setPending(null); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  const exportCSV = () => {
    const head = ['Nr', 'Figur', 'Weg', ...STATIONS.map((s) => `S${s.num}`), 'Stationen', 'Bonus', 'Urkunde', 'Stand vom'];
    const rows = results.map((r) => [r.seat, AVATARS[r.avatar]?.name ?? '', LEVEL_INFO[r.level].name, ...r.stations.map((m) => maskText(m) || '-'),
      r.stations.filter(Boolean).length, r.bonus, r.certificate ? 'ja' : 'nein', new Date(r.date).toLocaleDateString('de-DE')]);
    const cell = (v: unknown) => { let x = String(v); if (/^[=+\-@\t\r]/.test(x)) x = "'" + x; return `"${x.replace(/"/g, '""')}"`; };
    download(`werkstatt-klasse-${new Date().toISOString().slice(0, 10)}.csv`, '\ufeff' + [head, ...rows].map((r) => r.map(cell).join(';')).join('\n'), 'text/csv');
  };

  return (
    <div className="teacher-panel">
      <p className="note">
        So kommen die Lernstände zu Ihnen: Das Kind öffnet <strong>Meine Erfolge → Code zeigen</strong>. Sie scannen den QR-Code mit der
        <strong> Kamera-App Ihres Geräts</strong> – die App öffnet sich und fragt nach Ihrer PIN – oder Sie tippen den Code unten ein.
        Die Übersicht wird <strong>nur auf diesem Gerät</strong> gespeichert. Übertragen werden nur Nummer, Tier und Ergebnisse, keine Namen.
      </p>
      <form className="row" onSubmit={(e) => { e.preventDefault(); importCode(code); }}>
        <label className="field grow">
          <span>Lernstand-Code eintippen</span>
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="z. B. 0G2M-…" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={60} />
        </label>
        <button className="btn btn-primary" type="submit" disabled={code.replace(/[^0-9a-z]/gi, '').length < 20}>Einlesen</button>
      </form>
      {msg && <p className={msg.ok ? 'ok-text' : 'error'} role="status">{msg.ok ? '✔ ' : '⚠️ '}{msg.text}</p>}
      <div className="row">
        <button className="btn" onClick={exportCSV} disabled={!results.length}>⬇️ Als CSV (Excel)</button>
        <button className="btn" onClick={() => window.print()} disabled={!results.length}>🖨️ Drucken</button>
        {IS_DEMO && <button className="btn" onClick={() => { sampleClass().forEach((r) => add(r)); setMsg({ ok: true, text: 'Erfundene Beispieldaten für Nr. 1–8 geladen.' }); }}>🧪 Beispieldaten laden (erfunden)</button>}
        <span className="tiny">E = Entdecker · H = Handwerker · P = Werkstatt-Profi</span>
      </div>
      {!results.length ? <p>Noch keine Lernstände eingelesen.</p> : (
        <div className="scroll">
          <table className="progress-table class-table">
            <thead>
              <tr><th>Nr.</th><th>Figur</th><th>Weg</th>{STATIONS.map((s) => <th key={s.id} title={s.title}>{s.num}</th>)}<th>✔</th><th>🌟</th><th>🏆</th><th>Stand</th><th /></tr>
            </thead>
            <tbody>
              {results.map((r: ClassResult) => (
                <tr key={r.seat}>
                  <td><strong>{r.seat}</strong></td>
                  <td>{AVATARS[r.avatar]?.emoji} {AVATARS[r.avatar]?.name}</td>
                  <td>{LEVEL_INFO[r.level].icon}</td>
                  {r.stations.map((m, i) => <td key={i} className={m ? 'ok' : ''} title={STATIONS[i].title}>{maskText(m) || '·'}</td>)}
                  <td>{r.stations.filter(Boolean).length}</td>
                  <td>{r.bonus}</td>
                  <td>{r.certificate ? '✔' : ''}</td>
                  <td className="nowrap">{new Date(r.date).toLocaleDateString('de-DE')}</td>
                  <td><button className="btn btn-small btn-ghost" onClick={() => { if (confirm(`Eintrag Nr. ${r.seat} entfernen?`)) remove(r.seat); }} aria-label={`Nr. ${r.seat} entfernen`}>🗑️</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <ClassCompetences results={results} />
        </div>
      )}
    </div>
  );
}

function ClassCompetences({ results }: { results: ClassResult[] }) {
  return (
    <div className="detail">
      <h4>Kompetenzen der Klasse</h4>
      <div className="comp-list">
        {(Object.keys(COMPETENCES) as Competence[]).map((k) => {
          const idx = STATIONS.map((s, i) => (s.competence === k ? i : -1)).filter((i) => i >= 0);
          const total = idx.length * results.length;
          const done = results.reduce((n, r) => n + idx.filter((i) => r.stations[i]).length, 0);
          return (
            <div key={k} className="comp">
              <span>{COMPETENCES[k].icon}</span><span className="comp-name">{COMPETENCES[k].name}</span>
              <span className="comp-bar"><span style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></span>
              <span className="comp-num">{total ? Math.round((done / total) * 100) : 0} %</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------- Zugang für die Klasse (QR-Code) ----------------
function ClassAccess() {
  const url = location.origin + location.pathname;
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    QRCode.toDataURL(url, { width: 560, margin: 2, errorCorrectionLevel: 'M' }).then(setQr).catch(() => setQr(''));
  }, [url]);
  const local = location.hostname === 'localhost' || location.protocol === 'file:';
  return (
    <div className="teacher-panel access">
      <div className="access-sheet" id="aushang">
        <h3>🪚 Werkstatt-Abenteuer</h3>
        <p>QR-Code scannen oder Adresse eingeben:</p>
        {qr ? <img src={qr} alt={`QR-Code für ${url}`} className="qr" /> : <p className="error">QR-Code konnte nicht erzeugt werden.</p>}
        <p className="access-url">{url}</p>
      </div>
      <div className="row no-print">
        <button className="btn" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); } catch { setCopied(false); } }}>📋 Adresse kopieren</button>
        <button className="btn" onClick={() => window.print()}>🖨️ Aushang drucken</button>
        {copied && <span className="ok-text">✔ kopiert</span>}
      </div>
      {local && <p className="note warn no-print">Die App läuft gerade nur auf diesem Rechner (localhost). Die Schülergeräte erreichen sie erst, wenn sie auf einem Webserver liegt.</p>}
      <ul className="tiny no-print">
        <li>Auf dem iPad: Adresse in Safari öffnen → Teilen → „Zum Home-Bildschirm“. Danach startet die App wie eine normale App und läuft auch ohne Internet.</li>
        <li>Lernstand und Fotos werden pro Gerät gespeichert. Fotos und eigene Aufgaben müssen deshalb auf jedem Gerät einzeln eingerichtet werden.</li>
        <li>Teilen sich mehrere Kinder ein Gerät, wählt jedes Kind seine eigene Figur.</li>
      </ul>
    </div>
  );
}

// ---------------- Einstellungen ----------------
function TeacherSettings() {
  const t = useStore((s) => s.teacher);
  const update = useStore((s) => s.updateTeacher);
  const [newPin, setNewPin] = useState('');
  const [saved, setSaved] = useState(false);
  return (
    <div className="teacher-panel">
      <label className="field">
        <span>Dauer eines Spielabschnitts (Minuten, 0 = unbegrenzt)</span>
        <input type="number" min={0} max={180} value={t.sessionMinutes} onChange={(e) => update((tt) => ({ ...tt, sessionMinutes: Math.max(0, Number(e.target.value) || 0) }))} />
      </label>
      <p className="tiny">Es wird kein Countdown angezeigt. Wenn die Zeit vorbei ist, darf die aktuelle Aufgabe in Ruhe fertig gemacht werden. Danach erscheint eine freundliche Pause-Karte – der Fortschritt bleibt gespeichert.</p>
      <label className="field">
        <span>Neue PIN (4–8 Ziffern)</span>
        <input inputMode="numeric" pattern="[0-9]*" value={newPin} onChange={(e) => { setNewPin(e.target.value.replace(/\D/g, '').slice(0, 8)); setSaved(false); }} />
      </label>
      <button className="btn" disabled={newPin.length < 4 || newPin === '1234' || /^(\d)\1+$/.test(newPin)} onClick={async () => {
        const salt = newSalt();
        const h = await hashPin(newPin, salt);
        update((tt) => ({ ...tt, pin: '', pinHash: h, pinSalt: salt, pinLen: newPin.length, pinIsDefault: false }));
        setNewPin(''); setSaved(true);
      }}>PIN speichern</button>
      {newPin.length >= 4 && (newPin === '1234' || /^(\d)\1+$/.test(newPin)) && <span className="error"> Bitte keine leicht zu erratende PIN (1234, 0000 …).</span>}
      {saved && <span className="ok-text"> ✔ gespeichert</span>}
      <h4>Datenschutz</h4>
      <ul className="tiny">
        <li>Gastmodus: Keine Registrierung, keine Namen. Die Kinder wählen nur eine Figur.</li>
        <li>Alle Daten (Lernstand, Fotos, Einstellungen) bleiben im Browser dieses Geräts. Es gibt keine Cloud-Speicherung und keine Analyse-Dienste.</li>
        <li>Die Vorlesefunktion nutzt die Sprachausgabe des Geräts.</li>
        <li>Namen auf der Urkunde werden nicht gespeichert.</li>
      </ul>
      <h4>Installation auf dem iPad</h4>
      <p className="tiny">In Safari öffnen → Teilen-Symbol → „Zum Home-Bildschirm“. Danach startet die App wie eine normale App und funktioniert auch ohne Internet.</p>
      <h4>Fachliche Grundlage</h4>
      <p className="tiny">RISU-NRW 2024 (u. a. Kap. I-4.3, Tabelle 4: Dekupiersäge und Stichsäge in Jg. 5/6 nur „unter Aufsicht“ – Lehrkraft unmittelbar daneben), DGUV Information 202-071, 202-075, 202-077, Portal „Sichere Schule“. Die App ist ein Übungsangebot und ersetzt keine Unterweisung oder Maschineneinweisung.</p>
    </div>
  );
}

function download(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
