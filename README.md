# Rokibe

Spiele und Geschichten für Kinder ab 2 Jahren, für iPhone, iPad und Android. Kibi, ein kleiner Eisvogel, führt durch die App.

## Was drin ist

- **Spiele:** Seifenblasen, Wer macht Muh?, Kuckuck!, Klangwiese, Zählen, Formen, Tiere füttern, Aufräumen, Anziehen, Puzzle, Schattenraten, Malen und Stempeln, Memory, Geräusche-Memory, Wimmelbild, Reimpaare, Muster, Labyrinth. Schwierigkeit und Auswahl richten sich nach dem Alter.
- **Geschichten:** Vorlesen, Mitmachen, Entscheiden, Gute Nacht, eine Geschichte mit dem Namen des Kindes und Alltagsthemen. Eltern können jede Seite selbst einsprechen oder eigene Geschichten aufnehmen.
- **Musik und mehr:** Kinderlieder, Fingerspiele, Bewegungspause, Zahnputz-Timer, Wörter in sechs Sprachen, Stickeralbum, Jahreszeiten.

Keine Werbung, keine Links, keine Datenerfassung. Die Android-App hat keine Internet-Berechtigung.

## Kindermodus

Im Elternbereich starten. Beenden wie in [Romevi](https://github.com/xong/Romevi):

1. Zwei Finger in zwei diagonal gegenüberliegende Ecken legen und 2 Sekunden halten.
2. Innerhalb von 5 Sekunden die beiden anderen Ecken 2 Sekunden halten.

**Android** heftet die App an: Home, App-Wechsel, Zurück und Benachrichtigungen sind blockiert. Einmalig in den Sicherheitseinstellungen unter „App-Anpinnen“ (Samsung: „Fenster anheften“) **„Vor dem Lösen nach PIN fragen“** einschalten, denn Android hat zusätzlich eine eigene Geste zum Lösen, die keine normale App abschalten kann.

**iPhone und iPad** erlauben keiner App, sich selbst zu sperren. Dort übernimmt das der „Geführte Zugriff“: einmalig unter Einstellungen › Bedienungshilfen einschalten, dann in der App dreimal die Seitentaste drücken.

## Zeitlimit

Pro Kind und Tag. Ist die Zeit um, darf das laufende Spiel oder die Geschichte noch zu Ende gehen. Freies Spielen ohne eigenes Ende (Malen, Klangwiese) läuft noch 1 bis 3 Minuten. Danach schläft Kibi, auch nach einem Neustart der App.

## Mehrere Kinder

Jedes Kind hat eigenen Namen, Alter, Lieblingstier, Sticker und Spielzeit. Unter „Abwechselnd spielen“ wechselt die App nach jedem Spiel oder nach 3 bis 15 Minuten zum nächsten Kind. Wer keine Spielzeit mehr hat, wird übersprungen. Schluss ist erst, wenn alle fertig sind.

## Entwicklung

TypeScript und Vite ohne Framework, verpackt mit Capacitor. Benötigt Node 24, für Android JDK 21 und das Android-SDK, für iOS einen Mac mit aktuellem Xcode.

```sh
npm install
npm run dev                # im Browser ansehen
npm test                   # Logik und Inhalte
npm run build && npm run e2e   # spielt alles einmal durch, benötigt Playwright
npm run sync               # Web-Teil in die Android- und iOS-Projekte übernehmen
cd android && ./gradlew assembleRelease
node tools/icons.mjs       # Symbole und Startbilder neu erzeugen, benötigt Playwright
```

| Ordner | Inhalt |
|---|---|
| `src/games`, `src/extras` | Spiele, Musik, Sticker, Jahreszeiten |
| `src/stories/content.ts` | Alle Geschichten als reine Daten |
| `src/art` | Zeichnungen als SVG |
| `src/core` | Ton, Sprache, Speicher, Zeitlimit, Kindermodus |
| `src/core/packs.ts` | Inhaltspakete, einzeln auf kostenpflichtig umstellbar |

Jedes Spiel und jede Geschichte gehört zu einem Paket. `free: false` blendet ein Paket aus, bis der Store den Kauf über `grantPack` meldet. Das Bezahlen selbst ist noch nicht eingebaut.

Die APK ist mit dem öffentlichen Schlüssel `android/app/debug.keystore` signiert. Das reicht zum privaten Installieren. Für eine Veröffentlichung braucht es einen eigenen, geheimen Schlüssel.
