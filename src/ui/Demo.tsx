import { useState } from 'react';
import { useStore } from '../store';
import { STATIONS, LEVEL_INFO } from '../data/stations';
import { fieldOfStation } from '../data/board';
import type { ClassResult, Level, StationId } from '../types';
import { visitField } from '../game';
import { DEFAULT_PIN } from '../edition';
import { Modal } from './common';
import { LevelPicker } from './Screens';

/** Hinweis-Banner der Testversion */
export function DemoBanner() {
  return (
    <div className="demo-banner" role="note">
      <strong>🧪 Testversion für Lehrkräfte</strong> – nicht für Schülerinnen und Schüler.
      Lehrkraft-PIN: <strong>{DEFAULT_PIN}</strong>. Alles bleibt nur auf diesem Gerät.
    </div>
  );
}

/** Schnellzugriff: jede Station direkt in jeder Stufe ausprobieren. */
export function DemoQuickAccess({ onClose }: { onClose: () => void }) {
  const [level, setLevelLocal] = useState<Level>(2);
  const start = (id: StationId) => {
    const s = useStore.getState();
    let pid = Object.values(s.profiles).find((p) => p.seat === 99)?.id;
    if (!pid) {
      s.createProfile(0, level, 99); // eigene Test-Figur (Nr. 99), getrennt von eigenen Spielständen
      pid = useStore.getState().activeId!;
    }
    s.selectProfile(pid);
    useStore.getState().setLevel(level);
    useStore.getState().finishTutorial();
    s.go('game');
    onClose();
    setTimeout(() => visitField(fieldOfStation(id).index, true), 80);
  };
  return (
    <Modal label="Stationen direkt ausprobieren" onClose={onClose} wide>
      <header className="station-head">
        <h2>🧪 Stationen direkt ausprobieren</h2>
        <button className="btn btn-ghost" onClick={onClose} aria-label="Schließen">✖</button>
      </header>
      <p>1. Stufe wählen – 2. Station antippen. So sehen Sie dieselbe Station auf allen drei Stufen. Gespielt wird mit einer Test-Figur (Nr. 99).</p>
      <LevelPicker small value={level} onPick={setLevelLocal} />
      <div className="demo-stations">
        {STATIONS.map((s) => (
          <button key={s.id} className="demo-station" onClick={() => start(s.id)}>
            <span aria-hidden>{s.icon}</span>
            <strong>{s.num}</strong>
            <span>{s.title}</span>
            <small>{s.goal}</small>
          </button>
        ))}
      </div>
      <p className="tiny">Gerade gewählt: {LEVEL_INFO[level].icon} {LEVEL_INFO[level].name}. Über den Knopf oben links im Spiel lässt sich die Stufe jederzeit wechseln.</p>
    </Modal>
  );
}

/** Erfundene Beispieldaten für die Klassenübersicht (deutlich gekennzeichnet). */
export function sampleClass(): ClassResult[] {
  const rnd = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const r = rnd(7);
  return [1, 2, 3, 4, 5, 6, 7, 8].map((seat) => {
    const level = ((seat % 3) + 1) as Level;
    const reach = Math.floor(r() * 15) + 1;
    const stations = Array.from({ length: 15 }, (_, i) => (i < reach ? (1 << (level - 1)) | (r() < 0.3 ? 1 : 0) : 0));
    return {
      seat, avatar: (seat * 5) % 12, level, stations, bonus: Math.floor(r() * 3),
      certificate: reach === 15, date: Date.now() - Math.floor(r() * 5) * 86400000, imported: Date.now(),
    };
  });
}
