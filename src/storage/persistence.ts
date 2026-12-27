import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS } from '../game/rules';
import { GameSettings, GameState } from '../game/types';

const SETTINGS_KEY = '@kozel/settings_v1';
const SAVED_GAME_KEY = '@kozel/saved_game_v1';

export async function loadSavedSettings(): Promise<GameSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      aiSeatDifficulties: {
        ...DEFAULT_SETTINGS.aiSeatDifficulties,
        ...(parsed.aiSeatDifficulties ?? {}),
      },
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(settings: GameSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage write errors gracefully
  }
}

export async function loadSavedGame(): Promise<GameState | null> {
  try {
    const raw = await AsyncStorage.getItem(SAVED_GAME_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.hands ||
      !parsed.phase ||
      !parsed.settings
    ) {
      return null;
    }
    return {
      ...parsed,
      dealCheck: parsed.dealCheck ?? null,
      orderedFourQueensTeam: parsed.orderedFourQueensTeam ?? null,
      hadEggsInCurrentGame: parsed.hadEggsInCurrentGame ?? false,
      totalRoundsPlayed: parsed.totalRoundsPlayed ?? 0,
      teamAGamesWon: parsed.teamAGamesWon ?? 0,
      teamBGamesWon: parsed.teamBGamesWon ?? 0,
      settings: {
        ...DEFAULT_SETTINGS,
        ...parsed.settings,
        aiSeatDifficulties: {
          ...DEFAULT_SETTINGS.aiSeatDifficulties,
          ...(parsed.settings.aiSeatDifficulties ?? {}),
        },
      },
    };
  } catch {
    return null;
  }
}

export async function saveGame(state: GameState): Promise<void> {
  try {
    await AsyncStorage.setItem(SAVED_GAME_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors gracefully
  }
}

export async function clearSavedGame(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SAVED_GAME_KEY);
  } catch {
    // Ignore storage write errors gracefully
  }
}
