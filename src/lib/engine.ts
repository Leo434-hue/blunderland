// Stockfish läuft als Web Worker direkt im Browser (keine Serverkosten).

export interface EngineLine {
  /** Bewertung aus Sicht von Weiß in Centipawns (bei Matt: ±100000 minus Zugzahl) */
  cp: number;
  /** Matt in n Zügen aus Sicht von Weiß (positiv = Weiß setzt matt), sonst null */
  mate: number | null;
  pv: string[];
  depth: number;
}

export interface AnalyseResult {
  lines: EngineLine[];
  bestmove: string | null;
}

export interface AnalyseOptions {
  depth?: number;
  movetime?: number;
  multipv?: number;
  /** wird bei jedem neuen Zwischenstand aufgerufen */
  onUpdate?: (r: AnalyseResult) => void;
}

const MATE_CP = 100000;

export function engineUrl(): string {
  return new URL('engine/stockfish-19-lite-single.js', document.baseURI).href;
}

interface Job {
  fen: string;
  opts: AnalyseOptions;
  resolve: (r: AnalyseResult) => void;
  cancelled: boolean;
}

export class Engine {
  private worker: Worker;
  private ready: Promise<void>;
  private current: Job | null = null;
  private queue: Job[] = [];
  private lines: EngineLine[] = [];
  private whiteToMove = true;
  private multipv = 1;
  private readyResolvers: (() => void)[] = [];

  constructor() {
    this.worker = new Worker(engineUrl());
    this.worker.onmessage = (e) => this.onLine(String(e.data));
    this.ready = new Promise((res) => {
      this.readyResolvers.push(res);
    });
    this.worker.postMessage('uci');
    this.worker.postMessage('setoption name Hash value 32');
    this.worker.postMessage('isready');
  }

  terminate() {
    this.queue = [];
    this.worker.terminate();
  }

  /** Bricht alles ab, was gerade läuft oder wartet. */
  stop() {
    for (const j of this.queue) {
      j.cancelled = true;
      j.resolve({ lines: [], bestmove: null });
    }
    this.queue = [];
    if (this.current) {
      this.current.cancelled = true;
      this.worker.postMessage('stop');
    }
  }

  analyse(fen: string, opts: AnalyseOptions = {}): Promise<AnalyseResult> {
    return new Promise((resolve) => {
      this.queue.push({ fen, opts, resolve, cancelled: false });
      this.pump();
    });
  }

  private async pump() {
    if (this.current || this.queue.length === 0) return;
    const job = this.queue.shift()!;
    this.current = job;
    await this.ready;
    if (job.cancelled) {
      this.current = null;
      this.pump();
      return;
    }
    this.lines = [];
    this.whiteToMove = job.fen.split(' ')[1] !== 'b';
    this.multipv = job.opts.multipv ?? 1;
    this.worker.postMessage(`setoption name MultiPV value ${this.multipv}`);
    this.worker.postMessage(`position fen ${job.fen}`);
    const parts = ['go'];
    if (job.opts.depth) parts.push(`depth ${job.opts.depth}`);
    if (job.opts.movetime) parts.push(`movetime ${job.opts.movetime}`);
    if (!job.opts.depth && !job.opts.movetime) parts.push('depth 12');
    this.worker.postMessage(parts.join(' '));
  }

  private onLine(line: string) {
    if (line === 'readyok') {
      this.readyResolvers.forEach((r) => r());
      this.readyResolvers = [];
      return;
    }
    const job = this.current;
    if (!job) return;
    if (line.startsWith('info') && line.includes(' pv ')) {
      const depth = Number(/ depth (\d+)/.exec(line)?.[1] ?? 0);
      const idx = Number(/ multipv (\d+)/.exec(line)?.[1] ?? 1) - 1;
      const cpM = / score cp (-?\d+)/.exec(line);
      const mateM = / score mate (-?\d+)/.exec(line);
      const pv = line.split(' pv ')[1].trim().split(' ');
      const sign = this.whiteToMove ? 1 : -1;
      let cp = 0;
      let mate: number | null = null;
      if (mateM) {
        const m = Number(mateM[1]) * sign;
        mate = m;
        cp = m > 0 ? MATE_CP - Math.abs(m) : -MATE_CP + Math.abs(m);
        if (m === 0) cp = this.whiteToMove ? -MATE_CP : MATE_CP;
      } else if (cpM) {
        cp = Number(cpM[1]) * sign;
      }
      this.lines[idx] = { cp, mate, pv, depth };
      if (job.opts.onUpdate && !job.cancelled && idx === this.multipv - 1) {
        job.opts.onUpdate({ lines: this.lines.filter(Boolean), bestmove: this.lines[0]?.pv[0] ?? null });
      }
    } else if (line.startsWith('bestmove')) {
      const bm = line.split(' ')[1];
      const res: AnalyseResult = {
        lines: this.lines.filter(Boolean),
        bestmove: bm && bm !== '(none)' ? bm : null,
      };
      this.current = null;
      job.resolve(job.cancelled ? { lines: [], bestmove: null } : res);
      this.pump();
    }
  }
}

/** Gewinnwahrscheinlichkeit (0–100) für Weiß, Formel wie bei Lichess */
export function winPercent(cp: number): number {
  if (cp >= MATE_CP - 1000) return 100;
  if (cp <= -MATE_CP + 1000) return 0;
  const c = Math.max(-1000, Math.min(1000, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * c)) - 1);
}

export function formatEval(line: EngineLine | undefined): string {
  if (!line) return '…';
  if (line.mate !== null) return line.mate === 0 ? '#' : `${line.mate > 0 ? '' : '-'}M${Math.abs(line.mate)}`;
  const v = line.cp / 100;
  return `${v > 0 ? '+' : ''}${v.toFixed(1)}`;
}
