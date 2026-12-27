import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NewGameSetupModal } from './src/components/NewGameSetupModal';
import { RulesModal } from './src/components/RulesModal';
import { SettingsModal } from './src/components/SettingsModal';
import { StatsModal } from './src/components/StatsModal';
import { createNewMatch, updateSettings } from './src/game/engine';
import { DEFAULT_SETTINGS } from './src/game/rules';
import { AiDifficulty, AiSeat, GameSettings, GameState, TeamColor } from './src/game/types';
import { GameTableScreen } from './src/screens/GameTableScreen';
import { MainMenuScreen } from './src/screens/MainMenuScreen';
import {
  loadSavedGame,
  loadSavedSettings,
  saveGame,
  saveSettings,
} from './src/storage/persistence';
import {
  appendFinishedGame,
  clearFinishedGames,
  FinishedGameRecord,
  loadFinishedGames,
} from './src/storage/stats';
import { PALETTE } from './src/theme/layout';

type Screen = 'menu' | 'table';

function mergeSettings(
  prev: GameSettings,
  patch: Partial<GameSettings>
): GameSettings {
  const nextAiSeats = patch.aiSeatDifficulties
    ? { ...prev.aiSeatDifficulties, ...patch.aiSeatDifficulties }
    : patch.aiDifficulty && patch.aiDifficulty !== prev.aiDifficulty
      ? {
          1: patch.aiDifficulty,
          2: patch.aiDifficulty,
          3: patch.aiDifficulty,
        }
      : prev.aiSeatDifficulties;

  return {
    ...prev,
    ...patch,
    aiSeatDifficulties: nextAiSeats,
  };
}

export default function App() {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  const [hydrated, setHydrated] = useState(false);
  const [screen, setScreen] = useState<Screen>('menu');
  const [settings, setSettings] = useState<GameSettings>(() => ({
    ...DEFAULT_SETTINGS,
    aiSeatDifficulties: { ...DEFAULT_SETTINGS.aiSeatDifficulties },
  }));
  const [savedGame, setSavedGame] = useState<GameState | null>(null);
  const [finishedGames, setFinishedGames] = useState<FinishedGameRecord[]>([]);

  // Menu & global modals
  const [setupVisible, setSetupVisible] = useState(false);
  const [statsVisible, setStatsVisible] = useState(false);
  const [optionsVisible, setOptionsVisible] = useState(false);
  const [rulesVisible, setRulesVisible] = useState(false);

  // Track recorded game finishes so we never double-log the same completed game
  const lastRecordedKeyRef = useRef<string | null>(null);
  const sessionIdRef = useRef<string>(`s_${Date.now()}`);

  // Hydrate persisted settings, autosaved game, and finished-game history on launch
  useEffect(() => {
    let active = true;
    (async () => {
      const [loadedSettings, loadedGame, loadedHistory] = await Promise.all([
        loadSavedSettings(),
        loadSavedGame(),
        loadFinishedGames(),
      ]);
      if (!active) return;
      setSettings(loadedSettings);
      if (loadedGame) {
        // Ensure autosaved game starts synced with saved user preferences
        const synced = updateSettings(loadedGame, loadedSettings);
        setSavedGame(synced);
        if (
          synced.lastRoundSummary &&
          (synced.lastRoundSummary.gameWinner !== null ||
            synced.lastRoundSummary.dryKozelWinner !== null)
        ) {
          lastRecordedKeyRef.current = `${synced.totalRoundsPlayed}_${synced.teamAGamesWon}_${synced.teamBGamesWon}`;
        }
      }
      setFinishedGames(loadedHistory);
      setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Autosave current game whenever its state changes
  useEffect(() => {
    if (!hydrated || !savedGame) return;
    saveGame(savedGame);
  }, [hydrated, savedGame]);

  // Automatically record every finished game (12+ points OR Dry Kozel) into persistent stats
  useEffect(() => {
    if (!hydrated || !savedGame || !savedGame.lastRoundSummary) return;
    const summary = savedGame.lastRoundSummary;
    const winner = summary.gameWinner ?? summary.dryKozelWinner;
    if (!winner) return;

    const dedupeKey = `${sessionIdRef.current}_${savedGame.totalRoundsPlayed}_${savedGame.teamAGamesWon}_${savedGame.teamBGamesWon}`;
    if (lastRecordedKeyRef.current === dedupeKey) return;
    lastRecordedKeyRef.current = dedupeKey;

    const record: FinishedGameRecord = {
      id: `${Date.now()}_${savedGame.totalRoundsPlayed}_${savedGame.teamAGamesWon}_${savedGame.teamBGamesWon}`,
      timestamp: Date.now(),
      playerTeamColor: savedGame.settings.playerTeamColor,
      playerWon: winner === 'A',
      teamAScore: savedGame.teamAScore,
      teamBScore: savedGame.teamBScore,
      scoringMode: summary.scoringMode,
      roundsPlayed: savedGame.roundNumber,
      wonWithTails: summary.wonWithTails,
      gameEndTitle: summary.gameEndTitle,
      rottenEggs: summary.rottenEggsTeam !== null,
      dryKozel: summary.dryKozelWinner !== null,
      topTrumpMode: savedGame.roundTopTrumpMode,
    };

    appendFinishedGame(record).then((updated) => {
      setFinishedGames(updated);
    });
  }, [
    hydrated,
    savedGame?.totalRoundsPlayed,
    savedGame?.teamAGamesWon,
    savedGame?.teamBGamesWon,
    savedGame?.lastRoundSummary,
  ]);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => {
      const next = mergeSettings(prev, patch);
      saveSettings(next);
      return next;
    });
    setSavedGame((prevGame) =>
      prevGame ? updateSettings(prevGame, patch) : prevGame
    );
  }, []);

  const handleUpdateGameState = useCallback(
    (updater: (prev: GameState) => GameState) => {
      setSavedGame((prev) => (prev ? updater(prev) : prev));
    },
    []
  );

  const handleConfirmNewGame = useCallback(
    (choice: {
      playerTeamColor: TeamColor;
      aiSeatDifficulties: Record<AiSeat, AiDifficulty>;
    }) => {
      setSetupVisible(false);
      sessionIdRef.current = `s_${Date.now()}`;
      lastRecordedKeyRef.current = null;

      setSettings((prev) => {
        const nextSettings = mergeSettings(prev, {
          playerTeamColor: choice.playerTeamColor,
          aiSeatDifficulties: choice.aiSeatDifficulties,
        });
        saveSettings(nextSettings);
        const freshGame = createNewMatch(nextSettings);
        setSavedGame(freshGame);
        setScreen('table');
        return nextSettings;
      });
    },
    []
  );

  const handleClearStats = useCallback(() => {
    clearFinishedGames().then(() => setFinishedGames([]));
  }, []);

  if (!hydrated) {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" hidden={isLandscape} />
        <View style={styles.loadingScreen}>
          <ActivityIndicator size="large" color={PALETTE.gold} />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" hidden={isLandscape} />

      {screen === 'table' && savedGame ? (
        <GameTableScreen
          state={savedGame}
          onUpdateState={handleUpdateGameState}
          onUpdateSettings={handleUpdateSettings}
          onBackToMenu={() => setScreen('menu')}
          onRequestNewGame={() => setSetupVisible(true)}
        />
      ) : (
        <MainMenuScreen
          settings={settings}
          savedGame={savedGame}
          finishedGames={finishedGames}
          onContinueGame={() => {
            if (savedGame) setScreen('table');
          }}
          onStartNewGame={() => setSetupVisible(true)}
          onOpenStats={() => setStatsVisible(true)}
          onOpenOptions={() => setOptionsVisible(true)}
          onOpenRules={() => setRulesVisible(true)}
        />
      )}

      {/* Global Modals accessible from Main Menu and New Game flow */}
      <NewGameSetupModal
        visible={setupVisible}
        settings={settings}
        onStart={handleConfirmNewGame}
        onClose={() => setSetupVisible(false)}
      />

      <StatsModal
        visible={statsVisible}
        language={settings.language}
        games={finishedGames}
        onClear={handleClearStats}
        onClose={() => setStatsVisible(false)}
      />

      <SettingsModal
        visible={optionsVisible}
        settings={settings}
        onUpdate={handleUpdateSettings}
        showNewMatchButton={false}
        onClose={() => setOptionsVisible(false)}
      />

      <RulesModal
        visible={rulesVisible}
        language={settings.language}
        trumpSuit={savedGame?.trumpSuit ?? 'clubs'}
        topTrumpMode={settings.topTrumpMode}
        even30Rule={settings.even30Rule}
        scoringMode={settings.scoringMode}
        shutoutRule={settings.shutoutRule}
        faceStyle={settings.cardFaceStyle}
        onClose={() => setRulesVisible(false)}
      />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingScreen: {
    flex: 1,
    backgroundColor: PALETTE.feltDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
