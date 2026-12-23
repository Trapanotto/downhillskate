# Trapanotto Downhill Skate

Downhill-Skateboarden aus der Ich-Perspektive: sechs Kilometer Schweizer Bergstraße, von der Alm bis ins Dorf, direkt im Browser.

**Spielen: https://trapanotto.github.io/downhillskate/**

![Startbild](preview.jpg)

Vor dir fährt jemand, der die Strecke kennt: bleib dran. Das Board lenkt nicht von selbst, jede Kurve musst du lehnen.

Das Spiel lädt beim ersten Start rund 29 MB, auf Handys rund 12 MB, und danach aus dem Zwischenspeicher. Es braucht einen aktuellen Browser (Chrome, Edge, Firefox oder Safari ab 16.4). Die Grafik passt sich an das Gerät an; auf dem Computer lohnt sich eine gute Grafikkarte.

## Steuerung

| Taste | Wirkung |
|---|---|
| W | anschieben, dann in die Hocke |
| A / D | lehnen |
| Leertaste | sliden, um Tempo abzubauen; loslassen, bevor das Board herumkommt |
| S | aufrichten und bremsen |
| R | Neustart |
| Esc | Pause und Einstellungen |

Am Handy quer halten: linker Daumen zieht zur Seite und lehnt, rechts liegen Tuck, Slide und Brake.

Stürze sind heftig und blutig; Blut lässt sich in den Einstellungen abschalten, ebenso die Grafikqualität senken. Maus und Gamepad gehen auch. Deine Bestzeit und dein Ghost bleiben nur in deinem Browser gespeichert.

## Lokal starten

Mit [Node.js](https://nodejs.org): `node server.mjs --open`, unter Windows auch per Doppelklick auf `play.bat`.

Die Rohdaten liegen nicht im Repo. `node tools/pack.mjs` macht daraus die kleinen Dateien in `public` und die Liste `src/manifest.js`.

## Quellen

Texturen und Himmel sind CC0 von Poly Haven und ambientCG, dazu three.js (MIT). Die ganze Liste steht in [CREDITS.md](CREDITS.md).
