import React from 'react';
import type { MainNavTab } from '../models/game';

interface BottomNavProps {
  activeTab: MainNavTab;
  brokenMachinesCount: number;
  openPositionsCount: number;
  claimableGoalsCount: number;
  onSelectTab: (tab: MainNavTab) => void;
}

const NAV_ITEMS: Array<{
  id: MainNavTab;
  label: string;
  icon: string;
  activeColor: string;
  activeBg: string;
}> = [
  {
    id: 'farm',
    label: 'Granja',
    icon: './assets/icons/hardware_gpu.png',
    activeColor: '#12d6f5',
    activeBg: '#122245',
  },
  {
    id: 'map',
    label: 'Mapa',
    icon: './assets/icons/map_pin.png',
    activeColor: '#24f58c',
    activeBg: '#0c2920',
  },
  {
    id: 'market',
    label: 'Mercado',
    icon: './assets/icons/market_chart.png',
    activeColor: '#ffe45e',
    activeBg: '#2b200a',
  },
  {
    id: 'shop',
    label: 'Tienda',
    icon: './assets/icons/shop_bag.png',
    activeColor: '#24f58c',
    activeBg: '#0e2b20',
  },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  brokenMachinesCount,
  openPositionsCount,
  claimableGoalsCount,
  onSelectTab,
}) => {
  return (
    <nav
      id="main-bottom-nav"
      aria-label="Navegación principal"
      className="relative z-30 grid grid-cols-4 border-t-2 border-[#2c3e6b] bg-[#070a18] pb-[env(safe-area-inset-bottom)]"
      role="tablist"
    >
      {NAV_ITEMS.map((item) => {
        const active = activeTab === item.id;
        const badge =
          item.id === 'farm'
            ? brokenMachinesCount > 0
              ? { text: `${brokenMachinesCount}`, bg: '#ff3355', fg: '#ffffff' }
              : claimableGoalsCount > 0
                ? { text: '!', bg: '#24f58c', fg: '#060812' }
                : null
            : item.id === 'market' && openPositionsCount > 0
              ? { text: `${openPositionsCount}`, bg: '#ffe45e', fg: '#060812' }
              : null;

        return (
          <button
            key={item.id}
            id={`nav-tab-${item.id}`}
            role="tab"
            aria-selected={active}
            type="button"
            onClick={() => onSelectTab(item.id)}
            className="relative flex flex-col items-center justify-center gap-1 border-r border-[#1a2544] py-2 last:border-r-0 transition-colors cursor-pointer"
            style={{
              backgroundColor: active ? item.activeBg : undefined,
              boxShadow: active ? `inset 0 3px 0 ${item.activeColor}` : undefined,
            }}
          >
            <div className="relative">
              <img
                src={item.icon}
                alt=""
                className={`pixelated h-5 w-5 transition-transform ${active ? 'scale-110' : 'opacity-75'}`}
              />
              {badge && (
                <span
                  className="absolute -right-2 -top-1.5 flex h-3.5 min-w-3.5 items-center justify-center px-1 font-pixel-title text-[7px]"
                  style={{ backgroundColor: badge.bg, color: badge.fg }}
                >
                  {badge.text}
                </span>
              )}
            </div>
            <span
              className="font-pixel-ui text-[9px] leading-none"
              style={{ color: active ? item.activeColor : '#8da3cc' }}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
