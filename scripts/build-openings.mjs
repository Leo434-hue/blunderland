// Baut aus der Lichess-Eröffnungsliste (CC0) eine Zuordnung Stellung -> [ECO, Name].
// Aufruf: node scripts/build-openings.mjs <ordner-mit-a-e.tsv> public/data/openings.json
import fs from 'node:fs';
import path from 'node:path';
import { Chess } from 'chess.js';

const dir = process.argv[2];
const out = {};
for (const f of ['a', 'b', 'c', 'd', 'e']) {
  const lines = fs.readFileSync(path.join(dir, `${f}.tsv`), 'utf8').trim().split('\n').slice(1);
  for (const line of lines) {
    const [eco, name, pgn] = line.split('\t');
    const c = new Chess();
    c.loadPgn(pgn);
    out[c.fen().split(' ').slice(0, 4).join(' ')] = [eco, name];
  }
}
fs.writeFileSync(process.argv[3], JSON.stringify(out));
console.log(Object.keys(out).length, 'Stellungen');
