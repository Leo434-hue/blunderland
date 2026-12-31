import type { Text } from '../lib/i18n';
import whiteRaw from './repertoire/white.txt?raw';
import blackRaw from './repertoire/black.txt?raw';

export interface OpeningLine {
  name: Text;
  /** SAN, durch Leerzeichen getrennt */
  moves: string;
  /** Überschrift in der Variantenliste */
  group?: Text;
  /** Idee hinter der Variante */
  note?: Text;
}

export type OpeningCat = 'e4' | 'd4' | 'other';

export interface Opening {
  id: string;
  name: Text;
  side: 'w' | 'b';
  /** Weiß: eigener erster Zug. Schwarz: gegen welchen ersten Zug */
  cat: OpeningCat;
  /** Halbzüge für das Vorschaubrett in der Liste */
  showAfter?: number;
  desc: Text;
  lines: OpeningLine[];
}

const L = (de: string, en: string): Text => ({ de, en });

/** "Deutsch | English" (ohne Strich gilt der Text für beide Sprachen) */
function text(s: string): Text {
  const [de, en] = s.split(' | ');
  return L(de.trim(), (en ?? de).trim());
}

/**
 * Liest die Textdateien in ./repertoire:
 *   # id ; Seite ; Kategorie ; Vorschau-Halbzüge ; Name
 *   > Beschreibung
 *   = Gruppe
 *   - Name : Züge
 *   ~ Idee
 * Neue Varianten immer ans Ende einer Eröffnung setzen: Der Fortschritt wird unter "id:Nummer" gespeichert.
 */
function parse(raw: string): Opening[] {
  const out: Opening[] = [];
  let group: Text | undefined;
  for (const row of raw.split(/\r?\n/)) {
    const v = row.slice(2);
    const op = out[out.length - 1];
    if (row.startsWith('# ')) {
      const [id, side, cat, showAfter, name] = v.split(' ; ');
      group = undefined;
      out.push({ id, side: side as 'w' | 'b', cat: cat as OpeningCat, showAfter: Number(showAfter), name: text(name), desc: L('', ''), lines: [] });
    } else if (row.startsWith('> ')) op.desc = text(v);
    else if (row.startsWith('= ')) group = text(v);
    else if (row.startsWith('- ')) {
      const i = v.indexOf(' : ');
      op.lines.push({ name: text(v.slice(0, i)), moves: v.slice(i + 3).trim(), group });
    } else if (row.startsWith('~ ')) op.lines[op.lines.length - 1].note = text(v);
  }
  return out;
}

const PIRC: Opening = {
  id: 'pirc', side: 'b', cat: 'e4', showAfter: 6, name: L('Pirc-Verteidigung', 'Pirc Defence'),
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
};

const black = parse(blackRaw);
black.splice(black.findIndex((o) => o.id === 'modern'), 0, PIRC);

export const OPENINGS: Opening[] = [...parse(whiteRaw), ...black];
export const LINE_COUNT = OPENINGS.reduce((n, o) => n + o.lines.length, 0);
