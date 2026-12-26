import React, { useCallback, useState } from 'react';
import { retroAudio } from './audio/retroAudio';
import { AdBannerBar, InterstitialAdModal } from './components/AdsOverlay';
import { BottomNav } from './components/BottomNav';
import { OfflineModal, SystemInfoModal } from './components/GameModals';
import { InvestorRankingModal } from './components/InvestorRankingModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LoadingScreen } from './components/LoadingScreen';
import { MinigameModal } from './components/MinigameModal';
import { StakingModal } from './components/StakingModal';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { FarmTab } from './components/tabs/FarmTab';
import { MapTab } from './components/tabs/MapTab';
import { MarketTab } from './components/tabs/MarketTab';
import { MinigamesTab } from './components/tabs/MinigamesTab';
import { ShopTab } from './components/tabs/ShopTab';
import { REMOVE_ADS_PACKAGE } from './data/catalog';
import { useBitogranjaGame } from './hooks/useBitogranjaGame';
import type { MainNavTab, MinigameType } from './models/game';

type AppScreen = 'loading' | 'title' | 'playing';

export const App: React.FC = () => {
  const [screen, setScreen] = useState<AppScreen>('loading');
  const [activeTab, setActiveTab] = useState<MainNavTab>('map');
  const [muted, setMuted] = useState<boolean>(() => retroAudio.isMuted());
  const [stakingOpen, setStakingOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [investorRankingOpen, setInvestorRankingOpen] = useState(false);
  const [systemInfoOpen, setSystemInfoOpen] = useState(false);
  const [activeMinigame, setActiveMinigame] = useState<MinigameType | null>(null);

  const game = useBitogranjaGame(screen === 'playing');

  const handleLoadingComplete = useCallback(() => {
    setScreen('title');
  }, []);

  const handleToggleMute = useCallback(() => {
    const nextMuted = retroAudio.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleStartGame = useCallback(() => {
    retroAudio.playCoinPlin();
    retroAudio.startBgm();
    setScreen('playing');
  }, []);

  const handleSelectTab = useCallback(
    (nextTab: MainNavTab) => {
      if (nextTab === activeTab) return;
      retroAudio.playClick();
      game.maybeTriggerMapMarketInterstitial(activeTab, nextTab);
      setActiveTab(nextTab);
    },
    [activeTab, game]
  );

  const handleOpenInvestorRanking = useCallback(() => {
    retroAudio.playClick();
    setInvestorRankingOpen(true);
  }, []);

  const handleLaunchMinigame = useCallback((type: MinigameType) => {
    retroAudio.playClick();
    setActiveMinigame(type);
  }, []);

  const handleBuyRemoveAds = useCallback(() => {
    void game.purchaseIapPackage(REMOVE_ADS_PACKAGE.sku);
  }, [game]);

  const nowMs = Date.now();
  const readyStakesCount = game.state.activeStakes.filter((s) => s.unlocksAt <= nowMs).length;
  const claimableGoalsCount = game.state.dailyGoals.goals.filter(
    (g) => !g.claimed && g.progress >= g.target
  ).length;

  return (
    <div className="flex h-dvh w-full items-center justify-center bg-[#03040a]">
      <div className="relative flex h-dvh w-full max-w-[440px] flex-col overflow-hidden bg-[#070812] shadow-[0_0_60px_rgba(18,214,245,0.12)] sm:border-x-2 sm:border-[#1e2c52]">
        {screen === 'loading' && <LoadingScreen onComplete={handleLoadingComplete} />}

        {screen === 'title' && (
          <TitleScreen
            muted={muted}
            onToggleMute={handleToggleMute}
            onStart={handleStartGame}
            hasExistingSave={game.state.totalBitocoinsEarned > 20 || game.state.level > 1}
            savedLevel={game.state.level}
          />
        )}

        {screen === 'playing' && (
          <>
            <TopHud
              state={game.state}
              metrics={game.metrics}
              muted={muted}
              readyStakesCount={readyStakesCount}
              onToggleMute={handleToggleMute}
              onOpenStaking={() => {
                retroAudio.playClick();
                setStakingOpen(true);
              }}
              onOpenLeaderboard={() => {
                retroAudio.playClick();
                setLeaderboardOpen(true);
              }}
              onOpenInvestorRanking={handleOpenInvestorRanking}
              onOpenSystemInfo={() => {
                retroAudio.playClick();
                setSystemInfoOpen(true);
              }}
              onOpenMarketTab={() => handleSelectTab('market')}
            />

            {/* Main View Area */}
            <main className="relative flex flex-1 flex-col overflow-hidden">
              {activeTab === 'farm' && (
                <FarmTab
                  state={game.state}
                  metrics={game.metrics}
                  rewardedAdStatus={game.rewardedAdStatus}
                  onHarvest={game.harvestBitocoins}
                  onWatchRewardedVideo={(kind) => {
                    void game.watchRewardedVideo(kind);
                  }}
                  onUseCryoCharge={game.useCryoCharge}
                  onPayElectricity={game.payElectricityBill}
                  onClaimDailyGoal={game.claimDailyGoal}
                  onBuyHardware={game.buyHardware}
                  onSellHardware={game.sellHardwareUnit}
                  onRepairHardware={game.startRepairHardware}
                  onSpeedUpRepair={game.speedUpRepair}
                  onUpgradeHardware={game.upgradeHardwareFirmware}
                  onBuyCooling={game.buyCooling}
                  onGoToMap={() => handleSelectTab('map')}
                  onInteractDecoration={game.interactWithDecoration}
                  onLaunchMinigame={handleLaunchMinigame}
                />
              )}

              {activeTab === 'map' && (
                <MapTab
                  state={game.state}
                  metrics={game.metrics}
                  onBuyProperty={game.buyProperty}
                  onRentProperty={game.rentProperty}
                  onAcceptP2PListing={game.acceptP2PListing}
                  onTogglePropertyRentOut={game.togglePropertyRentOut}
                  onSellOwnedProperty={game.sellOwnedProperty}
                  onOpenInvestorRanking={handleOpenInvestorRanking}
                />
              )}

              {activeTab === 'minigames' && (
                <MinigamesTab
                  state={game.state}
                  metrics={game.metrics}
                  onLaunchMinigame={handleLaunchMinigame}
                  onGoToDecorShop={() => handleSelectTab('shop')}
                />
              )}

              {activeTab === 'market' && (
                <MarketTab
                  state={game.state}
                  onSellBto={game.sellBtoForUsd}
                  onBuyBto={game.buyBtoWithUsd}
                  onOpenPosition={game.openLeveragedPosition}
                  onClosePosition={game.closeLeveragedPosition}
                />
              )}

              {activeTab === 'shop' && (
                <ShopTab
                  state={game.state}
                  metrics={game.metrics}
                  purchasingSku={game.purchasingSku}
                  onPurchaseIap={(sku) => {
                    void game.purchaseIapPackage(sku);
                  }}
                  onToggleAutoPayPower={game.toggleAutoPayPower}
                  onUnlockAutoPayWithUsd={game.unlockAutoPayWithVirtualUsd}
                  onUpgradeOfflineWithUsd={game.upgradeOfflineHourWithVirtualUsd}
                  onBuyOrEquipSkin={game.buyOrEquipSkin}
                  onBuyOrToggleCosmetic={game.buyOrToggleCosmetic}
                  onOpenInvestorRanking={handleOpenInvestorRanking}
                  onLaunchMinigame={handleLaunchMinigame}
                />
              )}
            </main>

            {/* Fixed AdMob Small Banner directly above Bottom Navigation */}
            <AdBannerBar
              adsRemoved={game.state.adsRemoved}
              purchasingSku={game.purchasingSku}
              onRemoveAds={handleBuyRemoveAds}
            />

            {/* Stylized Floating Pixel-Art Bottom Navigation (4 Buttons) */}
            <BottomNav
              activeTab={activeTab}
              shopDiscountPct={game.metrics.shopDiscountPct}
              brokenMachinesCount={game.metrics.totalBrokenMachines}
              claimableGoalsCount={claimableGoalsCount}
              minigameBoostActive={game.metrics.minigameBoostActive}
              onSelectTab={handleSelectTab}
            />

            {game.toast && (
              <div
                role="status"
                className={`pointer-events-none fixed left-1/2 top-24 z-50 w-[90%] max-w-[380px] -translate-x-1/2 border-2 px-3 py-2 text-center font-pixel-ui text-[10px] shadow-[0_6px_20px_rgba(0,0,0,0.75)] ${
                  game.toast.tone === 'success'
                    ? 'border-[#24f58c] bg-[#082419]/95 text-[#a8ffd4]'
                    : game.toast.tone === 'warning'
                      ? 'border-[#f5aa14] bg-[#291b06]/95 text-[#ffe45e]'
                      : game.toast.tone === 'error'
                        ? 'border-[#ff3355] bg-[#2e0913]/95 text-[#ff99aa]'
                        : 'border-[#12d6f5] bg-[#091c2b]/95 text-[#99f6ff]'
                }`}
              >
                {game.toast.message}
              </div>
            )}

            <LeaderboardModal
              open={leaderboardOpen}
              state={game.state}
              metrics={game.metrics}
              onClose={() => {
                retroAudio.playClick();
                setLeaderboardOpen(false);
              }}
              onUpdatePlayerName={game.updatePlayerName}
            />

            <InvestorRankingModal
              open={investorRankingOpen}
              state={game.state}
              metrics={game.metrics}
              onClose={() => {
                retroAudio.playClick();
                setInvestorRankingOpen(false);
              }}
              onGoToShop={() => handleSelectTab('shop')}
            />

            <MinigameModal
              activeGame={activeMinigame}
              onClose={() => setActiveMinigame(null)}
              onComplete={game.completeMinigame}
            />

            <StakingModal
              open={stakingOpen}
              state={game.state}
              onClose={() => {
                retroAudio.playClick();
                setStakingOpen(false);
              }}
              onCreateStake={game.createStake}
              onClaimStake={game.claimStake}
            />

            <OfflineModal
              summary={game.offlineSummary}
              onClaim={game.dismissOfflineSummary}
            />

            <SystemInfoModal
              open={systemInfoOpen}
              user={game.user}
              state={game.state}
              metrics={game.metrics}
              onClose={() => setSystemInfoOpen(false)}
              onReset={() => {
                void game.resetProgress();
              }}
            />

            <InterstitialAdModal
              open={game.interstitialOpen && !game.state.adsRemoved}
              purchasingSku={game.purchasingSku}
              onClose={game.closeInterstitial}
              onRemoveAds={handleBuyRemoveAds}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default App;
