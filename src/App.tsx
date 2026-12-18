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
import SettingsPage from './pages/Settings';

export default function App() {
  const route = useRoute();
  const { tr } = useT();
  const { settings } = useSettings();
  useEffect(() => setSoundEnabled(settings.sound), [settings.sound]);
  useEffect(() => {
    void loadOpenings();
  }, []);

  const nav: [string, string, string][] = [
    ['', '🏠', tr('Start', 'Home')],
    ['play', '♟️', tr('Spielen', 'Play')],
    ['puzzles', '🧩', tr('Puzzles', 'Puzzles')],
    ['openings', '📖', tr('Eröffnungen', 'Openings')],
    ['endgames', '🏁', tr('Endspiele', 'Endgames')],
    ['analysis', '🔍', tr('Analyse', 'Analysis')],
    ['history', '🗂️', tr('Meine Partien', 'My games')],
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
    case 'history': content = <History />; break;
    case 'settings': content = <SettingsPage />; break;
    default: content = <Home />;
  }

  return (
    <div className="app">
      <nav className="sidebar">
        <a className="logo" href="#/">
          <img src="pieces/cburnett/wN.svg" alt="" />
          <span>Blunder<b>land</b></span>
        </a>
        {nav.map(([path, ico, label]) => (
          <a key={path} href={'#/' + path} className={'nav-link' + (page === path || (page === 'review' && path === 'history') ? ' active' : '')}>
            <span className="ico">{ico}</span>
            {label}
          </a>
        ))}
        <div className="spacer" />
        <a href="#/settings" className={'nav-link' + (page === 'settings' ? ' active' : '')}>
          <span className="ico">⚙️</span>
          {tr('Einstellungen', 'Settings')}
        </a>
      </nav>
      <main className="main">
        <div className="page">{content}</div>
      </main>
    </div>
  );
}
