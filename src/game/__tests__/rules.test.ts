import { describe, expect, it } from 'vitest';
import {
  chooseAiCard,
  chooseAiSuitFromHand,
  chooseAiTrumpRevealStyle,
} from '../ai';
import {
  advanceTrumpReveal,
  collectCompletedTrick,
  createNewMatch,
  finalizeTrumpReveal,
  pickBlindThreeTrump,
  playCard,
  selectFirstTrump,
  startNextRound,
  startTrumpReveal,
} from '../engine';
import {
  createCard,
  createDeck,
  decideTrumpFromFourCards,
  evaluateRoundOutcome,
  getCardPoints,
  getLegalMoves,
  getOrderedTrumpCards,
  isTrump,
  resolveTrick,
} from '../rules';
import { AiDifficulty, Seat, TopTrumpMode } from '../types';

function seededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

describe('Kozel deck & trump hierarchy (♣7 Кочерга and ♣6 Шаха)', () => {
  it('has 32 cards totaling 120 points in both ♣7 and ♣6 modes', () => {
    for (const mode of ['seven', 'six'] as TopTrumpMode[]) {
      const deck = createDeck(mode);
      expect(deck).toHaveLength(32);
      const totalPoints = deck.reduce((sum, c) => sum + getCardPoints(c), 0);
      expect(totalPoints).toBe(120);
    }
  });

  it('orders all 14 trumps with ♣7 (Кочерга) at the top in seven mode', () => {
    const trumps = getOrderedTrumpCards('clubs', 'seven');
    expect(trumps).toHaveLength(14);
    expect(trumps[0].id).toBe('7_clubs');
    expect(trumps[1].id).toBe('Q_clubs');
    expect(trumps[13].id).toBe('8_clubs');
  });

  it('orders all 14 trumps with ♣6 (Шаха) at the top in six mode', () => {
    const trumps = getOrderedTrumpCards('clubs', 'six');
    expect(trumps).toHaveLength(14);
    expect(trumps[0].id).toBe('6_clubs');
    expect(trumps[1].id).toBe('Q_clubs');
    expect(trumps[13].id).toBe('8_clubs');
  });

  it('handles non-clubs trump suits cleanly (15 trumps: top ♣ + 4Q + 4J + 6 hearts)', () => {
    const trumps = getOrderedTrumpCards('hearts', 'six');
    expect(trumps).toHaveLength(15);
    expect(trumps[0].id).toBe('6_clubs');
    expect(trumps[9].id).toBe('A_hearts');
    expect(trumps[14].id).toBe('7_hearts');
    expect(isTrump(createCard('clubs', 'A'), 'hearts', 'six')).toBe(false);
    expect(isTrump(createCard('clubs', '6'), 'hearts', 'six')).toBe(true);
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
    const legal = getLegalMoves(hand, trick, 'clubs', 'seven');
    expect(legal.map((c) => c.id)).toEqual(['9_hearts']);
  });

  it('detects ♣6 catching opposing ♣Q in six (Шаха) mode', () => {
    const trick = resolveTrick(
      [
        { seat: 0, card: createCard('clubs', 'Q') },
        { seat: 1, card: createCard('clubs', '6') },
        { seat: 2, card: createCard('clubs', '8') },
        { seat: 3, card: createCard('diamonds', 'J') },
      ],
      'hearts',
      'six'
    );
    expect(trick.winnerSeat).toBe(1);
    expect(trick.caughtQueenOfClubs).toBe(true);
    expect(trick.caughtQueenTeam).toBe('A');
  });

  it('does NOT trigger queen-catch penalty when partners play top trump and ♣Q together', () => {
    const trick = resolveTrick(
      [
        { seat: 0, card: createCard('clubs', 'Q') },
        { seat: 1, card: createCard('clubs', '8') },
        { seat: 2, card: createCard('clubs', '7') },
        { seat: 3, card: createCard('diamonds', 'J') },
      ],
      'clubs',
      'seven'
    );
    expect(trick.caughtQueenOfClubs).toBe(false);
    expect(trick.caughtQueenTeam).toBeNull();
  });
});

describe('Kozel scoring including exact 30/90 rule', () => {
  it('gives +4 penalty at exact 30/90 when even30Rule is penalty4', () => {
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
      even30Rule: 'penalty4',
    });
    expect(res.summary.reason).toBe('under30');
    expect(res.nextTeamBPenalty).toBe(4);
  });

  it('gives +2 penalty at exact 30/90 when even30Rule is penalty2 (30 is safe)', () => {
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
      even30Rule: 'penalty2',
    });
    expect(res.summary.reason).toBe('normal');
    expect(res.nextTeamBPenalty).toBe(2);

    // 29/91 still gives +4
    const under = evaluateRoundOutcome({
      roundNumber: 1,
      teamAPoints: 91,
      teamBPoints: 29,
      teamATricks: 6,
      teamBTricks: 2,
      teamAPenalty: 0,
      teamBPenalty: 0,
      pendingEggsBonus: 0,
      matchPenaltyLimit: 12,
      even30Rule: 'penalty2',
    });
    expect(under.summary.reason).toBe('under30');
    expect(under.nextTeamBPenalty).toBe(4);
  });

  it('handles 60:60 Eggs ("Яйца") carryover and 0-trick shutout (+6)', () => {
    const tie = evaluateRoundOutcome({
      roundNumber: 1,
      teamAPoints: 60,
      teamBPoints: 60,
      teamATricks: 4,
      teamBTricks: 4,
      teamAPenalty: 0,
      teamBPenalty: 0,
      pendingEggsBonus: 0,
      matchPenaltyLimit: 12,
    });
    expect(tie.summary.reason).toBe('eggs');
    expect(tie.nextPendingEggsBonus).toBe(2);

    const shutout = evaluateRoundOutcome({
      roundNumber: 2,
      teamAPoints: 120,
      teamBPoints: 0,
      teamATricks: 8,
      teamBTricks: 0,
      teamAPenalty: 0,
      teamBPenalty: 0,
      pendingEggsBonus: tie.nextPendingEggsBonus,
      matchPenaltyLimit: 12,
    });
    expect(shutout.summary.reason).toBe('shutout');
    expect(shutout.nextTeamBPenalty).toBe(8);
  });
});

describe('Round 1 ♣J chooser, clockwise rotation & 3 Trump Reveal Styles', () => {
  it('gives Round 1 trump choice to the ♣J holder and rotates clockwise on Round 2', () => {
    const rng = seededRng(101);
    const initial = createNewMatch({}, rng);
    expect(initial.phase).toBe('chooseFirstTrump');
    const chooser = initial.trumpChooserSeat;
    expect(
      initial.hands[chooser].some((c) => c.suit === 'clubs' && c.rank === 'J')
    ).toBe(true);

    const playing = selectFirstTrump(initial, 'hearts');
    expect(playing.phase).toBe('playing');
    expect(playing.trumpSuit).toBe('hearts');
    expect(playing.currentTurn).toBe(chooser);

    const round2 = startNextRound({ ...playing, phase: 'roundOver' }, rng);
    expect(round2.phase).toBe('chooseRevealStyle');
    expect(round2.trumpChooserSeat).toBe(((chooser + 1) % 4) as Seat);
  });

  it('Style 1 (openTop): triggers redeal after 3 consecutive J/Q cards', () => {
    const rng = seededRng(7);
    let state = startNextRound(
      { ...createNewMatch({}, rng), phase: 'roundOver' },
      rng
    );
    state = startTrumpReveal(state, 'openTop', rng);
    expect(state.phase).toBe('revealingTrump');

    // Inject a deck whose top 3 cards are Q/J/Q to deterministically test the 3-card redeal rule
    const riggedDeck = [
      createCard('clubs', 'Q'),
      createCard('spades', 'J'),
      createCard('hearts', 'Q'),
      ...createDeck('seven').filter(
        (c) => !['Q_clubs', 'J_spades', 'Q_hearts'].includes(c.id)
      ),
    ];

    state = {
      ...state,
      trumpReveal: {
        ...state.trumpReveal!,
        deck: riggedDeck,
        revealedCards: [{ seat: state.trumpChooserSeat, card: riggedDeck[0] }],
        nextDeckIndex: 1,
        decidedTrump: null,
        needsRedeal: false,
      },
    };

    // 2nd card is J -> still undecided, no redeal yet
    state = advanceTrumpReveal(state, rng);
    expect(state.trumpReveal?.revealedCards).toHaveLength(2);
    expect(state.trumpReveal?.decidedTrump).toBeNull();
    expect(state.trumpReveal?.needsRedeal).toBe(false);

    // 3rd card is Q -> 3 non-trump face cards => needsRedeal!
    state = advanceTrumpReveal(state, rng);
    expect(state.trumpReveal?.revealedCards).toHaveLength(3);
    expect(state.trumpReveal?.needsRedeal).toBe(true);

    // Next advance triggers actual redeal and increments redealCount
    state = advanceTrumpReveal(state, rng);
    expect(state.trumpReveal?.redealCount).toBe(1);
    expect(state.trumpReveal?.revealedCards).toHaveLength(1);
  });

  it('Style 2 (blindThree): deals 3 blind cards, lets chooser pick suit, and deals 32 unique cards', () => {
    const rng = seededRng(55);
    let state = startNextRound(
      { ...createNewMatch({}, rng), phase: 'roundOver' },
      rng
    );
    state = startTrumpReveal(state, 'blindThree', rng);
    expect(state.trumpReveal?.blindHand).toHaveLength(3);
    expect(state.trumpReveal?.awaitingSuitChoice).toBe(true);

    state = pickBlindThreeTrump(state, 'diamonds');
    expect(state.phase).toBe('playing');
    expect(state.trumpSuit).toBe('diamonds');
    const allIds = new Set([
      ...state.hands[0],
      ...state.hands[1],
      ...state.hands[2],
      ...state.hands[3],
    ].map((c) => c.id));
    expect(allIds.size).toBe(32);
  });

  it('Style 3 (fourTableCards): deals 1 open + 7 hidden per player clockwise and decides trump from 4 table cards', () => {
    expect(
      decideTrumpFromFourCards([
        { seat: 0, card: createCard('hearts', '9') },
        { seat: 1, card: createCard('spades', 'A') },
        { seat: 2, card: createCard('hearts', '8') },
        { seat: 3, card: createCard('clubs', 'Q') },
      ])
    ).toBe('hearts');

    // All 4 J/Q returns null (triggers redeal)
    expect(
      decideTrumpFromFourCards([
        { seat: 0, card: createCard('clubs', 'Q') },
        { seat: 1, card: createCard('spades', 'J') },
        { seat: 2, card: createCard('hearts', 'Q') },
        { seat: 3, card: createCard('diamonds', 'J') },
      ])
    ).toBeNull();

    const rng = seededRng(88);
    let state = startNextRound(
      { ...createNewMatch({}, rng), phase: 'roundOver' },
      rng
    );
    state = startTrumpReveal(state, 'fourTableCards', rng);
    expect(state.trumpReveal?.revealedCards).toHaveLength(1);
    expect(state.hands[state.trumpChooserSeat]).toHaveLength(7);

    // Advance 3 more steps to reveal all 4 players
    for (let i = 0; i < 3; i++) {
      state = advanceTrumpReveal(state, rng);
    }
    expect(state.trumpReveal?.revealedCards).toHaveLength(4);
    expect(state.trumpReveal?.decidedTrump).not.toBeNull();

    state = finalizeTrumpReveal(state);
    expect(state.phase).toBe('playing');
    const allIds = new Set([
      ...state.hands[0],
      ...state.hands[1],
      ...state.hands[2],
      ...state.hands[3],
    ].map((c) => c.id));
    expect(allIds.size).toBe(32);
    for (const s of [0, 1, 2, 3] as Seat[]) {
      expect(state.hands[s]).toHaveLength(8);
    }
  });

  it('AI reveal style distribution matches 95% / 2.5% / 2.5%', () => {
    const rng = seededRng(12345);
    const counts = { openTop: 0, blindThree: 0, fourTableCards: 0 };
    const total = 20000;
    for (let i = 0; i < total; i++) {
      counts[chooseAiTrumpRevealStyle(rng)] += 1;
    }
    expect(counts.openTop / total).toBeCloseTo(0.95, 2);
    expect(counts.blindThree / total).toBeCloseTo(0.025, 2);
    expect(counts.fourTableCards / total).toBeCloseTo(0.025, 2);
  });
});

describe('Full AI match simulation across difficulties and modes', () => {
  it.each<[AiDifficulty, TopTrumpMode]>([
    ['easy', 'seven'],
    ['medium', 'six'],
    ['hard', 'seven'],
  ])('plays a complete match to 12 penalty points (%s / %s)', (difficulty, mode) => {
    const rng = seededRng(difficulty === 'easy' ? 11 : difficulty === 'medium' ? 22 : 33);
    let state = createNewMatch(
      { aiDifficulty: difficulty, topTrumpMode: mode, catchQueenOfClubsRule: true },
      rng
    );
    let guard = 0;

    while (state.phase !== 'matchOver' && guard < 2000) {
      guard++;
      if (state.phase === 'chooseFirstTrump') {
        const suit = chooseAiSuitFromHand(
          state.hands[state.trumpChooserSeat],
          state.roundTopTrumpMode,
          difficulty,
          rng
        );
        state = selectFirstTrump(state, suit);
      } else if (state.phase === 'chooseRevealStyle') {
        const style = chooseAiTrumpRevealStyle(rng);
        state = startTrumpReveal(state, style, rng);
      } else if (state.phase === 'revealingTrump') {
        if (state.trumpReveal?.awaitingSuitChoice) {
          const suit = chooseAiSuitFromHand(
            state.trumpReveal.blindHand,
            state.roundTopTrumpMode,
            difficulty,
            rng
          );
          state = pickBlindThreeTrump(state, suit);
        } else {
          state = advanceTrumpReveal(state, rng);
        }
      } else if (state.phase === 'playing') {
        const seat = state.currentTurn;
        const card = chooseAiCard(state, seat, rng);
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
    expect(state.teamAPenalty >= 12 || state.teamBPenalty >= 12).toBe(true);
  });
});
