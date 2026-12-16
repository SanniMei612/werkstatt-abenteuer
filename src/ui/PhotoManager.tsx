import { useRef, useState } from 'react';
import { useStore } from '../store';
import { ITEMS, ITEM_USAGE } from '../data/items';
import { STATION_BY_ID } from '../data/stations';
import type { ItemId, StationId } from '../types';
import { addPhoto, averageColor, deletePhoto, loadPhotos, updatePhoto } from '../lib/photos';
import { ItemImage } from './common';
import { BUILTIN_PHOTOS } from '../data/photos';

const ITEM_IDS = Object.keys(ITEMS) as ItemId[];

/** Fotoverwaltung: Hochladen, dem richtigen Werkzeug zuordnen, 3D-Farbe anpassen. */
export default function PhotoManager() {
  const photos = useStore((s) => s.photos);
  const setPhotos = useStore((s) => s.setPhotos);
  const colors = useStore((s) => s.teacher.modelColors);
  const updateTeacher = useStore((s) => s.updateTeacher);
  const [target, setTarget] = useState<ItemId | 'none'>('laubsaege');
  const [busy, setBusy] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const refresh = async () => setPhotos(await loadPhotos());
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const errs: string[] = [];
    for (const f of Array.from(files)) { const e = await addPhoto(f, target); if (e) errs.push(e); }
    setProblems(errs);
    await refresh();
    setBusy(false);
    if (fileRef.current) fileRef.current.value = '';
  };
  const setColor = (id: ItemId, c: string | null) => updateTeacher((t) => {
    const m = { ...t.modelColors };
    if (c) m[id] = c; else delete m[id];
    return { ...t, modelColors: m };
  });

  return (
    <div className="photo-manager">
      <p className="note">
        Die Fotos bleiben <strong>nur auf diesem Gerät</strong> (im Browser gespeichert). Ordnen Sie jedes Foto dem richtigen Werkzeug zu.
        Fotos erscheinen dann in den Erkennungsaufgaben, in der Großansicht (Umschalter 📷/🧊) und auf allen Bildkarten, wenn „Fotos statt 3D-Bilder“ eingeschaltet ist.
        Werkzeuge ohne Foto werden als <em>Platzhalter</em> gekennzeichnet.
      </p>
      <div className="upload-row">
        <label className="field">
          <span>Foto gehört zu:</span>
          <select value={target} onChange={(e) => setTarget(e.target.value as ItemId)}>
            {ITEM_IDS.map((id) => <option key={id} value={id}>{ITEMS[id].name}</option>)}
            <option value="none">– noch nicht zugeordnet –</option>
          </select>
        </label>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple onChange={(e) => upload(e.target.files)} aria-label="Fotos auswählen" />
        {busy && <span>⏳ speichere …</span>}
      </div>
      {problems.map((p) => <p key={p} className="error" role="alert">{p}</p>)}
      <p className="tiny">Beim Speichern werden Standort- und Kameradaten (EXIF/GPS) automatisch aus den Fotos entfernt.</p>

      <h4>Übersicht je Werkzeug</h4>
      <div className="photo-grid">
        {ITEM_IDS.map((id) => {
          const list = photos.filter((p) => p.itemId === id);
          const used = (ITEM_USAGE[id] ?? []).map((s) => STATION_BY_ID[s as StationId]?.num).filter(Boolean);
          return (
            <div key={id} className={`photo-card ${list.length || BUILTIN_PHOTOS[id] ? '' : 'missing'}`}>
              <strong>{ITEMS[id].name}</strong>
              <div className="photo-pair">
                <div><small>3D-Modell</small><ItemImage id={id} size={60} mode="3d" /></div>
                <div>
                  <small>Foto</small>
                  {list[0] ? <img src={list[0].url} alt={`Foto ${ITEMS[id].name}`} className="thumb" />
                    : BUILTIN_PHOTOS[id] ? <img src={BUILTIN_PHOTOS[id]} alt={`Foto ${ITEMS[id].name} (fest eingebaut)`} className="thumb" title="Ihr Foto ist fest in die App eingebaut." />
                    : <span className="ph-box">📷 Platzhalter</span>}
                </div>
              </div>
              {used.length > 0 && <small>Verwendet in Station {used.join(', ')}</small>}
              <div className="color-row">
                <label>
                  <span className="sr-only">Farbe des 3D-Modells</span>
                  <input type="color" value={colors[id] ?? ITEMS[id].color} onChange={(e) => setColor(id, e.target.value)} />
                </label>
                {list[0] && <button className="btn btn-small" onClick={async () => setColor(id, await averageColor(list[0].url))}>🎨 Farbe aus Foto</button>}
                {colors[id] && <button className="btn btn-small btn-ghost" onClick={() => setColor(id, null)}>↺</button>}
              </div>
            </div>
          );
        })}
      </div>

      <h4>Alle hochgeladenen Fotos ({photos.length})</h4>
      {photos.length === 0 && <p className="tiny">Noch keine Fotos hochgeladen. Bis dahin zeigt die App gekennzeichnete Platzhalter und 3D-Modelle.</p>}
      <div className="photo-list">
        {photos.map((p) => (
          <div key={p.id} className="photo-item">
            <img src={p.url} alt={p.name} className="thumb big" />
            <select value={p.itemId} onChange={async (e) => { await updatePhoto(p.id, e.target.value as ItemId); await refresh(); }} aria-label="Zuordnung">
              {ITEM_IDS.map((id) => <option key={id} value={id}>{ITEMS[id].name}</option>)}
              <option value="none">– nicht zugeordnet –</option>
            </select>
            <button className="btn btn-small btn-ghost" onClick={async () => { if (confirm('Foto löschen?')) { await deletePhoto(p.id); await refresh(); } }} aria-label="Foto löschen">🗑️</button>
          </div>
        ))}
      </div>
    </div>
  );
}
