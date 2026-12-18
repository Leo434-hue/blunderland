# Blunderland – Plan v1.0

Kostenlose Schach-Web-App im Stil von chess.com, für mich und meine Freunde.
Status: **Version 1 fertig** (2026-12-18). Nächster Schritt: GitHub-Repository + GitHub Pages, danach Version 2.

## Eckdaten
| Thema | Entscheidung |
|---|---|
| Plattform | Web-App im Browser, zuerst für den PC, am Handy trotzdem benutzbar |
| Nutzer | ich + Freunde (kleiner Kreis) |
| Sprache | Deutsch + Englisch, umschaltbar |
| Niveau | Hobby (ca. 800–1500 Elo) |
| Design | eigener moderner, minimalistischer Stil, Hell-/Dunkelmodus umschaltbar, Brettfarben wählbar, weiche Animationen (z. B. Konfetti bei Sieg), Sounds (abschaltbar) |
| Kosten | 0 €; dass der Server beim ersten Aufruf erst aufwachen muss, ist okay |
| Code | GitHub-Repository des Nutzers (keine Programmierkenntnisse → fertiges Ergebnis) |

## Funktionen
### Gegen den Computer
- 8 witzige Bot-Persönlichkeiten von ca. 400 bis 2200 Elo, passend zu „Blunderland“: jede mit lustigem Namen, Avatar, Spielstil und Sprüchen während der Partie
- Zusätzlich 2 Freundes-Bots:
  - **Luca** (ca. 900 Elo): zieht schnell (kurze Bedenkzeit), blundert relativ oft, spielt aber immer wieder auch gute Züge
  - **Leo** (ca. 900–1000 Elo): denkt länger nach (sichtbar längere Bedenkzeit), blundert teilweise, findet aber ab und zu brillante Züge (z. B. Opfer)
  - Umsetzung: eigene Fehlerquote und Bedenkzeit je Bot; bei Leo werden starke Engine-Züge gelegentlich bevorzugt, bei Luca kommen grobe Patzer häufiger vor
  - Sprüche passend zum Charakter:
    - Luca, großspurig und locker (Vorgabe des Nutzers): „Boah, das war ja einfach.“, „Jetzt hab ich dich.“, „Easy going.“ – dazu passende Varianten wie „Zu easy!“, „Das läuft heute.“; auch nach eigenen Patzern bleibt er cool
    - Leo: grüblerisch
- Stockfish als WebAssembly direkt im Browser (keine Serverkosten)

### Analyse & Partie-Review (wie chess.com)
- Zugklassifizierung: brillant, bester Zug, gut, Ungenauigkeit, Fehler, Patzer
- Genauigkeit in % je Spieler, Bewertungsgraph, Bewertungsbalken, bester Zug je Stellung
- Eröffnungsname live während der Partie
- Partien-Historie im Profil, jede Partie jederzeit wieder analysierbar
- Freies Analysebrett: beliebige Stellung aufbauen oder PGN/FEN einfügen und analysieren lassen

### Puzzles (Lichess-Puzzle-Datenbank, CC0)
- Tagesrätsel: ein gemeinsames Puzzle pro Tag für alle
- Nach Thema: Gabel, Fesselung, Matt in 2 … gezielt üben

### Training (Version 1)
- Eröffnungstrainer: Eröffnungen auswählen (z. B. Italienisch, Sizilianisch) und die Züge üben, bis sie sitzen
- Endspiel-Training: Grundendspiele (Turm-Matt, Damen-Matt, Bauernendspiele …) gegen den Computer üben

### Mit Freunden (ab Version 2)
- Konto mit Benutzername + Passwort (keine E-Mail)
- Einladungslink für eine Live-Partie, Bedenkzeiten Bullet/Blitz und Rapid
- Remis anbieten, Aufgeben, Revanche
- Zuschauen bei laufenden Partien
- Freundesliste: sehen, wer online ist, direkt herausfordern
- Elo-Wertung + Freundes-Rangliste
- kein Chat

## Technik
- Frontend: TypeScript + React + Vite, chess.js (Regeln), eigenes Brett mit freien Figurensätzen
- Engine: Stockfish WASM im Browser (Web Worker)
- Eröffnungen: freie Lichess-Eröffnungsliste (CC0)
- Backend (V2): Node.js + Socket.IO auf Render (Gratis-Tarif), Datenbank: Postgres bei Neon (Gratis-Tarif)
- V1 läuft rein im Browser → GitHub Pages, gratis und ohne Wartezeit

## Fahrplan
1. **Version 1 (ohne Server):** Brett, Regeln, Uhr, 8 Bots, Partie-Review, Eröffnungsnamen, Puzzles (Tagesrätsel + Themen), Eröffnungstrainer, Endspiel-Training, freies Analysebrett, Freundes-Bots, Sounds, Animationen, Hell/Dunkel, DE/EN, Historie lokal im Browser → GitHub Pages
2. **Version 2:** Konten, Einladungslink, Live-Partien, Remis/Aufgabe/Revanche, Zuschauen, Freundesliste, Elo + Rangliste, Historie auf dem Server
3. **Version 3:** Feinschliff, mehr Brett- und Figurenstile, Verbesserungen fürs Handy

## Verlauf der Entscheidungen
- R1: Web-App · Bots, Review, Puzzles · ich + Freunde · keine Programmierkenntnisse
- R2: Einladungslink · mit Konto · Hobby-Niveau · DE+EN
- R3: Benutzername/Passwort · Bot-Persönlichkeiten · Bullet/Blitz + Rapid · Elo + Rangliste
- R4: Review wie chess.com · Tagesrätsel + Themen · eigener Stil · GitHub vorhanden
- R5: 0 € Hosting · Remis/Aufgabe/Revanche, Zuschauen, Freundesliste · PC zuerst
- R6: Name **Blunderland** · V1 = Bots + Review · 8 Bots · Eröffnungsnamen + Historie
- R7 (Anpassung): + Eröffnungstrainer + Endspiel-Training in V1 · witzige Bots mit Sprüchen · Hell/Dunkel umschaltbar · 8 Bots bleiben
- R8 (Anpassung): + freies Analysebrett · Sounds · Animationen · Bots nach Freunden benannt (Details offen)
- R9: Freundes-Bots Luca (~900, schnell, oft Patzer, auch gute Züge) und Leo (~900–1000, denkt lange, teils Patzer, teils brillant)
- R10: Lucas Sprüche großspurig/locker: „Boah, das war ja einfach.“, „Jetzt hab ich dich.“, „Easy going.“

## Stand Version 1 (2026-12-18)
- Umgesetzt: alle V1-Punkte (10 Bots inkl. Luca/Leo, Review, Puzzles: Tagesrätsel + 17 Themen, Eröffnungstrainer mit 11 Eröffnungen, 9 Endspiele, Analysebrett, Sounds, Animationen, Hell/Dunkel, DE/EN)
- Getestet im Browser: Partie gegen Luca, Aufgeben → Review, Tagesrätsel lösen, Analyse mit Stockfish, Eröffnungstrainer, Endspiel, Handy-Ansicht – keine Fehler
- Vorschau als privates Claude-Artefakt: https://claude.ai/artifact/6Dhz5CYJkMHFUTSmuvwsyN
- Bots spielen in der Eröffnung bevorzugt Theoriezüge (wirkt menschlicher)
- Puzzles stammen aus einer GitHub-Kopie der Lichess-Puzzle-Datenbank (database.lichess.org war in der Cloud-Umgebung gesperrt)
- Offen: Repository auf GitHub anlegen, GitHub Pages einschalten (Settings → Pages → Source: GitHub Actions)
