import type { Text } from '../lib/i18n';

export interface Endgame {
  id: string;
  icon: string;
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
    id: 'kq', icon: '👑', goal: 'mate', maxMoves: 15,
    name: L('Damen-Matt', 'Queen mate'), fen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1',
    desc: L('König und Dame gegen König. Setze in höchstens 15 Zügen matt.', 'King and queen vs king. Deliver mate within 15 moves.'),
    tip: L('Drängen den König mit der Dame an den Rand (Springerabstand!), dann den eigenen König heranholen. Vorsicht vor Patt!', 'Push the king to the edge with the queen (a knight’s move away!), then bring your king. Beware of stalemate!'),
  },
  {
    id: 'rr', icon: '🪜', goal: 'mate', maxMoves: 12,
    name: L('Treppenmatt mit zwei Türmen', 'Ladder mate with two rooks'), fen: '8/8/3k4/8/8/8/8/R3K2R w - - 0 1',
    desc: L('Zwei Türme schieben den König Reihe für Reihe an den Rand.', 'Two rooks push the king rank by rank to the edge.'),
    tip: L('Ein Turm sperrt eine Reihe ab, der andere gibt Schach auf der nächsten. Greift der König einen Turm an, zieh ihn weit weg auf die andere Seite.', 'One rook cuts off a rank, the other checks on the next one. If the king attacks a rook, move it far away to the other side.'),
  },
  {
    id: 'kr', icon: '🏰', goal: 'mate', maxMoves: 25,
    name: L('Turm-Matt', 'Rook mate'), fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1',
    desc: L('König und Turm gegen König. Setze in höchstens 25 Zügen matt.', 'King and rook vs king. Deliver mate within 25 moves.'),
    tip: L('Der Turm sperrt eine „Box“ um den König ab. Mach die Box mit Hilfe deines Königs immer kleiner. Opposition der Könige + Turmschach = Matt.', 'The rook builds a “box” around the king. Shrink the box with help of your king. Kings in opposition + rook check = mate.'),
  },
  {
    id: 'bb', icon: '⛪', goal: 'mate', maxMoves: 30,
    name: L('Matt mit zwei Läufern', 'Two bishops mate'), fen: '8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1',
    desc: L('Für Fortgeschrittene: zwei Läufer und König setzen in höchstens 30 Zügen matt.', 'Advanced: two bishops and king mate within 30 moves.'),
    tip: L('Die Läufer nebeneinander bilden eine Wand. Treib den König in eine Ecke – dein König muss mithelfen.', 'Bishops side by side form a wall. Drive the king into a corner – your king must help.'),
  },
  {
    id: 'kpk-win', icon: '♙', goal: 'promote',
    name: L('Bauer durchbringen', 'Promote the pawn'), fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1',
    desc: L('König und Bauer gegen König. Bring den Bauern zur Dame!', 'King and pawn vs king. Make a queen!'),
    tip: L('Der König geht vor dem Bauern. Mit dem König auf der 6. Reihe vor dem Bauern ist es immer gewonnen. Achte auf Patt!', 'The king goes in front of the pawn. With the king on the 6th rank in front of the pawn it is always winning. Watch out for stalemate!'),
  },
  {
    id: 'kpk-draw', icon: '🧱', goal: 'draw', maxMoves: 30,
    name: L('Bauernendspiel verteidigen', 'Defend the pawn ending'), fen: '4k3/8/8/4K3/4P3/8/8/8 b - - 0 1',
    desc: L('Du spielst Schwarz. Halte das Remis 30 Züge lang oder erreiche ein Remis.', 'You play Black. Hold the draw for 30 moves or reach a draw.'),
    tip: L('Bleib vor dem Bauern und nimm die Opposition: Stehen sich die Könige mit einem Feld Abstand gegenüber, muss der andere weichen.', 'Stay in front of the pawn and take the opposition: when kings face each other one square apart, the other must give way.'),
  },
  {
    id: 'breakthrough', icon: '💥', goal: 'promote',
    name: L('Bauerndurchbruch', 'Pawn breakthrough'), fen: '6k1/ppp5/8/PPP5/8/8/8/6K1 w - - 0 1',
    desc: L('Drei gegen drei – aber du kannst durchbrechen! Mach eine Dame.', 'Three against three – but you can break through! Make a queen.'),
    tip: L('Der Trick beginnt mit dem mittleren Bauern: b6!', 'The trick starts with the middle pawn: b6!'),
  },
  {
    id: 'lucena', icon: '🌉', goal: 'promote',
    name: L('Lucena-Stellung (Brückenbau)', 'Lucena position (building a bridge)'), fen: '1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1',
    desc: L('Das wichtigste Turmendspiel: Bring den Bauern durch.', 'The most important rook ending: get the pawn through.'),
    tip: L('Turm auf die 4. Reihe („Brücke bauen“), dann mit dem König raus. Kommen Seitenschachs, schützt der Turm auf der 4. Reihe den König.', 'Rook to the 4th rank (“build a bridge”), then walk the king out. When side checks come, the rook on the 4th rank shields the king.'),
  },
  {
    id: 'philidor', icon: '🛡️', goal: 'draw', maxMoves: 30,
    name: L('Philidor-Stellung', 'Philidor position'), fen: '3k4/8/r7/3PK3/8/8/8/7R b - - 0 1',
    desc: L('Du spielst Schwarz. Halte das Turmendspiel remis.', 'You play Black. Hold the rook ending to a draw.'),
    tip: L('Turm auf der 6. Reihe lassen, bis der Bauer vorrückt. Dann Turm nach hinten und von hinten Schach geben.', 'Keep the rook on the 6th rank until the pawn advances. Then go back with the rook and check from behind.'),
  },
];
