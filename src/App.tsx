import React, { useCallback, useState } from 'react';
import { retroAudio } from './audio/retroAudio';
import { AdBannerBar, InterstitialAdModal } from './components/AdsOverlay';
import { BottomStore, type StoreTabId } from './components/BottomStore';
import { OfflineModal, SystemInfoModal } from './components/GameModals';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LoadingScreen } from './components/LoadingScreen';
import { MiningRoomStage } from './components/MiningRoomStage';
import { StakingModal } from './components/StakingModal';
import { ThermalBar } from './components/ThermalBar';
import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { REMOVE_ADS_PACKAGE } from './data/catalog';
import { useBitogranjaGame } from './hooks/useBitogranjaGame';

type AppScreen = 'loading' | 'title' | 'playing';

export const App: React.FC = () => {
  const [screen, setScreen] = useState<AppScreen>('loading');
  const [activeStoreTab, setActiveStoreTab] = useState<StoreTabId>('hardware');
  const [muted, setMuted] = useState<boolean>(() => retroAudio.isMuted());
  const [stakingOpen, setStakingOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [systemInfoOpen, setSystemInfoOpen] = useState(false);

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

  const handleBuyRemoveAds = useCallback(() => {
    void game.purchaseIapPackage(REMOVE_ADS_PACKAGE.sku);
  }, [game]);

  const nowMs = Date.now();
  const readyStakesCount = game.state.activeStakes.filter((s) => s.unlocksAt <= nowMs).length;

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
              onOpenSystemInfo={() => {
                retroAudio.playClick();
                setSystemInfoOpen(true);
              }}
              onOpenMarketTab={() => {
                retroAudio.playClick();
                setActiveStoreTab('market');
              }}
            />

            <MiningRoomStage state={game.state} metrics={game.metrics} />

            <ThermalBar
              state={game.state}
              metrics={game.metrics}
              adCoolingProgress={game.adCoolingProgress}
              onCryoAdCool={() => {
                void game.triggerCryoCooldown(true);
              }}
              onCryoChargeCool={() => {
                void game.triggerCryoCooldown(false);
              }}
              onPayElectricity={game.payElectricityBill}
            />

            <BottomStore
              activeTab={activeStoreTab}
              onChangeTab={(tab) => {
                retroAudio.playClick();
                setActiveStoreTab(tab);
              }}
              state={game.state}
              metrics={game.metrics}
              purchasingSku={game.purchasingSku}
              onBuyHardware={game.buyHardware}
              onSellHardware={game.sellHardwareUnit}
              onRepairHardware={game.startRepairHardware}
              onUpgradeHardware={game.upgradeHardwareFirmware}
              onBuyCooling={game.buyCooling}
              onBuySite={game.buyFarmSite}
              onRentSite={game.rentFarmSite}
              onSellBto={game.sellBtoForUsd}
              onBuyBto={game.buyBtoWithUsd}
              onOpenPosition={game.openLeveragedPosition}
              onClosePosition={game.closeLeveragedPosition}
              onPurchaseIap={game.purchaseIapPackage}
              onBuyOrEquipSkin={game.buyOrEquipSkin}
              onBuyOrToggleCosmetic={game.buyOrToggleCosmetic}
            />

            <AdBannerBar
              adsRemoved={game.state.adsRemoved}
              purchasingSku={game.purchasingSku}
              onRemoveAds={handleBuyRemoveAds}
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
