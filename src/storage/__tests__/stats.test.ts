import { describe, expect, it, vi } from 'vitest';

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
  },
}));

import { computeLifetimeStats, FinishedGameRecord } from '../stats';

describe('Lifetime stats computation', () => {
  it('computes wins, losses, win rate, streaks, tails, dry kozel, and rotten eggs', () => {
    // Stored newest-first
    const games: FinishedGameRecord[] = [
      {
        id: '4',
        timestamp: 4000,
        playerTeamColor: 'red',
        playerWon: true,
        teamAScore: 14,
        teamBScore: 6,
        scoringMode: 'win',
        roundsPlayed: 5,
        wonWithTails: true,
        rottenEggs: true,
        dryKozel: false,
        topTrumpMode: 'seven',
      },
      {
        id: '3',
        timestamp: 3000,
        playerTeamColor: 'black',
        playerWon: true,
        teamAScore: 4,
        teamBScore: 2,
        scoringMode: 'penalty',
        roundsPlayed: 2,
        wonWithTails: false,
        rottenEggs: false,
        dryKozel: true,
        topTrumpMode: 'six',
      },
      {
        id: '2',
        timestamp: 2000,
        playerTeamColor: 'red',
        playerWon: false,
        teamAScore: 12,
        teamBScore: 4,
        scoringMode: 'penalty',
        roundsPlayed: 4,
        wonWithTails: false,
        rottenEggs: true,
        dryKozel: false,
        topTrumpMode: 'seven',
      },
      {
        id: '1',
        timestamp: 1000,
        playerTeamColor: 'red',
        playerWon: true,
        teamAScore: 2,
        teamBScore: 12,
        scoringMode: 'penalty',
        roundsPlayed: 3,
        wonWithTails: false,
        rottenEggs: false,
        dryKozel: false,
        topTrumpMode: 'seven',
      },
    ];

    const stats = computeLifetimeStats(games);
    expect(stats.totalGames).toBe(4);
    expect(stats.wins).toBe(3);
    expect(stats.losses).toBe(1);
    expect(stats.winRate).toBe(75);
    expect(stats.currentStreak).toBe(2);
    expect(stats.bestStreak).toBe(2);
    expect(stats.tailsWins).toBe(1);
    expect(stats.dryKozelWins).toBe(1);
    expect(stats.rottenEggsGiven).toBe(1);
    expect(stats.rottenEggsReceived).toBe(1);
  });
});
