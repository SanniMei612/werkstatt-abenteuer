import type { FieldType, StationId } from '../types';

export interface Field {
  index: number;
  type: FieldType;
  station?: StationId;
  bonus?: boolean;
  x: number;
  z: number;
  /** Bereich im Werkraum (für die Karte) */
  place: string;
}

const F = (type: FieldType, x: number, z: number, place: string, station?: StationId, bonus?: boolean) => ({ type, x, z, place, station, bonus });

// Der Pfad führt vom Eingang (links vorne) zur Werkzeugwand (hinten links),
// an den Werkbänken und Maschinen vorbei zum Schleifplatz (rechts vorne)
// und über den Sicherheitsbereich zum Ziel in der Mitte.
const RAW = [
  F('start', -8.2, 5.0, 'Eingang'),
  F('saege', -7.8, 2.0, 'Regel-Tafel', 's1'),
  F('saege', -7.0, -1.0, 'Werkzeugwand', 's2'),
  F('werkstueck', -5.6, -3.6, 'Werkzeugwand', 's3'),
  F('saege', -3.2, -4.4, 'Werkzeugwand', 's4'),
  F('werkstueck', -0.7, -4.5, 'Holzregal', 's5'),
  F('bonus', 1.8, -4.3, 'Materialschrank', undefined, true),
  F('werkstueck', 3.4, -2.4, 'Werkbank', 's6'),
  F('saege', 5.6, -3.4, 'Dekupiersäge', 's7'),
  F('werkstueck', 7.4, -1.0, 'Stichsäge', 's8'),
  F('schleif', 7.4, 1.6, 'Schleifplatz', 's9'),
  F('schleif', 6.8, 4.3, 'Schleifplatz', 's10'),
  F('schleif', 4.3, 4.8, 'Schleifplatz', 's11'),
  F('bonus', 1.8, 4.9, 'Werkraum vorne', undefined, true),
  F('schleif', -0.6, 4.6, 'Werkraum vorne', 's12'),
  F('sicherheit', -3.0, 4.8, 'Erste Hilfe', 's13'),
  F('sicherheit', -5.2, 3.2, 'Sicherheitsregal', 's14'),
  F('ziel', -2.6, 2.0, 'Profi-Tisch', 's15'),
];

export const FIELDS: Field[] = RAW.map((f, index) => ({ ...f, index }));

export const fieldOfStation = (id: StationId) => FIELDS.find((f) => f.station === id)!;
