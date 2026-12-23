# ♞ Blunderland

Kostenlose Schach-Web-App im Stil von chess.com – für mich und meine Freunde.

## Was kann Version 1?

- **Spielen gegen 10 Bots** – von *Wobbly Walter* (400) bis zum *King of Blunderland* (2200), dazu die Freundes-Bots **Luca** (schnell, frech, „Easy going.“) und **Leo** (grübelt lange, manchmal brillant). Mit Uhr (3|2, 5, 10, 15|10, 30 min oder ohne), Sprüchen, Revanche und Konfetti.
- **Partie-Review wie bei chess.com** – Brillant, Starker Zug, Bester Zug, Exzellent, Gut, Theorie, Ungenauigkeit, Fehler, Patzer; Genauigkeit in %, Bewertungsgraph, bester Zug als Pfeil.
- **Puzzles** – Tagesrätsel (für alle gleich, mit Serie) und 17 Themen (Gabel, Fesselung, Matt in 1/2/3 …) in drei Schwierigkeitsstufen.
- **Eröffnungstrainer** – 11 Eröffnungen (5 für Weiß, 6 für Schwarz) mit Lern- und Übungsmodus.
- **Endspiel-Training** – 9 Grundendspiele gegen Stockfish (Damen-Matt, Turm-Matt, Lucena, Philidor …).
- **Analysebrett** – Stellung aufbauen, FEN/PGN einfügen, Stockfish mit 3 Varianten.
- Warmes Schachclub-Design (Dunkel als Standard, Hell umschaltbar), 9 Bretter (4 Farben, Holz, Marmor), 8 Figurensätze, Sounds, Animationen, Deutsch/Englisch.
- Eröffnungstrainer mit Modi Lernen, Üben und Drill (Gegner wählt zufällig eine Variante, Fehler kommen öfter dran), u. a. Pirc-Verteidigung mit 21 Varianten.

Alles läuft im Browser – kein Server, keine Kosten. Partien und Fortschritt werden im Browser gespeichert.

## Veröffentlichen (GitHub Pages, gratis)

1. Repository auf GitHub öffnen → **Settings** → **Pages**.
2. Bei **Source** „**GitHub Actions**“ auswählen.
3. Fertig: Nach jedem Push auf `main` baut GitHub die App automatisch. Die Adresse steht danach unter *Settings → Pages*
   (meist `https://<dein-name>.github.io/<repo-name>/`).

## Selbst starten (für Entwickler)

```bash
npm install
npm run dev
```

## Projektstruktur

| Ordner | Inhalt |
|---|---|
| `src/pages` | Die Seiten: Spielen, Review, Puzzles, Eröffnungen, Endspiele, Analyse, Partien, Einstellungen |
| `src/data` | Bots (inkl. Sprüche), Eröffnungsvarianten, Endspiel-Stellungen |
| `src/lib` | Engine-Anbindung, Bot-Logik, Review-Bewertung, Sounds, Speicher |
| `public/data` | Puzzles und Eröffnungsnamen (aus der Lichess-Datenbank, CC0) |
| `scripts` | Skripte, mit denen die Puzzle- und Eröffnungsdaten erzeugt wurden |
| `Notizen` | Plan und Entscheidungen |

## Lizenzen

- Blunderland: GPL-3.0 (siehe `LICENSE`)
- Engine: [Stockfish 19](https://stockfishchess.org/) via [stockfish.js](https://github.com/nmrugg/stockfish.js) – GPL-3.0
- Figuren (alle aus lichess-org/lila): *cburnett* (Colin M.L. Burnett) und *merida* (Armando H. Marroquin) – GPLv2+; *fresca*, *maestro*, *staunty*, *gioco* (sadsnake1) und *california* (Jerry S.) – CC BY-NC-SA 4.0 (nur nicht-kommerziell); *chessnut* (Alexis Luengas) – Apache 2.0
- Brettbilder Holz/Marmor (`public/boards`): Lichess-Autoren – AGPLv3+
- Schriften: Source Serif 4 und IBM Plex Sans – SIL Open Font License
- Puzzles & Eröffnungsnamen: [Lichess-Datenbank](https://database.lichess.org/) – CC0
