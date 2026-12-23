import { useState } from 'react';
import { useT } from '../lib/i18n';
import { games } from '../lib/storage';
import { go } from '../lib/router';

export default function History() {
  const { tr, lang } = useT();
  const [list, setList] = useState(games.list);
  return (
    <div className="stack">
      <h1>{tr('Meine Partien', 'My games')}</h1>
      <div className="card">
        {list.length === 0 ? (
          <div className="muted">{tr('Noch keine Partien. Leg los unter „Spielen“!', 'No games yet. Get started under “Play”!')}</div>
        ) : (
          <table className="list">
            <thead>
              <tr className="muted small">
                <th>{tr('Datum', 'Date')}</th>
                <th>{tr('Spieler', 'Players')}</th>
                <th>{tr('Ergebnis', 'Result')}</th>
                <th>{tr('Eröffnung', 'Opening')}</th>
                <th>{tr('Züge', 'Moves')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((g) => {
                const won = (g.result === '1-0' && g.playerColor === 'w') || (g.result === '0-1' && g.playerColor === 'b');
                const draw = g.result === '1/2-1/2';
                return (
                  <tr key={g.id}>
                    <td className="small">{new Date(g.date).toLocaleString(lang === 'en' ? 'en-GB' : 'de-DE', { dateStyle: 'short', timeStyle: 'short' })}</td>
                    <td>{g.white}<br />{g.black}</td>
                    <td>
                      <span className="pill" style={{ background: draw ? undefined : won ? 'var(--good)' : 'var(--bad)', color: draw ? undefined : '#fff' }}>{g.result}</span>
                      <div className="muted small">{g.termination}</div>
                    </td>
                    <td className="small">{g.opening ?? '–'}</td>
                    <td>{Math.ceil(g.moves.length / 2)}</td>
                    <td>
                      <div className="row" style={{ flexWrap: 'nowrap' }}>
                        <button className="btn small primary" onClick={() => go('review/' + g.id)}>Review</button>
                        <button className="btn small ghost" title={tr('Löschen', 'Delete')} onClick={() => { games.remove(g.id); setList(games.list()); }}>{tr('Löschen', 'Delete')}</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
      <p className="muted small">{tr('Deine Partien werden in diesem Browser gespeichert. Mit Version 2 kommen Konten, dann sind sie auf allen Geräten verfügbar.', 'Your games are stored in this browser. Version 2 adds accounts so they are available on all devices.')}</p>
    </div>
  );
}
