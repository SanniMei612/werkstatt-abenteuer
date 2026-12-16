import type { Competence, FieldType, Level, StationId } from '../types';

export interface StationMeta {
  id: StationId;
  num: number;
  title: string;
  icon: string;
  field: FieldType;
  area: 'A' | 'B' | 'C' | 'D' | 'Z';
  competence: Competence;
  goal: string;
  hint: Record<Level, string>;
}

export const STATIONS: StationMeta[] = [
  {
    id: 's1', num: 1, title: 'Welche Säge ist das?', icon: '🪚', field: 'saege', area: 'A', competence: 'erkennen',
    goal: 'Sägen erkennen und benennen',
    hint: {
      1: 'Schau genau hin. Welches Bild ist gleich?',
      2: 'Achte auf den Bügel, den Rücken und den Griff.',
      3: 'Bügel = Laubsäge. Metallrücken = Feinsäge. Langer gerader Griff = Japansäge. Elektrisch: Dekupiersäge (steht auf dem Tisch) und Stichsäge (in der Hand).',
    },
  },
  {
    id: 's2', num: 2, title: 'Finde die Säge!', icon: '🔎', field: 'saege', area: 'A', competence: 'erkennen',
    goal: 'Sägen im Werkraum wiederfinden',
    hint: {
      1: 'Die Sägen hängen an der Werkzeugwand. Die richtige Säge leuchtet jetzt.',
      2: 'Schau an die Werkzeugwand hinten links. Die richtige Säge leuchtet jetzt.',
      3: 'Handsägen hängen an der Wand. Elektrische Sägen stehen an ihren eigenen Arbeitsplätzen rechts.',
    },
  },
  {
    id: 's3', num: 3, title: 'Welche Säge passt?', icon: '🪵', field: 'werkstueck', area: 'A', competence: 'auswaehlen',
    goal: 'Eine passende Säge für ein Werkstück auswählen',
    hint: {
      1: 'Gerade = Feinsäge. Kurve = Laubsäge.',
      2: 'Gerade Schnitte: Feinsäge oder Japansäge. Kurven in dünnem Holz: Laubsäge.',
      3: 'Überlege: Ist der Schnitt gerade oder rund? Ist das Holz dünn oder dick? Ist eine Maschine nötig?',
    },
  },
  {
    id: 's4', num: 4, title: 'Sägen vergleichen', icon: '⚖️', field: 'saege', area: 'A', competence: 'erkennen',
    goal: 'Unterschiede zwischen Sägen beschreiben',
    hint: {
      1: 'Schau auf das Bild auf der Karte. Welche Säge sieht so aus?',
      2: 'Tippe zuerst auf eine Eigenschaft. Dann tippe auf die passende Säge.',
      3: 'Manche Eigenschaften passen zu beiden Sägen. Dann wähle „beide“.',
    },
  },
  {
    id: 's5', num: 5, title: 'Das Werkzeugregal', icon: '🧰', field: 'werkstueck', area: 'A', competence: 'erkennen',
    goal: 'Werkzeuge erkennen und ordentlich aufräumen',
    hint: {
      1: 'Tippe auf ein Werkzeug. Dann tippe auf den Platz mit dem gleichen Bild.',
      2: 'Werkzeug antippen, dann den passenden Platz antippen. Du kannst auch ziehen.',
      3: 'Lies die Namen an den Plätzen. Ordnung im Regal ist auch Sicherheit.',
    },
  },
  {
    id: 's6', num: 6, title: 'Arbeitsplatz vorbereiten', icon: '🧹', field: 'werkstueck', area: 'B', competence: 'saegen',
    goal: 'Den Arbeitsplatz sicher vorbereiten',
    hint: {
      1: 'Erst aufräumen. Dann Holz. Dann festmachen. Dann Säge.',
      2: 'Auf der Werkbank liegt nur, was du brauchst. Das Holz wird festgemacht – nie nur mit der Hand halten.',
      3: 'Freier Arbeitsplatz → Werkstück wählen → mit Schraubzwinge oder Schraubstock sichern → passende Säge wählen.',
    },
  },
  {
    id: 's7', num: 7, title: 'Virtuelles Sägen', icon: '🪚', field: 'saege', area: 'B', competence: 'saegen',
    goal: 'Gleichmäßig und sicher sägen',
    hint: {
      1: 'Tippe immer wieder auf den großen Knopf. Oder wische hin und her.',
      2: 'Die Japansäge schneidet beim Ziehen. Ziehe die Säge zu dir.',
      3: 'Ruhig und gleichmäßig sägen. Die freie Hand bleibt weit weg vom Sägeblatt.',
    },
  },
  {
    id: 's8', num: 8, title: 'Arbeitsschritte beim Sägen', icon: '🔢', field: 'werkstueck', area: 'B', competence: 'saegen',
    goal: 'Die Arbeitsschritte beim Sägen ordnen',
    hint: {
      1: 'Zuerst messen. Am Ende die Kanten glätten.',
      2: 'Messen → festmachen → Säge wählen → sägen → Kanten nachbearbeiten.',
      3: 'Ein Schritt gehört nicht in einen sicheren Ablauf. Lege ihn in die Kiste „Gehört nicht dazu“.',
    },
  },
  {
    id: 's9', num: 9, title: 'Rau oder glatt?', icon: '✨', field: 'schleif', area: 'C', competence: 'schleifen',
    goal: 'Raue und glatte Oberflächen unterscheiden',
    hint: {
      1: 'Rau hat Fasern und Splitter. Glatt sieht gleichmäßig aus.',
      2: 'Tippe auf die Lupe. Dann siehst du die Fasern besser.',
      3: 'Achte auf abstehende Fasern, Kratzer und Splitter.',
    },
  },
  {
    id: 's10', num: 10, title: 'Grob oder fein?', icon: '📄', field: 'schleif', area: 'C', competence: 'schleifen',
    goal: 'Grobes und feines Schleifpapier unterscheiden',
    hint: {
      1: 'Grob = große Körner. Fein = kleine Körner.',
      2: 'Kleine Zahl (P80) = grob. Große Zahl (P180) = fein.',
      3: 'Grob trägt viel Holz ab. Fein macht die Oberfläche glatt. Immer von grob nach fein.',
    },
  },
  {
    id: 's11', num: 11, title: 'Schleife das Holz!', icon: '🧽', field: 'schleif', area: 'C', competence: 'schleifen',
    goal: 'In Faserrichtung von grob nach fein schleifen',
    hint: {
      1: 'Wische über das Holz. Oder tippe auf den Knopf „Schleifen“.',
      2: 'Schleife entlang der Linien im Holz (Faserrichtung). Erst grob, dann fein.',
      3: 'In Faserrichtung schleifen. Quer zur Faser gibt es Kratzer. Von grober zu feiner Körnung wechseln.',
    },
  },
  {
    id: 's12', num: 12, title: 'Schritte beim Schleifen', icon: '🔢', field: 'schleif', area: 'C', competence: 'schleifen',
    goal: 'Die Schritte beim Schleifen ordnen',
    hint: {
      1: 'Zuerst festmachen. Am Ende aufräumen.',
      2: 'Festmachen → grob → fein → kontrollieren → aufräumen.',
      3: 'Ein Schritt ist unsicher. Er gehört nicht dazu.',
    },
  },
  {
    id: 's13', num: 13, title: 'Entdecke die Gefahren', icon: '⚠️', field: 'sicherheit', area: 'D', competence: 'sicherheit',
    goal: 'Gefährliche Situationen erkennen',
    hint: {
      1: 'Die Gefahren blinken jetzt. Tippe darauf.',
      2: 'Schau auf den Boden, auf die Haare, auf die Hände und auf die Maschinen.',
      3: 'Suche: Stolperfallen, lose Werkstücke, kaputtes Werkzeug, Hände am Blatt, Staub, Maschinen ohne Einweisung.',
    },
  },
  {
    id: 's14', num: 14, title: 'Was ist richtig?', icon: '🛡️', field: 'sicherheit', area: 'D', competence: 'sicherheit',
    goal: 'Sicher handeln in Alltagssituationen',
    hint: {
      1: 'Was ist sicher? Wann ist die Lehrkraft dabei?',
      2: 'Bei Problemen: Lehrkraft holen. Nichts selbst reparieren.',
      3: 'Die sichere Lösung schützt dich und andere. Maschinen nur mit Einweisung und mit Lehrkraft direkt daneben.',
    },
  },
  {
    id: 's15', num: 15, title: 'Der Werkstatt-Profi', icon: '🏆', field: 'ziel', area: 'Z', competence: 'sicherheit',
    goal: 'Alles zusammen: einen Holzanhänger herstellen',
    hint: {
      1: 'Denk an alles, was du gelernt hast.',
      2: 'Kurven in dünnem Holz → Laubsäge. Erst grob, dann fein schleifen.',
      3: 'Holz und Werkzeug passend wählen, sicher vorbereiten, sicher sägen, grob → fein schleifen, kontrollieren und aufräumen.',
    },
  },
];

export const STATION_BY_ID = Object.fromEntries(STATIONS.map((s) => [s.id, s])) as Record<StationId, StationMeta>;

export const COMPETENCES: Record<Competence, { name: string; icon: string }> = {
  erkennen: { name: 'Sägen erkennen und benennen', icon: '🔍' },
  auswaehlen: { name: 'Passende Säge auswählen', icon: '🎯' },
  saegen: { name: 'Arbeitsschritte beim Sägen', icon: '🪚' },
  schleifen: { name: 'Schleifen (grob/fein, Reihenfolge)', icon: '✨' },
  sicherheit: { name: 'Sicherheit im Werkraum', icon: '🛡️' },
};

export const LEVEL_INFO: Record<Level, { name: string; icon: string; desc: string; color: string }> = {
  1: { name: 'Entdecker', icon: '🔍', desc: 'Bilder, 2 Antworten, viel Hilfe', color: '#27ae60' },
  2: { name: 'Handwerker', icon: '🔨', desc: 'Bilder und kurze Sätze, 3 Antworten', color: '#2980b9' },
  3: { name: 'Werkstatt-Profi', icon: '🏅', desc: 'Begründen, vergleichen, Fehler finden', color: '#8e44ad' },
};

export const FIELD_INFO: Record<FieldType, { name: string; icon: string; color: string }> = {
  start: { name: 'Start', icon: '🚪', color: '#7f8c8d' },
  saege: { name: 'Sägefeld', icon: '🪚', color: '#e67e22' },
  werkstueck: { name: 'Werkstückfeld', icon: '🪵', color: '#a0522d' },
  schleif: { name: 'Schleiffeld', icon: '✨', color: '#d4ac0d' },
  sicherheit: { name: 'Sicherheitsfeld', icon: '🛡️', color: '#2471a3' },
  bonus: { name: 'Bonusfeld', icon: '⭐', color: '#8e44ad' },
  ziel: { name: 'Zielfeld', icon: '🏆', color: '#c0392b' },
};
