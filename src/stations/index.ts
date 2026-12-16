import type { StationComponent } from '../ui/StationShell';
import type { TaskId } from '../types';
import { Station1, Station3, Station9, Station10, Station14, BonusStation } from './choice';
import { Station2, Station4, Station5, Station6, Station8, Station12, Practice } from './interact';
import { Station7, Station11 } from './craft3d';
import { Station13 } from './safety3d';
import { Station15 } from './final';

export const STATION_COMPONENTS: Record<TaskId, StationComponent> = {
  s1: Station1, s2: Station2, s3: Station3, s4: Station4, s5: Station5,
  s6: Station6, s7: Station7, s8: Station8, s9: Station9, s10: Station10,
  s11: Station11, s12: Station12, s13: Station13, s14: Station14, s15: Station15,
  bonus: BonusStation, practice: Practice,
};
