import Board from '../components/Board';
import { useT } from '../lib/i18n';
import { BOARD_THEMES, useSettings, type BoardTheme } from '../lib/settings';
import { play } from '../lib/sound';

export default function SettingsPage() {
  const { tr } = useT();
  const { settings, update } = useSettings();
  const toggle = (key: 'dark' | 'sound' | 'animations' | 'legalMoves', label: string) => (
    <div className="toggle">
      <span>{label}</span>
      <div className="seg">
        <button className={settings[key] ? 'on' : ''} onClick={() => { update({ [key]: true }); if (key === 'sound') setTimeout(() => play('move'), 50); }}>{tr('An', 'On')}</button>
        <button className={!settings[key] ? 'on' : ''} onClick={() => update({ [key]: false })}>{tr('Aus', 'Off')}</button>
      </div>
    </div>
  );
  return (
    <div className="play-layout" style={{ gridTemplateColumns: 'minmax(0, 520px) 360px' }}>
      <div className="stack">
        <h1>{tr('Einstellungen', 'Settings')}</h1>
        <div className="card">
          <div className="toggle">
            <span>{tr('Sprache', 'Language')}</span>
            <div className="seg">
              <button className={settings.lang === 'de' ? 'on' : ''} onClick={() => update({ lang: 'de' })}>🇩🇪 Deutsch</button>
              <button className={settings.lang === 'en' ? 'on' : ''} onClick={() => update({ lang: 'en' })}>🇬🇧 English</button>
            </div>
          </div>
          <div className="toggle">
            <span>{tr('Design', 'Theme')}</span>
            <div className="seg">
              <button className={!settings.dark ? 'on' : ''} onClick={() => update({ dark: false })}>☀️ {tr('Hell', 'Light')}</button>
              <button className={settings.dark ? 'on' : ''} onClick={() => update({ dark: true })}>🌙 {tr('Dunkel', 'Dark')}</button>
            </div>
          </div>
          <div className="toggle">
            <span>{tr('Brettfarben', 'Board colours')}</span>
            <div className="row">
              {(Object.keys(BOARD_THEMES) as BoardTheme[]).map((b) => (
                <button key={b} className={'swatch' + (settings.board === b ? ' on' : '')} onClick={() => update({ board: b })} title={b}>
                  <span style={{ background: BOARD_THEMES[b][0] }} />
                  <span style={{ background: BOARD_THEMES[b][1] }} />
                  <span style={{ background: BOARD_THEMES[b][1] }} />
                  <span style={{ background: BOARD_THEMES[b][0] }} />
                </button>
              ))}
            </div>
          </div>
          <div className="toggle">
            <span>{tr('Figuren', 'Pieces')}</span>
            <div className="seg">
              <button className={settings.pieces === 'cburnett' ? 'on' : ''} onClick={() => update({ pieces: 'cburnett' })}>Classic</button>
              <button className={settings.pieces === 'merida' ? 'on' : ''} onClick={() => update({ pieces: 'merida' })}>Merida</button>
            </div>
          </div>
          {toggle('sound', tr('Sounds', 'Sounds'))}
          {toggle('animations', tr('Animationen & Konfetti', 'Animations & confetti'))}
          {toggle('legalMoves', tr('Mögliche Züge anzeigen', 'Show legal moves'))}
        </div>
        <p className="muted small">
          {tr('Blunderland ist kostenlos und quelloffen (GPL-3.0). Engine: Stockfish 19 (GPL-3.0). Figuren: Colin M.L. Burnett und Armando H. Marroquin (GPLv2+). Puzzles und Eröffnungsnamen: Lichess-Datenbank (CC0).',
            'Blunderland is free and open source (GPL-3.0). Engine: Stockfish 19 (GPL-3.0). Pieces: Colin M.L. Burnett and Armando H. Marroquin (GPLv2+). Puzzles and opening names: Lichess database (CC0).')}
        </p>
      </div>
      <div className="side">
        <h3>{tr('Vorschau', 'Preview')}</h3>
        <Board fen="r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3" lastMove={['f1', 'c4']} movable="turn" />
      </div>
    </div>
  );
}
