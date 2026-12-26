import React from 'react';
import type { MainNavTab } from '../models/game';

interface BottomNavProps {
  activeTab: MainNavTab;
  shopDiscountPct: number;
  brokenMachinesCount: number;
  claimableGoalsCount: number;
  minigameBoostActive: boolean;
  onSelectTab: (tab: MainNavTab) => void;
}

const FLOATING_DOCK_ITEMS: Array<{
  id: MainNavTab;
  label: string;
  icon: string;
  activeBorder: string;
  activeText: string;
  activeBg: string;
}> = [
  {
    id: 'shop',
    label: 'Tienda Decor.',
    icon: './assets/icons/shop_bag.png',
    activeBorder: '#24f58c',
    activeText: '#a8ffd4',
    activeBg: 'linear-gradient(180deg, #133b2a 0%, #091d15 100%)',
  },
  {
    id: 'minigames',
    label: 'Minijuegos',
    icon: './assets/icons/gamepad.png',
    activeBorder: '#ff70e0',
    activeText: '#ffabf0',
    activeBg: 'linear-gradient(180deg, #3b1447 0%, #1c0924 100%)',
  },
  {
    id: 'map',
    label: 'Distritos',
    icon: './assets/icons/map_pin.png',
    activeBorder: '#ffe45e',
    activeText: '#ffe45e',
    activeBg: 'linear-gradient(180deg, #3d2c0b 0%, #1d1505 100%)',
  },
  {
    id: 'farm',
    label: 'Inventario',
    icon: './assets/icons/inventory_box.png',
    activeBorder: '#12d6f5',
    activeText: '#99f6ff',
    activeBg: 'linear-gradient(180deg, #0f324d 0%, #071929 100%)',
  },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  shopDiscountPct,
  brokenMachinesCount,
  claimableGoalsCount,
  minigameBoostActive,
  onSelectTab,
}) => {
  return (
    <nav
      id="main-bottom-nav"
      aria-label="Navegación principal flotante"
      className="relative z-30 border-t-2 border-[#1e2c52] bg-[#050814]/96 px-2 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-4 gap-1.5">
        {FLOATING_DOCK_ITEMS.map((item) => {
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              id={`nav-tab-${item.id}`}
              type="button"
              onClick={() => onSelectTab(item.id)}
              style={{
                borderColor: isActive ? item.activeBorder : '#2a3b66',
                background: isActive
                  ? item.activeBg
                  : 'linear-gradient(180deg, #121a36 0%, #0a0f22 100%)',
                boxShadow: isActive
                  ? `0 0 14px ${item.activeBorder}44, inset 0 2px 0 rgba(255,255,255,0.22), 0 3px 0 #03050c`
                  : 'inset 0 2px 0 rgba(160,185,235,0.14), 0 3px 0 #03050c',
              }}
              className={`relative flex flex-col items-center justify-center gap-1 border-2 px-1 py-1.5 transition-transform active:translate-y-0.5 cursor-pointer ${
                isActive ? '-translate-y-0.5' : 'hover:brightness-110'
              }`}
            >
              {/* Floating Active Discount Tag on Tienda de Decoración */}
              {item.id === 'shop' && shopDiscountPct > 0 && (
                <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap border border-[#060812] bg-[#ffe45e] px-1 py-0.5 font-pixel-title text-[6px] text-[#060812] shadow-[0_2px_6px_rgba(0,0,0,0.8)]">
                  -{shopDiscountPct}% OFF
                </span>
              )}

              {/* Active Minigame Boost Indicator */}
              {item.id === 'minigames' && minigameBoostActive && (
                <span className="absolute -right-1 -top-2 border border-[#060812] bg-[#ff33c4] px-1 py-0.5 font-pixel-title text-[6px] text-white">
                  x1.5
                </span>
              )}

              {/* Broken Rig / Claimable Goals Badge on Inventario */}
              {item.id === 'farm' && brokenMachinesCount > 0 && (
                <span className="absolute -right-1 -top-2 flex h-4 min-w-4 items-center justify-center border border-[#060812] bg-[#ff3355] px-1 font-pixel-title text-[6px] text-white">
                  !{brokenMachinesCount}
                </span>
              )}
              {item.id === 'farm' && brokenMachinesCount === 0 && claimableGoalsCount > 0 && (
                <span className="absolute -right-1 -top-2 flex h-4 min-w-4 items-center justify-center border border-[#060812] bg-[#24f58c] px-1 font-pixel-title text-[6px] text-[#060812]">
                  {claimableGoalsCount}
                </span>
              )}

              <img
                src={item.icon}
                alt=""
                className={`pixelated h-5 w-5 transition-transform ${
                  isActive ? 'scale-110' : 'opacity-85'
                }`}
              />
              <span
                className="truncate max-w-full font-pixel-title text-[6px] tracking-tight"
                style={{ color: isActive ? item.activeText : '#9cb0d4' }}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
