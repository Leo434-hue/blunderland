import type { Text } from '../lib/i18n';

export interface OpeningLine {
  name: Text;
  moves: string; // SAN, durch Leerzeichen getrennt
}

export interface Opening {
  id: string;
  name: Text;
  side: 'w' | 'b';
  icon: string;
  desc: Text;
  lines: OpeningLine[];
}

const L = (de: string, en: string): Text => ({ de, en });

export const OPENINGS: Opening[] = [
  {
    id: 'italian', side: 'w', icon: '🍕', name: L('Italienische Partie', 'Italian Game'),
    desc: L('Klassisch und einfach: schnelle Entwicklung, Läufer auf c4 zielt auf f7.', 'Classical and simple: fast development, the bishop on c4 eyes f7.'),
    lines: [
      { name: L('Giuoco Piano mit c3 und d4', 'Giuoco Piano with c3 and d4'), moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d4 exd4 cxd4 Bb4+ Bd2 Bxd2+ Nbxd2 d5' },
      { name: L('Giuoco Pianissimo (ruhig)', 'Giuoco Pianissimo (quiet)'), moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 d3 Nf6 c3 d6 O-O O-O Re1 a6' },
      { name: L('Zweispringerspiel mit d3', 'Two Knights with d3'), moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Be7 O-O O-O Re1 d6 c3' },
    ],
  },
  {
    id: 'ruy', side: 'w', icon: '🇪🇸', name: L('Spanische Partie', 'Ruy Lopez'),
    desc: L('Eine der ältesten und stärksten Eröffnungen. Druck auf den Springer c6.', 'One of the oldest and strongest openings. Pressure on the c6 knight.'),
    lines: [
      { name: L('Geschlossene Variante', 'Closed variation'), moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3 O-O h3' },
      { name: L('Berliner Verteidigung', 'Berlin Defence'), moves: 'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8' },
      { name: L('Abtauschvariante', 'Exchange variation'), moves: 'e4 e5 Nf3 Nc6 Bb5 a6 Bxc6 dxc6 O-O f6 d4 exd4 Nxd4' },
    ],
  },
  {
    id: 'london', side: 'w', icon: '🎩', name: L('Londoner System', 'London System'),
    desc: L('Ein festes System, das fast immer gleich aufgebaut wird. Ideal für Hobbyspieler.', 'A solid system with almost always the same setup. Ideal for club players.'),
    lines: [
      { name: L('Gegen ...d5 und ...c5', 'Against ...d5 and ...c5'), moves: 'd4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3 O-O Bd3' },
      { name: L('Gegen Königsindisch-Aufbau', 'Against a King’s Indian setup'), moves: 'd4 Nf6 Bf4 g6 e3 Bg7 Nf3 O-O Be2 d6 h3 c5 c3' },
      { name: L('Früher Gegenstoß ...c5', 'Early ...c5 counter'), moves: 'd4 d5 Bf4 c5 e3 Nc6 c3 Nf6 Nd2 e6 Ngf3 Bd6 Bg3' },
    ],
  },
  {
    id: 'qgd', side: 'w', icon: '👸', name: L('Damengambit', 'Queen’s Gambit'),
    desc: L('Weiß bietet einen Bauern an, um das Zentrum zu kontrollieren.', 'White offers a pawn to control the centre.'),
    lines: [
      { name: L('Abgelehnt (orthodox)', 'Declined (orthodox)'), moves: 'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3 h6 Bh4' },
      { name: L('Angenommen', 'Accepted'), moves: 'd4 d5 c4 dxc4 e4 e5 Nf3 exd4 Bxc4 Nc6 O-O' },
      { name: L('Slawische Antwort', 'Slav reply'), moves: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4' },
    ],
  },
  {
    id: 'english', side: 'w', icon: '☕', name: L('Englische Eröffnung', 'English Opening'),
    desc: L('Flexibel und positionell: Weiß kontrolliert d5 vom Flügel aus.', 'Flexible and positional: White controls d5 from the flank.'),
    lines: [
      { name: L('Umgekehrtes Sizilianisch', 'Reversed Sicilian'), moves: 'c4 e5 Nc3 Nf6 g3 d5 cxd5 Nxd5 Bg2 Nb6 Nf3 Nc6 O-O Be7' },
      { name: L('Symmetrische Variante', 'Symmetrical variation'), moves: 'c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 Nf3 Nf6 O-O O-O' },
    ],
  },
  {
    id: 'sicilian', side: 'b', icon: '🌋', name: L('Sizilianische Verteidigung', 'Sicilian Defence'),
    desc: L('Die beliebteste Antwort auf 1.e4: unausgeglichen und kämpferisch.', 'The most popular reply to 1.e4: unbalanced and fighting.'),
    lines: [
      { name: L('Najdorf mit Be3', 'Najdorf with Be3'), moves: 'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3 Be7' },
      { name: L('Gegen Alapin (2.c3)', 'Against the Alapin (2.c3)'), moves: 'e4 c5 c3 Nf6 e5 Nd5 d4 cxd4 Nf3 Nc6 cxd4 d6' },
      { name: L('Gegen Grand-Prix-Angriff', 'Against the Grand Prix'), moves: 'e4 c5 Nc3 Nc6 f4 g6 Nf3 Bg7 Bb5 Nd4 O-O a6' },
    ],
  },
  {
    id: 'carokann', side: 'b', icon: '🛡️', name: L('Caro-Kann-Verteidigung', 'Caro-Kann Defence'),
    desc: L('Solide und sicher. Der Läufer kommt vor ...e6 heraus.', 'Solid and safe. The bishop comes out before ...e6.'),
    lines: [
      { name: L('Hauptvariante', 'Main line'), moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7' },
      { name: L('Vorstoßvariante', 'Advance variation'), moves: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 O-O Nc6' },
      { name: L('Abtauschvariante', 'Exchange variation'), moves: 'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4 Bg4 Qb3 Qd7' },
    ],
  },
  {
    id: 'french', side: 'b', icon: '🥖', name: L('Französische Verteidigung', 'French Defence'),
    desc: L('Fester Aufbau mit ...e6 und ...d5, Gegenangriff mit ...c5.', 'Solid setup with ...e6 and ...d5, counterattack with ...c5.'),
    lines: [
      { name: L('Vorstoßvariante', 'Advance variation'), moves: 'e4 e6 d4 d5 e5 c5 c3 Nc6 Nf3 Qb6 a3 c4' },
      { name: L('Winawer-Variante', 'Winawer variation'), moves: 'e4 e6 d4 d5 Nc3 Bb4 e5 c5 a3 Bxc3+ bxc3 Ne7' },
      { name: L('Abtauschvariante', 'Exchange variation'), moves: 'e4 e6 d4 d5 exd5 exd5 Nf3 Nf6 Bd3 Bd6 O-O O-O' },
    ],
  },
  {
    id: 'scandi', side: 'b', icon: '❄️', name: L('Skandinavische Verteidigung', 'Scandinavian Defence'),
    desc: L('Sofort ...d5! Schwarz bestimmt das Spiel ab dem ersten Zug.', 'Immediately ...d5! Black dictates play from move one.'),
    lines: [
      { name: L('Hauptvariante mit Da5', 'Main line with Qa5'), moves: 'e4 d5 exd5 Qxd5 Nc3 Qa5 d4 Nf6 Nf3 Bf5 Bc4 e6 Bd2 c6' },
      { name: L('Gegen 3.Sf3', 'Against 3.Nf3'), moves: 'e4 d5 exd5 Qxd5 Nf3 Nf6 d4 Bg4 Be2 e6 O-O Nc6' },
    ],
  },
  {
    id: 'kid', side: 'b', icon: '🏰', name: L('Königsindische Verteidigung', 'King’s Indian Defence'),
    desc: L('Schwarz lässt Weiß das Zentrum und greift es später an.', 'Black lets White take the centre and attacks it later.'),
    lines: [
      { name: L('Klassische Variante', 'Classical variation'), moves: 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 O-O Nc6 d5 Ne7' },
      { name: L('Fianchetto-Variante', 'Fianchetto variation'), moves: 'd4 Nf6 c4 g6 Nf3 Bg7 g3 O-O Bg2 d6 O-O Nbd7 Nc3 e5' },
    ],
  },
  {
    id: 'slav', side: 'b', icon: '🧱', name: L('Slawische Verteidigung', 'Slav Defence'),
    desc: L('Gegen das Damengambit: ...c6 stützt d5, der Läufer bleibt frei.', 'Against the Queen’s Gambit: ...c6 supports d5, the bishop stays free.'),
    lines: [
      { name: L('Hauptvariante', 'Main line'), moves: 'd4 d5 c4 c6 Nf3 Nf6 Nc3 dxc4 a4 Bf5 e3 e6 Bxc4 Bb4 O-O O-O' },
      { name: L('Gegen 4.e3', 'Against 4.e3'), moves: 'd4 d5 c4 c6 Nc3 Nf6 e3 Bf5 Nf3 e6 Nh4 Bg6' },
    ],
  },
];
