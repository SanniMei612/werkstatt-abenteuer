import { useEffect, useMemo, useState, type ReactNode, type CSSProperties } from 'react';
import { speak, speechAvailable } from '../lib/speech';
import { snapshot } from '../lib/snapshot';
import { paperURL, placeholderURL, surfaceURL } from '../lib/textures';
import { useStore, useProfile } from '../store';
import { ITEMS } from '../data/items';
import type { ItemId, Visual as VisualT } from '../types';
import Pic from './Pics';
import { BUILTIN_PHOTOS } from '../data/photos';

export function SayButton({ text, label = 'Vorlesen', big = false }: { text: string; label?: string; big?: boolean }) {
  if (!speechAvailable()) return null;
  return (
    <button
      type="button"
      className={`say ${big ? 'say-big' : ''}`}
      onClick={(e) => { e.stopPropagation(); speak(text); }}
      aria-label={`${label}: ${text}`}
      title={label}
    >
      🔊
    </button>
  );
}

/** Liest automatisch vor, wenn das in den Einstellungen eingeschaltet ist. */
export function useAutoRead(text: string | null | undefined, deps: unknown[] = []) {
  const auto = useProfile()?.prefs.autoRead;
  useEffect(() => {
    if (auto && text) {
      const t = setTimeout(() => speak(text), 250);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, text, ...deps]);
}

/** Bild eines Werkzeugs: Foto (wenn gewählt und vorhanden) oder 3D-Bildkarte. */
export function ItemImage({ id, size = 120, mode, showPlaceholderNote = true }: { id: ItemId; size?: number; mode?: '3d' | 'foto'; showPlaceholderNote?: boolean }) {
  const prefMode = useProfile()?.prefs.visual ?? '3d';
  const uploaded = useStore((s) => s.photos.find((p) => p.itemId === id));
  const builtin = BUILTIN_PHOTOS[id];
  // Fotos der Lehrkraft (fest eingebaut) ersetzen die Bildkarte immer – außer es wird ausdrücklich 3D verlangt.
  const m = mode ?? (builtin ? 'foto' : prefMode);
  const photoUrl = uploaded?.url ?? builtin;
  const color = useStore((s) => s.teacher.modelColors[id]);
  const src = useMemo(() => (m === 'foto' && photoUrl ? '' : snapshot(id, color)), [id, color, m, photoUrl]);
  const style: CSSProperties = { width: size * 1.33, height: size };
  if (m === 'foto' && photoUrl) {
    return <img className="item-img photo" src={photoUrl} alt={`Foto: ${ITEMS[id].name}`} style={{ ...style, objectFit: 'contain' }} draggable={false} />;
  }
  return (
    <span className="item-img-wrap" style={style}>
      <img className="item-img" src={src || placeholderURL(ITEMS[id].name)} alt={ITEMS[id].name} style={style} draggable={false} />
      {m === 'foto' && !photoUrl && showPlaceholderNote && <span className="ph-note" title="Für dieses Werkzeug wurde noch kein Foto hochgeladen.">📷 Platzhalter</span>}
    </span>
  );
}

export function Visual({ v, size = 110 }: { v: VisualT; size?: number }) {
  switch (v.kind) {
    case 'item': return ITEMS[v.id] ? <ItemImage id={v.id} size={size} /> : null;
    case 'emoji': if (typeof v.e !== 'string') return null; return <span className="emoji-visual" style={{ fontSize: size * 0.5, height: size }} aria-hidden>{v.e}</span>;
    case 'surface': return <img src={surfaceURL(v.variant)} alt={v.variant === 'smooth' ? 'glatte Holzoberfläche' : v.variant === 'rough' ? 'raue Holzoberfläche' : 'etwas raue Holzoberfläche'} style={{ width: size * 1.5, height: size, borderRadius: 10, objectFit: 'cover' }} draggable={false} />;
    case 'paper': return <img src={paperURL(v.grit)} alt={`Schleifpapier P${v.grit}`} style={{ width: size * 1.36, height: size, borderRadius: 8 }} draggable={false} />;
    case 'pic': return <Pic id={v.id} size={size} />;
  }
}

export function Modal({ children, onClose, label, wide = false }: { children: ReactNode; onClose?: () => void; label: string; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && onClose) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={label}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`}>{children}</div>
    </div>
  );
}

export function StarBurst() {
  const reduced = useProfile()?.prefs.reducedMotion;
  const stars = useMemo(() => Array.from({ length: 10 }, (_, i) => ({ a: (i / 10) * Math.PI * 2, d: 70 + Math.random() * 40 })), []);
  if (reduced) return <div className="burst-static" aria-hidden>⭐</div>;
  return (
    <div className="burst" aria-hidden>
      {stars.map((s, i) => (
        <span key={i} style={{ '--dx': `${Math.cos(s.a) * s.d}px`, '--dy': `${Math.sin(s.a) * s.d}px` } as CSSProperties}>⭐</span>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, icon }: { checked: boolean; onChange: (v: boolean) => void; label: string; icon: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className={`toggle ${checked ? 'on' : ''}`} onClick={() => onChange(!checked)}>
      <span className="toggle-icon" aria-hidden>{icon}</span>
      <span className="toggle-label">{label}</span>
      <span className="toggle-knob" aria-hidden>{checked ? 'AN' : 'AUS'}</span>
    </button>
  );
}

/** Kleiner Hook: Antippen ODER Ziehen. Ziel-Elemente tragen data-drop="…". */
export function useTapDrag(onDrop: (dragId: string, dropId: string) => void) {
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; label: ReactNode; moved: boolean } | null>(null);
  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => setDrag((d) => (d ? { ...d, x: e.clientX, y: e.clientY, moved: d.moved || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8 } : d));
    const up = (e: PointerEvent) => {
      const d = drag;
      setDrag(null);
      if (!d?.moved) return;
      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop]') as HTMLElement | null;
      if (el?.dataset.drop) onDrop(d.id, el.dataset.drop);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up, { once: true });
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }, [drag, onDrop]);
  const start = (id: string, label: ReactNode) => (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    setDrag({ id, x: e.clientX, y: e.clientY, label, moved: false });
  };
  const ghost = drag?.moved ? <div className="drag-ghost" style={{ left: drag.x, top: drag.y }}>{drag.label}</div> : null;
  return { start, ghost, dragging: drag?.moved ? drag.id : null };
}
