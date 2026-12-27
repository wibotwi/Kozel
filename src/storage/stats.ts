import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  GameEndTitle,
  ScoringMode,
  TeamColor,
  TopTrumpMode,
} from '../game/types';

const HISTORY_KEY = '@kozel/finished_games_v1';

export interface FinishedGameRecord {
  id: string;
  timestamp: number;
  playerTeamColor: TeamColor;
  playerWon: boolean;
  teamAScore: number;
  teamBScore: number;
  scoringMode: ScoringMode;
  roundsPlayed: number;
  wonWithTails: boolean;
  gameEndTitle?: GameEndTitle;
  rottenEggs: boolean;
  dryKozel: boolean;
  topTrumpMode: TopTrumpMode;
}

export interface LifetimeStats {
  totalGames: number;
  wins: number;
  losses: number;
  winRate: number;
  currentStreak: number;
  bestStreak: number;
  tailsWins: number;
  dryKozelWins: number;
  rottenEggsGiven: number;
  rottenEggsReceived: number;
}

export async function loadFinishedGames(): Promise<FinishedGameRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FinishedGameRecord[]) : [];
  } catch {
    return [];
  }
}

export async function appendFinishedGame(
  record: FinishedGameRecord
): Promise<FinishedGameRecord[]> {
  const existing = await loadFinishedGames();
  // Deduplicate by id just in case
  if (existing.some((g) => g.id === record.id)) {
    return existing;
  }
  const updated = [record, ...existing].slice(0, 200);
  try {
    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  } catch {
    // Ignore write failure gracefully
  }
  return updated;
}

export async function clearFinishedGames(): Promise<void> {
  try {
    await AsyncStorage.removeItem(HISTORY_KEY);
  } catch {
    // Ignore
  }
}

export function computeLifetimeStats(
  games: FinishedGameRecord[]
): LifetimeStats {
  const totalGames = games.length;
  let wins = 0;
  let losses = 0;
  let tailsWins = 0;
  let dryKozelWins = 0;
  let rottenEggsGiven = 0;
  let rottenEggsReceived = 0;

  for (const g of games) {
    if (g.playerWon) {
      wins++;
      if (g.wonWithTails) tailsWins++;
      if (g.dryKozel) dryKozelWins++;
      if (g.rottenEggs) rottenEggsGiven++;
    } else {
      losses++;
      if (g.rottenEggs) rottenEggsReceived++;
    }
  }

  // Games are stored newest-first; compute current streak from newest and best streak chronologically
  let currentStreak = 0;
  for (const g of games) {
    if (g.playerWon) currentStreak++;
    else break;
  }

  let bestStreak = 0;
  let running = 0;
  for (let i = games.length - 1; i >= 0; i--) {
    if (games[i].playerWon) {
      running++;
      if (running > bestStreak) bestStreak = running;
    } else {
      running = 0;
    }
  }

  const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;

  return {
    totalGames,
    wins,
    losses,
    winRate,
    currentStreak,
    bestStreak,
    tailsWins,
    dryKozelWins,
    rottenEggsGiven,
    rottenEggsReceived,
  };
}
