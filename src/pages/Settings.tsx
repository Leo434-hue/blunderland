import Board from '../components/Board';
import { useT } from '../lib/i18n';
import { BOARD_THEMES, PIECE_SETS, useSettings, type BoardTheme } from '../lib/settings';
import { play } from '../lib/sound';

export default function SettingsPage() {
  const { tr, lang } = useT();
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
              <button className={settings.lang === 'de' ? 'on' : ''} onClick={() => update({ lang: 'de' })}>Deutsch</button>
              <button className={settings.lang === 'en' ? 'on' : ''} onClick={() => update({ lang: 'en' })}>English</button>
            </div>
          </div>
          <div className="toggle">
            <span>{tr('Design', 'Theme')}</span>
            <div className="seg">
              <button className={!settings.dark ? 'on' : ''} onClick={() => update({ dark: false })}>{tr('Hell', 'Light')}</button>
              <button className={settings.dark ? 'on' : ''} onClick={() => update({ dark: true })}>{tr('Dunkel', 'Dark')}</button>
            </div>
          </div>
          <div className="pick-block">
            <span>{tr('Brett', 'Board')}</span>
            <div className="pick-grid">
              {(Object.keys(BOARD_THEMES) as BoardTheme[]).map((b) => {
                const t = BOARD_THEMES[b];
                return (
                  <button key={b} className={'swatch' + (settings.board === b ? ' on' : '')} onClick={() => update({ board: b })} title={t.name[lang === 'en' ? 1 : 0]}>
                    {t.image ? <span className="swatch-img" style={{ backgroundImage: `url(${t.image})` }} /> : (
                      <span className="swatch-sq">
                        <i style={{ background: t.light }} /><i style={{ background: t.dark }} /><i style={{ background: t.dark }} /><i style={{ background: t.light }} />
                      </span>
                    )}
                    <small>{t.name[lang === 'en' ? 1 : 0]}</small>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="pick-block">
            <span>{tr('Figuren', 'Pieces')}</span>
            <div className="pick-grid">
              {PIECE_SETS.map((p) => (
                <button key={p.id} className={'swatch' + (settings.pieces === p.id ? ' on' : '')} onClick={() => update({ pieces: p.id })}>
                  <span className="swatch-pieces"><img src={`pieces/${p.id}/wN.svg`} alt="" /><img src={`pieces/${p.id}/bQ.svg`} alt="" /></span>
                  <small>{p.name}</small>
                </button>
              ))}
            </div>
          </div>
          {toggle('sound', tr('Sounds', 'Sounds'))}
          {toggle('animations', tr('Animationen & Konfetti', 'Animations & confetti'))}
          {toggle('legalMoves', tr('Mögliche Züge anzeigen', 'Show legal moves'))}
        </div>
        <p className="muted small">
          {tr('Blunderland ist kostenlos und quelloffen (GPL-3.0). Engine: Stockfish 19 (GPL-3.0). Figuren: Fresca, Maestro, Staunty, Gioco (sadsnake1), California (Jerry S.) – CC BY-NC-SA 4.0; Classic (Colin M.L. Burnett) und Merida (Armando H. Marroquin) – GPLv2+; Chessnut (Alexis Luengas) – Apache 2.0. Holz- und Marmorbretter: Lichess (AGPLv3+). Puzzles und Eröffnungsnamen: Lichess-Datenbank (CC0).',
            'Blunderland is free and open source (GPL-3.0). Engine: Stockfish 19 (GPL-3.0). Pieces: Fresca, Maestro, Staunty, Gioco (sadsnake1), California (Jerry S.) – CC BY-NC-SA 4.0; Classic (Colin M.L. Burnett) and Merida (Armando H. Marroquin) – GPLv2+; Chessnut (Alexis Luengas) – Apache 2.0. Wood and marble boards: Lichess (AGPLv3+). Puzzles and opening names: Lichess database (CC0).')}
        </p>
      </div>
      <div className="side">
        <h3>{tr('Vorschau', 'Preview')}</h3>
        <Board fen="r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3" lastMove={['f1', 'c4']} movable="turn" />
      </div>
    </div>
  );
}
