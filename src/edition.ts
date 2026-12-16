// Zwei Ausgaben aus demselben Code:
// - "live": die Schülerversion
// - "demo": Testversion für Kolleginnen und Kollegen (eigener Speicher, Schnellzugriff, Beispieldaten)
export const IS_DEMO = import.meta.env.VITE_EDITION === 'demo';

/** Getrennte Speicherbereiche, damit sich Test- und Schülerdaten nie vermischen – auch nicht auf demselben Gerät. */
export const STORAGE_KEY = IS_DEMO ? 'werkstatt-test-v1' : 'werkstatt-abenteuer-v1';
export const PHOTO_DB = IS_DEMO ? 'werkstatt-test-fotos' : 'werkstatt-fotos';
export const PIN_LOCK_KEY = IS_DEMO ? 'werkstatt-test-pin-lock' : 'werkstatt-pin-lock';
