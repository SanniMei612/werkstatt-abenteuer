import { useEffect } from 'react';
import { useStore, useProfile, levelFor } from './store';
import { STATION_BY_ID } from './data/stations';
import { STATION_COMPONENTS } from './stations';
import type { Level, StationId } from './types';
import World from './three/World';
import StationShell from './ui/StationShell';
import { StartScreen, SetupScreen, SettingsScreen } from './ui/Screens';
import { Hud, ArrivalCard, Companion, Tutorial, InfoCard, SessionPause } from './ui/Hud';
import Achievements from './ui/Achievements';
import Teacher from './ui/Teacher';
import Map2D from './ui/Map2D';
import { loadPhotos } from './lib/photos';
import { taskTitle } from './game';

const EXTRA_HINT: Record<'bonus' | 'practice', Record<Level, string>> = {
  bonus: { 1: 'Schau genau. Was ist sicher?', 2: 'Lies genau. Was ist sicher und passt?', 3: 'Denke an alle Regeln aus dem Werkraum.' },
  practice: { 1: 'Tippe auf den großen Stern.', 2: 'Tippe auf den großen Stern.', 3: 'Tippe auf den großen Stern.' },
};

export default function App() {
  const screen = useStore((s) => s.screen);
  const activeTask = useStore((s) => s.activeTask);
  const tutorialStep = useStore((s) => s.tutorialStep);
  const setTutorial = useStore((s) => s.setTutorial);
  const setPhotos = useStore((s) => s.setPhotos);
  const go = useStore((s) => s.go);
  const p = useProfile();
  const infoItem = useStore((s) => s.infoItem);

  useEffect(() => { loadPhotos().then(setPhotos); }, [setPhotos]);

  // Gescannter Lernstand-QR-Code: …#lernstand-CODE → PIN-Abfrage → Klassenübersicht
  useEffect(() => {
    const check = () => {
      const m = /^#lernstand-([0-9A-Za-z-]{20,40})$/.exec(location.hash);
      if (!m) return;
      useStore.getState().setPendingImport(m[1]);
      try { history.replaceState(null, '', location.pathname + location.search); } catch { /* egal */ }
      go('teacher');
    };
    check();
    window.addEventListener('hashchange', check);
    return () => window.removeEventListener('hashchange', check);
  }, [go]);

  useEffect(() => {
    if (screen === 'game' && !p) go('setup');
    if (screen === 'game' && p && !p.tutorialDone && tutorialStep === null && !activeTask) setTutorial(0);
  }, [screen, p?.id]); // eslint-disable-line

  const prefs = p?.prefs;
  const cls = [
    'app',
    prefs?.highContrast ? 'high-contrast' : '',
    prefs?.bigText ? 'big-text' : '',
    prefs?.reducedMotion ? 'reduced-motion' : '',
  ].join(' ');

  const inGame = screen === 'game' && !!p;
  const show3d = screen === 'start' || screen === 'setup' || (inGame && prefs?.view !== '2d');
  const stationModal = !!activeTask && activeTask !== 's2';
  const paused = !show3d || stationModal || (inGame && infoItem !== null);

  let shell = null;
  if (inGame && activeTask && p) {
    const { title, icon } = taskTitle(activeTask);
    const level = levelFor(activeTask, p);
    const hint = activeTask === 'bonus' || activeTask === 'practice' ? EXTRA_HINT[activeTask][level] : STATION_BY_ID[activeTask as StationId].hint[level];
    shell = <StationShell key={activeTask + level} id={activeTask} Component={STATION_COMPONENTS[activeTask]} title={title} icon={icon} baseHint={hint} />;
  }

  return (
    <div className={cls}>
      <div className={`world ${show3d ? '' : 'hidden'}`} aria-hidden={!inGame}>
        {(show3d || inGame) && <World paused={paused} autoRotate={screen !== 'game' && !prefs?.reducedMotion} />}
      </div>
      {screen === 'start' && <StartScreen />}
      {screen === 'setup' && <SetupScreen />}
      {screen === 'settings' && <SettingsScreen />}
      {screen === 'achievements' && <Achievements />}
      {screen === 'teacher' && <Teacher />}
      {inGame && (
        <>
          {prefs?.view === '2d' && <div className="board2d"><Map2D /></div>}
          <Hud />
          <ArrivalCard />
          <Companion />
          <Tutorial />
          <InfoCard />
          <SessionPause />
          {shell}
        </>
      )}
    </div>
  );
}
