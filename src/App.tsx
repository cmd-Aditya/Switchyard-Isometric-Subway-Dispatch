import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Board } from './components/Board';
import { GameOverOverlay, LevelClearOverlay, PauseOverlay, TitleOverlay } from './components/Overlays';
import { createGame, indexNodes, sortSwitches, tick, toggleSwitch } from './game/engine';
import { trackPoint } from './game/iso';
import { sound } from './game/sound';
import { GameEvent } from './game/engine';
import { GameState, Phase } from './game/types';

const BEST_KEY = 'switchyard-best-score';

function readBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY) || 0);
  } catch {
    return 0;
  }
}

function cloneState(state: GameState): GameState {
  return {
    ...state,
    trains: [...state.trains],
    particles: [...state.particles],
    sources: state.sources.map((s) => ({ ...s })),
    switches: { ...state.switches },
    flash: state.flash ? { ...state.flash } : null,
  };
}

export default function App() {
  const gameRef = useRef<GameState>(createGame(1));
  const [frame, setFrame] = useState<GameState>(() => cloneState(gameRef.current));
  const [phase, setPhase] = useState<Phase>('title');
  const phaseRef = useRef<Phase>('title');
  const [selectedSwitch, setSelectedSwitch] = useState<string | null>(null);
  const selectedRef = useRef<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [best, setBest] = useState(readBest);
  const bestRef = useRef(best);
  const [levelBonus, setLevelBonus] = useState(0);
  const levelStartScoreRef = useRef(0);

  const changePhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const selectSwitch = useCallback((id: string | null) => {
    selectedRef.current = id;
    setSelectedSwitch(id);
  }, []);

  const sync = useCallback(() => setFrame(cloneState(gameRef.current)), []);

  const updateBest = useCallback(() => {
    const score = gameRef.current.score;
    if (score > bestRef.current) {
      bestRef.current = score;
      setBest(score);
      try {
        localStorage.setItem(BEST_KEY, String(score));
      } catch {
        /* storage unavailable */
      }
    }
  }, []);

  const startNewShift = useCallback(() => {
    gameRef.current = createGame(1);
    levelStartScoreRef.current = 0;
    setLevelBonus(0);
    selectSwitch(sortSwitches(gameRef.current.level)[0]?.id ?? null);
    sync();
    changePhase('ready');
    sound.click();
  }, [changePhase, selectSwitch, sync]);

  const advanceLevel = useCallback(() => {
    const next = gameRef.current.levelNumber + 1;
    const score = gameRef.current.score;
    const fresh = createGame(next);
    fresh.score = score;
    gameRef.current = fresh;
    levelStartScoreRef.current = score;
    setLevelBonus(0);
    selectSwitch(sortSwitches(fresh.level)[0]?.id ?? null);
    sync();
    changePhase('ready');
    sound.click();
  }, [changePhase, selectSwitch, sync]);

  const restartLevel = useCallback(() => {
    const levelNumber = gameRef.current.levelNumber;
    const fresh = createGame(levelNumber);
    fresh.score = levelStartScoreRef.current;
    gameRef.current = fresh;
    setLevelBonus(0);
    selectSwitch(sortSwitches(fresh.level)[0]?.id ?? null);
    sync();
    changePhase('ready');
    sound.click();
  }, [changePhase, selectSwitch, sync]);

  const handleToggle = useCallback(
    (id: string) => {
      if (phaseRef.current !== 'ready' && phaseRef.current !== 'playing') return;
      if (toggleSwitch(gameRef.current, id)) {
        sound.click();
        sync();
      }
    },
    [sync],
  );

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      sound.muted = !prev;
      return !prev;
    });
  }, []);

  const togglePause = useCallback(() => {
    if (phaseRef.current === 'ready' || phaseRef.current === 'playing') {
      changePhase('paused');
      sound.click();
    } else if (phaseRef.current === 'paused') {
      changePhase('playing');
      sound.click();
    }
  }, [changePhase]);

  // Main simulation loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const currentPhase = phaseRef.current;
      if (currentPhase === 'ready' || currentPhase === 'playing') {
        const events: GameEvent[] = tick(gameRef.current, dt);
        if (events.length > 0) {
          for (const event of events) {
            if (event.type === 'deliver') sound.deliver();
            else if (event.type === 'error') sound.error();
            else if (event.type === 'levelclear') {
              const state = gameRef.current;
              const bonus = 200 * state.levelNumber + (3 - state.strikes) * 150;
              state.score += bonus;
              setLevelBonus(bonus);
              updateBest();
              sound.levelClear();
              changePhase('levelclear');
            } else if (event.type === 'gameover') {
              updateBest();
              sound.gameOver();
              changePhase('gameover');
            }
          }
        }
        sync();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [changePhase, sync, updateBest]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const currentPhase = phaseRef.current;
      const switches = sortSwitches(gameRef.current.level);

      if (currentPhase === 'title') {
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          startNewShift();
        }
        return;
      }
      if (currentPhase === 'levelclear') {
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          advanceLevel();
        }
        return;
      }
      if (currentPhase === 'gameover') {
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          restartLevel();
        }
        return;
      }
      if (key === 'm') {
        toggleMute();
        return;
      }
      if (key === 'p' || key === 'escape') {
        e.preventDefault();
        togglePause();
        return;
      }
      if (currentPhase !== 'ready' && currentPhase !== 'playing') return;

      if (key === 'r') {
        e.preventDefault();
        restartLevel();
        return;
      }
      if (/^[1-9]$/.test(key)) {
        const sw = switches[Number(key) - 1];
        if (sw) {
          selectSwitch(sw.id);
          handleToggle(sw.id);
        }
        e.preventDefault();
        return;
      }
      if (key === 'arrowright' || key === 'arrowdown' || key === 'tab') {
        e.preventDefault();
        const idx = switches.findIndex((s) => s.id === selectedRef.current);
        const next = switches[(idx + 1 + switches.length) % switches.length];
        if (next) {
          selectSwitch(next.id);
          sound.click();
        }
        return;
      }
      if (key === 'arrowleft' || key === 'arrowup') {
        e.preventDefault();
        const idx = switches.findIndex((s) => s.id === selectedRef.current);
        const prev = switches[(idx - 1 + switches.length) % switches.length];
        if (prev) {
          selectSwitch(prev.id);
          sound.click();
        }
        return;
      }
      if (key === ' ' || key === 'enter') {
        e.preventDefault();
        const id = selectedRef.current ?? switches[0]?.id;
        if (id) handleToggle(id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [advanceLevel, handleToggle, restartLevel, selectSwitch, startNewShift, toggleMute, togglePause]);

  const switches = useMemo(() => sortSwitches(frame.level), [frame.level]);
  const byId = useMemo(() => indexNodes(frame.level), [frame.level]);
  const switchNumbers = useMemo(() => new Map(switches.map((s, i) => [s.id, i + 1])), [switches]);
  const comboMultiplier = Math.min(5, 1 + Math.floor(frame.combo / 3));
  const progress = Math.min(100, (frame.delivered / frame.quota) * 100);
  const interactive = phase === 'ready' || phase === 'playing';

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#F2EEE3]">
      {/* HEADER */}
      <header className="shrink-0 border-b-2 border-[#243444] bg-[#FBF9F3]/90 px-3 pt-2.5 pb-2 backdrop-blur-sm sm:px-5">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="grid h-9 w-9 place-items-center rounded-lg border-2 border-[#243444] bg-[#F5C518] shadow-[2px_2px_0_#243444]">
              <svg width="24" height="20" viewBox="0 0 24 20" fill="none">
                <path d="M2 10L12 4L22 10L12 16L2 10Z" fill="#FBF9F3" stroke="#243444" strokeWidth="1.6" strokeLinejoin="round" />
                <path d="M9 10L14 7" stroke="#243444" strokeWidth="2" strokeLinecap="round" />
                <circle cx="14" cy="7" r="2" fill="#243444" />
                <path d="M9 10L14 13" stroke="#243444" strokeWidth="1.2" strokeDasharray="1.5 1.5" opacity="0.5" />
              </svg>
            </div>
            <div>
              <div className="text-base sm:text-lg font-bold tracking-[-0.03em] leading-none text-[#243444]">SWITCHYARD</div>
              <div className="mono mt-1 text-[8px] sm:text-[9px] font-semibold tracking-[0.18em] text-[#7E7666]">METRO DISPATCH</div>
            </div>
          </div>

          {/* Level badge */}
          <div className="hidden min-w-0 flex-1 items-center justify-center gap-3 md:flex">
            <div className="mono rounded-md border border-[#243444] bg-[#F2EEE3] px-2 py-1 text-xs font-bold text-[#243444]">
              L{String(frame.levelNumber).padStart(2, '0')}
            </div>
            <div className="min-w-0 text-center">
              <div className="truncate text-xs font-bold tracking-[0.08em] text-[#243444]">{frame.level.name}</div>
              <div className="mono truncate text-[9px] tracking-wider text-[#7E7666]">{frame.level.subtitle}</div>
            </div>
          </div>

          {/* Score & signals */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {comboMultiplier > 1 && interactive && (
              <div className="hidden sm:block rounded-md border border-[#18A05A] bg-[#E7F5EC] px-2 py-1 mono text-[10px] font-bold text-[#0E6B3B]">
                ×{comboMultiplier} COMBO
              </div>
            )}
            <div className="text-right">
              <div className="mono text-[8px] font-bold tracking-[0.16em] text-[#7E7666]">SCORE</div>
              <div className="mono text-lg sm:text-xl font-bold leading-none text-[#243444] tabular-nums">
                {frame.score.toLocaleString()}
              </div>
            </div>
            <div className="hidden sm:flex flex-col items-center gap-1 border-l border-[#D7D0C0] pl-3">
              <span className="mono text-[8px] font-bold tracking-[0.14em] text-[#7E7666]">SIGNALS</span>
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className={`h-3.5 w-3.5 rounded-full border-2 border-[#243444] transition-colors ${
                      i < 3 - frame.strikes ? 'bg-[#18A05A]' : 'bg-[#E84A3C]'
                    }`}
                  />
                ))}
              </div>
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={togglePause}
                disabled={!interactive && phase !== 'paused'}
                title="Pause (P)"
                aria-label="Pause or resume"
                className="btn-ghost grid h-8 w-8 place-items-center rounded-lg text-sm font-bold disabled:opacity-40"
              >
                {phase === 'paused' ? (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><path d="M2 1.5L10.5 6 2 10.5Z" /></svg>
                ) : (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor"><rect x="2" y="1.5" width="3" height="9" rx="0.8" /><rect x="7" y="1.5" width="3" height="9" rx="0.8" /></svg>
                )}
              </button>
              <button
                onClick={toggleMute}
                title="Toggle sound (M)"
                aria-label="Toggle sound"
                className="btn-ghost grid h-8 w-8 place-items-center rounded-lg text-sm disabled:opacity-40"
              >
                <svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 7h3l4-3v10l-4-3H3z" fill="currentColor" stroke="none" />
                  {muted ? (
                    <path d="M13 6l4 6M17 6l-4 6" />
                  ) : (
                    <>
                      <path d="M13 6.5a3.5 3.5 0 010 5" />
                      <path d="M15 4.5a6.5 6.5 0 010 9" />
                    </>
                  )}
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile level + signals line */}
        <div className="mt-2 flex items-center justify-between gap-2 md:hidden">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="mono rounded border border-[#243444] bg-[#F2EEE3] px-1.5 py-0.5 text-[10px] font-bold">
              L{String(frame.levelNumber).padStart(2, '0')}
            </span>
            <span className="truncate text-[11px] font-bold tracking-wider">{frame.level.name}</span>
          </div>
          <div className="flex items-center gap-1.5">
            {comboMultiplier > 1 && interactive && (
              <span className="mono text-[10px] font-bold text-[#0E6B3B]">×{comboMultiplier}</span>
            )}
            <div className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`h-3 w-3 rounded-full border-2 border-[#243444] ${
                    i < 3 - frame.strikes ? 'bg-[#18A05A]' : 'bg-[#E84A3C]'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Progress */}
        <div className="mt-2 flex items-center gap-2">
          <div className="relative h-2.5 flex-1 overflow-hidden rounded-full border border-[#243444] bg-[#E7E0CE]">
            <div
              className="h-full bg-[#18A05A] transition-[width] duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mono w-[92px] shrink-0 text-right text-[10px] font-bold tracking-wider text-[#526374]">
            {frame.delivered} / {frame.quota} CARS
          </div>
        </div>
      </header>

      {/* BOARD STAGE */}
      <main className="relative min-h-0 flex-1 overflow-hidden">
        <Board
          state={frame}
          selectedSwitch={selectedSwitch}
          onToggleSwitch={handleToggle}
          onSelectSwitch={selectSwitch}
          phase={phase}
        />

        {/* Flash toast */}
        {frame.flash && interactive && (
          <div
            key={frame.flash.text}
            className="toast pointer-events-none absolute left-1/2 top-3 z-10 whitespace-nowrap rounded-full border-2 border-[#243444] bg-[#FBF9F3] px-3.5 py-1.5 mono text-[10px] sm:text-xs font-bold tracking-wider shadow-[2px_2px_0_rgba(36,52,68,0.25)]"
            style={{ color: frame.flash.color }}
          >
            {frame.flash.text}
          </div>
        )}

        {/* Prep countdown */}
        {phase === 'ready' && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full border-2 border-[#243444] bg-[#F5C518] px-4 py-1.5 mono text-[10px] sm:text-xs font-bold tracking-[0.12em] text-[#243444] shadow-[2px_2px_0_#243444]">
            SET YOUR SWITCHES · FIRST TRAIN IN {Math.max(1, Math.ceil(frame.prepLeft))}
          </div>
        )}

        {phase === 'title' && <TitleOverlay onStart={startNewShift} />}
        {phase === 'paused' && <PauseOverlay onResume={togglePause} onRestart={restartLevel} />}
        {phase === 'levelclear' && (
          <LevelClearOverlay
            levelNumber={frame.levelNumber}
            levelName={frame.level.name}
            delivered={frame.delivered}
            quota={frame.quota}
            bonus={levelBonus}
            score={frame.score}
            strikes={frame.strikes}
            onNext={advanceLevel}
          />
        )}
        {phase === 'gameover' && (
          <GameOverOverlay
            score={frame.score}
            best={best}
            levelNumber={frame.levelNumber}
            levelName={frame.level.name}
            onRetry={restartLevel}
            onNew={startNewShift}
          />
        )}
      </main>

      {/* BOTTOM SWITCH CONTROLS */}
      <footer className="shrink-0 border-t-2 border-[#243444] bg-[#FBF9F3]/95 px-3 py-2 sm:px-5">
        <div className="flex items-center gap-3">
          <div className="shrink-0">
            <div className="mono text-[8px] font-bold tracking-[0.16em] text-[#7E7666]">JUNCTIONS</div>
            <div className="mono text-[10px] font-bold text-[#243444]">{switches.length} ACTIVE</div>
          </div>

          <div className="flex flex-1 items-center gap-1.5 overflow-x-auto py-0.5">
            {switches.map((node) => {
              const activeIdx = frame.switches[node.id] ?? 0;
              const num = switchNumbers.get(node.id) ?? 1;
              const activeTarget = byId.get(node.out[activeIdx]);
              const inactiveTarget = byId.get(node.out[1 - activeIdx]);
              const activeAbove = activeTarget && inactiveTarget
                ? trackPoint(activeTarget.gx, activeTarget.gy).y < trackPoint(inactiveTarget.gx, inactiveTarget.gy).y
                : true;
              const isSelected = selectedSwitch === node.id;
              return (
                <button
                  key={node.id}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    selectSwitch(node.id);
                    handleToggle(node.id);
                  }}
                  className={`switch-btn flex shrink-0 items-center gap-1.5 rounded-lg border-2 border-[#243444] px-2 py-1.5 ${
                    isSelected ? 'bg-[#F5C518]' : 'bg-[#FBF9F3]'
                  }`}
                  aria-label={`Toggle junction ${num}`}
                >
                  <span className="mono grid h-5 w-5 place-items-center rounded border border-[#243444]/60 bg-[#FBF9F3] text-[11px] font-bold">
                    {num}
                  </span>
                  <svg width="24" height="18" viewBox="0 0 24 18" fill="none">
                    <path
                      d={activeAbove ? 'M2 9L11 9L21 3' : 'M2 9L11 9L21 15'}
                      stroke="#243444"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                    <circle
                      cx="21"
                      cy={activeAbove ? 3 : 15}
                      r="2.6"
                      fill="#F5C518"
                      stroke="#243444"
                      strokeWidth="1.2"
                    />
                    <path
                      d={activeAbove ? 'M11 9L21 15' : 'M11 9L21 3'}
                      stroke="#9A9280"
                      strokeWidth="1.5"
                      strokeDasharray="2 2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              );
            })}
          </div>

          <div className="hidden shrink-0 border-l border-[#D7D0C0] pl-3 text-right lg:block">
            <div className="mono text-[9px] font-semibold tracking-wider text-[#526374]">
              TAP A JUNCTION OR PRESS <span className="font-bold text-[#243444]">1–{switches.length}</span>
            </div>
            <div className="mono mt-0.5 text-[9px] tracking-wider text-[#8A8270]">
              ← → SELECT · SPACE FLIP · P PAUSE · R RESTART
            </div>
          </div>
          <div className="hidden shrink-0 border-l border-[#D7D0C0] pl-3 text-right sm:block lg:hidden">
            <div className="mono text-[9px] font-semibold tracking-wider text-[#526374]">
              TAP JUNCTIONS · 1–{switches.length} · SPACE
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
