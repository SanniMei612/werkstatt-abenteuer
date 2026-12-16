export interface Avatar { emoji: string; color: string; name: string }

export const AVATARS: Avatar[] = [
  { emoji: '🦊', color: '#e67e22', name: 'Fuchs' },
  { emoji: '🦉', color: '#8e44ad', name: 'Eule' },
  { emoji: '🐻', color: '#a0522d', name: 'Bär' },
  { emoji: '🐢', color: '#27ae60', name: 'Schildkröte' },
  { emoji: '🐬', color: '#2980b9', name: 'Delfin' },
  { emoji: '🦁', color: '#d4ac0d', name: 'Löwe' },
  { emoji: '🐼', color: '#566573', name: 'Panda' },
  { emoji: '🦄', color: '#d35490', name: 'Einhorn' },
  { emoji: '🦀', color: '#d64541', name: 'Krebs' },
  { emoji: '🐂', color: '#7b4a2a', name: 'Stier' },
  { emoji: '🐱', color: '#e08e0b', name: 'Katze' },
  { emoji: '🐶', color: '#9a6b4f', name: 'Hund' },
];

/** Positionen wichtiger Gegenstände im Werkraum (für Kamera und Suchaufgaben). */
export const ITEM_POS: Record<string, [number, number, number]> = {
  laubsaege: [-6.6, 1.65, -6.85],
  feinsaege: [-5.2, 1.85, -6.85],
  japansaege: [-3.6, 1.9, -6.85],
  schraubzwinge: [-2.2, 1.8, -6.85],
  dekupiersaege: [5.8, 1.2, -5.8],
  stichsaege: [9.0, 1.1, -3.0],
  schleifklotz: [4.2, 1.0, 2.2],
};
