import React, { useEffect, useState } from 'react';
import type { GameMetrics, GameState, LeaderboardCategory, LeaderboardEntry } from '../models/game';
import { services } from '../services';
import { formatBto, formatUsd } from '../utils/format';

interface LeaderboardModalProps {
  open: boolean;
  state: GameState;
  metrics: GameMetrics;
  onClose: () => void;
  onUpdatePlayerName: (name: string) => void;
}

const CATEGORY_TABS: Array<{ id: LeaderboardCategory; label: string; color: string }> = [
  { id: 'points', label: 'PUNTOS', color: '#ffe45e' },
  { id: 'usd', label: 'USD', color: '#24f58c' },
  { id: 'bto', label: 'BTO', color: '#f5aa14' },
  { id: 'level', label: 'NIVEL', color: '#12d6f5' },
];

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  open,
  state,
  metrics,
  onClose,
  onUpdatePlayerName,
}) => {
  const [category, setCategory] = useState<LeaderboardCategory>('points');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [rank, setRank] = useState<number>(0);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(state.playerName);

  useEffect(() => {
    setDraftName(state.playerName);
  }, [state.playerName]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    const currentUserEntry: LeaderboardEntry = {
      uid: state.playerId,
      name: state.playerName,
      usd: state.usd,
      bto: state.bitocoins,
      level: state.level,
      points: metrics.leaderboardPoints,
      tradingScore: state.tradingScore,
      isCurrentUser: true,
    };
    void services.leaderboard.getRankings(category, currentUserEntry).then((res) => {
      if (!active) return;
      setEntries(res.entries);
      setRank(res.currentUserRank);
    });
    return () => {
      active = false;
    };
  }, [
    open,
    category,
    state.playerId,
    state.playerName,
    state.usd,
    state.bitocoins,
    state.level,
    state.tradingScore,
    metrics.leaderboardPoints,
  ]);

  if (!open) return null;

  const formatEntryMetric = (entry: LeaderboardEntry) => {
    switch (category) {
      case 'usd':
        return formatUsd(entry.usd, 2);
      case 'bto':
        return `${formatBto(entry.bto, 1)} BTO`;
      case 'level':
        return `NIV. ${entry.level}`;
      case 'points':
      default:
        return `${entry.points.toLocaleString('es-AR')} PTS`;
    }
  };

  const handleSaveName = () => {
    const clean = draftName.trim().slice(0, 16);
    if (clean.length >= 2) {
      onUpdatePlayerName(clean);
    }
    setEditingName(false);
  };

  return (
    <div
      id="leaderboard-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Tabla de líderes"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-[2px]"
    >
      <div className="pixel-panel flex max-h-[88dvh] w-full max-w-[410px] flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#2c3e6b] bg-[#141c36] px-3 py-2.5">
          <div className="flex items-center gap-2">
            <img src="./assets/cosmetics/cosmetic_trophy.png" alt="" className="pixelated h-7 w-7" />
            <div>
              <h2 className="font-pixel-title text-xs text-[#ffe45e]">TABLA DE LÍDERES</h2>
              <p className="font-pixel-ui text-[9px] text-[#99f6ff]">
                Ranking global · Tu puesto: #{rank || '-'}
              </p>
            </div>
          </div>
          <button
            id="close-leaderboard-btn"
            type="button"
            onClick={onClose}
            className="pixel-btn bg-[#381426] px-2.5 py-1 font-pixel-title text-[10px] text-[#ff99aa]"
          >
            X
          </button>
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-4 border-b-2 border-[#243052] bg-[#080c1a]">
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                id={`lb-tab-${tab.id}`}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`border-r border-[#243052] py-2 font-pixel-ui text-[9px] last:border-r-0 cursor-pointer ${
                  active ? 'bg-[#18254a] font-bold' : 'text-[#8da3cc] hover:bg-[#101730]'
                }`}
                style={{
                  color: active ? tab.color : undefined,
                  boxShadow: active ? `inset 0 -3px 0 ${tab.color}` : undefined,
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Player Summary & Points Formula Breakdown */}
        <div className="border-b border-[#243052] bg-[#0a1024] px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            {editingName ? (
              <div className="flex flex-1 items-center gap-1.5">
                <input
                  type="text"
                  maxLength={16}
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveName();
                  }}
                  className="flex-1 border border-[#12d6f5] bg-[#060812] px-2 py-1 font-pixel-ui text-[10px] text-[#e6f7ff] outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveName}
                  className="pixel-btn bg-[#146e48] px-2 py-1 font-pixel-ui text-[9px] text-white"
                >
                  OK
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="font-pixel-title text-[9px] text-[#24f58c]">#{rank}</span>
                <span className="font-pixel-ui text-[10px] text-[#e6f7ff]">{state.playerName}</span>
                <button
                  type="button"
                  onClick={() => setEditingName(true)}
                  className="border border-[#2c3e6b] bg-[#141c36] px-1.5 py-0.5 font-pixel-ui text-[8px] text-[#99f6ff] cursor-pointer"
                >
                  EDITAR
                </button>
              </div>
            )}

            <span className="font-pixel-title text-[9px] text-[#ffe45e]">
              {metrics.leaderboardPoints.toLocaleString('es-AR')} PTS
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[8px] text-[#8da3cc]">
            <span>Puntos = USD + BTO + Nivel + Trading</span>
            <span
              className={
                state.tradingScore >= 0 ? 'text-[#24f58c]' : 'text-[#ff3355]'
              }
            >
              Trading: {state.tradingScore >= 0 ? '+' : ''}
              {Math.round(state.tradingScore)} pts
            </span>
          </div>
        </div>

        {/* Rankings List */}
        <div className="pixel-scroll flex-1 space-y-1.5 overflow-y-auto p-3">
          {entries.map((entry, idx) => {
            const pos = idx + 1;
            const medalColor =
              pos === 1
                ? '#ffe45e'
                : pos === 2
                  ? '#d9e5ff'
                  : pos === 3
                    ? '#d97c43'
                    : '#5f75a6';

            return (
              <div
                key={entry.uid}
                className={`flex items-center justify-between gap-2 border-2 px-2.5 py-2 ${
                  entry.isCurrentUser
                    ? 'border-[#24f58c] bg-[#0b261c]'
                    : 'border-[#202d52] bg-[#090e20]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="w-6 text-center font-pixel-title text-[10px] shrink-0"
                    style={{ color: medalColor }}
                  >
                    #{pos}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate font-pixel-ui text-[10px] text-[#e6f7ff]">
                        {entry.name}
                      </span>
                      {entry.isCurrentUser && (
                        <span className="bg-[#24f58c] px-1 font-pixel-title text-[7px] text-[#060812]">
                          TÚ
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[8px] text-[#8da3cc]">
                      <span>Nv.{entry.level}</span>
                      <span>·</span>
                      <span className={entry.tradingScore >= 0 ? 'text-[#24f58c]' : 'text-[#ff6677]'}>
                        Trade {entry.tradingScore >= 0 ? '+' : ''}
                        {Math.round(entry.tradingScore)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-pixel-title text-[9px] text-[#ffe45e]">
                    {formatEntryMetric(entry)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
