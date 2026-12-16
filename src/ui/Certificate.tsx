import { useState } from 'react';
import type { Profile } from '../types';
import { AVATARS } from '../data/avatars';
import { LEVEL_INFO } from '../data/stations';

/** Digitale Urkunde. Ein Name kann eingetragen werden – er wird NICHT gespeichert. */
export default function Certificate({ profile, date }: { profile: Profile; date: number }) {
  const [name, setName] = useState('');
  const a = AVATARS[profile.avatar];
  return (
    <div className="certificate-wrap">
      <div className="certificate" id="urkunde">
        <div className="cert-ribbon" aria-hidden>🏆</div>
        <h2>Urkunde</h2>
        <h3>Werkstatt-Profi</h3>
        <div className="cert-avatar" style={{ background: a.color }} aria-hidden>{a.emoji}</div>
        <p className="cert-name">{name || ' '}</p>
        <p>hat im Werkstatt-Abenteuer alle Stationen geschafft:</p>
        <ul className="cert-list">
          <li>🪚 Sägen erkennen und auswählen</li>
          <li>🗜️ Sicher vorbereiten und sägen</li>
          <li>✨ Grob und fein schleifen</li>
          <li>🛡️ Sicher arbeiten im Werkraum</li>
        </ul>
        <p className="cert-meta">{LEVEL_INFO[profile.level].icon} Stufe: {LEVEL_INFO[profile.level].name} · {new Date(date).toLocaleDateString('de-DE')}</p>
        <p className="cert-note">Wichtig: Diese Urkunde ist keine Erlaubnis, Maschinen allein zu benutzen. An elektrischen Sägen arbeitest du nur nach Einweisung und wenn die Lehrkraft direkt neben dir steht.</p>
      </div>
      <div className="cert-tools no-print">
        <label className="field">
          <span>Name auf der Urkunde (freiwillig, wird nicht gespeichert)</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder="z. B. Vorname" autoComplete="off" />
        </label>
        <button className="btn" onClick={() => window.print()}>🖨️ Drucken</button>
      </div>
    </div>
  );
}
