import { BOTS } from '../data/bots';
import { Chess } from 'chess.js';
import { Avatar, MiniBoard, PieceIcon } from '../components/Widgets';
import { LINE_COUNT, OPENINGS } from '../data/openings';
import { useT } from '../lib/i18n';
import { go } from '../lib/router';
import { games, progress } from '../lib/storage';
import { dailyKey } from './Puzzles';

// Opernpartie: Morphy – Herzog Karl von Braunschweig & Graf Isouard, Paris 1858
const OPERA = 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#';
const operaFen = (() => {
  const c = new Chess();
  for (const m of OPERA.split(' ')) c.move(m);
  return c.fen();
})();

export default function Home() {
  const { tr } = useT();
  const recent = games.list().slice(0, 5);
  const beaten = progress.get<string[]>('beatenBots', []);
  const dailyDone = progress.get<Record<string, boolean>>('daily', {})[dailyKey()];
  const friends = BOTS.filter((b) => b.friend);

  const tiles: [string, 'K' | 'Q' | 'R' | 'B' | 'N' | 'P', string, string][] = [
    ['play', 'P', tr('Spielen', 'Play'), tr('Gegen 10 Bots, von Wobbly Walter bis zum King of Blunderland', 'Against 10 bots, from Wobbly Walter to the King of Blunderland')],
    ['puzzles/daily', 'N', tr('Tagesrätsel', 'Daily puzzle'), dailyDone ? tr('Heute schon gelöst', 'Already solved today') : tr('Ein neues Rätsel wartet', 'A new puzzle is waiting')],
    ['puzzles', 'N', tr('Puzzles', 'Puzzles'), tr('Mit Wertung, als Sprint oder nach Thema', 'Rated, as a sprint or by theme')],
    ['openings', 'B', tr('Eröffnungstrainer', 'Opening trainer'), tr(`${OPENINGS.length} Eröffnungen mit ${LINE_COUNT} Varianten für Weiß und Schwarz`, `${OPENINGS.length} openings with ${LINE_COUNT} lines for White and Black`)],
    ['endgames', 'R', tr('Endspiel-Training', 'Endgame training'), tr('Grundendspiele gegen Stockfish', 'Basic endgames against Stockfish')],
    ['analysis', 'Q', tr('Analysebrett', 'Analysis board'), tr('Stellung aufbauen oder PGN einfügen', 'Set up a position or paste a PGN')],
  ];

  return (
    <div className="stack" style={{ gap: 26 }}>
      <section className="hero">
        <div className="hero-text">
          <div className="eyebrow">{tr('Schach, kostenlos', 'Chess, for free')}</div>
          <h1>Blunderland</h1>
          <p>{tr('Spiel gegen Bots mit Charakter, lass deine Partien von Stockfish auswerten und trainiere Eröffnungen, Taktik und Endspiele.',
            'Play bots with character, let Stockfish review your games and train openings, tactics and endgames.')}</p>
          <div className="row" style={{ marginTop: 18 }}>
            <button className="btn big primary" onClick={() => go('play')}>{tr('Partie starten', 'Start a game')}</button>
            <button className="btn big" onClick={() => go('openings/pirc')}>{tr('Pirc trainieren', 'Train the Pirc')}</button>
          </div>
        </div>
        <figure className="hero-board">
          <MiniBoard fen={operaFen} lastMove={['d1', 'd8']} />
          <figcaption>{tr('Morphy gegen Herzog & Graf, Paris 1858. 17.Rd8 matt.', 'Morphy vs Duke & Count, Paris 1858. 17.Rd8 mate.')}</figcaption>
        </figure>
      </section>

      <div className="tile-grid">
        {tiles.map(([path, ico, title, desc]) => (
          <button key={path} className="card tile feature" onClick={() => go(path)}>
            <PieceIcon piece={ico} size={26} />
            <div>
              <h3>{title}</h3>
              <div className="muted small">{desc}</div>
            </div>
          </button>
        ))}
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
        <div className="card stack">
          <h2>{tr('Deine Freunde', 'Your friends')}</h2>
          {friends.map((b) => (
            <div key={b.id} className="row" style={{ flexWrap: 'nowrap' }}>
              <Avatar name={b.name} color={b.color} />
              <div style={{ flex: 1 }}>
                <b>{b.name}</b> <span className="muted small">{b.elo} Elo</span>
                {beaten.includes(b.id) && <span className="pill good" style={{ marginLeft: 6 }}>{tr('besiegt', 'beaten')}</span>}
              </div>
              <button className="btn small" onClick={() => { progress.set('playSetup', { ...progress.get('playSetup', { color: 'random', tc: 'none' }), botId: b.id }); go('play'); }}>
                {tr('Herausfordern', 'Challenge')}
              </button>
            </div>
          ))}
          <div className="muted small">
            {tr(`Besiegte Bots: ${beaten.length} von ${BOTS.length}`, `Bots beaten: ${beaten.length} of ${BOTS.length}`)}
          </div>
        </div>
        <div className="card stack">
          <h2>{tr('Letzte Partien', 'Recent games')}</h2>
          {recent.length === 0 && <div className="muted">{tr('Noch keine Partien gespielt.', 'No games played yet.')}</div>}
          {recent.map((g) => (
            <a key={g.id} href={'#/review/' + g.id} className="row" style={{ color: 'inherit', justifyContent: 'space-between' }}>
              <span>{g.white} – {g.black}</span>
              <span className="pill">{g.result}</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
