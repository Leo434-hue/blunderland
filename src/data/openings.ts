import type { Text } from '../lib/i18n';

export interface OpeningLine {
  name: Text;
  moves: string; // SAN, durch Leerzeichen getrennt
  group?: Text; // Überschrift in der Variantenliste (z. B. „Österreichischer Angriff“)
  note?: Text; // kurze Erklärung der Idee, wird nach dem Durchlauf gezeigt
}

export interface Opening {
  id: string;
  name: Text;
  side: 'w' | 'b';
  icon?: string;
  showAfter?: number; // Halbzüge für das Vorschau-Brett in der Liste
  desc: Text;
  lines: OpeningLine[];
}

const L = (de: string, en: string): Text => ({ de, en });

export const OPENINGS: Opening[] = [
  {
    id: 'italian', side: 'w', name: L('Italienische Partie', 'Italian Game'),
    desc: L('Klassisch und einfach: schnelle Entwicklung, Läufer auf c4 zielt auf f7.', 'Classical and simple: fast development, the bishop on c4 eyes f7.'),
    lines: [
      { name: L('Giuoco Piano mit c3 und d4', 'Giuoco Piano with c3 and d4'), moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2 Bxd2+ Nbxd2 d5' },
      { name: L('Giuoco Pianissimo (ruhig)', 'Giuoco Pianissimo (quiet)'), moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 d3 Nf6 c3 d6 O-O O-O Re1 a6' },
      { name: L('Zweispringerspiel mit d3', 'Two Knights with d3'), moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6 c3' },
    ],
  },
  {
    id: 'ruy', side: 'w', name: L('Spanische Partie', 'Ruy Lopez'),
    desc: L('Eine der ältesten und stärksten Eröffnungen. Druck auf den Springer c6.', 'One of the oldest and strongest openings. Pressure on the c6 knight.'),
    lines: [
      { name: L('Geschlossene Variante', 'Closed variation'), moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3' },
      { name: L('Berliner Verteidigung', 'Berlin Defence'), moves: 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8' },
      { name: L('Abtauschvariante', 'Exchange variation'), moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O f6 d4 exd4 Nxd4' },
    ],
  },
  {
    id: 'london', side: 'w', name: L('Londoner System', 'London System'),
    desc: L('Ein festes System, das fast immer gleich aufgebaut wird. Ideal für Hobbyspieler.', 'A solid system with almost always the same setup. Ideal for club players.'),
    lines: [
      { name: L('Gegen ...d5 und ...c5', 'Against ...d5 and ...c5'), moves: 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O Bd3' },
      { name: L('Gegen Königsindisch-Aufbau', 'Against a King’s Indian setup'), moves: 'd4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6 h3 c5 c3' },
      { name: L('Früher Gegenstoß ...c5', 'Early ...c5 counter'), moves: 'd4 d5 Bf4 c5 e3 Nc6 c3 Nf6 Nd2 e6 Ngf3 Bd6 Bg3' },
    ],
  },
  {
    id: 'qgd', side: 'w', name: L('Damengambit', 'Queen’s Gambit'),
    desc: L('Weiß bietet einen Bauern an, um das Zentrum zu kontrollieren.', 'White offers a pawn to control the centre.'),
    lines: [
      { name: L('Abgelehnt (orthodox)', 'Declined (orthodox)'), moves: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4' },
      { name: L('Angenommen', 'Accepted'), moves: 'd4 d5 c4 dxc4 e4 e5 Nf3 exd4 Bxc4 Nc6 O-O' },
      { name: L('Slawische Antwort', 'Slav reply'), moves: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4' },
    ],
  },
  {
    id: 'english', side: 'w', name: L('Englische Eröffnung', 'English Opening'),
    desc: L('Flexibel und positionell: Weiß kontrolliert d5 vom Flügel aus.', 'Flexible and positional: White controls d5 from the flank.'),
    lines: [
      { name: L('Umgekehrtes Sizilianisch', 'Reversed Sicilian'), moves: 'c4 e5 Nc3 Nf6 g3 d5 cxd5 Nxd5 Bg2 Nb6 Nf3 Nc6 O-O Be7' },
      { name: L('Symmetrische Variante', 'Symmetrical variation'), moves: 'c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 Nf3 Nf6 O-O O-O' },
    ],
  },
  {
    id: 'sicilian', side: 'b', name: L('Sizilianische Verteidigung', 'Sicilian Defence'),
    desc: L('Die beliebteste Antwort auf 1.e4: unausgeglichen und kämpferisch.', 'The most popular reply to 1.e4: unbalanced and fighting.'),
    lines: [
      { name: L('Najdorf mit Be3', 'Najdorf with Be3'), moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 Be7' },
      { name: L('Gegen Alapin (2.c3)', 'Against the Alapin (2.c3)'), moves: 'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6' },
      { name: L('Gegen Grand-Prix-Angriff', 'Against the Grand Prix'), moves: 'e4 c5 Nc3 Nc6 f4 g6 Nf3 Bg7 Bb5 Nd4 O-O a6' },
    ],
  },
  {
    id: 'carokann', side: 'b', name: L('Caro-Kann-Verteidigung', 'Caro-Kann Defence'),
    desc: L('Solide und sicher. Der Läufer kommt vor ...e6 heraus.', 'Solid and safe. The bishop comes out before ...e6.'),
    lines: [
      { name: L('Hauptvariante', 'Main line'), moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7' },
      { name: L('Vorstoßvariante', 'Advance variation'), moves: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 O-O Nc6' },
      { name: L('Abtauschvariante', 'Exchange variation'), moves: 'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4 Bg4 Qb3 Qd7' },
    ],
  },
  {
    id: 'french', side: 'b', name: L('Französische Verteidigung', 'French Defence'),
    desc: L('Fester Aufbau mit ...e6 und ...d5, Gegenangriff mit ...c5.', 'Solid setup with ...e6 and ...d5, counterattack with ...c5.'),
    lines: [
      { name: L('Vorstoßvariante', 'Advance variation'), moves: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4' },
      { name: L('Winawer-Variante', 'Winawer variation'), moves: 'e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7' },
      { name: L('Abtauschvariante', 'Exchange variation'), moves: 'e4 e6 d4 d5 exd5 exd5 Nf3 Nf6 Bd3 Bd6 O-O O-O' },
    ],
  },
  {
    id: 'scandi', side: 'b', name: L('Skandinavische Verteidigung', 'Scandinavian Defence'),
    desc: L('Sofort ...d5! Schwarz bestimmt das Spiel ab dem ersten Zug.', 'Immediately ...d5! Black dictates play from move one.'),
    lines: [
      { name: L('Hauptvariante mit Da5', 'Main line with Qa5'), moves: 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 Bf5 Bc4 e6 Bd2 c6' },
      { name: L('Gegen 3.Sf3', 'Against 3.Nf3'), moves: 'e4 d5 exd5 Qxd5 Nf3 Nf6 d4 Bg4 Be2 e6 O-O Nc6' },
    ],
  },
  {
    id: 'kid', side: 'b', name: L('Königsindische Verteidigung', 'King’s Indian Defence'),
    desc: L('Schwarz lässt Weiß das Zentrum und greift es später an.', 'Black lets White take the centre and attacks it later.'),
    lines: [
      { name: L('Klassische Variante', 'Classical variation'), moves: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7' },
      { name: L('Fianchetto-Variante', 'Fianchetto variation'), moves: 'd4 Nf6 c4 g6 Nf3 Bg7 g3 O-O Bg2 d6 O-O Nbd7 Nc3 e5' },
    ],
  },
  {
    id: 'slav', side: 'b', name: L('Slawische Verteidigung', 'Slav Defence'),
    desc: L('Gegen das Damengambit: ...c6 stützt d5, der Läufer bleibt frei.', 'Against the Queen’s Gambit: ...c6 supports d5, the bishop stays free.'),
    lines: [
      { name: L('Hauptvariante', 'Main line'), moves: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O O-O' },
      { name: L('Gegen 4.e3', 'Against 4.e3'), moves: 'd4 d5 c4 c6 Nc3 Nf6 e3 Bf5 Nf3 e6 Nh4 Bg6' },
    ],
  },
  {
    id: 'pirc', side: 'b', showAfter: 6, name: L('Pirc-Verteidigung', 'Pirc Defence'),
    desc: L('1.e4 d6 2.d4 Nf6 3.Nc3 g6: Schwarz lässt Weiß das Zentrum, stellt den Läufer nach g7 und schlägt später mit ...c5, ...e5 oder ...b5 zurück.',
      '1.e4 d6 2.d4 Nf6 3.Nc3 g6: Black lets White build a centre, puts the bishop on g7 and strikes back later with ...c5, ...e5 or ...b5.'),
    lines: [
      { group: L('Österreichischer Angriff (4.f4)', 'Austrian Attack (4.f4)'), name: L('Hauptvariante 5...c5 6.dxc5 Qa5', 'Main line 5...c5 6.dxc5 Qa5'),
        moves: 'e4 d6 d4 Nf6 Nc3 g6 f4 Bg7 Nf3 c5 dxc5 Qa5 Bd3 Qxc5 Qe2 O-O Be3 Qa5 O-O Bg4',
        note: L('Weiß baut mit f4 eine riesige Bauernkette. Schwarz schlägt sofort mit ...c5 gegen d4. Nach dxc5 holt die Dame über a5 den Bauern zurück, dann rochiert Schwarz und fesselt mit ...Bg4 den Springer.',
          'White builds a huge pawn front with f4. Black hits d4 at once with ...c5. After dxc5 the queen wins the pawn back via a5, Black castles and pins the knight with ...Bg4.') },
      { group: L('Österreichischer Angriff (4.f4)', 'Austrian Attack (4.f4)'), name: L('6.Bb5+ – die scharfe Linie', '6.Bb5+ – the sharp line'),
        moves: 'e4 d6 d4 Nf6 Nc3 g6 f4 Bg7 Nf3 c5 Bb5+ Bd7 e5 Ng4 e6 Bxb5 exf7+ Kd7 Nxb5 Qa5+ Nc3 cxd4',
        note: L('Sieht wild aus, ist aber Theorie: Der König auf d7 ist sicherer als er aussieht, weil Weiß gleich zwei Figuren verliert, wenn er nicht aufpasst. Wichtig ist ...Qa5+ und dann ...cxd4.',
          'Looks wild but is theory: the king on d7 is safer than it seems. Key moves are ...Qa5+ and then ...cxd4.') },
      { group: L('Österreichischer Angriff (4.f4)', 'Austrian Attack (4.f4)'), name: L('6.d5 – Benoni-Struktur', '6.d5 – Benoni structure'),
        moves: 'e4 d6 d4 Nf6 Nc3 g6 f4 Bg7 Nf3 c5 d5 O-O Bd3 e6 O-O exd5 exd5 Na6',
        note: L('Weiß schiebt vorbei. Schwarz rochiert, öffnet mit ...e6 und ...exd5 die e-Linie, und der Springer geht über a6 nach c7 oder b4.',
          'White pushes past. Black castles, opens the e-file with ...e6 and ...exd5, and the knight heads for c7 or b4 via a6.') },
      { group: L('Österreichischer Angriff (4.f4)', 'Austrian Attack (4.f4)'), name: L('5.e5 – sofortiger Angriff', '5.e5 – immediate attack'),
        moves: 'e4 d6 d4 Nf6 Nc3 g6 f4 Bg7 e5 Nfd7 Nf3 c5 exd6 O-O dxe7 Qxe7',
        note: L('Nicht in Panik geraten: Springer nach d7, dann ...c5 gegen das Zentrum. Den Bauern auf e7 holt die Dame zurück, und Weiß hat Schwierigkeiten mit seinem König.',
          'Don’t panic: knight to d7, then ...c5 against the centre. The queen takes back on e7 and White’s king is the one in trouble.') },

      { group: L('150-Angriff (Be3 + Qd2)', '150 Attack (Be3 + Qd2)'), name: L('4.Be3 c6 5.Qd2 b5', '4.Be3 c6 5.Qd2 b5'),
        moves: 'e4 d6 d4 Nf6 Nc3 g6 Be3 c6 Qd2 b5 Bd3 Nbd7 Nf3 e5',
        note: L('Weiß will Bh6 spielen und den Läufer g7 abtauschen. Schwarz wartet mit dem Läufer und schiebt erst ...c6 und ...b5 am Damenflügel, später ...e5.',
          'White wants Bh6 to trade off the g7 bishop. Black delays the bishop and starts with ...c6 and ...b5 on the queenside, later ...e5.') },
      { group: L('150-Angriff (Be3 + Qd2)', '150 Attack (Be3 + Qd2)'), name: L('Mit f3 und g4', 'With f3 and g4'),
        moves: 'e4 d6 d4 Nf6 Nc3 g6 Be3 c6 f3 b5 Qd2 Nbd7 g4 Nb6',
        note: L('Weiß stürmt mit den Bauern. Schwarz spielt trotzdem ...b5 und stellt den Springer nach b6, von dort geht er nach c4.',
          'White storms with pawns. Black still plays ...b5 and puts the knight on b6, heading for c4.') },
      { group: L('150-Angriff (Be3 + Qd2)', '150 Attack (Be3 + Qd2)'), name: L('Mit h3', 'With h3'),
        moves: 'e4 d6 d4 Nf6 Nc3 g6 Be3 c6 h3 Bg7 Qd2 b5 Bd3 Nbd7',
        note: L('Weiß verhindert ...Ng4. Jetzt kann der Läufer nach g7, danach derselbe Plan: ...b5 und ...Nbd7.',
          'White stops ...Ng4. Now the bishop can go to g7, then the same plan: ...b5 and ...Nbd7.') },

      { group: L('Klassisch (4.Nf3)', 'Classical (4.Nf3)'), name: L('5.Be2 – Hauptvariante', '5.Be2 – main line'),
        moves: 'e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be2 O-O O-O c6 a4 a5 h3 Na6 Be3 Nb4',
        note: L('Ruhige Variante. Schwarz rochiert, spielt ...c6 und ...a5, damit der Springer über a6 sicher nach b4 kommt.',
          'Quiet line. Black castles, plays ...c6 and ...a5 so the knight can reach b4 safely via a6.') },
      { group: L('Klassisch (4.Nf3)', 'Classical (4.Nf3)'), name: L('5.h3', '5.h3'),
        moves: 'e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 h3 O-O Be3 a6 a4 b6',
        note: L('Weiß nimmt dem Läufer g4 weg. Schwarz plant ...b5. Verhindert Weiß das mit a4, steht der Läufer nach ...b6 auf b7 gut.',
          'White takes g4 away from the bishop. Black aims for ...b5; if White stops it with a4, the bishop goes to b7 after ...b6.') },
      { group: L('Klassisch (4.Nf3)', 'Classical (4.Nf3)'), name: L('5.Be3 mit Qd2 und Bh6', '5.Be3 with Qd2 and Bh6'),
        moves: 'e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Be3 O-O Qd2 c6 Bh6 b5',
        note: L('Wenn Weiß Bh6 spielt, nicht zittern: Schwarz greift sofort mit ...b5 am anderen Flügel an. Das empfiehlt auch die Engine.',
          'When White plays Bh6, don’t panic: Black attacks at once with ...b5 on the other wing. The engine agrees.') },

      { group: L('Läufer c4', 'Bishop c4'), name: L('Gabeltrick ...Nxe4 und ...d5 (7.Bd3)', 'Fork trick ...Nxe4 and ...d5 (7.Bd3)'),
        moves: 'e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Bc4 O-O O-O Nxe4 Nxe4 d5 Bd3 dxe4 Bxe4 Nd7',
        note: L('Der wichtigste Trick: Schwarz schlägt auf e4 und gabelt mit ...d5 Läufer und Springer. Schwarz bekommt die Figur zurück und hat ein freies Spiel.',
          'The key trick: Black takes on e4 and forks bishop and knight with ...d5. Black regains the piece and gets free play.') },
      { group: L('Läufer c4', 'Bishop c4'), name: L('Gabeltrick (7.Bxd5)', 'Fork trick (7.Bxd5)'),
        moves: 'e4 d6 d4 Nf6 Nc3 g6 Nf3 Bg7 Bc4 O-O O-O Nxe4 Nxe4 d5 Bxd5 Qxd5 Nc3 Qd8',
        note: L('Weiß gibt den Läufer zurück. Die Dame schlägt auf d5 und geht in Ruhe zurück. Schwarz hat das Läuferpaar.',
          'White gives the bishop back. The queen takes on d5 and retreats calmly. Black has the bishop pair.') },
      { group: L('Läufer c4', 'Bishop c4'), name: L('4.Bc4 mit Qe2', '4.Bc4 with Qe2'),
        moves: 'e4 d6 d4 Nf6 Nc3 g6 Bc4 Bg7 Qe2 c6 e5 Nd5 Bd2 Nxc3 Bxc3 O-O',
        note: L('Hier funktioniert der Gabeltrick nicht, weil die Dame e4 deckt. Stattdessen ...c6, damit der Springer auf d5 einen sicheren Platz hat.',
          'Here the fork trick fails because the queen covers e4. Instead ...c6, so the knight has a safe square on d5.') },

      { group: L('Andere 4. Züge', 'Other 4th moves'), name: L('Byrne-Variante 4.Bg5', 'Byrne Variation 4.Bg5'),
        moves: 'e4 d6 d4 Nf6 Nc3 g6 Bg5 Bg7 Qd2 h6 Bh4 g5 Bg3 Nh5',
        note: L('Der Läufer auf g5 ist lästig. Mit ...h6 und ...g5 wird er vertrieben, dann tauscht ...Nh5 ihn ab.',
          'The bishop on g5 is annoying. ...h6 and ...g5 chase it, then ...Nh5 trades it off.') },
      { group: L('Andere 4. Züge', 'Other 4th moves'), name: L('Fianchetto 4.g3', 'Fianchetto 4.g3'),
        moves: 'e4 d6 d4 Nf6 Nc3 g6 g3 Bg7 Bg2 O-O Nge2 e5 O-O c6',
        note: L('Ruhig von Weiß. Schwarz schlägt mit ...e5 im Zentrum zurück, ...c6 macht später ...b5 oder ...Qc7 möglich.',
          'Calm play by White. Black strikes in the centre with ...e5; ...c6 prepares ...b5 or ...Qc7 later.') },

      { group: L('Nebenzüge im 3. Zug', 'Sidelines on move 3'), name: L('3.Bd3 e5', '3.Bd3 e5'),
        moves: 'e4 d6 d4 Nf6 Bd3 e5 c3 d5 dxe5 Nxe4 Nf3 Be7 O-O O-O',
        note: L('Ohne Nc3 ist ...e5 sofort gut. Nach c3 schlägt Schwarz mit ...d5 zurück und stellt den Springer stark auf e4.',
          'Without Nc3, ...e5 is good at once. After c3 Black hits back with ...d5 and plants the knight on e4.') },
      { group: L('Nebenzüge im 3. Zug', 'Sidelines on move 3'), name: L('3.f3 e5', '3.f3 e5'),
        moves: 'e4 d6 d4 Nf6 f3 e5 d5 Be7 c4 O-O Nc3 c6',
        note: L('Weiß baut eine Mauer. Schwarz spielt ...e5 und später ...c6, um das Zentrum aufzubrechen.',
          'White builds a wall. Black plays ...e5 and later ...c6 to break the centre.') },
      { group: L('Nebenzüge im 3. Zug', 'Sidelines on move 3'), name: L('3.Nd2', '3.Nd2'),
        moves: 'e4 d6 d4 Nf6 Nd2 g6 Ngf3 Bg7 Bd3 O-O O-O c5 c3 cxd4 cxd4 Nc6',
        note: L('Normale Pirc-Aufstellung, dann ...c5 und ...Nc6 gegen d4.',
          'Normal Pirc setup, then ...c5 and ...Nc6 against d4.') },
      { group: L('Nebenzüge im 3. Zug', 'Sidelines on move 3'), name: L('Falle: 3.e5? dxe5', 'Trap: 3.e5? dxe5'),
        moves: 'e4 d6 d4 Nf6 e5 dxe5 dxe5 Qxd1+ Kxd1 Ng4',
        note: L('3.e5 sieht aktiv aus, ist aber ein Fehler. Nach dem Damentausch greift ...Ng4 den Bauern e5 an, und Weiß hat nicht mehr rochiert. Schwarz gewinnt den Bauern.',
          '3.e5 looks active but is a mistake. After the queen trade ...Ng4 attacks e5 and White can no longer castle. Black wins the pawn.') },

      { group: L('Andere Zugfolgen', 'Other move orders'), name: L('2.Nf3', '2.Nf3'),
        moves: 'e4 d6 Nf3 Nf6 Nc3 g6 d4 Bg7 Be2 O-O O-O c6',
        note: L('Gleiche Stellung wie im Klassischen System, nur mit anderer Zugfolge. Schwarz spielt einfach seinen Aufbau.',
          'Same position as the Classical, just a different move order. Black simply plays the setup.') },
      { group: L('Andere Zugfolgen', 'Other move orders'), name: L('2.Nc3 und dann Be3', '2.Nc3 then Be3'),
        moves: 'e4 d6 Nc3 Nf6 d4 g6 Be3 c6 Qd2 b5',
        note: L('Führt in den 150-Angriff. Schwarz antwortet wie gewohnt mit ...c6 und ...b5.',
          'Transposes to the 150 Attack. Black answers as usual with ...c6 and ...b5.') },
    ],
  },
];
