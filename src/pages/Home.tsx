import { BOTS } from '../data/bots';
import { Avatar } from '../components/Widgets';
import { useT } from '../lib/i18n';
import { go } from '../lib/router';
import { games, progress } from '../lib/storage';
import { dailyKey } from './Puzzles';

export default function Home() {
  const { tr } = useT();
  const recent = games.list().slice(0, 5);
  const beaten = progress.get<string[]>('beatenBots', []);
  const dailyDone = progress.get<Record<string, boolean>>('daily', {})[dailyKey()];
  const friends = BOTS.filter((b) => b.friend);

  const tiles: [string, string, string, string][] = [
    ['play', '♟️', tr('Spielen', 'Play'), tr('Gegen 10 Bots – von Wobbly Walter bis zum King of Blunderland', 'Against 10 bots – from Wobbly Walter to the King of Blunderland')],
    ['puzzles/daily', '📅', tr('Tagesrätsel', 'Daily puzzle'), dailyDone ? tr('Heute schon gelöst ✅', 'Already solved today ✅') : tr('Ein neues Rätsel wartet auf dich', 'A new puzzle is waiting for you')],
    ['puzzles', '🧩', tr('Puzzles nach Thema', 'Puzzles by theme'), tr('Gabel, Fesselung, Matt in 2 …', 'Fork, pin, mate in 2 …')],
    ['openings', '📖', tr('Eröffnungstrainer', 'Opening trainer'), tr('Lerne deine Lieblingseröffnungen', 'Learn your favourite openings')],
    ['endgames', '🏁', tr('Endspiel-Training', 'Endgame training'), tr('Grundendspiele gegen Stockfish üben', 'Practise basic endgames against Stockfish')],
    ['analysis', '🔍', tr('Analysebrett', 'Analysis board'), tr('Stellung aufbauen oder PGN einfügen', 'Set up a position or paste a PGN')],
  ];

  return (
    <div className="stack" style={{ gap: 22 }}>
      <div className="hero">
        <div>
          <h1>Blunderland</h1>
          <p>{tr('Willkommen im Land der Patzer! Spiel gegen witzige Bots, analysiere deine Partien und werde mit Puzzles und Training immer besser – komplett kostenlos.', 'Welcome to the land of blunders! Play funny bots, review your games and get better with puzzles and training – completely free.')}</p>
        </div>
        <button className="btn big" onClick={() => go('play')}>♟️ {tr('Jetzt spielen', 'Play now')}</button>
      </div>

      <div className="grid cols-3">
        {tiles.map(([path, ico, title, desc]) => (
          <button key={path} className="card tile" onClick={() => go(path)}>
            <div className="big-ico">{ico}</div>
            <h3>{title}</h3>
            <div className="muted small">{desc}</div>
          </button>
        ))}
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
        <div className="card stack">
          <h2>{tr('Deine Freunde', 'Your friends')}</h2>
          {friends.map((b) => (
            <div key={b.id} className="row" style={{ flexWrap: 'nowrap' }}>
              <Avatar emoji={b.emoji} color={b.color} />
              <div style={{ flex: 1 }}>
                <b>{b.name}</b> <span className="muted small">{b.elo} Elo</span>
                {beaten.includes(b.id) && <span className="pill" style={{ marginLeft: 6 }}>✅ {tr('besiegt', 'beaten')}</span>}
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
