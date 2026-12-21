import { LINES } from '../game/types';
import { ShapeGlyph } from './ShapeGlyph';

interface TitleProps {
  onStart: () => void;
}

export function TitleOverlay({ onStart }: TitleProps) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#F2EEE3]/65 backdrop-blur-[3px] p-4">
      <div className="pop-in w-full max-w-[440px] rounded-2xl border-2 border-[#243444] bg-[#FBF9F3] p-5 sm:p-7 shadow-[6px_6px_0_rgba(36,52,68,0.22)]">
        <div className="mono text-[10px] font-bold tracking-[0.2em] text-[#7E7666]">METRO DISPATCH · SHIFT 01</div>
        <h1 className="mt-1 text-4xl sm:text-5xl font-bold tracking-[-0.04em] leading-none text-[#243444]">SWITCHYARD</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#526374]">
          Metro cars roll in from the depots. Flip the yellow junction levers to send each car to the station
          matching its <span className="font-semibold text-[#243444]">color and shape</span>.
        </p>

        <div className="mt-5 grid gap-2.5">
          <div className="flex items-center gap-3 rounded-xl border border-[#D7D0C0] bg-[#F4F0E6] px-3 py-2.5">
            <div className="flex -space-x-1.5 shrink-0">
              {(['red', 'blue', 'green', 'amber'] as const).map((key) => (
                <span key={key} className="grid h-7 w-7 place-items-center rounded-full bg-[#FBF9F3] ring-2 ring-[#FBF9F3]">
                  <ShapeGlyph shape={LINES[key].shape} color={LINES[key].color} size={11} />
                </span>
              ))}
            </div>
            <div className="text-xs leading-snug">
              <span className="font-bold">Match the badge</span>
              <span className="text-[#6B7A89]"> · Every terminus has a line color &amp; symbol</span>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-[#D7D0C0] bg-[#F4F0E6] px-3 py-2.5">
            <span className="grid h-7 w-9 shrink-0 place-items-center rounded-lg bg-[#F5C518] text-[#243444] border border-[#243444]">
              <svg width="22" height="14" viewBox="0 0 22 14" fill="none">
                <path d="M2 7H10L19 2" stroke="#243444" strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="19" cy="2" r="2.4" fill="#243444" />
                <path d="M10 7L19 12" stroke="#243444" strokeWidth="1.5" strokeDasharray="2 2" opacity="0.45" />
              </svg>
            </span>
            <div className="text-xs leading-snug">
              <span className="font-bold">Throw the switches</span>
              <span className="text-[#6B7A89]"> · Tap a junction or press 1–9 / ←→ + Space</span>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-xl border border-[#D7D0C0] bg-[#F4F0E6] px-3 py-2.5">
            <span className="flex gap-1 shrink-0 pl-1">
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-5 w-5 rounded-full border-2 border-[#243444] bg-[#18A05A]" />
              ))}
            </span>
            <div className="text-xs leading-snug">
              <span className="font-bold">Keep 3 signals green</span>
              <span className="text-[#6B7A89]"> · Wrong stations &amp; missed routes cost a signal</span>
            </div>
          </div>
        </div>

        <button
          onClick={onStart}
          className="btn-primary mt-5 w-full rounded-xl py-3 text-sm font-bold tracking-[0.08em]"
        >
          START SHIFT →
        </button>
        <div className="mono mt-2.5 text-center text-[10px] tracking-wider text-[#8A8270]">PRESS ENTER TO BEGIN</div>
      </div>
    </div>
  );
}

interface LevelClearProps {
  levelNumber: number;
  levelName: string;
  delivered: number;
  quota: number;
  bonus: number;
  score: number;
  strikes: number;
  onNext: () => void;
}

export function LevelClearOverlay({ levelNumber, levelName, delivered, quota, bonus, score, strikes, onNext }: LevelClearProps) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#F2EEE3]/65 backdrop-blur-[3px] p-4">
      <div className="pop-in w-full max-w-[400px] rounded-2xl border-2 border-[#243444] bg-[#FBF9F3] p-6 shadow-[6px_6px_0_rgba(36,52,68,0.22)]">
        <div className="mono text-[10px] font-bold tracking-[0.2em] text-[#18A05A]">LINE {String(levelNumber).padStart(2, '0')} COMPLETE</div>
        <h2 className="mt-1 text-3xl font-bold tracking-tight text-[#243444]">ROUTE CLEARED</h2>
        <div className="mono mt-1 text-xs tracking-wider text-[#7E7666]">{levelName}</div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-[#D7D0C0] bg-[#F4F0E6] p-3">
            <div className="mono text-[9px] tracking-widest text-[#7E7666]">DELIVERIES</div>
            <div className="mono mt-0.5 text-xl font-bold text-[#243444]">{delivered}/{quota}</div>
          </div>
          <div className="rounded-xl border border-[#D7D0C0] bg-[#F4F0E6] p-3">
            <div className="mono text-[9px] tracking-widest text-[#7E7666]">SIGNALS LEFT</div>
            <div className="mono mt-0.5 text-xl font-bold text-[#18A05A]">{3 - strikes}/3</div>
          </div>
          <div className="rounded-xl border border-[#D7D0C0] bg-[#F4F0E6] p-3">
            <div className="mono text-[9px] tracking-widest text-[#7E7666]">LINE BONUS</div>
            <div className="mono mt-0.5 text-xl font-bold text-[#B56E05]">+{bonus}</div>
          </div>
          <div className="rounded-xl border border-[#D7D0C0] bg-[#F4F0E6] p-3">
            <div className="mono text-[9px] tracking-widest text-[#7E7666]">TOTAL SCORE</div>
            <div className="mono mt-0.5 text-xl font-bold text-[#243444]">{score.toLocaleString()}</div>
          </div>
        </div>

        <button onClick={onNext} className="btn-primary mt-5 w-full rounded-xl py-3 text-sm font-bold tracking-[0.08em]">
          NEXT LINE →
        </button>
        <div className="mono mt-2.5 text-center text-[10px] tracking-wider text-[#8A8270]">PRESS ENTER TO CONTINUE</div>
      </div>
    </div>
  );
}

interface GameOverProps {
  score: number;
  best: number;
  levelNumber: number;
  levelName: string;
  onRetry: () => void;
  onNew: () => void;
}

export function GameOverOverlay({ score, best, levelNumber, levelName, onRetry, onNew }: GameOverProps) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#F2EEE3]/70 backdrop-blur-[3px] p-4">
      <div className="pop-in w-full max-w-[400px] rounded-2xl border-2 border-[#243444] bg-[#FBF9F3] p-6 shadow-[6px_6px_0_rgba(36,52,68,0.22)]">
        <div className="mono text-[10px] font-bold tracking-[0.2em] text-[#E84A3C]">ALL SIGNALS RED</div>
        <h2 className="mt-1 text-3xl font-bold tracking-tight text-[#243444]">SERVICE DISRUPTED</h2>
        <div className="mono mt-1 text-xs tracking-wider text-[#7E7666]">
          LINE {String(levelNumber).padStart(2, '0')} · {levelName}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-[#D7D0C0] bg-[#F4F0E6] p-3">
            <div className="mono text-[9px] tracking-widest text-[#7E7666]">FINAL SCORE</div>
            <div className="mono mt-0.5 text-xl font-bold text-[#243444]">{score.toLocaleString()}</div>
          </div>
          <div className="rounded-xl border border-[#D7D0C0] bg-[#F4F0E6] p-3">
            <div className="mono text-[9px] tracking-widest text-[#7E7666]">BEST SHIFT</div>
            <div className="mono mt-0.5 text-xl font-bold text-[#B56E05]">{best.toLocaleString()}</div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <button onClick={onRetry} className="btn-primary w-full rounded-xl py-3 text-sm font-bold tracking-[0.08em]">
            RETRY LINE ↻
          </button>
          <button onClick={onNew} className="btn-ghost w-full rounded-xl py-2.5 text-xs font-bold tracking-[0.08em]">
            NEW SHIFT FROM LINE 01
          </button>
        </div>
      </div>
    </div>
  );
}

interface PauseProps {
  onResume: () => void;
  onRestart: () => void;
}

export function PauseOverlay({ onResume, onRestart }: PauseProps) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#F2EEE3]/65 backdrop-blur-[3px] p-4">
      <div className="pop-in w-full max-w-[320px] rounded-2xl border-2 border-[#243444] bg-[#FBF9F3] p-6 shadow-[6px_6px_0_rgba(36,52,68,0.22)] text-center">
        <div className="mono text-[10px] font-bold tracking-[0.2em] text-[#B56E05]">DISPATCH PAUSED</div>
        <h2 className="mt-1 text-3xl font-bold tracking-tight text-[#243444]">SIGNAL HOLD</h2>
        <p className="mt-2 text-xs text-[#6B7A89]">Trains are holding at the platform.</p>
        <div className="mt-5 flex flex-col gap-2">
          <button onClick={onResume} className="btn-primary w-full rounded-xl py-3 text-sm font-bold tracking-[0.08em]">
            RESUME ▶
          </button>
          <button onClick={onRestart} className="btn-ghost w-full rounded-xl py-2.5 text-xs font-bold tracking-[0.08em]">
            RESTART LINE ↻
          </button>
        </div>
      </div>
    </div>
  );
}
