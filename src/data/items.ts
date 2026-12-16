import type { ItemId, SawId } from '../types';

export interface ItemInfo {
  name: string;
  /** Stufe 1: ganz kurz */
  short: string;
  /** Stufe 2/3: Beschreibung in einfacher Sprache */
  desc: string;
  category: 'saege' | 'schleifen' | 'spannen' | 'material' | 'schutz' | 'moebel';
  electric?: boolean;
  /** Standardfarbe des 3D-Modells (kann im Lehrkraft-Bereich an Fotos angepasst werden) */
  color: string;
}

export const ITEMS: Record<ItemId, ItemInfo> = {
  laubsaege: {
    name: 'Laubsäge',
    short: 'Für Kurven in dünnem Holz.',
    desc: 'Die Laubsäge hat einen großen Bügel und ein sehr dünnes Sägeblatt. Die Zähne zeigen zum Griff. Sie sägt beim Ziehen nach unten. Damit sägst du Kurven und feine Formen aus dünnem Sperrholz.',
    category: 'saege',
    color: '#1e1e1e',
  },
  feinsaege: {
    name: 'Feinsäge',
    short: 'Für gerade Schnitte.',
    desc: 'Die Feinsäge hat ein breites Blatt mit einem festen Rücken aus Metall. Der Rücken macht das Blatt steif. Sie hat feine Zähne und sägt beim Schieben. Damit sägst du gerade und saubere Schnitte, zum Beispiel an Leisten.',
    category: 'saege',
    color: '#d9b48a',
  },
  japansaege: {
    name: 'Japansäge',
    short: 'Sägt beim Ziehen.',
    desc: 'Die Japansäge hat ein sehr dünnes Blatt und einen langen, geraden Griff. Sie sägt beim Ziehen. Damit gelingen feine, gerade Schnitte.',
    category: 'saege',
    color: '#e8dcb5',
  },
  dekupiersaege: {
    name: 'Dekupiersäge',
    short: 'Elektrische Säge für Kurven. Nur mit Lehrkraft daneben.',
    desc: 'Die Dekupiersäge ist eine elektrische Maschine. Das Sägeblatt bewegt sich schnell auf und ab. Damit sägt man Kurven und Formen in dünnem Holz. In Klasse 5 und 6 nur, wenn die Lehrkraft direkt neben dir steht.',
    category: 'saege',
    electric: true,
    color: '#2e7d5b',
  },
  stichsaege: {
    name: 'Stichsäge',
    short: 'Elektrische Säge in der Hand. Nur mit Lehrkraft daneben.',
    desc: 'Die Stichsäge ist eine elektrische Säge, die man in der Hand führt. Sie sägt Kurven und gerade Schnitte in dickeren Platten. Das Werkstück muss fest eingespannt sein. In Klasse 5 und 6 nur, wenn die Lehrkraft direkt neben dir steht.',
    category: 'saege',
    electric: true,
    color: '#1f6fb2',
  },
  schleifklotz: {
    name: 'Schleifklotz',
    short: 'Hält das Schleifpapier.',
    desc: 'Um den Schleifklotz wird Schleifpapier gelegt. So schleifst du gleichmäßig und flach.',
    category: 'schleifen',
    color: '#c9a36b',
  },
  schleifpapier_grob: {
    name: 'Grobes Schleifpapier',
    short: 'Große Körner. Nimmt viel weg.',
    desc: 'Grobes Schleifpapier hat große Körner und eine kleine Zahl, zum Beispiel P80. Es trägt viel Holz ab. Damit fängst du an.',
    category: 'schleifen',
    color: '#8a5a2b',
  },
  schleifpapier_fein: {
    name: 'Feines Schleifpapier',
    short: 'Kleine Körner. Macht glatt.',
    desc: 'Feines Schleifpapier hat kleine Körner und eine große Zahl, zum Beispiel P180. Es macht die Oberfläche glatt. Damit hörst du auf.',
    category: 'schleifen',
    color: '#d8b98a',
  },
  schraubzwinge: {
    name: 'Schraubzwinge',
    short: 'Hält das Holz fest.',
    desc: 'Mit der Schraubzwinge machst du das Werkstück an der Werkbank fest. Dann wackelt nichts.',
    category: 'spannen',
    color: '#d35400',
  },
  schraubstock: {
    name: 'Schraubstock',
    short: 'Spannt das Holz ein.',
    desc: 'Der Schraubstock an der Werkbank spannt das Werkstück fest ein.',
    category: 'spannen',
    color: '#5d6d7e',
  },
  holzleiste: {
    name: 'Holzleiste',
    short: 'Langes, schmales Holz.',
    desc: 'Eine Holzleiste ist lang und schmal. Sie wird meistens gerade gekürzt.',
    category: 'material',
    color: '#deb887',
  },
  sperrholz: {
    name: 'Sperrholzplatte',
    short: 'Dünne Holzplatte.',
    desc: 'Sperrholz besteht aus dünnen, verleimten Holzschichten. Dünnes Sperrholz eignet sich für Formen mit der Laubsäge.',
    category: 'material',
    color: '#e8c99b',
  },
  holzklotz: {
    name: 'Holzklotz',
    short: 'Kleines, dickes Holzstück.',
    desc: 'Ein kleiner, dicker Holzklotz. Man kann ihn schleifen oder als Baustein nutzen.',
    category: 'material',
    color: '#c8955c',
  },
  werkbank: {
    name: 'Werkbank',
    short: 'Hier arbeitest du.',
    desc: 'An der Werkbank arbeitest du. Sie ist stabil und hat Schraubstöcke zum Einspannen.',
    category: 'moebel',
    color: '#c69c6d',
  },
  schutzbrille: {
    name: 'Schutzbrille',
    short: 'Schützt die Augen.',
    desc: 'Die Schutzbrille schützt deine Augen vor Spänen und Staub, zum Beispiel an Maschinen.',
    category: 'schutz',
    color: '#f1c40f',
  },
  handfeger: {
    name: 'Handfeger',
    short: 'Zum Aufräumen.',
    desc: 'Mit Handfeger und Schaufel entfernst du Späne und Staub. Nicht pusten!',
    category: 'schutz',
    color: '#e67e22',
  },
  laubsaegebrett: {
    name: 'Laubsägebrett',
    short: 'Brett für die Laubsäge.',
    desc: 'Das Laubsägebrett hat einen Ausschnitt. Es wird mit einer Schraubzwinge an der Werkbank festgemacht. Darauf sägst du mit der Laubsäge.',
    category: 'spannen',
    color: '#d7b27c',
  },
};

export const SAWS: SawId[] = ['laubsaege', 'feinsaege', 'japansaege', 'dekupiersaege', 'stichsaege'];

/** In welchen Stationen erscheint welches Werkzeug? (für die Fotozuordnung) */
export const ITEM_USAGE: Partial<Record<ItemId, string[]>> = {
  laubsaege: ['s1', 's2', 's3', 's4', 's5', 's7', 's15'],
  feinsaege: ['s1', 's2', 's3', 's4', 's5', 's6', 's7'],
  japansaege: ['s1', 's2', 's3', 's4', 's5', 's7'],
  dekupiersaege: ['s1', 's2', 's3', 's4', 's7', 's15'],
  stichsaege: ['s1', 's2', 's3', 's4'],
  schleifklotz: ['s5', 's11'],
  schleifpapier_grob: ['s10', 's11'],
  schleifpapier_fein: ['s10', 's11'],
  schraubzwinge: ['s5', 's6', 's7'],
  schraubstock: ['s6'],
  holzleiste: ['s3', 's6', 's7'],
  sperrholz: ['s3', 's6', 's15'],
  holzklotz: ['s6', 's11', 's15'],
  werkbank: ['s6'],
  schutzbrille: ['s7', 's14'],
  handfeger: ['s14', 's15'],
  laubsaegebrett: ['s15'],
};
