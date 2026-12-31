import { Chess, type Square } from 'chess.js';
import { useEffect, useMemo, useState } from 'react';
import Board, { type Arrow } from '../components/Board';
import { EvalBar, EvalGraph, MoveList, NavButtons, Avatar } from '../components/Widgets';
import { botById } from '../data/bots';
import { formatEval } from '../lib/engine';
import { useT } from '../lib/i18n';
import { CLS_INFO, CLS_ORDER, reviewGame, type GameReview, type MoveReview } from '../lib/review';
import { go, handoff } from '../lib/router';
import { playMoveSound } from '../lib/sound';
import { games } from '../lib/storage';
import Retry, { mistakePlies } from './Retry';

export default function Review({ id }: { id?: string }) {
  const { tr, lang } = useT();
  const game = useMemo(() => (id ? games.get(id) : undefined), [id]);
  const [review, setReview] = useState<GameReview | null>(() => (game?.review as GameReview) ?? null);
  const [progressV, setProgress] = useState<[number, number] | null>(null);
  const [ply, setPly] = useState(0);
  const [retry, setRetry] = useState(false);
  const [orientation, setOrientation] = useState<'w' | 'b'>(game?.playerColor ?? 'w');

  const fens = useMemo(() => {
    if (!game) return [];
    const c = new Chess(game.startFen);
    const f = [c.fen()];
    const last: ([string, string] | null)[] = [null];
    for (const m of game.moves) {
      const r = c.move(m);
      f.push(c.fen());
      last.push([r.from, r.to]);
    }
    return f.map((fen, i) => ({ fen, last: last[i] }));
  }, [game]);

  useEffect(() => {
    if (!game || review) return;
    let cancelled = false;
    reviewGame(game.moves, game.startFen, (d, t) => !cancelled && setProgress([d, t]), 14, () => cancelled).then((r) => {
      if (cancelled || !r) return;
      games.save({ ...game, review: r });
      setReview(r);
      setProgress(null);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') setPly((p) => Math.max(0, p - 1));
      if (e.key === 'ArrowRight') setPly((p) => Math.min(fens.length - 1, p + 1));
      if (e.key === 'x') setOrientation((o) => (o === 'w' ? 'b' : 'w'));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fens.length]);

  if (!game) {
    return (
      <div className="card">
        <h2>{tr('Partie nicht gefunden', 'Game not found')}</h2>
        <a href="#/history">{tr('Zu meinen Partien', 'To my games')}</a>
      </div>
    );
  }

  if (retry && review) return <Retry game={game} review={review} fens={fens} onExit={() => setRetry(false)} />;
  const mistakes = review ? mistakePlies(game, review).length : 0;

  const setPlyS = (p: number) => {
    if (p === ply + 1 && game.moves[p - 1]) playMoveSound(game.moves[p - 1]);
    setPly(p);
  };

  const mv: MoveReview | undefined = review && ply > 0 ? review.moves[ply - 1] : undefined;
  const cur = fens[ply];
  const arrows: Arrow[] = [];
  const badges: Record<string, { icon: string; color: string }> = {};
  if (mv && cur.last) {
    badges[cur.last[1]] = { icon: CLS_INFO[mv.cls].icon, color: CLS_INFO[mv.cls].color };
    if (mv.bestUci && !['best', 'brilliant', 'great', 'book', 'excellent'].includes(mv.cls)) {
      arrows.push({ from: mv.bestUci.slice(0, 2), to: mv.bestUci.slice(2, 4), color: '#81b64ccc' });
    }
  }
  const evalCp = review ? review.evals[ply] : null;
  const evalMate = review && ply > 0 ? review.moves[ply - 1].mateAfter : null;

  const names = { w: game.white, b: game.black };
  const bot = botById(game.botId);

  const counts = (c: 'w' | 'b') => {
    const r: Record<string, number> = {};
    review?.moves.filter((m) => m.color === c).forEach((m) => (r[m.cls] = (r[m.cls] ?? 0) + 1));
    return r;
  };
  const cw = counts('w');
  const cb = counts('b');

  /** Warum war der Zug schlecht? Beste Antwort des Gegners und verpasste Chance in Worten */
  const why = () => {
    if (!mv || !review || !['inaccuracy', 'mistake', 'blunder'].includes(mv.cls)) return '';
    const name = (t: string) => ({ p: tr('einen Bauern', 'a pawn'), n: tr('einen Springer', 'a knight'), b: tr('einen Läufer', 'a bishop'), r: tr('einen Turm', 'a rook'), q: tr('die Dame', 'the queen') })[t] ?? '';
    const mateFor = (m: number | null) => (m === null || m === 0 ? null : (m > 0) === (mv.color === 'w') ? 'me' : 'opp');
    let s = '';
    const missed = mv.bestUci && new Chess(fens[ply - 1].fen).get(mv.bestUci.slice(2, 4) as Square);
    const before = ply > 1 ? review.moves[ply - 2].mateAfter : null;
    if (mateFor(before) === 'me' && mateFor(mv.mateAfter) !== 'me') s += tr(` Hier gab es ein Matt in ${Math.abs(before!)}.`, ` There was a mate in ${Math.abs(before!)}.`);
    else if (missed) s += tr(` Das hätte ${name(missed.type)} geschlagen.`, ` It would have captured ${name(missed.type)}.`);
    if (mateFor(mv.mateAfter) === 'opp') return s + tr(` Jetzt droht Matt in ${Math.abs(mv.mateAfter!)}.`, ` Now mate in ${Math.abs(mv.mateAfter!)} is coming.`);
    const reply = review.moves[ply];
    if (reply?.bestUci && reply.bestSan) {
      const hit = new Chess(cur.fen).get(reply.bestUci.slice(2, 4) as Square);
      s += hit ? tr(` Die stärkste Antwort ist ${reply.bestSan} und schlägt ${name(hit.type)}.`, ` The strongest reply is ${reply.bestSan}, capturing ${name(hit.type)}.`)
        : tr(` Die stärkste Antwort ist ${reply.bestSan}.`, ` The strongest reply is ${reply.bestSan}.`);
    }
    return s;
  };

  const coach = () => {
    if (!review) return null;
    if (!mv) return tr('Startstellung. Klicke auf einen Zug oder nutze die Pfeiltasten.', 'Starting position. Click a move or use the arrow keys.');
    const info = CLS_INFO[mv.cls];
    const label = lang === 'en' ? info.en : info.de;
    let extra = '';
    if (['inaccuracy', 'mistake', 'blunder'].includes(mv.cls) && mv.bestSan)
      extra = tr(` Besser war ${mv.bestSan}.`, ` ${mv.bestSan} was better.`) + why();
    else if (mv.cls === 'good' || mv.cls === 'excellent') extra = mv.bestSan ? tr(` Bester Zug: ${mv.bestSan}.`, ` Best was ${mv.bestSan}.`) : '';
    else if (mv.cls === 'brilliant') extra = tr(' Ein starkes Opfer!', ' A strong sacrifice!');
    else if (mv.cls === 'great') extra = tr(' Der einzige gute Zug in dieser Stellung.', ' The only good move in this position.');
    else if (mv.cls === 'book') extra = tr(' Bekannte Eröffnungstheorie.', ' Known opening theory.');
    return (
      <div className="feedback info" style={{ borderLeft: `5px solid ${info.color}` }}>
        <span className="cls-dot" style={{ background: info.color, width: 26, height: 26, fontSize: 12 }}>{info.icon}</span>
        <span>
          <b>{mv.san}</b> – {label}.{extra}
          <span className="muted small" style={{ marginLeft: 6 }}>({formatEval({ cp: mv.evalAfter, mate: mv.mateAfter, pv: [], depth: 0 })})</span>
        </span>
      </div>
    );
  };

  return (
    <div className="play-layout">
      <div>
        <div className="player-bar">
          <span className="name">{orientation === 'w' ? names.b : names.w}</span>
        </div>
        <div className="board-col">
          <EvalBar cp={evalCp} mate={evalMate} orientation={orientation} />
          <div className="board-wrap">
            <Board fen={cur.fen} orientation={orientation} lastMove={cur.last} arrows={arrows} badges={badges} />
          </div>
        </div>
        <div className="player-bar">
          <span className="name">{orientation === 'w' ? names.w : names.b}</span>
        </div>
      </div>
      <div className="side">
        <div className="card stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0 }}>{tr('Partie-Review', 'Game review')}</h2>
            {bot && <Avatar name={bot.name} color={bot.color} />}
          </div>
          <div className="muted small">
            {game.result} · {game.termination}
            {game.opening && <> · {game.opening}</>}
          </div>
          {mistakes > 0 && (
            <button className="btn primary" onClick={() => setRetry(true)}>{tr(`Fehler üben (${mistakes})`, `Learn from mistakes (${mistakes})`)}</button>
          )}
          {progressV && (
            <div className="stack">
              <div className="row"><span className="spinner" /> {tr('Stockfish analysiert die Partie…', 'Stockfish is analysing the game…')} {progressV[0]}/{progressV[1]}</div>
              <div className="progress"><div style={{ width: `${(progressV[0] / progressV[1]) * 100}%`, background: 'var(--accent)' }} /></div>
            </div>
          )}
          {review && (
            <>
              <EvalGraph
                values={review.evals}
                current={ply}
                onSelect={setPly}
                marks={review.moves
                  .map((m, i) => ({ i: i + 1, cls: m.cls }))
                  .filter((m) => ['blunder', 'mistake', 'brilliant', 'great'].includes(m.cls))
                  .map((m) => ({ i: m.i, color: CLS_INFO[m.cls].color }))}
              />
              <table className="summary-table">
                <tbody>
                  <tr>
                    <td className="small muted">{tr('Genauigkeit', 'Accuracy')}</td>
                    <td style={{ fontSize: '1.2rem' }}>{review.accuracy.w}</td>
                    <td />
                    <td style={{ fontSize: '1.2rem' }}>{review.accuracy.b}</td>
                  </tr>
                  <tr className="small muted">
                    <td />
                    <td>{names.w}</td>
                    <td />
                    <td>{names.b}</td>
                  </tr>
                  {CLS_ORDER.map((c) => (
                    <tr key={c}>
                      <td>{lang === 'en' ? CLS_INFO[c].en : CLS_INFO[c].de}</td>
                      <td style={{ color: CLS_INFO[c].color }}>{cw[c] ?? 0}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="cls-dot" style={{ background: CLS_INFO[c].color }}>{CLS_INFO[c].icon}</span>
                      </td>
                      <td style={{ color: CLS_INFO[c].color }}>{cb[c] ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
        {coach()}
        <div className="card stack">
          <MoveList
            moves={game.moves}
            current={ply}
            onSelect={setPly}
            decorate={(p) => {
              const m = review?.moves[p - 1];
              if (!m || !['brilliant', 'great', 'inaccuracy', 'mistake', 'blunder'].includes(m.cls)) return null;
              return <span className="cls-dot" style={{ background: CLS_INFO[m.cls].color }}>{CLS_INFO[m.cls].icon}</span>;
            }}
          />
          <NavButtons ply={ply} max={fens.length - 1} setPly={setPlyS}
            extra={<button className="btn small" onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}>{tr('Drehen', 'Flip')}</button>} />
          <div className="row">
            <button className="btn small" onClick={() => { handoff.set('analysis', { startFen: game.startFen, moves: game.moves, ply }); go('analysis'); }}>
              {tr('Im Analysebrett öffnen', 'Open in analysis board')}
            </button>
            {bot && <button className="btn small" onClick={() => go('play')}>{tr('Nochmal spielen', 'Play again')}</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
