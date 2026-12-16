import { FIELDS } from '../data/board';
import { FIELD_INFO, STATION_BY_ID } from '../data/stations';
import { AVATARS } from '../data/avatars';
import { useStore, useProfile, isEnabled, nextOpenStation } from '../store';
import { canVisit, visitField } from '../game';

const X = (x: number) => (x + 10) * 50;
const Y = (z: number) => (z + 7) * 50;

const FURNITURE: { x: number; z: number; w: number; d: number; label: string; color: string }[] = [
  { x: -4.5, z: -6.7, w: 6.2, d: 0.6, label: 'Werkzeugwand', color: '#5b7f95' },
  { x: -0.1, z: -6.75, w: 1.8, d: 0.4, label: 'Holz', color: '#7b5a3a' },
  { x: 2.6, z: -6.6, w: 1.6, d: 0.6, label: 'Material', color: '#a9744f' },
  { x: -4.1, z: -0.6, w: 2.2, d: 0.85, label: 'Werkbank', color: '#c69c6d' },
  { x: 0.2, z: -0.6, w: 2.2, d: 0.85, label: 'Werkbank', color: '#c69c6d' },
  { x: 5.8, z: -5.8, w: 1.3, d: 0.8, label: 'Dekupiersäge', color: '#2e7d5b' },
  { x: 9.0, z: -3.0, w: 0.8, d: 1.8, label: 'Stichsäge', color: '#1f6fb2' },
  { x: 4.3, z: 2.2, w: 1.65, d: 0.85, label: 'Schleifplatz', color: '#d4ac0d' },
  { x: -9.6, z: -3.6, w: 0.5, d: 1.8, label: 'Schutz', color: '#2471a3' },
  { x: -9.9, z: 0.6, w: 0.15, d: 2.6, label: 'Regeln', color: '#24543d' },
  { x: 9.85, z: 3.0, w: 0.25, d: 0.8, label: '+', color: '#138a4c' },
];

export default function Map2D({ onPicked, compact = false }: { onPicked?: () => void; compact?: boolean }) {
  const p = useProfile();
  const displayPos = useStore((s) => s.displayPos);
  if (!p) return null;
  const next = nextOpenStation(p);
  const fig = FIELDS[displayPos];
  const a = AVATARS[p.avatar];
  return (
    <svg className={`map2d ${compact ? 'compact' : ''}`} viewBox="0 0 1000 700" role="group" aria-label="Spielplan von oben">
      <rect x={0} y={0} width={1000} height={700} rx={16} fill="#e9e2d4" stroke="#8d7b68" strokeWidth={8} />
      <rect x={0} y={Y(5.2) - 30} width={14} height={60} fill="#8e5b34" />
      <text x={22} y={Y(5.2) + 6} fontSize={18} fill="#555">Eingang</text>
      <rect x={986} y={Y(5.5) - 30} width={14} height={60} fill="#138a4c" />
      <text x={900} y={Y(6.35) + 28} fontSize={18} fill="#138a4c" fontWeight={700}>Notausgang ➜</text>
      <rect x={X(-6)} y={Y(6.35) - 6} width={X(9.6) - X(-6)} height={12} fill="#18a558" opacity={0.6} />
      {FURNITURE.map((f, i) => (
        <g key={i}>
          <rect x={X(f.x - f.w / 2)} y={Y(f.z - f.d / 2)} width={f.w * 50} height={f.d * 50} rx={4} fill={f.color} opacity={0.85} />
          <text x={X(f.x)} y={Y(f.z) + (f.d * 50 > 30 ? 6 : -f.d * 25 - 6)} fontSize={16} textAnchor="middle" fill={f.d * 50 > 30 ? '#fff' : '#333'} fontWeight={700}>{f.label}</text>
        </g>
      ))}
      <polyline points={FIELDS.map((f) => `${X(f.x)},${Y(f.z)}`).join(' ')} fill="none" stroke="#f7e9c8" strokeWidth={26} strokeLinejoin="round" strokeLinecap="round" />
      {FIELDS.map((f) => {
        const info = FIELD_INFO[f.type];
        const st = f.station ? STATION_BY_ID[f.station] : null;
        const done = f.station ? !!p.records[f.station]?.done : false;
        const enabled = f.station ? isEnabled(f.station) : true;
        const locked = !canVisit(p, f.index);
        const isNext = f.station && f.station === next;
        const label = st ? `Station ${st.num}: ${st.title}${done ? ', geschafft' : locked ? ', noch gesperrt' : isNext ? ', nächste Aufgabe' : ''}` : info.name;
        return (
          <g
            key={f.index}
            className={`map-field ${locked ? 'locked' : ''}`}
            transform={`translate(${X(f.x)} ${Y(f.z)})`}
            role="button"
            tabIndex={locked ? -1 : 0}
            aria-label={label}
            onClick={() => { if (!locked) { visitField(f.index); onPicked?.(); } else visitField(f.index); }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); visitField(f.index); onPicked?.(); } }}
          >
            {isNext && <circle r={44} fill="none" stroke="#ffd400" strokeWidth={8} className="pulse-ring" />}
            <circle r={34} fill={enabled ? info.color : '#bdc3c7'} stroke="#fff" strokeWidth={5} />
            <text y={10} fontSize={30} textAnchor="middle">{info.icon}</text>
            {st && <text x={24} y={-20} fontSize={18} fontWeight={800} fill="#fff" stroke="#333" strokeWidth={4} paintOrder="stroke" textAnchor="middle">{st.num}</text>}
            {done && <text x={-26} y={-18} fontSize={22}>✅</text>}
            {locked && f.station && <text x={-26} y={-18} fontSize={18}>🔒</text>}
          </g>
        );
      })}
      <g className="map-figure" style={{ transform: `translate(${X(fig.x) + 18}px, ${Y(fig.z) - 30}px)` }} aria-label="Deine Spielfigur">
        <circle r={26} fill={a.color} stroke="#fff" strokeWidth={5} />
        <text y={10} fontSize={30} textAnchor="middle">{a.emoji}</text>
      </g>
    </svg>
  );
}
