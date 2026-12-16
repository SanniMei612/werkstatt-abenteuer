import { FIELDS, fieldOfStation } from './data/board';
import { STATION_BY_ID } from './data/stations';
import { activeProfile, nextOpenStation, useStore } from './store';
import type { Profile, TaskId } from './types';
import { IS_DEMO } from './edition';

/** Darf ein Feld direkt angesteuert werden? (erledigte Felder und die nächste offene Station) */
export function canVisit(p: Profile, idx: number): boolean {
  if (IS_DEMO) return true; // Testversion: alle Stationen frei
  if (idx <= p.pos) return true;
  const next = nextOpenStation(p);
  const limit = next ? fieldOfStation(next).index : FIELDS.length - 1;
  return idx <= limit;
}

export function visitField(idx: number, openAfter = false) {
  const p = activeProfile();
  const s = useStore.getState();
  if (!p || s.walking || s.rolling) return;
  if (!canVisit(p, idx)) {
    s.say('Diese Station ist noch zu. Erst kommen die Stationen davor.');
    return;
  }
  s.walkTo(idx, () => {
    const f = FIELDS[idx];
    if (openAfter && f.station) useStore.getState().openTask(f.station);
  });
}

export function taskTitle(id: TaskId) {
  if (id === 'bonus') return { title: 'Bonus-Aufgabe', icon: '⭐' };
  if (id === 'practice') return { title: 'Übungsaufgabe', icon: '👋' };
  const st = STATION_BY_ID[id];
  return { title: st.title, icon: st.icon };
}
