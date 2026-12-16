# Werkstatt-Abenteuer – Die große Säge- und Schleif-Mission

**Spielen:** https://sannimei612.github.io/werkstatt-abenteuer/

**Testversion für Lehrkräfte:** https://sannimei612.github.io/werkstatt-abenteuer/test/ (eigener Speicher, Schnellzugriff auf alle Stationen, Beispieldaten)

Die Website wird aus dem Zweig `gh-pages` ausgeliefert (fertig gebaute Dateien aus `npm run build`).

3D-Lernspiel (Brettspiel im virtuellen Werkraum) für eine 5. Klasse der Förderschule:
Sägenarten, Schleifen von Holz, Sicherheit im Werkraum. React + TypeScript + Three.js / React Three Fiber, PWA, alle Daten nur lokal auf dem Gerät.

## Starten

```bash
npm install
npm run dev        # Entwicklung: http://localhost:5173
npm run build      # fertige Version in dist/
VITE_EDITION=demo npx vite build --outDir dist-test   # Testversion für Kolleginnen und Kollegen
npm run preview    # fertige Version testen
```

`dist/` kann auf jeden Webserver (auch Schulserver, Unterordner möglich) kopiert werden. Über **https** geöffnet, lässt sich die App auf dem iPad mit „Teilen → Zum Home-Bildschirm“ installieren und läuft danach offline.

## Spielablauf

Start → Figur und Weg (Entdecker / Handwerker / Werkstatt-Profi) wählen → Biber „Bruno“ erklärt in 4 Schritten → Übungsaufgabe → Würfeln.
18 Felder (Start, 15 Stationen, 2 Bonusfelder). **Die Figur läuft genau so viele Felder, wie gewürfelt wurde.** Übersprungene Stationen bleiben offen und werden über „Nächste Aufgabe“ oder die Karte (🗺️) nachgeholt. Das Ziel (Station 15) öffnet sich erst, wenn alle anderen aktiven Stationen geschafft sind – so wird keine Pflichtstation dauerhaft übersprungen. Erledigte Stationen (✅) können jederzeit erneut gespielt werden.

| Bereich | Stationen |
|---|---|
| A Sägen kennenlernen | 1 Welche Säge ist das? (3D-Modell/Foto) · 2 Finde die Säge! (im 3D-Raum anklicken) · 3 Welche Säge passt? · 4 Sägen vergleichen (Zuordnen) · 5 Werkzeugregal (Sortieren) |
| B Mit der Säge arbeiten | 6 Arbeitsplatz vorbereiten · 7 Virtuelles Sägen (Feinsäge auf Stoß, Japansäge auf Zug; Stufe 3: gesicherte Dekupiersägen-Simulation mit Lehrkraft) · 8 Arbeitsschritte ordnen |
| C Schleifen | 9 Rau oder glatt? (Lupe) · 10 Grob oder fein? · 11 Schleife das Holz! (3D, Faserrichtung, grob → fein) · 12 Schleif-Schritte ordnen |
| D Sicherheit | 13 Entdecke die Gefahren (3D-Szene, 8 Fehler) · 14 Was ist richtig? |
| Ziel | 15 Werkstatt-Profi: Holzanhänger → Urkunde (ausdrücklich **keine** Maschinenerlaubnis) |

## Barrierefreiheit

Vorlesen (🔊) bei jedem Auftrag und jeder Antwort, Auto-Vorlesen nur per Einstellung · Hilfe (💡) immer, nach 2 Fehlversuchen automatisch zusätzliche Hilfe · keine Zeitlimits, keine Strafpunkte · alles per Antippen (Ziehen nur zusätzlich) · Tastatur bedienbar · Kontrastmodus, große Schrift, weniger Bewegung · 2D-Spielplan statt 3D · Kamera auch per Knöpfe.

## Lehrkraft-Bereich (🔒, PIN anfangs **1234** – bitte ändern)

Lernstand je Figur (Stationen, Fehlversuche, Hilfen, Kompetenzen, CSV-Export, Drucken, Zurücksetzen) · Stationen aktivieren/deaktivieren und Stufe festlegen · Aufgaben der Stationen 3, 10 und 14 bearbeiten, deaktivieren, ergänzen (eigene Sicherheitsfragen) · Fotos hochladen und Werkzeugen zuordnen, 3D-Farbe aus Foto übernehmen · Dauer eines Spielabschnitts (ohne Countdown) · PIN.

## Figuren, Nummern und Wege

12 Tiere (u. a. Krebs, Stier, Katze, Hund). Beim Anlegen tippt jedes Kind seine **Nummer** an (vergibt die Lehrkraft, Pseudonym statt Name). Beim Antippen der eigenen Figur wählt das Kind den Weg für heute – **Stufenwechsel ohne neues Tier**, alle Ergebnisse bleiben. „Meine Erfolge“ zeigt für jede Station, auf welcher Stufe sie geschafft wurde, den Fortschritt je Weg, Bonus-Sterne, Chips, Kompetenzen und Urkunde.

## Klassenübersicht für die Lehrkraft

Kind: *Meine Erfolge → Code zeigen*. Lehrkraft: QR-Code mit der Kamera-App des eigenen Geräts scannen (öffnet die App → PIN → Lernstand wird übernommen) oder den Code im Lehrkraft-Bereich unter „Klassenübersicht“ eintippen. Die Übersicht liegt nur auf dem Gerät der Lehrkraft (CSV-Export möglich). Übertragen werden nur Nummer, Tier, Weg, geschaffte Stationen je Stufe, Bonus-Sterne, Urkunde und Datum; ein Prüfzeichen erkennt Tippfehler.

## Fotos

Die Fotos der Lehrkraft von **Japansäge, Feinsäge und Laubsäge** sind fest eingebaut (`public/fotos/`, ohne Metadaten neu gespeichert) und ersetzen dort die gezeichneten Bilder; die 3D-Modelle wurden an diese Sägen angepasst. Für alle anderen Werkzeuge können im Lehrkraft-Bereich Fotos hochgeladen werden. Fotos bleiben nur im Browser des Geräts (IndexedDB).

## Fachliche Grundlage

RISU-NRW 2024 (Kap. I-4.3, Tab. 4), DGUV Information 202-071, 202-075, 202-077, „Sichere Schule“. Die Sicherheitsinhalte wurden nach diesen Vorgaben formuliert, aber nicht automatisch mit den PDF-Dokumenten abgeglichen – bitte vor dem Einsatz fachlich gegenlesen (Texte in `src/data/`).

## Projektstruktur

- `src/data/` – Werkzeuge, Stationen, Spielplan, Aufgabenbanken (alle Texte)
- `src/three/` – 3D-Werkraum, Werkzeugmodelle, Großansicht
- `src/stations/` – die 15 Stationen
- `src/ui/` – Bildschirme, HUD, Lehrkraft-Bereich, Fotoverwaltung
- `src/store.ts` – Spielzustand und lokale Speicherung
