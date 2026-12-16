import type { PicId } from '../types';

// Einfache, klare Illustrationen für Situationen, die sich schwer als 3D-Werkzeug zeigen lassen.

const Wood = ({ x = 20, y = 70, w = 160, h = 40, fill = '#e2bf8a' }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} rx={3} fill={fill} stroke="#a8763e" strokeWidth={2} />
    {[0.25, 0.5, 0.75].map((t) => (
      <path key={t} d={`M${x + 4} ${y + h * t} Q ${x + w / 2} ${y + h * t + 4} ${x + w - 4} ${y + h * t}`} stroke="#b88b55" strokeWidth={1.2} fill="none" opacity={0.7} />
    ))}
  </g>
);

const Hand = ({ x, y, color = '#f1c27d' }: { x: number; y: number; color?: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-14} y={-6} width={28} height={24} rx={10} fill={color} stroke="#c68642" strokeWidth={2} />
    {[-10, -3, 4, 11].map((dx) => <rect key={dx} x={dx - 3} y={-20} width={6} height={18} rx={3} fill={color} stroke="#c68642" strokeWidth={1.5} />)}
  </g>
);

const Clamp = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-4} y={-30} width={8} height={70} fill="#9aa5ad" />
    <rect x={-4} y={-30} width={30} height={9} fill="#566573" />
    <rect x={-4} y={30} width={30} height={9} fill="#566573" />
    <rect x={16} y={39} width={8} height={22} rx={3} fill="#d35400" />
  </g>
);

export default function Pic({ id, size = 120 }: { id: PicId; size?: number }) {
  const common = { width: size * 1.6, height: size, viewBox: '0 0 200 125', role: 'img' as const };
  switch (id) {
    case 'hand-safe':
    case 'hand-unsafe': {
      const safe = id === 'hand-safe';
      return (
        <svg {...common} aria-label={safe ? 'Hand weit weg vom Sägeblatt' : 'Hand direkt vor dem Sägeblatt'}>
          <rect x={0} y={95} width={200} height={30} fill="#c69c6d" />
          <Wood x={20} y={60} w={160} h={35} />
          <line x1={120} y1={60} x2={120} y2={95} stroke="#c0392b" strokeWidth={2} strokeDasharray="4 3" />
          {/* Säge */}
          <rect x={104} y={10} width={60} height={50} fill="#cfd8dc" stroke="#607d8b" strokeWidth={2} transform="rotate(-8 120 40)" />
          <rect x={160} y={2} width={30} height={22} rx={6} fill="#8d5524" transform="rotate(-8 120 40)" />
          <Hand x={safe ? 40 : 128} y={58} />
          <text x={100} y={121} textAnchor="middle" fontSize={22}>{safe ? '✅' : '⛔'}</text>
        </svg>
      );
    }
    case 'cut-straight':
      return (
        <svg {...common} aria-label="Gerader Schnitt an einer Leiste">
          <Wood x={10} y={45} w={180} h={36} />
          <line x1={120} y1={38} x2={120} y2={88} stroke="#c0392b" strokeWidth={3} strokeDasharray="6 4" />
          <text x={100} y={115} textAnchor="middle" fontSize={16} fill="#333" fontWeight={700}>gerade ✂</text>
        </svg>
      );
    case 'cut-curve':
      return (
        <svg {...common} aria-label="Geschwungene Linie in dicker Platte">
          <rect x={20} y={20} width={160} height={80} rx={4} fill="#d6a873" stroke="#8a5a33" strokeWidth={6} />
          <path d="M30 80 C 70 20, 120 110, 170 40" stroke="#c0392b" strokeWidth={3} strokeDasharray="6 4" fill="none" />
          <text x={100} y={122} textAnchor="middle" fontSize={14} fill="#333" fontWeight={700}>dicke Platte, Kurve</text>
        </svg>
      );
    case 'cut-fine':
      return (
        <svg {...common} aria-label="Feine Form in dünnem Sperrholz">
          <rect x={20} y={20} width={160} height={80} rx={4} fill="#ecd3a8" stroke="#b88b55" strokeWidth={2} />
          <path d="M100 92 C 40 60, 60 25, 100 45 C 140 25, 160 60, 100 92 Z" stroke="#c0392b" strokeWidth={3} strokeDasharray="5 4" fill="none" />
          <text x={100} y={122} textAnchor="middle" fontSize={14} fill="#333" fontWeight={700}>dünnes Sperrholz, Form</text>
        </svg>
      );
    case 'board-clamped':
    case 'board-loose': {
      const ok = id === 'board-clamped';
      return (
        <svg {...common} aria-label={ok ? 'Werkstück mit Zwinge befestigt' : 'Werkstück liegt lose'}>
          <rect x={0} y={80} width={200} height={45} fill="#c69c6d" />
          <g transform={ok ? '' : 'rotate(-6 100 70)'}>
            <Wood x={30} y={60} w={140} h={20} />
          </g>
          {ok && <Clamp x={60} y={70} />}
          {!ok && <text x={175} y={50} fontSize={26}>〰️</text>}
          <text x={100} y={120} textAnchor="middle" fontSize={22}>{ok ? '✅' : '⚠️'}</text>
        </svg>
      );
    }
    case 'grob-fein':
    case 'fein-grob':
    case 'nur-grob': {
      const seq = id === 'grob-fein' ? [80, 180] : id === 'fein-grob' ? [180, 80] : [80];
      return (
        <svg {...common} aria-label={seq.map((g) => (g < 120 ? 'grob' : 'fein')).join(' dann ')}>
          {seq.map((g, i) => (
            <g key={i} transform={`translate(${seq.length === 1 ? 70 : 20 + i * 100} 20)`}>
              <rect width={60} height={60} rx={6} fill={g < 120 ? '#7b4f2c' : '#c89f6c'} />
              {Array.from({ length: g < 120 ? 25 : 90 }).map((_, k) => (
                <circle key={k} cx={(k * 37) % 56 + 2} cy={(k * 53) % 56 + 2} r={g < 120 ? 3.5 : 1.3} fill="#e8d5b5" opacity={0.8} />
              ))}
              <text x={30} y={82} textAnchor="middle" fontSize={15} fontWeight={700} fill="#333">{g < 120 ? 'grob' : 'fein'}</text>
            </g>
          ))}
          {seq.length > 1 && <text x={100} y={58} textAnchor="middle" fontSize={26}>➜</text>}
        </svg>
      );
    }
  }
}
