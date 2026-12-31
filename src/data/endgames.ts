import type { Text } from '../lib/i18n';

export interface Endgame {
  id: string;
  name: Text;
  desc: Text;
  tip: Text;
  fen: string;
  /** mate = setze matt; promote = wandle einen Bauern um und gewinne; draw = halte remis */
  goal: 'mate' | 'promote' | 'draw';
  /** Zugbegrenzung (eigene Züge) */
  maxMoves?: number;
}

const L = (de: string, en: string): Text => ({ de, en });

export const ENDGAMES: Endgame[] = [
  {
    id: 'kq', goal: 'mate', maxMoves: 15,
    name: L('Damen-Matt', 'Queen mate'), fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1',
    desc: L('König und Dame gegen König. Setze in höchstens 15 Zügen matt.', 'King and queen vs king. Deliver mate within 15 moves.'),
    tip: L('Drängen den König mit der Dame an den Rand (Springerabstand!), dann den eigenen König heranholen. Vorsicht vor Patt!', 'Push the king to the edge with the queen (a knight’s move away!), then bring your king. Beware of stalemate!'),
  },
  {
    id: 'rr', goal: 'mate', maxMoves: 12,
    name: L('Treppenmatt mit zwei Türmen', 'Ladder mate with two rooks'), fen: '8/8/3k4/8/8/8/8/R3K2R w - - 0 1',
    desc: L('Zwei Türme schieben den König Reihe für Reihe an den Rand.', 'Two rooks push the king rank by rank to the edge.'),
    tip: L('Ein Turm sperrt eine Reihe ab, der andere gibt Schach auf der nächsten. Greift der König einen Turm an, zieh ihn weit weg auf die andere Seite.', 'One rook cuts off a rank, the other checks on the next one. If the king attacks a rook, move it far away to the other side.'),
  },
  {
    id: 'kr', goal: 'mate', maxMoves: 25,
    name: L('Turm-Matt', 'Rook mate'), fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1',
    desc: L('König und Turm gegen König. Setze in höchstens 25 Zügen matt.', 'King and rook vs king. Deliver mate within 25 moves.'),
    tip: L('Der Turm sperrt eine „Box“ um den König ab. Mach die Box mit Hilfe deines Königs immer kleiner. Opposition der Könige + Turmschach = Matt.', 'The rook builds a “box” around the king. Shrink the box with help of your king. Kings in opposition + rook check = mate.'),
  },
  {
    id: 'bb', goal: 'mate', maxMoves: 30,
    name: L('Matt mit zwei Läufern', 'Two bishops mate'), fen: '8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1',
    desc: L('Für Fortgeschrittene: zwei Läufer und König setzen in höchstens 30 Zügen matt.', 'Advanced: two bishops and king mate within 30 moves.'),
    tip: L('Die Läufer nebeneinander bilden eine Wand. Treib den König in eine Ecke – dein König muss mithelfen.', 'Bishops side by side form a wall. Drive the king into a corner – your king must help.'),
  },
  {
    id: 'bn', goal: 'mate', maxMoves: 50,
    name: L('Matt mit Springer und Läufer', 'Bishop and knight mate'), fen: '8/8/8/4k3/8/8/8/2B1K1N1 w - - 0 1',
    desc: L('Das schwierigste Grundmatt: Du hast 50 Züge, danach ist es nach der 50-Züge-Regel remis.', 'The hardest basic mate: you have 50 moves, after that it is a draw by the 50-move rule.'),
    tip: L('Erzwingen kannst du das Matt nur in einer Ecke, die die Farbe deines Läufers hat. Hier ist er schwarzfeldrig, also a1 oder h8. 1. König und Figuren ins Zentrum, den Gegner an den Rand drängen. 2. Er flieht in die falsche Ecke (a8 oder h1). Treib ihn von dort am Rand entlang in die richtige: Der Springer läuft dabei ein W (von a8 nach h8: c7–d5–e7–f5–g7), der Läufer sperrt die übrigen Fluchtfelder. 3. Dein König bleibt nah dran, das Matt gibt meist der Läufer.',
      'You can only force mate in a corner of your bishop’s colour. Here it is a dark-squared bishop, so a1 or h8. 1. Bring king and pieces to the centre and push the enemy king to the edge. 2. It will run to the wrong corner (a8 or h1). Drive it along the edge to the right one: the knight walks a W (from a8 to h8: c7–d5–e7–f5–g7) while the bishop covers the remaining escape squares. 3. Keep your king close; the bishop usually gives mate.'),
  },
  {
    id: 'kpk-win', goal: 'promote',
    name: L('Bauer durchbringen', 'Promote the pawn'), fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1',
    desc: L('König und Bauer gegen König. Bring den Bauern zur Dame!', 'King and pawn vs king. Make a queen!'),
    tip: L('Der König geht vor dem Bauern. Mit dem König auf der 6. Reihe vor dem Bauern ist es immer gewonnen. Achte auf Patt!', 'The king goes in front of the pawn. With the king on the 6th rank in front of the pawn it is always winning. Watch out for stalemate!'),
  },
  {
    id: 'kpk-draw', goal: 'draw', maxMoves: 30,
    name: L('Bauernendspiel verteidigen', 'Defend the pawn ending'), fen: '4k3/8/8/4K3/4P3/8/8/8 b - - 0 1',
    desc: L('Du spielst Schwarz. Halte das Remis 30 Züge lang oder erreiche ein Remis.', 'You play Black. Hold the draw for 30 moves or reach a draw.'),
    tip: L('Bleib vor dem Bauern und nimm die Opposition: Stehen sich die Könige mit einem Feld Abstand gegenüber, muss der andere weichen.', 'Stay in front of the pawn and take the opposition: when kings face each other one square apart, the other must give way.'),
  },
  {
    id: 'breakthrough', goal: 'promote',
    name: L('Bauerndurchbruch', 'Pawn breakthrough'), fen: '6k1/ppp5/8/PPP5/8/8/8/6K1 w - - 0 1',
    desc: L('Drei gegen drei – aber du kannst durchbrechen! Mach eine Dame.', 'Three against three – but you can break through! Make a queen.'),
    tip: L('Der Trick beginnt mit dem mittleren Bauern: b6!', 'The trick starts with the middle pawn: b6!'),
  },
  {
    id: 'lucena', goal: 'promote',
    name: L('Lucena-Stellung (Brückenbau)', 'Lucena position (building a bridge)'), fen: '1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1',
    desc: L('Das wichtigste Turmendspiel: Bring den Bauern durch.', 'The most important rook ending: get the pawn through.'),
    tip: L('Turm auf die 4. Reihe („Brücke bauen“), dann mit dem König raus. Kommen Seitenschachs, schützt der Turm auf der 4. Reihe den König.', 'Rook to the 4th rank (“build a bridge”), then walk the king out. When side checks come, the rook on the 4th rank shields the king.'),
  },
  {
    id: 'philidor', goal: 'draw', maxMoves: 30,
    name: L('Philidor-Stellung', 'Philidor position'), fen: '3k4/8/r7/3PK3/8/8/8/7R b - - 0 1',
    desc: L('Du spielst Schwarz. Halte das Turmendspiel remis.', 'You play Black. Hold the rook ending to a draw.'),
    tip: L('Turm auf der 6. Reihe lassen, bis der Bauer vorrückt. Dann Turm nach hinten und von hinten Schach geben.', 'Keep the rook on the 6th rank until the pawn advances. Then go back with the rook and check from behind.'),
  },
];
