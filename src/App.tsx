import { useEffect } from 'react';
import { useRoute } from './lib/router';
import { useT } from './lib/i18n';
import { useSettings } from './lib/settings';
import { setSoundEnabled } from './lib/sound';
import { loadOpenings } from './lib/openings';
import Home from './pages/Home';
import Play from './pages/Play';
import Review from './pages/Review';
import Analysis from './pages/Analysis';
import Puzzles from './pages/Puzzles';
import Openings from './pages/Openings';
import Endgames from './pages/Endgames';
import History from './pages/History';
import Stats from './pages/Stats';
import Coords from './pages/Coords';
import SettingsPage from './pages/Settings';
import { PieceIcon } from './components/Widgets';

export default function App() {
  const route = useRoute();
  const { tr } = useT();
  const { settings } = useSettings();
  useEffect(() => setSoundEnabled(settings.sound), [settings.sound]);
  useEffect(() => {
    void loadOpenings();
  }, []);

  const nav: [string, 'K' | 'Q' | 'R' | 'B' | 'N' | 'P', string][] = [
    ['', 'K', tr('Start', 'Home')],
    ['play', 'P', tr('Spielen', 'Play')],
    ['puzzles', 'N', tr('Puzzles', 'Puzzles')],
    ['openings', 'B', tr('Eröffnungen', 'Openings')],
    ['endgames', 'R', tr('Endspiele', 'Endgames')],
    ['analysis', 'Q', tr('Analyse', 'Analysis')],
  ];

  const page = route[0] ?? '';
  let content;
  switch (page) {
    case 'play': content = <Play key={location.hash} />; break;
    case 'review': content = <Review id={route[1]} key={route[1]} />; break;
    case 'analysis': content = <Analysis />; break;
    case 'puzzles': content = <Puzzles sub={route[1]} arg={route[2]} key={route.join('/')} />; break;
    case 'openings': content = <Openings id={route[1]} key={route[1] ?? 'list'} />; break;
    case 'endgames': content = <Endgames id={route[1]} key={route[1] ?? 'list'} />; break;
    case 'coords': content = <Coords />; break;
    case 'stats': content = <Stats />; break;
    case 'history': content = <History />; break;
    case 'settings': content = <SettingsPage />; break;
    default: content = <Home />;
  }

  return (
    <div className="app">
      <nav className="sidebar">
        <a className="logo" href="#/">
          <PieceIcon piece="N" size={30} />
          <span>Blunderland</span>
        </a>
        {nav.map(([path, ico, label]) => (
          <a key={path} href={'#/' + path} className={'nav-link' + (page === path || (page === 'coords' && path === 'puzzles') ? ' active' : '')}>
            <PieceIcon piece={ico} />
            {label}
          </a>
        ))}
        <div className="nav-sep" />
        <a href="#/history" className={'nav-link plain' + (page === 'history' || page === 'review' ? ' active' : '')}>
          {tr('Meine Partien', 'My games')}
        </a>
        <a href="#/stats" className={'nav-link plain' + (page === 'stats' ? ' active' : '')}>
          {tr('Statistik', 'Statistics')}
        </a>
        <a href="#/settings" className={'nav-link plain' + (page === 'settings' ? ' active' : '')}>
          {tr('Einstellungen', 'Settings')}
        </a>
        <div className="spacer" />
        <div className="nav-foot muted small">{tr('Kostenlos · Stockfish 19', 'Free · Stockfish 19')}</div>
      </nav>
      <main className="main">
        <div className="page">{content}</div>
      </main>
    </div>
  );
}
