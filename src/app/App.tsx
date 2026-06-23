import { Award, ChevronLeft, Gauge, Home, Languages, ListChecks, Lock, MousePointerClick, Pause, Play, RotateCcw, Settings, Star, Trophy, Volume2, Wrench, Zap } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AudioEngine } from "../game/audio/audioEngine";
import { assetManifest } from "../game/assets/assetManifest";
import { missionCatalog } from "../game/content/missions";
import { translate } from "../game/content/localization";
import { releaseInfo } from "../game/content/releaseInfo";
import type { LanguageCode, MissionDefinition } from "../game/content/missionTypes";
import { GameCanvas } from "../game/phaser/GameCanvas";
import type { GameplayController, GameplaySnapshot } from "../game/phaser/gameplaySnapshot";
import { emptyGameplaySnapshot } from "../game/phaser/gameplaySnapshot";
import { achievementCatalog, getCampaignStats, getUnlockedAchievementIds } from "../game/progression/achievements";
import { getFirstIncompleteMission, getMissionProgressState } from "../game/progression/campaignProgression";
import { getChallengeMission, isChallengeUnlocked, recordChallengeRun } from "../game/progression/challengeMode";
import { buildMissionDebrief, calculateMissionRating } from "../game/progression/missionDebrief";
import { getAvailableCredits, purchaseUpgrade, upgradeCatalog } from "../game/progression/upgrades";
import { cloneSave, loadLocalSave, persistLocalSave } from "../game/save/localSaveStore";
import { applySettings, markMissionComplete, type SaveGame } from "../game/save/saveGame";
import { getTutorialPrompt } from "../game/tutorial/tutorialFlow";

type Screen = "menu" | "missions" | "settings" | "upgrades" | "achievements" | "game";
type RunMode = "campaign" | "challenge";

export function App() {
  const [save, setSave] = useState<SaveGame>(() => loadLocalSave());
  const [screen, setScreen] = useState<Screen>("menu");
  const [activeMission, setActiveMission] = useState<MissionDefinition>(missionCatalog[0]);
  const [snapshot, setSnapshot] = useState<GameplaySnapshot>(emptyGameplaySnapshot);
  const [controller, setController] = useState<GameplayController | null>(null);
  const [paused, setPaused] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const [runMode, setRunMode] = useState<RunMode>("campaign");
  const [upgradeFeedbackKey, setUpgradeFeedbackKey] = useState<string | null>(null);
  const audioRef = useRef<AudioEngine | null>(null);

  const language = save.settings.language;
  const t = useMemo(() => (key: string) => translate(key, language), [language]);
  const nextMission = useMemo(() => getFirstIncompleteMission(missionCatalog, save), [save]);
  const challengeUnlocked = useMemo(() => isChallengeUnlocked(missionCatalog, save), [save]);
  const availableCredits = useMemo(() => getAvailableCredits(save), [save]);
  const campaignStats = useMemo(() => getCampaignStats(missionCatalog, save), [save]);
  const unlockedAchievements = useMemo(() => new Set(getUnlockedAchievementIds(missionCatalog, save)), [save]);
  const tutorialPrompt = useMemo(() => getTutorialPrompt(activeMission, snapshot), [activeMission, snapshot]);
  const missionDebrief = useMemo(
    () => (snapshot.status === "playing" ? null : buildMissionDebrief(missionCatalog, activeMission, snapshot.status, snapshot.elapsedMs)),
    [activeMission, snapshot.elapsedMs, snapshot.status]
  );
  const nextDebriefMission = useMemo(
    () => (runMode === "challenge" ? null : missionCatalog.find((mission) => mission.id === missionDebrief?.nextMissionId) ?? null),
    [missionDebrief?.nextMissionId, runMode]
  );

  useEffect(() => {
    persistLocalSave(save);
    audioRef.current?.updateSettings(save.settings);
  }, [save]);

  useEffect(() => {
    audioRef.current = new AudioEngine(save.settings);
    return () => audioRef.current?.stopAmbient();
  }, []);

  function openScreen(next: Screen): void {
    audioRef.current?.playClick();
    setScreen(next);
  }

  function startMission(mission: MissionDefinition): void {
    audioRef.current?.playClick();
    audioRef.current?.startAmbient();
    setActiveMission(mission);
    setRunMode("campaign");
    setSnapshot(emptyGameplaySnapshot);
    setPaused(false);
    setRunKey((value) => value + 1);
    setScreen("game");
  }

  function startChallenge(): void {
    audioRef.current?.playClick();
    audioRef.current?.startAmbient();
    setActiveMission(getChallengeMission(missionCatalog));
    setRunMode("challenge");
    setSnapshot(emptyGameplaySnapshot);
    setPaused(false);
    setRunKey((value) => value + 1);
    setScreen("game");
  }

  function restartMission(): void {
    audioRef.current?.playClick();
    controller?.restart();
    setPaused(false);
  }

  function togglePause(): void {
    audioRef.current?.playClick();
    if (paused) {
      controller?.resume();
      setPaused(false);
    } else {
      controller?.pause();
      setPaused(true);
    }
  }

  function updateSettings(settings: Partial<SaveGame["settings"]>): void {
    setSave((previous) => {
      const next = cloneSave(previous);
      applySettings(next, settings);
      return next;
    });
  }

  function buyUpgrade(upgradeId: string): void {
    audioRef.current?.playClick();
    const next = cloneSave(save);
    const result = purchaseUpgrade(next, upgradeId);

    if (result.ok) {
      setSave(next);
      setUpgradeFeedbackKey("upgrade.feedback.purchased");
      return;
    }

    setUpgradeFeedbackKey(`upgrade.feedback.${result.reason}`);
  }

  const handleMissionEnd = useCallback((status: "won" | "lost", elapsedMs: number): void => {
    if (runMode === "challenge") {
      setSave((previous) => {
        const next = cloneSave(previous);
        recordChallengeRun(next, status);
        return next;
      });
      return;
    }

    if (status === "won") {
      setSave((previous) => {
        const next = cloneSave(previous);
        markMissionComplete(next, activeMission.id, {
          rating: calculateMissionRating(elapsedMs, activeMission.difficulty),
          elapsedMs,
          creditsEarned: activeMission.reward.credits
        });
        return next;
      });
    }
  }, [activeMission.difficulty, activeMission.id, activeMission.reward.credits, runMode]);

  const handleDispatch = useCallback(() => {
    audioRef.current?.playDispatch();
  }, []);

  const handleCapture = useCallback(() => {
    audioRef.current?.playCapture();
  }, []);

  return (
    <main className="app-shell" style={{ backgroundImage: `linear-gradient(90deg, rgba(5,8,18,.92), rgba(5,8,18,.7)), url(${assetManifest.backgrounds.neonGrid})` }}>
      {screen === "menu" && (
        <section className="menu-screen">
          <div className="brand-lockup">
            <div className="brand-mark">ND</div>
            <p>{t("app.studio")}</p>
            <span className="version-chip">v{releaseInfo.marketingVersion}</span>
          </div>
          <div className="menu-copy">
            <h1>{t("app.title")}</h1>
            <p>{t("menu.tagline")}</p>
          </div>
          <div className="menu-actions" aria-label="Main menu">
            <button className="primary-action" onClick={() => startMission(nextMission)}>
              <Play size={21} />
              {t("menu.play")}
            </button>
            <button onClick={() => openScreen("missions")}>
              <ListChecks size={20} />
              {t("menu.missions")}
            </button>
            <button onClick={() => openScreen("settings")}>
              <Settings size={20} />
              {t("menu.settings")}
            </button>
            <button onClick={() => openScreen("upgrades")}>
              <Wrench size={20} />
              {t("menu.upgrades")}
            </button>
            <button onClick={() => openScreen("achievements")}>
              <Award size={20} />
              {t("menu.achievements")}
            </button>
            <button disabled={!challengeUnlocked} onClick={startChallenge}>
              <Trophy size={20} />
              {t("menu.challenge")}
            </button>
          </div>
          <div className="challenge-strip" aria-label={t("challenge.stats")}>
            <span>{challengeUnlocked ? t("challenge.unlocked") : t("challenge.locked")}</span>
            <span>{t("challenge.bestStreak")}: {save.challengeStats.bestWinStreak}</span>
            <span>{t("challenge.totalVictories")}: {save.challengeStats.totalVictories}</span>
            <span>{t("challenge.totalAttempts")}: {save.challengeStats.totalAttempts}</span>
          </div>
          <div className="release-strip">
            <span>v{releaseInfo.marketingVersion}</span>
            <span>Campaign Build</span>
            <span>{missionCatalog.length} Missionen</span>
            <span>Offline Windows Build</span>
          </div>
        </section>
      )}

      {screen === "missions" && (
        <section className="panel-screen">
          <ScreenHeader title={t("menu.missions")} onBack={() => openScreen("menu")} />
          <div className="mission-grid">
            {missionCatalog.map((mission) => {
              const completed = save.completedMissions[mission.id];
              const progressState = getMissionProgressState(missionCatalog, mission.id, save);
              const locked = progressState === "locked";
              return (
                <button className="mission-card" disabled={locked} key={mission.id} onClick={() => startMission(mission)}>
                  <span className="mission-difficulty">{locked ? "Locked" : `Threat ${mission.difficulty}`}</span>
                  <strong>{t(mission.titleKey)}</strong>
                  <span>{locked ? "Schließe die vorherige Mission ab, um diesen Knoten freizuschalten." : t(mission.briefingKey)}</span>
                  <span className="mission-meta">
                    {locked ? (
                      <>
                        <Lock size={14} /> Gesperrt
                      </>
                    ) : completed ? (
                      `${completed.bestRating} Sterne`
                    ) : (
                      "Neu"
                    )}{" "}
                    / {mission.reward.credits} Credits
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {screen === "settings" && (
        <section className="panel-screen settings-screen">
          <ScreenHeader title={t("menu.settings")} onBack={() => openScreen("menu")} />
          <div className="settings-list">
            <label className="setting-row">
              <Languages size={20} />
              <span>Sprache</span>
              <select value={language} onChange={(event) => updateSettings({ language: event.target.value as LanguageCode })}>
                <option value="de">Deutsch</option>
                <option value="en">English</option>
              </select>
            </label>
            <label className="setting-row">
              <Volume2 size={20} />
              <span>Musik</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={save.settings.musicVolume}
                onChange={(event) => updateSettings({ musicVolume: Number(event.target.value) })}
              />
            </label>
            <label className="setting-row">
              <Gauge size={20} />
              <span>SFX</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={save.settings.sfxVolume}
                onChange={(event) => updateSettings({ sfxVolume: Number(event.target.value) })}
              />
            </label>
            <label className="setting-row">
              <Zap size={20} />
              <span>Reduzierte Bewegung</span>
              <input
                type="checkbox"
                checked={save.settings.reducedMotion}
                onChange={(event) => updateSettings({ reducedMotion: event.target.checked })}
              />
            </label>
          </div>
        </section>
      )}

      {screen === "upgrades" && (
        <section className="panel-screen">
          <ScreenHeader title={t("menu.upgrades")} onBack={() => openScreen("menu")} />
          <div className="upgrade-wallet">
            <span>{t("upgrade.availableCredits")}</span>
            <strong>{availableCredits}</strong>
          </div>
          {upgradeFeedbackKey && <p className="upgrade-feedback">{t(upgradeFeedbackKey)}</p>}
          <div className="upgrade-grid">
            {upgradeCatalog.map((upgrade) => {
              const owned = save.unlockedUpgrades.includes(upgrade.id);
              const affordable = availableCredits >= upgrade.cost;
              return (
                <article className="upgrade-card" key={upgrade.id}>
                  <span className="upgrade-cost">{upgrade.cost === 0 ? t("upgrade.baseSystem") : `${upgrade.cost} Credits`}</span>
                  <strong>{t(upgrade.titleKey)}</strong>
                  <p>{t(upgrade.descriptionKey)}</p>
                  <button disabled={owned || !affordable} onClick={() => buyUpgrade(upgrade.id)}>
                    {owned ? <Zap size={18} /> : affordable ? <Wrench size={18} /> : <Lock size={18} />}
                    {owned ? t("upgrade.owned") : affordable ? t("upgrade.buy") : t("upgrade.needCredits")}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {screen === "achievements" && (
        <section className="panel-screen">
          <ScreenHeader title={t("menu.achievements")} onBack={() => openScreen("menu")} />
          <div className="stats-grid">
            <StatTile label={t("stats.missions")} value={`${campaignStats.completedMissions}/${campaignStats.totalMissions}`} />
            <StatTile label={t("stats.stars")} value={`${campaignStats.totalStars}/${campaignStats.maxStars}`} />
            <StatTile label={t("stats.credits")} value={campaignStats.totalCreditsEarned.toString()} />
            <StatTile label={t("stats.upgrades")} value={campaignStats.unlockedUpgrades.toString()} />
            <StatTile label={t("stats.challengeVictories")} value={campaignStats.challengeVictories.toString()} />
            <StatTile label={t("stats.bestStreak")} value={campaignStats.challengeBestStreak.toString()} />
          </div>
          <div className="achievement-grid">
            {achievementCatalog.map((achievement) => {
              const unlocked = unlockedAchievements.has(achievement.id);
              return (
                <article className={`achievement-card ${unlocked ? "achievement-unlocked" : ""}`} key={achievement.id}>
                  <span className="achievement-state">{unlocked ? t("achievement.unlocked") : t("achievement.locked")}</span>
                  <strong>{t(achievement.titleKey)}</strong>
                  <p>{t(achievement.descriptionKey)}</p>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {screen === "game" && (
        <section className="game-screen">
          <GameCanvas
            key={`${activeMission.id}-${runKey}`}
            mission={activeMission}
            language={language}
            reducedMotion={save.settings.reducedMotion}
            unlockedUpgrades={save.unlockedUpgrades}
            onSnapshot={setSnapshot}
            onControllerReady={setController}
            onMissionEnd={handleMissionEnd}
            onDispatch={handleDispatch}
            onCapture={handleCapture}
          />
          <div className="hud top-left">
            <button className="icon-button" aria-label="Menu" onClick={() => openScreen("menu")}>
              <Home size={19} />
            </button>
            <div>
              <strong>{runMode === "challenge" ? t("challenge.title") : t(activeMission.titleKey)}</strong>
              <span>{t("hud.objective")}</span>
            </div>
          </div>
          <div className="hud top-right">
            <span>{formatTime(snapshot.elapsedMs)}</span>
            <button className="icon-button" aria-label={t("hud.pause")} onClick={togglePause}>
              <Pause size={19} />
            </button>
          </div>
          <div className="hud bottom-left">
            <span>{t("hud.energy")}: {snapshot.playerEnergy}</span>
            <span>Blue {snapshot.playerTowers}</span>
            <span>Red {snapshot.enemyTowers}</span>
          </div>
          <div className="hud bottom-right">
            <button className="power-button" disabled={snapshot.overdriveCharge < 100} onClick={() => controller?.overdrive()}>
              <Zap size={18} />
              {t("hud.overdrive")} {snapshot.overdriveCharge}%
            </button>
            <button className="icon-button" aria-label={t("hud.restart")} onClick={restartMission}>
              <RotateCcw size={18} />
            </button>
          </div>
          {!paused && tutorialPrompt && (
            <aside className="tutorial-panel" aria-live="polite">
              <div className="tutorial-kicker">
                <MousePointerClick size={16} />
                Tutorial
              </div>
              <strong>{t(tutorialPrompt.titleKey)}</strong>
              <p>{t(tutorialPrompt.bodyKey)}</p>
              <span>{t(tutorialPrompt.hintKey)}</span>
            </aside>
          )}
          {(paused || snapshot.status !== "playing") && (
            <div className="modal-layer">
              <div className="result-modal">
                <span>{missionDebrief ? t(missionDebrief.titleKey) : t("hud.pause")}</span>
                <strong>{missionDebrief ? formatTime(missionDebrief.elapsedMs) : t("debrief.paused")}</strong>
                {missionDebrief && (
                  <div className="debrief-summary">
                    {missionDebrief.status === "won" && <RatingStars rating={missionDebrief.rating} />}
                    <div className="reward-line">
                      <span>{t("debrief.time")}</span>
                      <strong>{formatTime(missionDebrief.elapsedMs)}</strong>
                    </div>
                    <div className="reward-line">
                      <span>{t("debrief.credits")}</span>
                      <strong>{missionDebrief.creditsEarned > 0 ? `+${missionDebrief.creditsEarned}` : t("debrief.noCredits")}</strong>
                    </div>
                    {runMode === "challenge" && (
                      <>
                        <div className="reward-line">
                          <span>{t("challenge.currentStreak")}</span>
                          <strong>{save.challengeStats.currentWinStreak}</strong>
                        </div>
                        <div className="reward-line">
                          <span>{t("challenge.bestStreak")}</span>
                          <strong>{save.challengeStats.bestWinStreak}</strong>
                        </div>
                      </>
                    )}
                  </div>
                )}
                <div className="modal-actions">
                  {snapshot.status === "playing" ? (
                    <button onClick={togglePause}>
                      <Play size={18} />
                      {t("hud.resume")}
                    </button>
                  ) : runMode === "challenge" ? (
                    <button className="primary-action" onClick={restartMission}>
                      <Trophy size={18} />
                      {t("challenge.retry")}
                    </button>
                  ) : missionDebrief?.status === "won" ? (
                    <button className="primary-action" onClick={() => (nextDebriefMission ? startMission(nextDebriefMission) : openScreen("missions"))}>
                      {nextDebriefMission ? <Play size={18} /> : <ListChecks size={18} />}
                      {nextDebriefMission ? t("debrief.next") : t("menu.missions")}
                    </button>
                  ) : (
                    <button className="primary-action" onClick={restartMission}>
                      <RotateCcw size={18} />
                      {t("hud.restart")}
                    </button>
                  )}
                  {snapshot.status === "playing" ? (
                    <button onClick={restartMission}>
                      <RotateCcw size={18} />
                      {t("hud.restart")}
                    </button>
                  ) : runMode === "challenge" ? (
                    <button onClick={() => openScreen("menu")}>
                      <Home size={18} />
                      {t("menu.main")}
                    </button>
                  ) : missionDebrief?.status === "won" ? (
                    <button onClick={restartMission}>
                      <RotateCcw size={18} />
                      {t("hud.restart")}
                    </button>
                  ) : (
                    <button onClick={() => openScreen("missions")}>
                      <ListChecks size={18} />
                      {t("menu.missions")}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </main>
  );
}

function ScreenHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <header className="screen-header">
      <button className="icon-button" aria-label="Back" onClick={onBack}>
        <ChevronLeft size={20} />
      </button>
      <h2>{title}</h2>
    </header>
  );
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <div className="rating-stars" aria-label={`${rating} von 3 Sternen`}>
      {[0, 1, 2].map((index) => (
        <Star className={index < rating ? "star-filled" : ""} fill={index < rating ? "currentColor" : "none"} key={index} size={24} />
      ))}
      <span>{rating}/3</span>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat-tile">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function formatTime(elapsedMs: number): string {
  const totalSeconds = Math.floor(elapsedMs / 1000);
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}
