import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  BankId, ChoiceItem, ClassResult, ItemId, Level, PhotoEntry, Prefs, Profile, StationId, StationRecord, TaskId, TeacherConfig,
} from './types';
import { FIELDS, fieldOfStation } from './data/board';
import { STATIONS, STATION_BY_ID } from './data/stations';
import { BANKS } from './data/banks';
import { AVATARS } from './data/avatars';
import { STORAGE_KEY, DEFAULT_PIN, IS_DEMO } from './edition';
import { speak, stopSpeaking } from './lib/speech';

export type Screen = 'start' | 'setup' | 'game' | 'achievements' | 'settings' | 'teacher';

export interface FindTask {
  target: ItemId;
  choices: ItemId[];
  showHint: boolean;
}

const prefersReduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const defaultPrefs = (): Prefs => ({
  autoRead: false,
  highContrast: false,
  reducedMotion: !!prefersReduced,
  view: '3d',
  visual: '3d',
  bigText: false,
});

const defaultTeacher = (): TeacherConfig => ({
  pin: DEFAULT_PIN,
  stations: {},
  sessionMinutes: 0,
  customItems: {},
  editedItems: {},
  disabledItems: [],
  modelColors: {},
  classResults: [],
});

const uid = () => Math.random().toString(36).slice(2, 10);

interface State {
  // ---- dauerhaft gespeichert (nur auf diesem Gerät) ----
  profiles: Record<string, Profile>;
  activeId: string | null;
  teacher: TeacherConfig;

  // ---- Laufzeit ----
  screen: Screen;
  activeTask: TaskId | null;
  displayPos: number;
  walking: boolean;
  rolling: boolean;
  dice: number;
  lastRoll: number | null;
  arrival: TaskId | null;
  findTask: FindTask | null;
  findClickHandler: ((id: ItemId) => void) | null;
  infoItem: ItemId | 'regeln' | 'erstehilfe' | 'notausgang' | null;
  companion: string | null;
  photos: PhotoEntry[];
  sessionStart: number;
  sessionOver: boolean;
  teacherUnlocked: boolean;
  tutorialStep: number | null;
  pendingImport: string | null;

  // ---- Aktionen ----
  go: (s: Screen) => void;
  createProfile: (avatar: number, level: Level, seat?: number) => void;
  setSeat: (seat: number | undefined) => void;
  selectProfile: (id: string) => void;
  deleteProfile: (id: string) => void;
  setLevel: (l: Level) => void;
  setPrefs: (p: Partial<Prefs>) => void;
  roll: () => void;
  walkTo: (target: number, then?: () => void) => void;
  goToNext: () => void;
  openTask: (id: TaskId) => void;
  closeTask: () => void;
  completeTask: (id: TaskId, stats: { wrong: number; hints: number; level: Level }) => void;
  dismissArrival: () => void;
  setFind: (f: FindTask | null, handler?: ((id: ItemId) => void) | null) => void;
  clickItem: (id: ItemId) => void;
  showInfo: (id: State['infoItem']) => void;
  say: (msg: string | null) => void;
  setPhotos: (p: PhotoEntry[]) => void;
  setTutorial: (n: number | null) => void;
  finishTutorial: () => void;
  // Lehrkraft
  unlockTeacher: (ok: boolean) => void;
  setPendingImport: (code: string | null) => void;
  addClassResult: (r: ClassResult) => 'neu' | 'aktualisiert' | 'aelter';
  removeClassResult: (seat: number) => void;
  updateTeacher: (fn: (t: TeacherConfig) => TeacherConfig) => void;
  resetProgress: (id?: string) => void;
  endSessionPause: () => void;
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      profiles: {},
      activeId: null,
      teacher: defaultTeacher(),

      screen: 'start',
      activeTask: null,
      displayPos: 0,
      walking: false,
      rolling: false,
      dice: 1,
      lastRoll: null,
      arrival: null,
      findTask: null,
      findClickHandler: null,
      infoItem: null,
      companion: null,
      photos: [],
      sessionStart: Date.now(),
      sessionOver: false,
      teacherUnlocked: false,
      tutorialStep: null,
      pendingImport: null,

      go: (screen) => { stopSpeaking(); set({ screen, infoItem: null }); },

      createProfile: (avatar, level, seat) => {
        const id = uid();
        const p: Profile = {
          id, avatar, level, pos: 0, records: {}, bonusStars: 0, tutorialDone: false,
          prefs: { ...defaultPrefs(), autoRead: level === 1 }, created: Date.now(), seat,
        };
        set((s) => ({ profiles: { ...s.profiles, [id]: p }, activeId: id, displayPos: 0 }));
      },
      selectProfile: (id) => set((s) => ({ activeId: id, displayPos: s.profiles[id]?.pos ?? 0 })),
      deleteProfile: (id) => set((s) => {
        const profiles = { ...s.profiles };
        delete profiles[id];
        return { profiles, activeId: s.activeId === id ? null : s.activeId };
      }),
      setSeat: (seat) => updateProfile(set, get, (p) => ({ ...p, seat })),
      setLevel: (level) => updateProfile(set, get, (p) => ({ ...p, level })),
      setPrefs: (prefs) => updateProfile(set, get, (p) => ({ ...p, prefs: { ...p.prefs, ...prefs } })),

      roll: () => {
        const s = get();
        const p = activeProfile();
        if (!p || s.rolling || s.walking || s.activeTask) return;
        const here = FIELDS[p.pos];
        if (here.station && isBlocking(here.station, p)) {
          set({ arrival: here.station });
          return;
        }
        if (p.pos >= FIELDS.length - 1) return;
        const value = 1 + Math.floor(Math.random() * 6);
        const reduced = p.prefs.reducedMotion;
        set({ rolling: true, dice: value, lastRoll: null, arrival: null });
        setTimeout(() => {
          set({ rolling: false, lastRoll: value });
          // Genau so viele Felder laufen, wie gewürfelt wurde (am Ziel ist Schluss).
          const target = Math.min(p.pos + value, FIELDS.length - 1);
          const skipped = STATIONS.filter((st) => {
            const i = fieldOfStation(st.id).index;
            return i > p.pos && i < target && isBlocking(st.id, p);
          });
          get().walkTo(target, () => {
            const landed = FIELDS[target];
            const landedOpen = landed.station && isBlocking(landed.station, p);
            if (skipped.length && !landedOpen && landed.station !== 's15') {
              get().say(`Du bist an Station ${skipped.map((st) => st.num).join(', ')} vorbeigelaufen. Die machst du später – tippe dann auf „Nächste Aufgabe“.`);
            }
          });
        }, reduced ? 250 : 1100);
      },

      walkTo: (target, then) => {
        const p = activeProfile();
        if (!p) return;
        const start = p.pos;
        if (target === start) { arrive(set, get, target); then?.(); return; }
        const dir = target > start ? 1 : -1;
        const reduced = p.prefs.reducedMotion;
        const longJump = Math.abs(target - start) > 6;
        const stepMs = reduced || longJump ? 160 : 520;
        set({ walking: true, arrival: null });
        let cur = start;
        const step = () => {
          cur += dir;
          set({ displayPos: cur });
          if (cur !== target) setTimeout(step, stepMs);
          else setTimeout(() => {
            updateProfile(set, get, (pp) => ({ ...pp, pos: target }));
            set({ walking: false });
            arrive(set, get, target);
            then?.();
          }, stepMs);
        };
        setTimeout(step, 60);
      },

      goToNext: () => {
        const p = activeProfile();
        const s = get();
        if (!p || s.walking || s.rolling) return;
        const next = nextOpenStation(p);
        if (!next) { set({ arrival: null }); get().say('Du hast alle Stationen geschafft! Du kannst jede Station noch einmal spielen.'); return; }
        const f = fieldOfStation(next);
        get().walkTo(f.index);
      },

      openTask: (id) => {
        stopSpeaking();
        set({ activeTask: id, arrival: null, companion: null, infoItem: null });
      },
      closeTask: () => {
        stopSpeaking();
        set({ activeTask: null, findTask: null, findClickHandler: null });
      },
      completeTask: (id, stats) => {
        updateProfile(set, get, (p) => {
          const old: StationRecord = p.records[id] ?? { done: false, plays: 0, wrong: 0, hints: 0, levels: [] };
          const rec: StationRecord = {
            done: true,
            plays: old.plays + 1,
            wrong: old.wrong + stats.wrong,
            hints: old.hints + stats.hints,
            levels: Array.from(new Set([...old.levels, stats.level])).sort() as Level[],
            firstDone: old.firstDone ?? Date.now(),
            lastPlayed: Date.now(),
          };
          const bonusStars = id === 'bonus' ? p.bonusStars + 1 : p.bonusStars;
          const certificate = id === 's15' ? p.certificate ?? Date.now() : p.certificate;
          return { ...p, records: { ...p.records, [id]: rec }, bonusStars, certificate };
        });
        const t = get().teacher;
        if (t.sessionMinutes > 0 && Date.now() - get().sessionStart > t.sessionMinutes * 60000) {
          set({ sessionOver: true });
        }
      },
      dismissArrival: () => set({ arrival: null }),

      setFind: (findTask, handler = null) => set({ findTask, findClickHandler: handler }),
      clickItem: (id) => {
        const s = get();
        if (s.findTask && s.findClickHandler) { s.findClickHandler(id); return; }
        if (s.activeTask || s.walking) return;
        set({ infoItem: id });
      },
      showInfo: (infoItem) => set({ infoItem }),
      say: (companion) => {
        set({ companion });
        const p = activeProfile();
        if (companion && p?.prefs.autoRead) speak(companion);
      },
      setPhotos: (photos) => set({ photos }),
      setTutorial: (tutorialStep) => set({ tutorialStep }),
      finishTutorial: () => {
        updateProfile(set, get, (p) => ({ ...p, tutorialDone: true }));
        set({ tutorialStep: null });
      },

      unlockTeacher: (ok) => set({ teacherUnlocked: ok }),
      setPendingImport: (pendingImport) => set({ pendingImport }),
      addClassResult: (r) => {
        const list = get().teacher.classResults ?? [];
        const old = list.find((x) => x.seat === r.seat);
        if (old && old.date > r.date) return 'aelter';
        const next = [...list.filter((x) => x.seat !== r.seat), r].sort((a, b) => a.seat - b.seat);
        set((s) => ({ teacher: { ...s.teacher, classResults: next } }));
        return old ? 'aktualisiert' : 'neu';
      },
      removeClassResult: (seat) => set((s) => ({ teacher: { ...s.teacher, classResults: (s.teacher.classResults ?? []).filter((x) => x.seat !== seat) } })),
      updateTeacher: (fn) => set((s) => ({ teacher: fn(s.teacher) })),
      resetProgress: (id) => set((s) => {
        const ids = id ? [id] : Object.keys(s.profiles);
        const profiles = { ...s.profiles };
        for (const pid of ids) {
          const p = profiles[pid];
          if (p) profiles[pid] = { ...p, pos: 0, records: {}, bonusStars: 0, certificate: undefined };
        }
        return { profiles, displayPos: 0 };
      }),
      endSessionPause: () => set({ sessionOver: false, sessionStart: Date.now() }),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ profiles: s.profiles, activeId: s.activeId, teacher: s.teacher }),
      // Gespeicherte Daten werden beim Laden geprüft: kaputte oder manipulierte Einträge
      // werden repariert bzw. verworfen, statt die App abstürzen zu lassen.
      merge: (persisted, current) => ({ ...current, ...sanitizeSaved(persisted) }),
      onRehydrateStorage: () => (state) => {
        if (state && state.activeId && state.profiles[state.activeId]) {
          state.displayPos = state.profiles[state.activeId].pos;
        }
      },
    }
  )
);

// ---------------- Prüfung gespeicherter Daten ----------------

// Hinweis: function-Deklarationen, weil die Prüfung schon beim Erzeugen des Stores läuft.
function isObj(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}
function clampInt(v: unknown, min: number, max: number, dflt: number) {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : dflt;
}

function sanitizeSaved(raw: unknown): Partial<State> {
  if (!isObj(raw)) return {};
  const TASK_IDS = new Set<string>([...STATIONS.map((st) => st.id), 'bonus', 'practice']);
  const out: Partial<State> = {};
  const profiles: Record<string, Profile> = {};
  if (isObj(raw.profiles)) {
    for (const [id, pr] of Object.entries(raw.profiles)) {
      if (!isObj(pr) || typeof id !== 'string' || id.length > 40) continue;
      const records: Profile['records'] = {};
      if (isObj(pr.records)) {
        for (const [k, r] of Object.entries(pr.records)) {
          if (!TASK_IDS.has(k) || !isObj(r)) continue;
          records[k as TaskId] = {
            done: r.done === true,
            plays: clampInt(r.plays, 0, 1e6, 0),
            wrong: clampInt(r.wrong, 0, 1e6, 0),
            hints: clampInt(r.hints, 0, 1e6, 0),
            levels: Array.isArray(r.levels) ? (r.levels.filter((l) => l === 1 || l === 2 || l === 3) as Level[]) : [],
            firstDone: typeof r.firstDone === 'number' ? r.firstDone : undefined,
            lastPlayed: typeof r.lastPlayed === 'number' ? r.lastPlayed : undefined,
          };
        }
      }
      const prefs = { ...defaultPrefs() };
      if (isObj(pr.prefs)) {
        for (const k of ['autoRead', 'highContrast', 'reducedMotion', 'bigText'] as const) if (typeof pr.prefs[k] === 'boolean') prefs[k] = pr.prefs[k] as boolean;
        if (pr.prefs.view === '2d' || pr.prefs.view === '3d') prefs.view = pr.prefs.view;
        if (pr.prefs.visual === 'foto' || pr.prefs.visual === '3d') prefs.visual = pr.prefs.visual;
      }
      profiles[id] = {
        id,
        avatar: clampInt(pr.avatar, 0, AVATARS.length - 1, 0),
        level: clampInt(pr.level, 1, 3, 1) as Level,
        pos: clampInt(pr.pos, 0, FIELDS.length - 1, 0),
        records,
        bonusStars: clampInt(pr.bonusStars, 0, 1e6, 0),
        tutorialDone: pr.tutorialDone === true,
        certificate: typeof pr.certificate === 'number' ? pr.certificate : undefined,
        prefs,
        created: typeof pr.created === 'number' ? pr.created : Date.now(),
        seat: typeof pr.seat === 'number' && pr.seat >= 1 && pr.seat <= 99 ? Math.round(pr.seat) : undefined,
      };
    }
  }
  out.profiles = profiles;
  out.activeId = typeof raw.activeId === 'string' && profiles[raw.activeId] ? raw.activeId : null;
  const t = defaultTeacher();
  if (isObj(raw.teacher)) {
    const r = raw.teacher;
    if (typeof r.pin === 'string' && /^\d{0,8}$/.test(r.pin)) t.pin = r.pin;
    if (typeof r.pinHash === 'string' && /^[0-9a-f]{8,128}$/.test(r.pinHash) && typeof r.pinSalt === 'string') {
      t.pinHash = r.pinHash; t.pinSalt = r.pinSalt.slice(0, 64); t.pinLen = clampInt(r.pinLen, 4, 8, 4); t.pin = '';
      t.pinIsDefault = r.pinIsDefault === true;
    }
    if (!t.pinHash && !t.pin) t.pin = DEFAULT_PIN;
    // Testversion: frühere Standard-PIN 1234 automatisch auf die neue Test-PIN umstellen
    if (IS_DEMO && ((!t.pinHash && t.pin === '1234') || (t.pinHash && t.pinIsDefault))) {
      t.pin = DEFAULT_PIN; delete t.pinHash; delete t.pinSalt; delete t.pinLen; t.pinIsDefault = false;
    }
    t.sessionMinutes = clampInt(r.sessionMinutes, 0, 180, 0);
    if (isObj(r.stations)) {
      for (const st of STATIONS) {
        const c = r.stations[st.id];
        if (isObj(c)) t.stations[st.id] = { enabled: c.enabled !== false, level: c.level === 1 || c.level === 2 || c.level === 3 ? c.level : undefined };
      }
    }
    if (Array.isArray(r.disabledItems)) t.disabledItems = r.disabledItems.filter((x): x is string => typeof x === 'string').slice(0, 500);
    if (isObj(r.modelColors)) {
      for (const [k, v] of Object.entries(r.modelColors)) if (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v)) (t.modelColors as Record<string, string>)[k] = v;
    }
    const validItem = (it: unknown): it is ChoiceItem =>
      isObj(it) && typeof it.id === 'string' && isObj(it.prompt) && Array.isArray(it.options) && it.options.length >= 2 &&
      it.options.every((o) => isObj(o) && typeof o.text === 'string' && typeof o.correct === 'boolean') &&
      it.options.some((o) => isObj(o) && o.correct === true) && Array.isArray(it.levels) && typeof it.explain === 'string';
    if (isObj(r.customItems)) {
      for (const b of ['s3', 's10', 's14'] as BankId[]) {
        const list = r.customItems[b];
        if (Array.isArray(list)) t.customItems[b] = list.filter(validItem).slice(0, 200);
      }
    }
    if (Array.isArray(r.classResults)) {
      t.classResults = r.classResults.filter((c): c is ClassResult => isObj(c) && typeof c.seat === 'number' && Array.isArray(c.stations))
        .map((c) => ({
          seat: clampInt(c.seat, 0, 99, 0), avatar: clampInt(c.avatar, 0, AVATARS.length - 1, 0), level: clampInt(c.level, 1, 3, 1) as Level,
          stations: Array.from({ length: 15 }, (_, i) => clampInt(c.stations[i], 0, 7, 0)), bonus: clampInt(c.bonus, 0, 255, 0),
          certificate: c.certificate === true, date: typeof c.date === 'number' ? c.date : 0, imported: typeof c.imported === 'number' ? c.imported : 0,
        })).slice(0, 300);
    }
    if (isObj(r.editedItems)) for (const [k, it] of Object.entries(r.editedItems)) if (validItem(it)) t.editedItems[k] = it;
  }
  out.teacher = t;
  return out;
}

// ---------------- Hilfsfunktionen ----------------

type Set = (partial: Partial<State> | ((s: State) => Partial<State>)) => void;
type Get = () => State;

function updateProfile(set: Set, get: Get, fn: (p: Profile) => Profile) {
  const id = get().activeId;
  if (!id) return;
  set((s) => (s.profiles[id] ? { profiles: { ...s.profiles, [id]: fn(s.profiles[id]) } } : {}));
}

function arrive(set: Set, get: Get, index: number) {
  const p = activeProfile();
  if (!p) return;
  const f = FIELDS[index];
  if (f.station) {
    if (!isEnabled(f.station)) return;
    if (f.station === 's15' && goalLocked(p)) {
      const open = STATIONS.filter((st) => st.id !== 's15' && isBlocking(st.id, p)).map((st) => st.num);
      get().say(`Fast am Ziel! Die Profi-Mission öffnet sich, wenn alle Stationen geschafft sind. Es fehlen noch: Station ${open.join(', ')}.`);
      return;
    }
    set({ arrival: f.station });
    const meta = STATION_BY_ID[f.station];
    const done = p.records[f.station]?.done;
    get().say(done ? `Station ${meta.num}: ${meta.title} Du hast sie schon geschafft. Willst du sie noch einmal spielen?` : `Station ${meta.num}: ${meta.title}`);
  } else if (f.bonus) {
    set({ arrival: 'bonus' });
    get().say('Bonusfeld! Hier gibt es eine Extra-Aufgabe für einen Extra-Stern.');
  }
}

export function activeProfile(): Profile | null {
  const s = useStore.getState();
  return s.activeId ? s.profiles[s.activeId] ?? null : null;
}

export function useProfile(): Profile | null {
  return useStore((s) => (s.activeId ? s.profiles[s.activeId] ?? null : null));
}

export function isEnabled(id: StationId): boolean {
  return useStore.getState().teacher.stations[id]?.enabled !== false;
}

export function isBlocking(id: StationId, p: Profile): boolean {
  return isEnabled(id) && !p.records[id]?.done;
}

/** Das Ziel (Station 15) bleibt zu, solange eine andere Pflichtstation offen ist. */
export function goalLocked(p: Profile): boolean {
  return STATIONS.some((st) => st.id !== 's15' && isBlocking(st.id, p));
}

export function nextOpenStation(p: Profile): StationId | null {
  for (const st of STATIONS) if (isBlocking(st.id, p)) return st.id;
  return null;
}

/** Stufe einer Station: Lehrkraft-Vorgabe hat Vorrang vor der gewählten Stufe. */
export function levelFor(id: TaskId, p: Profile): Level {
  if (id !== 'bonus' && id !== 'practice') {
    const o = useStore.getState().teacher.stations[id]?.level;
    if (o) return o;
  }
  return p.level;
}

export function bankItems(bank: BankId, level?: Level): ChoiceItem[] {
  const t = useStore.getState().teacher;
  const base = BANKS[bank].map((it) => t.editedItems[it.id] ?? it);
  const all = [...base, ...(t.customItems[bank] ?? [])].filter((it) => !t.disabledItems.includes(it.id));
  return level ? all.filter((it) => it.levels.includes(level)) : all;
}

export function photoFor(item: ItemId): PhotoEntry | undefined {
  return useStore.getState().photos.find((p) => p.itemId === item);
}

export function usePhoto(item: ItemId): PhotoEntry | undefined {
  return useStore((s) => s.photos.find((p) => p.itemId === item));
}

export function countStars(p: Profile): number {
  return STATIONS.filter((s) => p.records[s.id]?.done).length + p.bonusStars;
}

export function chips(p: Profile) {
  const done = (ids: string[]) => ids.every((id) => p.records[id as StationId]?.done || !isEnabled(id as StationId));
  return [
    { id: 'saege', name: 'Säge-Chip', icon: '🪚', earned: done(['s1', 's2', 's3', 's4', 's5']) },
    { id: 'werk', name: 'Werkbank-Chip', icon: '🗜️', earned: done(['s6', 's7', 's8']) },
    { id: 'schleif', name: 'Schleif-Chip', icon: '✨', earned: done(['s9', 's10', 's11', 's12']) },
    { id: 'sicher', name: 'Sicherheits-Chip', icon: '🛡️', earned: done(['s13', 's14']) },
    { id: 'profi', name: 'Profi-Chip', icon: '🏆', earned: !!p.records.s15?.done },
  ];
}
