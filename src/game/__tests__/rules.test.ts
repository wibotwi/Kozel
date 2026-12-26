import { describe, expect, it } from 'vitest';
import { chooseAiCard } from '../ai';
import {
  collectCompletedTrick,
  createNewMatch,
  playCard,
  startNextRound,
} from '../engine';
import {
  createCard,
  createDeck,
  evaluateRoundOutcome,
  getCardPoints,
  getLegalMoves,
  getOrderedTrumpCards,
  isTrump,
  resolveTrick,
} from '../rules';
import { Seat } from '../types';

function seededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('Kozel deck & trump hierarchy', () => {
  it('has 32 cards totaling exactly 120 points', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(32);
    const totalPoints = deck.reduce((sum, c) => sum + getCardPoints(c), 0);
    expect(totalPoints).toBe(120);
  });

  it('orders all 14 trumps with ♣7 (Кочерга) at the top', () => {
    const trumps = getOrderedTrumpCards('clubs');
    expect(trumps).toHaveLength(14);
    expect(trumps.map((c) => c.id)).toEqual([
      '7_clubs',
      'Q_clubs',
      'Q_spades',
      'Q_hearts',
      'Q_diamonds',
      'J_clubs',
      'J_spades',
      'J_hearts',
      'J_diamonds',
      'A_clubs',
      '10_clubs',
      'K_clubs',
      '9_clubs',
      '8_clubs',
    ]);
  });

  it('treats Queens, Jacks, and ♣7 as trumps rather than their printed plain suits', () => {
    expect(isTrump(createCard('hearts', 'Q'), 'clubs')).toBe(true);
    expect(isTrump(createCard('diamonds', 'J'), 'clubs')).toBe(true);
    expect(isTrump(createCard('clubs', '7'), 'clubs')).toBe(true);
    expect(isTrump(createCard('hearts', 'A'), 'clubs')).toBe(false);
  });
});

describe('Kozel follow-suit & trick resolution', () => {
  it('excludes ♥Q and ♥J when following a plain ♥ lead', () => {
    const hand = [
      createCard('hearts', 'Q'),
      createCard('hearts', 'J'),
      createCard('hearts', '9'),
      createCard('spades', 'A'),
    ];
    const trick = [{ seat: 0 as Seat, card: createCard('hearts', 'A') }];
    const legal = getLegalMoves(hand, trick, 'clubs');
    expect(legal.map((c) => c.id)).toEqual(['9_hearts']);
  });

  it('allows any card when void in led plain suit (even if holding Queen of that suit)', () => {
    const hand = [
      createCard('hearts', 'Q'),
      createCard('spades', '10'),
      createCard('diamonds', '7'),
    ];
    const trick = [{ seat: 0 as Seat, card: createCard('hearts', 'A') }];
    const legal = getLegalMoves(hand, trick, 'clubs');
    expect(legal).toHaveLength(3);
  });

  it('requires playing a trump when a trump is led', () => {
    const hand = [
      createCard('diamonds', 'J'),
      createCard('clubs', '7'),
      createCard('spades', 'A'),
    ];
    const trick = [{ seat: 0 as Seat, card: createCard('clubs', 'Q') }];
    const legal = getLegalMoves(hand, trick, 'clubs');
    expect(legal.map((c) => c.id)).toEqual(['J_diamonds', '7_clubs']);
  });

  it('detects ♣7 catching opposing ♣Q in the same trick', () => {
    const trick = resolveTrick(
      [
        { seat: 0, card: createCard('clubs', 'Q') }, // Team A
        { seat: 1, card: createCard('clubs', '7') }, // Team B
        { seat: 2, card: createCard('clubs', '8') }, // Team A
        { seat: 3, card: createCard('diamonds', 'J') }, // Team B
      ],
      'clubs'
    );
    expect(trick.winnerSeat).toBe(1);
    expect(trick.winnerTeam).toBe('B');
    expect(trick.caughtQueenOfClubs).toBe(true);
    expect(trick.caughtQueenTeam).toBe('A');
  });

  it('does NOT trigger queen-catch penalty when partners play ♣7 and ♣Q together', () => {
    const trick = resolveTrick(
      [
        { seat: 0, card: createCard('clubs', 'Q') }, // Team A
        { seat: 1, card: createCard('clubs', '8') }, // Team B
        { seat: 2, card: createCard('clubs', '7') }, // Team A (partner!)
        { seat: 3, card: createCard('diamonds', 'J') }, // Team B
      ],
      'clubs'
    );
    expect(trick.winnerSeat).toBe(2);
    expect(trick.caughtQueenOfClubs).toBe(false);
    expect(trick.caughtQueenTeam).toBeNull();
  });
});

describe('Kozel scoring & penalty rules', () => {
  it('awards +2 penalty for normal loss (31-59 pts)', () => {
    const res = evaluateRoundOutcome({
      roundNumber: 1,
      teamAPoints: 61,
      teamBPoints: 59,
      teamATricks: 5,
      teamBTricks: 3,
      teamAPenalty: 0,
      teamBPenalty: 0,
      pendingEggsBonus: 0,
      matchPenaltyLimit: 12,
    });
    expect(res.summary.reason).toBe('normal');
    expect(res.summary.loserTeam).toBe('B');
    expect(res.nextTeamBPenalty).toBe(2);
  });

  it('awards +4 penalty when loser has 30 or fewer points', () => {
    const res = evaluateRoundOutcome({
      roundNumber: 1,
      teamAPoints: 90,
      teamBPoints: 30,
      teamATricks: 6,
      teamBTricks: 2,
      teamAPenalty: 0,
      teamBPenalty: 0,
      pendingEggsBonus: 0,
      matchPenaltyLimit: 12,
    });
    expect(res.summary.reason).toBe('under30');
    expect(res.nextTeamBPenalty).toBe(4);
  });

  it('awards +6 penalty for a 0-trick shutout', () => {
    const res = evaluateRoundOutcome({
      roundNumber: 1,
      teamAPoints: 120,
      teamBPoints: 0,
      teamATricks: 8,
      teamBTricks: 0,
      teamAPenalty: 0,
      teamBPenalty: 0,
      pendingEggsBonus: 0,
      matchPenaltyLimit: 12,
    });
    expect(res.summary.reason).toBe('shutout');
    expect(res.nextTeamBPenalty).toBe(6);
  });

  it('handles 60:60 Eggs ("Яйца") and carries +2 bonus to next round loser', () => {
    const tie = evaluateRoundOutcome({
      roundNumber: 1,
      teamAPoints: 60,
      teamBPoints: 60,
      teamATricks: 4,
      teamBTricks: 4,
      teamAPenalty: 2,
      teamBPenalty: 4,
      pendingEggsBonus: 0,
      matchPenaltyLimit: 12,
    });
    expect(tie.summary.reason).toBe('eggs');
    expect(tie.nextTeamAPenalty).toBe(2);
    expect(tie.nextTeamBPenalty).toBe(4);
    expect(tie.nextPendingEggsBonus).toBe(2);

    const next = evaluateRoundOutcome({
      roundNumber: 2,
      teamAPoints: 55,
      teamBPoints: 65,
      teamATricks: 3,
      teamBTricks: 5,
      teamAPenalty: tie.nextTeamAPenalty,
      teamBPenalty: tie.nextTeamBPenalty,
      pendingEggsBonus: tie.nextPendingEggsBonus,
      matchPenaltyLimit: 12,
    });
    expect(next.summary.eggsApplied).toBe(2);
    expect(next.summary.penaltyAwarded).toBe(4);
    expect(next.nextTeamAPenalty).toBe(6);
    expect(next.nextPendingEggsBonus).toBe(0);
  });

  it('ends the match when a team reaches 12 penalty points', () => {
    const res = evaluateRoundOutcome({
      roundNumber: 5,
      teamAPoints: 70,
      teamBPoints: 50,
      teamATricks: 5,
      teamBTricks: 3,
      teamAPenalty: 6,
      teamBPenalty: 10,
      pendingEggsBonus: 0,
      matchPenaltyLimit: 12,
    });
    expect(res.nextTeamBPenalty).toBe(12);
    expect(res.summary.matchWinner).toBe('A');
  });
});

describe('Full AI match simulation', () => {
  it('plays a complete match to 12 penalty points with valid moves and exact 120-pt rounds', () => {
    const rng = seededRng(42);
    let state = createNewMatch({ catchQueenOfClubsRule: true }, rng);
    let guard = 0;

    while (state.phase !== 'matchOver' && guard < 1000) {
      guard++;
      if (state.phase === 'playing') {
        const seat = state.currentTurn;
        const card = chooseAiCard(state, seat);
        const next = playCard(state, seat, card.id);
        expect(next).not.toBe(state);
        state = next;
      } else if (state.phase === 'trickComplete') {
        state = collectCompletedTrick(state);
      } else if (state.phase === 'roundOver') {
        if (state.lastRoundSummary?.reason !== 'queenCaught') {
          expect(state.teamARoundPoints + state.teamBRoundPoints).toBe(120);
        }
        state = startNextRound(state, rng);
      }
    }

    expect(state.phase).toBe('matchOver');
    expect(
      state.teamAPenalty >= 12 || state.teamBPenalty >= 12
    ).toBe(true);
    expect(state.lastRoundSummary?.matchWinner).not.toBeNull();
  });
});
