export type Level = 1 | 2 | 3;

export type SawId = 'laubsaege' | 'feinsaege' | 'japansaege' | 'dekupiersaege' | 'stichsaege';

export type ItemId =
  | SawId
  | 'schleifklotz'
  | 'schleifpapier_grob'
  | 'schleifpapier_fein'
  | 'schraubzwinge'
  | 'schraubstock'
  | 'holzleiste'
  | 'sperrholz'
  | 'holzklotz'
  | 'werkbank'
  | 'schutzbrille'
  | 'handfeger'
  | 'laubsaegebrett';

export type FieldType = 'start' | 'saege' | 'werkstueck' | 'schleif' | 'sicherheit' | 'bonus' | 'ziel';

export type StationId =
  | 's1' | 's2' | 's3' | 's4' | 's5' | 's6' | 's7' | 's8'
  | 's9' | 's10' | 's11' | 's12' | 's13' | 's14' | 's15';

export type TaskId = StationId | 'bonus' | 'practice';

export type Competence = 'erkennen' | 'auswaehlen' | 'saegen' | 'schleifen' | 'sicherheit';

/** Was in einer Antwort-Karte gezeigt wird. */
export type Visual =
  | { kind: 'item'; id: ItemId }
  | { kind: 'emoji'; e: string }
  | { kind: 'surface'; variant: 'rough' | 'medium' | 'smooth' }
  | { kind: 'paper'; grit: number }
  | { kind: 'pic'; id: PicId };

export type PicId =
  | 'hand-safe' | 'hand-unsafe'
  | 'cut-straight' | 'cut-curve' | 'cut-fine'
  | 'grob-fein' | 'fein-grob' | 'nur-grob'
  | 'board-clamped' | 'board-loose';

export interface ChoiceOption {
  id: string;
  text: string;
  visual?: Visual;
  correct: boolean;
  /** Kurze Rückmeldung, wenn genau diese Antwort gewählt wird. */
  feedback?: string;
}

export interface ChoiceItem {
  id: string;
  /** Auf welchen Stufen erscheint die Aufgabe? */
  levels: Level[];
  /** Arbeitsauftrag je Stufe (Stufe 1 sehr kurz). */
  prompt: { 1: string; 2: string; 3: string };
  visual?: Visual;
  options: ChoiceOption[];
  /** Erklärung, die nach der Lösung gezeigt wird. */
  explain: string;
  /** Stufe 3: Begründung auswählen. */
  reason?: { prompt: string; options: { text: string; correct: boolean }[] };
  custom?: boolean;
}

export type BankId = 's3' | 's10' | 's14';

export interface Prefs {
  autoRead: boolean;
  highContrast: boolean;
  reducedMotion: boolean;
  view: '3d' | '2d';
  visual: '3d' | 'foto';
  bigText: boolean;
}

export interface StationRecord {
  done: boolean;
  plays: number;
  wrong: number;
  hints: number;
  levels: Level[];
  firstDone?: number;
  lastPlayed?: number;
}

export interface Profile {
  id: string;
  avatar: number;
  level: Level;
  pos: number;
  records: Partial<Record<TaskId, StationRecord>>;
  bonusStars: number;
  tutorialDone: boolean;
  certificate?: number;
  prefs: Prefs;
  created: number;
  /** Nummer, die die Lehrkraft vergibt (Pseudonym, kein Name). */
  seat?: number;
}

/** Ein Lernstand, den die Lehrkraft per Lernstand-Code eingelesen hat. */
export interface ClassResult {
  seat: number;
  avatar: number;
  level: Level;
  /** je Station (1–15) Bitmaske der geschafften Stufen: 1 = Entdecker, 2 = Handwerker, 4 = Profi */
  stations: number[];
  bonus: number;
  certificate: boolean;
  /** Stand vom (Zeitpunkt auf dem Schülergerät) */
  date: number;
  imported: number;
}

export interface TeacherConfig {
  /** nur noch für die Erst-PIN 1234; danach leer */
  pin: string;
  pinHash?: string;
  pinSalt?: string;
  pinLen?: number;
  pinIsDefault?: boolean;
  stations: Partial<Record<StationId, { enabled: boolean; level?: Level }>>;
  sessionMinutes: number;
  customItems: Partial<Record<BankId, ChoiceItem[]>>;
  editedItems: Record<string, ChoiceItem>;
  disabledItems: string[];
  modelColors: Partial<Record<ItemId, string>>;
  classResults: ClassResult[];
}

export interface PhotoEntry {
  id: string;
  itemId: ItemId | 'none';
  name: string;
  url: string;
  created: number;
}
