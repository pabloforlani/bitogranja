import React, { useEffect, useMemo, useState } from 'react';
import type { MinigameType } from '../models/game';

interface MinigameModalProps {
  activeGame: MinigameType | null;
  onClose: () => void;
  onComplete: (type: MinigameType, score: number) => void;
}

/* ---------------- MINIGAME 1: CIRCUIT REPAIR (3x3 BFS) ---------------- */
type PipeKind = 'straight' | 'corner' | 'tee';
interface PipeTile {
  kind: PipeKind;
  rot: number; // 0, 1, 2, 3 (x90 deg clockwise)
}

// Directions: 0=Top, 1=Right, 2=Bottom, 3=Left
function getOpenDirs(tile: PipeTile): number[] {
  const base =
    tile.kind === 'straight'
      ? [1, 3]
      : tile.kind === 'corner'
        ? [1, 2]
        : [0, 1, 3];
  return base.map((d) => (d + tile.rot) % 4);
}

function buildCircuitPuzzle(): PipeTile[] {
  // Guaranteed solvable 3x3 path: (0,0)->(1,0)->(1,1)->(2,1)->(2,2) with scrambled rotations
  const layout: Array<{ kind: PipeKind; solvedRot: number }> = [
    { kind: 'straight', solvedRot: 0 }, // 0: (0,0) L-R
    { kind: 'corner', solvedRot: 1 },   // 1: (1,0) B-L
    { kind: 'corner', solvedRot: 2 },   // 2: decoy
    { kind: 'tee', solvedRot: 0 },      // 3: decoy
    { kind: 'corner', solvedRot: 3 },   // 4: (1,1) T-R
    { kind: 'corner', solvedRot: 1 },   // 5: (2,1) B-L
    { kind: 'straight', solvedRot: 1 }, // 6: decoy
    { kind: 'tee', solvedRot: 2 },      // 7: decoy
    { kind: 'corner', solvedRot: 3 },   // 8: (2,2) T-R (exits right)
  ];
  return layout.map((cell, idx) => ({
    kind: cell.kind,
    rot: (cell.solvedRot + ((idx % 3) + 1)) % 4,
  }));
}

function findPoweredCells(tiles: PipeTile[]): Set<number> {
  const powered = new Set<number>();
  // Power enters tile 0 from Left (dir 3)
  if (!getOpenDirs(tiles[0]).includes(3)) return powered;
  const queue = [0];
  powered.add(0);

  const deltas = [
    { dr: -1, dc: 0, opp: 2 }, // 0 Top
    { dr: 0, dc: 1, opp: 3 },  // 1 Right
    { dr: 1, dc: 0, opp: 0 },  // 2 Bottom
    { dr: 0, dc: -1, opp: 1 }, // 3 Left
  ];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const r = Math.floor(curr / 3);
    const c = curr % 3;
    const dirs = getOpenDirs(tiles[curr]);
    for (const d of dirs) {
      const nr = r + deltas[d].dr;
      const nc = c + deltas[d].dc;
      if (nr < 0 || nr >= 3 || nc < 0 || nc >= 3) continue;
      const nextIdx = nr * 3 + nc;
      if (powered.has(nextIdx)) continue;
      if (getOpenDirs(tiles[nextIdx]).includes(deltas[d].opp)) {
        powered.add(nextIdx);
        queue.push(nextIdx);
      }
    }
  }
  return powered;
}

const CircuitRepairGame: React.FC<{ onWin: (score: number) => void }> = ({ onWin }) => {
  const [tiles, setTiles] = useState<PipeTile[]>(() => buildCircuitPuzzle());
  const [moves, setMoves] = useState(0);
  const [won, setWon] = useState(false);

  const powered = useMemo(() => findPoweredCells(tiles), [tiles]);
  const outputConnected = powered.has(8) && getOpenDirs(tiles[8]).includes(1);

  useEffect(() => {
    if (outputConnected && !won) {
      setWon(true);
      const score = Math.max(45, 100 - Math.max(0, moves - 5) * 5);
      window.setTimeout(() => onWin(score), 550);
    }
  }, [outputConnected, won, moves, onWin]);

  const rotateTile = (idx: number) => {
    if (won) return;
    setMoves((m) => m + 1);
    setTiles((prev) =>
      prev.map((t, i) => (i === idx ? { ...t, rot: (t.rot + 1) % 4 } : t))
    );
  };

  return (
    <div className="space-y-3 text-center">
      <p className="font-pixel-ui text-[9px] text-[#99f6ff]">
        Tocá cada nodo para rotar el cable y llevar la corriente de <strong className="text-[#ffe45e]">⚡ ENTRADA</strong> a <strong className="text-[#24f58c]">⛏️ RIG</strong>.
      </p>

      <div className="flex items-center justify-center gap-2">
        <span className="font-pixel-title text-[8px] text-[#ffe45e]">⚡ IN</span>
        <div className="grid grid-cols-3 gap-1.5 border-2 border-[#2c3e6b] bg-[#040712] p-2">
          {tiles.map((tile, idx) => {
            const dirs = getOpenDirs(tile);
            const isPowered = powered.has(idx);
            const strokeColor = isPowered ? '#24f58c' : '#4a608a';
            return (
              <button
                key={idx}
                type="button"
                onClick={() => rotateTile(idx)}
                className={`relative h-16 w-16 border-2 transition-colors cursor-pointer ${
                  isPowered
                    ? 'border-[#24f58c] bg-[#0a261c]'
                    : 'border-[#243359] bg-[#0b1124] hover:border-[#12d6f5]'
                }`}
              >
                <svg viewBox="0 0 40 40" className="h-full w-full">
                  <circle cx="20" cy="20" r="4" fill={isPowered ? '#ffe45e' : '#324266'} />
                  {dirs.includes(0) && (
                    <line x1="20" y1="0" x2="20" y2="20" stroke={strokeColor} strokeWidth="6" />
                  )}
                  {dirs.includes(1) && (
                    <line x1="20" y1="20" x2="40" y2="20" stroke={strokeColor} strokeWidth="6" />
                  )}
                  {dirs.includes(2) && (
                    <line x1="20" y1="20" x2="20" y2="40" stroke={strokeColor} strokeWidth="6" />
                  )}
                  {dirs.includes(3) && (
                    <line x1="0" y1="20" x2="20" y2="20" stroke={strokeColor} strokeWidth="6" />
                  )}
                </svg>
              </button>
            );
          })}
        </div>
        <span className="font-pixel-title text-[8px] text-[#24f58c]">OUT ⛏️</span>
      </div>

      <div className="font-pixel-ui text-[8px] text-[#8da3cc]">
        Movimientos: {moves} {won && '· ¡CIRCUITO REPARADO!'}
      </div>
    </div>
  );
};

/* ---------------- MINIGAME 2: MINING HASH PUZZLE (MEMORY PAIRS) ---------------- */
const PUZZLE_ICONS = [
  { key: 'bto', src: './assets/icons/bitocoin.png', label: 'BTO' },
  { key: 'hash', src: './assets/icons/hash.png', label: 'HASH' },
  { key: 'fan', src: './assets/icons/fan_cooling.png', label: 'FAN' },
  { key: 'lock', src: './assets/icons/staking_lock.png', label: 'LOCK' },
];

const MiningPuzzleGame: React.FC<{ onWin: (score: number) => void }> = ({ onWin }) => {
  const [deck] = useState(() => {
    const doubled = [...PUZZLE_ICONS, ...PUZZLE_ICONS].map((item, i) => ({
      ...item,
      uid: i,
    }));
    for (let i = doubled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
    }
    return doubled;
  });

  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [attempts, setAttempts] = useState(0);

  const handleCardTap = (idx: number) => {
    if (flipped.length === 2 || flipped.includes(idx) || matched.includes(idx)) return;
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setAttempts((a) => a + 1);
      const [a, b] = nextFlipped;
      if (deck[a].key === deck[b].key) {
        const nextMatched = [...matched, a, b];
        setMatched(nextMatched);
        setFlipped([]);
        if (nextMatched.length === deck.length) {
          const score = Math.max(50, 100 - Math.max(0, attempts - 3) * 8);
          window.setTimeout(() => onWin(score), 450);
        }
      } else {
        window.setTimeout(() => setFlipped([]), 550);
      }
    }
  };

  return (
    <div className="space-y-3 text-center">
      <p className="font-pixel-ui text-[9px] text-[#99f6ff]">
        Emparejá los 4 bloques cripto para validar el hash y ganar bonos de estilo y minería.
      </p>
      <div className="grid grid-cols-4 gap-2">
        {deck.map((card, idx) => {
          const isOpen = flipped.includes(idx) || matched.includes(idx);
          const isSolved = matched.includes(idx);
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleCardTap(idx)}
              className={`flex h-16 flex-col items-center justify-center border-2 transition-all cursor-pointer ${
                isSolved
                  ? 'border-[#24f58c] bg-[#0a291c]'
                  : isOpen
                    ? 'border-[#12d6f5] bg-[#0d223d]'
                    : 'border-[#2c3e6b] bg-[#121a36] hover:border-[#ffe45e]'
              }`}
            >
              {isOpen ? (
                <>
                  <img src={card.src} alt={card.label} className="pixelated h-8 w-8" />
                  <span className="mt-0.5 font-pixel-title text-[6px] text-[#e6f7ff]">
                    {card.label}
                  </span>
                </>
              ) : (
                <span className="font-pixel-title text-sm text-[#5f75a6]">?</span>
              )}
            </button>
          );
        })}
      </div>
      <div className="font-pixel-ui text-[8px] text-[#8da3cc]">
        Pares: {matched.length / 2}/4 · Intentos: {attempts}
      </div>
    </div>
  );
};

/* ---------------- MINIGAME 3: PIXEL ARCADE HASH CATCHER (12s) ---------------- */
interface ArcadeTarget {
  id: number;
  x: number;
  y: number;
  isVirus: boolean;
}

const PixelArcadeGame: React.FC<{ onWin: (score: number) => void }> = ({ onWin }) => {
  const [timeLeft, setTimeLeft] = useState(12);
  const [points, setPoints] = useState(0);
  const [targets, setTargets] = useState<ArcadeTarget[]>([]);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const countdown = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(countdown);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    const spawner = window.setInterval(() => {
      const isVirus = Math.random() < 0.24;
      const item: ArcadeTarget = {
        id: Date.now() + Math.random(),
        x: 12 + Math.random() * 76,
        y: 14 + Math.random() * 72,
        isVirus,
      };
      setTargets((prev) => [...prev.slice(-4), item]);
    }, 620);

    return () => {
      window.clearInterval(countdown);
      window.clearInterval(spawner);
    };
  }, []);

  useEffect(() => {
    if (timeLeft === 0 && !finished) {
      setFinished(true);
      const finalScore = Math.min(100, Math.max(30, points));
      window.setTimeout(() => onWin(finalScore), 350);
    }
  }, [timeLeft, finished, points, onWin]);

  const hitTarget = (target: ArcadeTarget) => {
    if (finished) return;
    setTargets((prev) => prev.filter((t) => t.id !== target.id));
    setPoints((p) => Math.max(0, p + (target.isVirus ? -12 : 14)));
  };

  return (
    <div className="space-y-2.5 text-center">
      <div className="flex items-center justify-between font-pixel-title text-[8px]">
        <span className="text-[#ffe45e]">PUNTOS: {points}</span>
        <span className={timeLeft <= 3 ? 'animate-pulse text-[#ff3355]' : 'text-[#12d6f5]'}>
          ⏱ {timeLeft}s
        </span>
      </div>
      <p className="font-pixel-ui text-[8px] text-[#9cb0d4]">
        ¡Tocá los Bitocoins dorados (+14) y evitá los virus rojos (-12)!
      </p>

      <div className="relative h-48 w-full overflow-hidden border-2 border-[#ff33c4] bg-[#050712]">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, #12d6f5 1px, transparent 1px), linear-gradient(to bottom, #12d6f5 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />
        {targets.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => hitTarget(t)}
            style={{ left: `${t.x}%`, top: `${t.y}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer border-2 p-1.5 transition-transform active:scale-75 ${
              t.isVirus
                ? 'border-[#ff3355] bg-[#3b0815] shadow-[0_0_10px_#ff3355]'
                : 'border-[#ffe45e] bg-[#2e2206] shadow-[0_0_12px_#f5aa14]'
            }`}
          >
            {t.isVirus ? (
              <span className="font-pixel-title text-xs text-[#ff6677]">☠</span>
            ) : (
              <img src="./assets/icons/bitocoin.png" alt="BTO" className="pixelated h-7 w-7" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

/* ---------------- MAIN MODAL SHELL ---------------- */
const GAME_TITLES: Record<MinigameType, { title: string; color: string }> = {
  circuit_repair: { title: '⚡ REPARACIÓN DE CIRCUITOS', color: '#24f58c' },
  mining_puzzle: { title: '🧩 PUZZLE DE MINERÍA', color: '#12d6f5' },
  pixel_arcade: { title: '🕹️ ARCADE PIXEL HASH', color: '#ff70e0' },
};

export const MinigameModal: React.FC<MinigameModalProps> = ({
  activeGame,
  onClose,
  onComplete,
}) => {
  if (!activeGame) return null;
  const meta = GAME_TITLES[activeGame];

  return (
    <div
      id="minigame-modal"
      role="dialog"
      aria-modal="true"
      aria-label={meta.title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="pixel-panel w-full max-w-[390px] overflow-hidden"
        style={{ borderColor: meta.color }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-2 border-[#2c3e6b] bg-[#121a36] px-3 py-2">
          <h2 className="font-pixel-title text-[9px]" style={{ color: meta.color }}>
            {meta.title}
          </h2>
          <button
            id="close-minigame-btn"
            type="button"
            onClick={onClose}
            className="pixel-btn bg-[#381426] px-2 py-1 font-pixel-title text-[8px] text-[#ff99aa]"
          >
            X
          </button>
        </div>

        <div className="p-3.5">
          {activeGame === 'circuit_repair' && (
            <CircuitRepairGame
              onWin={(score) => {
                onComplete('circuit_repair', score);
                onClose();
              }}
            />
          )}
          {activeGame === 'mining_puzzle' && (
            <MiningPuzzleGame
              onWin={(score) => {
                onComplete('mining_puzzle', score);
                onClose();
              }}
            />
          )}
          {activeGame === 'pixel_arcade' && (
            <PixelArcadeGame
              onWin={(score) => {
                onComplete('pixel_arcade', score);
                onClose();
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
};
