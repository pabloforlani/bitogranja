import React from 'react';
import { COSMETICS_CATALOG, DECORATION_STYLE_TIERS } from '../../data/catalog';
import type { GameMetrics, GameState, MinigameType } from '../../models/game';

interface MinigamesTabProps {
  state: GameState;
  metrics: GameMetrics;
  onLaunchMinigame: (type: MinigameType) => void;
  onGoToDecorShop: () => void;
}

const MINIGAME_CARDS: Array<{
  type: MinigameType;
  title: string;
  subtitle: string;
  decorId: string;
  accent: string;
  rewardSummary: string;
}> = [
  {
    type: 'circuit_repair',
    title: 'Reparación de Circuitos',
    subtitle: 'Rotá los nodos eléctricos para conectar la corriente hacia tus rigs.',
    decorId: 'cosmetic_circuit_board',
    accent: '#24f58c',
    rewardSummary: '+35~75 Pts Decor. · +USD · +50% Hash (2m)',
  },
  {
    type: 'mining_puzzle',
    title: 'Puzzle de Minería',
    subtitle: 'Emparejá bloques cripto en memoria rápida para sellar un bloque.',
    decorId: 'cosmetic_console',
    accent: '#12d6f5',
    rewardSummary: '+35~75 Pts Decor. · +USD · +50% Hash (2m)',
  },
  {
    type: 'pixel_arcade',
    title: 'Arcade Pixel Hash',
    subtitle: 'Atrapá Bitocoins en 12s esquivando virus para multiplicar tu estilo.',
    decorId: 'cosmetic_arcade',
    accent: '#ff70e0',
    rewardSummary: '+35~75 Pts Decor. · +USD · +50% Hash (2m)',
  },
];

export const MinigamesTab: React.FC<MinigamesTabProps> = ({
  state,
  metrics,
  onLaunchMinigame,
  onGoToDecorShop,
}) => {
  return (
    <div id="tab-view-minigames" className="flex flex-1 flex-col overflow-hidden bg-[#070a16]">
      {/* Header + Style Discount Progress Banner */}
      <div className="border-b-2 border-[#3c2359] bg-[#160b24] px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-pixel-title text-[10px] text-[#ffabf0]">
              🕹️ SALA DE MINIJUEGOS & ESTILO
            </h2>
            <p className="mt-0.5 font-pixel-ui text-[8px] text-[#d6b8e8]">
              Jugá para sumar Pts Decoración, +50% Hashrate y descuentos en Tienda
            </p>
          </div>
          {metrics.shopDiscountPct > 0 && (
            <span className="shrink-0 border border-[#ffe45e] bg-[#2e2206] px-2 py-1 font-pixel-title text-[7px] text-[#ffe45e]">
              -{metrics.shopDiscountPct}% TIENDA
            </span>
          )}
        </div>

        {/* Progressive Decoration Style Bar */}
        <div className="mt-2.5 border border-[#2c3e6b] bg-[#080c1c] p-2">
          <div className="flex items-center justify-between font-pixel-ui text-[8px]">
            <span style={{ color: metrics.decorStyleTier.accentColor }}>
              ★ {metrics.decorStyleTier.name} ({state.decorationPoints} PTS)
            </span>
            {metrics.nextDecorStyleTier ? (
              <span className="text-[#ffe45e]">
                Próx: -{metrics.nextDecorStyleTier.discountPct}% ({metrics.nextDecorStyleTier.minPoints} pts)
              </span>
            ) : (
              <span className="text-[#24f58c]">DESCUENTO MÁXIMO (-25%)</span>
            )}
          </div>
          <div className="mt-1 h-2.5 w-full border border-[#243359] bg-[#04060f] p-[1px]">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${Math.max(4, Math.round(metrics.decorStyleProgress * 100))}%`,
                backgroundColor: metrics.decorStyleTier.accentColor,
              }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-1">
            {DECORATION_STYLE_TIERS.slice(1).map((t) => {
              const reached = state.decorationPoints >= t.minPoints;
              return (
                <span
                  key={t.level}
                  className={`px-1 py-0.5 font-pixel-title text-[6px] ${
                    reached
                      ? 'bg-[#24f58c]/20 text-[#24f58c]'
                      : 'bg-[#121a33] text-[#5f75a6]'
                  }`}
                >
                  -{t.discountPct}%
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Playable Minigame Stations */}
      <div className="pixel-scroll flex-1 space-y-2.5 overflow-y-auto p-3">
        {MINIGAME_CARDS.map((card) => {
          const decorDef = COSMETICS_CATALOG.find((c) => c.id === card.decorId);
          const ownsDecor = state.ownedCosmetics.includes(card.decorId);

          return (
            <div
              key={card.type}
              className="border-2 bg-[#0a0f24] p-3"
              style={{ borderColor: ownsDecor ? card.accent : '#243359' }}
            >
              <div className="flex items-start gap-2.5">
                {decorDef && (
                  <div className="relative shrink-0 border-2 border-[#243359] bg-[#060914] p-1">
                    <img
                      src={decorDef.imagePath}
                      alt={decorDef.name}
                      className="pixelated h-12 w-12"
                    />
                    <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#ff33c4] px-1 font-pixel-title text-[5.5px] text-white">
                      🕹️ PLAY
                    </span>
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="font-pixel-title text-[9px]" style={{ color: card.accent }}>
                      {card.title}
                    </h3>
                    {ownsDecor && (
                      <span className="bg-[#24f58c]/20 px-1.5 py-0.5 font-pixel-title text-[6px] text-[#24f58c]">
                        EN SALA
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-pixel-ui text-[8px] text-[#b4c8eb]">{card.subtitle}</p>
                  <div className="mt-1 font-pixel-ui text-[7px] text-[#ffe45e]">
                    {card.rewardSummary}
                  </div>
                </div>
              </div>

              <div className="mt-2.5 flex gap-2">
                <button
                  id={`launch-minigame-${card.type}`}
                  type="button"
                  onClick={() => onLaunchMinigame(card.type)}
                  className="pixel-btn flex-1 py-2 font-pixel-title text-[8px] text-[#060812]"
                  style={{ backgroundColor: card.accent }}
                >
                  🕹️ JUGAR AHORA
                </button>
                {!ownsDecor && decorDef && (
                  <button
                    type="button"
                    onClick={onGoToDecorShop}
                    className="pixel-btn bg-[#1f2d54] px-2.5 py-2 font-pixel-ui text-[7px] text-[#99f6ff]"
                  >
                    VER EN TIENDA
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
