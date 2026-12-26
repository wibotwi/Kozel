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

describe('Before-round Card Opening & Clockwise Rotation', () => {
  it('defaults to openTopAlways before Round 1 and rotates starter clockwise each round', () => {
    const rng = seededRng(101);
    const initial = createNewMatch({}, rng);
    expect(initial.phase).toBe('revealingTrump');
    expect(initial.trumpReveal?.style).toBe('openTop');
    expect(initial.trumpChooserSeat).toBe(0);
    expect(initial.trumpReveal?.revealedCards).toHaveLength(1);

    const round2 = startNextRound({ ...initial, phase: 'roundOver' }, rng);
    expect(round2.phase).toBe('revealingTrump');
    expect(round2.trumpReveal?.style).toBe('openTop');
    expect(round2.trumpChooserSeat).toBe(1);
  });

  it('gives Round 1 trump choice to the ♣J holder in chooseStyle mode and rotates clockwise on Round 2', () => {
    const rng = seededRng(101);
    const initial = createNewMatch({ trumpSelectionMode: 'chooseStyle' }, rng);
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

  it('Style 1 (openTop): opens up to 3 high cards (other Q/J) and reshuffles after 3 consecutive high cards', () => {
    const rng = seededRng(7);
    let state = createNewMatch({ topTrumpMode: 'seven' }, rng);
    expect(state.phase).toBe('revealingTrump');

    // Top 3 cards are non-♣Q Queens/Jacks -> opens 1st, 2nd, 3rd, then reshuffles
    const riggedDeck = [
      createCard('spades', 'Q'),
      createCard('spades', 'J'),
      createCard('hearts', 'Q'),
      ...createDeck('seven').filter(
        (c) => !['Q_spades', 'J_spades', 'Q_hearts'].includes(c.id)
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
        redealReason: null,
      },
    };

    // 2nd card is ♠J -> still undecided, opens 3rd next
    state = advanceTrumpReveal(state, rng);
    expect(state.trumpReveal?.revealedCards).toHaveLength(2);
    expect(state.trumpReveal?.decidedTrump).toBeNull();
    expect(state.trumpReveal?.needsRedeal).toBe(false);

    // 3rd card is ♥Q -> 3 high cards => needsRedeal ('threeHighCards')!
    state = advanceTrumpReveal(state, rng);
    expect(state.trumpReveal?.revealedCards).toHaveLength(3);
    expect(state.trumpReveal?.needsRedeal).toBe(true);
    expect(state.trumpReveal?.redealReason).toBe('threeHighCards');

    // Next advance reshuffles deck and restarts opening from card #1
    state = advanceTrumpReveal(state, rng);
    expect(state.trumpReveal?.redealCount).toBe(1);
    expect(state.trumpReveal?.revealedCards).toHaveLength(1);
  });

  it('Style 1 (openTop): immediately reshuffles if ♣Q or catching card (♣7 / ♣6) is opened', () => {
    const rng = seededRng(13);

    // Case A: ♣Q opened on card #2 -> immediate reshuffle ('queenOfClubs')
    let stateQ = createNewMatch({ topTrumpMode: 'seven' }, rng);
    const deckWithQ = [
      createCard('hearts', 'J'),
      createCard('clubs', 'Q'),
      ...createDeck('seven').filter(
        (c) => !['J_hearts', 'Q_clubs'].includes(c.id)
      ),
    ];
    stateQ = {
      ...stateQ,
      trumpReveal: {
        ...stateQ.trumpReveal!,
        deck: deckWithQ,
        revealedCards: [{ seat: 0, card: deckWithQ[0] }],
        nextDeckIndex: 1,
        decidedTrump: null,
        needsRedeal: false,
        redealReason: null,
      },
    };
    stateQ = advanceTrumpReveal(stateQ, rng);
    expect(stateQ.trumpReveal?.revealedCards).toHaveLength(2);
    expect(stateQ.trumpReveal?.needsRedeal).toBe(true);
    expect(stateQ.trumpReveal?.redealReason).toBe('queenOfClubs');

    // Case B: ♣7 (seven mode) opened on card #2 -> immediate reshuffle ('topTrump')
    let state7 = createNewMatch({ topTrumpMode: 'seven' }, rng);
    const deckWith7 = [
      createCard('diamonds', 'Q'),
      createCard('clubs', '7'),
      ...createDeck('seven').filter(
        (c) => !['Q_diamonds', '7_clubs'].includes(c.id)
      ),
    ];
    state7 = {
      ...state7,
      trumpReveal: {
        ...state7.trumpReveal!,
        deck: deckWith7,
        revealedCards: [{ seat: 0, card: deckWith7[0] }],
        nextDeckIndex: 1,
        decidedTrump: null,
        needsRedeal: false,
        redealReason: null,
      },
    };
    state7 = advanceTrumpReveal(state7, rng);
    expect(state7.trumpReveal?.needsRedeal).toBe(true);
    expect(state7.trumpReveal?.redealReason).toBe('topTrump');

    // Case C: ♣6 (six / Шаха mode) opened on card #2 -> immediate reshuffle ('topTrump')
    let state6 = createNewMatch({ topTrumpMode: 'six' }, rng);
    const deckWith6 = [
      createCard('spades', 'J'),
      createCard('clubs', '6'),
      ...createDeck('six').filter(
        (c) => !['J_spades', '6_clubs'].includes(c.id)
      ),
    ];
    state6 = {
      ...state6,
      trumpReveal: {
        ...state6.trumpReveal!,
        deck: deckWith6,
        revealedCards: [{ seat: 0, card: deckWith6[0] }],
        nextDeckIndex: 1,
        decidedTrump: null,
        needsRedeal: false,
        redealReason: null,
      },
    };
    state6 = advanceTrumpReveal(state6, rng);
    expect(state6.trumpReveal?.needsRedeal).toBe(true);
    expect(state6.trumpReveal?.redealReason).toBe('topTrump');
  });

  it('Style 2 (blindThree): deals 3 blind cards, lets chooser pick suit, and deals 32 unique cards', () => {
    const rng = seededRng(55);
    let state = startNextRound(
      {
        ...createNewMatch({ trumpSelectionMode: 'chooseStyle' }, rng),
        phase: 'roundOver',
      },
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

    // All 4 J/Q/♣7 returns null (triggers redeal)
    expect(
      decideTrumpFromFourCards([
        { seat: 0, card: createCard('clubs', 'Q') },
        { seat: 1, card: createCard('spades', 'J') },
        { seat: 2, card: createCard('clubs', '7') },
        { seat: 3, card: createCard('diamonds', 'J') },
      ])
    ).toBeNull();

    const rng = seededRng(88);
    let state = startNextRound(
      {
        ...createNewMatch({ trumpSelectionMode: 'chooseStyle' }, rng),
        phase: 'roundOver',
      },
      rng
    );
    state = startTrumpReveal(state, 'fourTableCards', rng);
    expect(state.trumpReveal?.revealedCards).toHaveLength(1);
    expect(state.hands[state.trumpChooserSeat]).toHaveLength(7);

    // Advance through sequential reveals (and any automatic reshuffle if ♣Q or ♣7 opens)
    let guard = 0;
    while (
      state.phase === 'revealingTrump' &&
      !state.trumpReveal?.decidedTrump &&
      guard < 30
    ) {
      guard++;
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
