# Rokibe

Spiele und Geschichten für Kinder ab 2 Jahren, für iPhone, iPad und Android. Kibi, ein kleiner Eisvogel, führt durch die App.

## Was drin ist

- **Spiele:** Seifenblasen, Wer macht Muh?, Kuckuck!, Klangwiese, Zählen, Formen, Tiere füttern, Aufräumen, Anziehen, Puzzle, Schattenraten, Ausmalbilder, Malen und Stempeln, Memory, Hören und Merken, Wimmelbild, Reimpaare, Muster, Labyrinth, Korb fangen, Unterschiede finden, Punkte verbinden. Die Auswahl richtet sich nach dem Alter.
- **Backen und mehr:** Pizza, Torten und Plätzchen backen, Eisdiele, Friseur, Tierarzt, Autowäsche, Garten.
- **Bedienung:** Jede Spielhandlung hat genau eine Bedienart. Was irgendwohin soll, wird geschoben und liegt lose in einer Schale. Antworten, Karten und Knöpfe werden getippt. Flächen werden gerieben. Die falsche Bedienart bewirkt nichts, aber Kibis Zeigehand zeigt sofort die richtige. Kommt ein Kind 8 Sekunden lang nicht voran (in den ersten drei Runden eines Spiels 5 Sekunden) oder liegt es mehrmals daneben, macht die Hand den nächsten Handgriff vor, ebenso beim Antippen von Kibi.
- **Level:** 26 Spiele haben je 30 Level. Sie werden langsam schwerer und wechseln zwischen mehreren Aufgabenarten. Alle fünf Level gibt es einen Sticker. Die grüne Zahl im Spiel öffnet die Levelkarte.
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

Jedes Kind hat eigenen Namen, Alter, Lieblingstier, Sticker und Spielzeit. Unter „Abwechselnd spielen“ wechselt die App nach jedem Level oder nach 3 bis 15 Minuten zum nächsten Kind. Wer keine Spielzeit mehr hat, wird übersprungen. Schluss ist erst, wenn alle fertig sind.

## Kibis Stimme

Alle festen Sätze sind mit dem Sprachmodell Supertonic 3 vertont und liegen in `public/voice/kibi.mp3`. Die Lizenz (OpenRAIL-M) erlaubt auch den Verkauf, verlangt aber den Hinweis auf computererzeugte Sprache, der im Elternbereich steht. Seltene Vornamen spricht die Stimme des Geräts.

Nach Textänderungen neue Sätze in `src/voice/lines.ts` aufnehmen und neu vertonen, siehe `tools/voice.py`. `npm test` meldet Sätze ohne Aufnahme.

## Entwicklung

TypeScript und Vite ohne Framework, verpackt mit Capacitor. Benötigt Node 24, für Android JDK 21 und das Android-SDK, für iOS einen Mac mit aktuellem Xcode.

```sh
npm install
npm run dev                # im Browser ansehen
npm test                   # Logik und Inhalte
npm run build && npm run e2e   # spielt alles einmal durch, benötigt Playwright
node tools/voice-lines.mjs zeilen.json && python3 tools/voice.py zeilen.json …   # neu vertonen
npm run sync               # Web-Teil in die Android- und iOS-Projekte übernehmen
cd android && ./gradlew assembleRelease
node tools/dots.mjs        # Punkte für „Punkte verbinden“ aus den Zeichnungen ableiten
node tools/icons.mjs       # Symbole und Startbilder neu erzeugen, benötigt Playwright
```

| Ordner | Inhalt |
|---|---|
| `src/games`, `src/extras` | Spiele, Musik, Sticker, Jahreszeiten |
| `src/stories/content.ts` | Alle Geschichten als reine Daten |
| `src/art` | Zeichnungen als SVG |
| `src/core` | Ton, Sprache, Level, Speicher, Zeitlimit, Kindermodus |
| `src/voice` | Alle vertonten Sätze und ihr Verzeichnis |
| `src/core/packs.ts` | Inhaltspakete, einzeln auf kostenpflichtig umstellbar |

Jedes Spiel und jede Geschichte gehört zu einem Paket. `free: false` blendet ein Paket aus, bis der Store den Kauf über `grantPack` meldet. Das Bezahlen selbst ist noch nicht eingebaut.

Die APK ist mit dem öffentlichen Schlüssel `android/app/debug.keystore` signiert. Das reicht zum privaten Installieren. Für eine Veröffentlichung braucht es einen eigenen, geheimen Schlüssel.
